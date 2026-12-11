// Etapa 2 do conector: escrita na mesa (pastas, cenas, mapas, tokens e envio de imagem).
// Tudo vai pelas MESMAS tabelas e gatilhos que o site usa: o RLS, os limites de tamanho e de ritmo e o histórico
// da mesa valem igual. O tabletop aberto recebe as mudanças pelo tempo real do banco (postgres_changes),
// então não precisa de aviso extra. Nada aqui apaga cena, arquivo, ficha ou campanha.
import { z } from 'npm:zod@^4.1.13'
import { ler, seguro, uuid } from './util.ts'

// deno-lint-ignore no-explicit-any
type Banco = any
// deno-lint-ignore no-explicit-any
type Servidor = any

const BUCKET = 'mesa-arquivos'
const MAX_ARQUIVO = 52428800 // 50 MB, o mesmo limite do site
const MAX_BASE64 = 2_800_000 // ~2 MB de imagem; acima disso use preparar_envio

const EXT: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif',
  'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg', 'audio/wav': 'wav',
  'audio/webm': 'webm', 'audio/flac': 'flac', 'audio/opus': 'opus',
}
const MIMES = Object.keys(EXT) as [string, ...string[]]
const mime_enum = z.enum(MIMES)
const tipo_arquivo = z.enum(['mapa', 'chr', 'prop', 'mnt', 'aud'])
const tipo_pasta = z.enum(['mapa', 'chr', 'prop', 'mnt'])

const escrita = { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
const apaga = { readOnlyHint: false, destructiveHint: true, openWorldHint: false }

const nome_curto = z.string().trim().min(1).max(100)

// Posição: ou x,y em pixels do mapa, ou col,lin em quadrados (0,0 = canto de cima à esquerda do mapa).
const posicao = {
  col: z.number().min(-1000).max(1000).optional().describe('Coluna em quadrados da grade (0 = esquerda)'),
  lin: z.number().min(-1000).max(1000).optional().describe('Linha em quadrados da grade (0 = topo)'),
  x: z.number().min(-1_000_000).max(1_000_000).optional().describe('Alternativa: x em pixels do mapa'),
  y: z.number().min(-1_000_000).max(1_000_000).optional().describe('Alternativa: y em pixels do mapa'),
}

function xy(grade: number, a: { col?: number; lin?: number; x?: number; y?: number }, padrao?: { col: number; lin: number }) {
  if (a.x !== undefined && a.y !== undefined) return { x: Math.round(a.x), y: Math.round(a.y) }
  const col = a.col ?? padrao?.col
  const lin = a.lin ?? padrao?.lin
  if (col === undefined || lin === undefined) throw new Error('Diga a posição: col e lin (quadrados) ou x e y (pixels).')
  return { x: Math.round(col * grade), y: Math.round(lin * grade) }
}

async function umaLinha(db: Banco, tabela: string, colunas: string, id: string, nomeTipo: string) {
  const l = (await ler(db.from(tabela).select(colunas).eq('id', id)))[0]
  if (!l) throw new Error(`${nomeTipo} não encontrado(a), ou esta conta não pode ver.`)
  return l
}

// Update/delete barrados pelo RLS não dão erro: voltam 0 linhas. Aqui isso vira erro de verdade.
function exigir(linhas: unknown[], quantas: number, o_que: string) {
  if (linhas.length < quantas) {
    throw new Error(`${o_que}: só ${linhas.length} de ${quantas} foram aceitos. Esta conta pode não ter permissão (só mestre e admin mexem na mesa).`)
  }
}

const dados_token = z.record(
  z.string().regex(/^[A-Za-z0-9_]{1,12}$/),
  z.union([z.number(), z.string().max(100), z.boolean()]),
).refine((o) => Object.keys(o).length <= 20, 'No máximo 20 campos em dados.')
  .describe('Campos extras do token, ex.: {"hp":10,"pv":10}. Fichas ligadas sincronizam sozinhas.')

async function checarArquivosDaMesa(db: Banco, mesa_id: string, ids: string[]) {
  const unicos = [...new Set(ids.filter(Boolean))]
  if (!unicos.length) return
  const achados = await ler(db.from('arquivos').select('id').eq('mesa_id', mesa_id).in('id', unicos))
  if (achados.length < unicos.length) throw new Error('Algum arquivo não existe nesta mesa. Confira com listar_arquivos.')
}

function bytesDeBase64(b64: string): Uint8Array {
  const limpo = b64.replace(/^data:[^,]*,/, '').replace(/\s+/g, '')
  const bin = atob(limpo)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

// Confere o começo do arquivo: o tipo declarado tem de bater com o conteúdo (não aceita HTML disfarçado de PNG).
function confere(bytes: Uint8Array, mime: string): boolean {
  const b = bytes
  const ascii = (a: number, n: number) => String.fromCharCode(...b.slice(a, a + n))
  switch (mime) {
    case 'image/png': return b.length > 8 && b[0] === 0x89 && ascii(1, 3) === 'PNG'
    case 'image/jpeg': return b.length > 3 && b[0] === 0xff && b[1] === 0xd8
    case 'image/gif': return ascii(0, 3) === 'GIF'
    case 'image/webp': return ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP'
    case 'image/avif': return ascii(4, 8).startsWith('ftyp')
    default: return b.length > 0 // áudio: o site confere pelo tipo; aqui só exige conteúdo
  }
}

// Bloqueia endereços de rede interna ao baixar de uma URL.
function hostPermitido(url: URL): boolean {
  if (url.protocol !== 'https:') return false
  const h = url.hostname.toLowerCase()
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.internal') || h.endsWith('.local')) return false
  if (/^\[/.test(h) || h.includes(':')) return false // IPv6 literal
  const ip = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h)
  if (ip) {
    const [a, b] = [Number(ip[1]), Number(ip[2])]
    if (a === 10 || a === 127 || a === 0 || a >= 224) return false
    if (a === 169 && b === 254) return false
    if (a === 172 && b >= 16 && b <= 31) return false
    if (a === 192 && b === 168) return false
    if (a === 100 && b >= 64 && b <= 127) return false
  }
  return true
}

async function criarLinhaArquivo(
  db: Banco, usuarioId: string,
  a: { mesa_id: string; nome: string; tipo: string; mime: string; tamanho: number; pasta_id?: string | null },
) {
  const id = crypto.randomUUID()
  const path = `${a.mesa_id}/${id}.${EXT[a.mime]}`
  // mapa não leva miniatura no banco (a miniatura mostraria o mapa inteiro ao jogador): igual ao site.
  const linha = {
    id, mesa_id: a.mesa_id, tipo: a.tipo, nome: a.nome, pasta_id: a.pasta_id ?? null,
    path, mime: a.mime, tamanho: a.tamanho, efeito: false, atalho: '', criado_por: usuarioId,
  }
  const { error } = await db.from('arquivos').insert(linha)
  if (error) throw new Error(error.message)
  return { id, path }
}

export function registrarEscrita(servidor: Servidor, db: Banco, usuarioId: string) {
  // ---------- pastas e arquivos ----------
  servidor.registerTool('criar_pasta', {
    title: 'Criar pasta na biblioteca',
    description: 'Cria uma pasta na biblioteca de arquivos da mesa. Tipos: mapa, chr (personagens), prop, mnt (montagens). Com pasta_pai ela vira subpasta (mesma mesa e mesmo tipo da pasta-mãe; até 5 níveis).',
    inputSchema: { mesa_id: uuid, tipo: tipo_pasta, nome: nome_curto, pasta_pai: uuid.optional().describe('Pasta onde esta fica dentro') },
    annotations: escrita,
  }, seguro(async (a: { mesa_id: string; tipo: string; nome: string; pasta_pai?: string }) => {
    const id = crypto.randomUUID()
    const { error } = await db.from('pastas').insert({ id, mesa_id: a.mesa_id, tipo: a.tipo, nome: a.nome, pai_id: a.pasta_pai ?? null })
    if (error) throw new Error(error.message)
    return { pasta_id: id, nome: a.nome, tipo: a.tipo, pasta_pai: a.pasta_pai ?? null }
  }))

  servidor.registerTool('ligar_mesa_a_campanha', {
    title: 'Ligar mesa a uma campanha',
    description: 'Liga uma mesa a uma campanha (cada campanha tem uma só mesa). O mestre da campanha passa a gerir biblioteca, cenas, mapas e tokens dela. Só o dono da mesa e da campanha consegue.',
    inputSchema: { mesa_id: uuid, campanha_id: uuid },
    annotations: escrita,
  }, seguro(async ({ mesa_id, campanha_id }: { mesa_id: string; campanha_id: string }) => {
    const r = await ler(db.from('mesas').update({ campanha_id }).eq('id', mesa_id).select('id'))
    exigir(r, 1, 'Ligar mesa')
    return { mesa_id, campanha_id }
  }))

  servidor.registerTool('renomear_pasta', {
    title: 'Renomear pasta',
    description: 'Muda o nome de uma pasta da biblioteca.',
    inputSchema: { pasta_id: uuid, nome: nome_curto },
    annotations: escrita,
  }, seguro(async ({ pasta_id, nome }: { pasta_id: string; nome: string }) => {
    const r = await ler(db.from('pastas').update({ nome }).eq('id', pasta_id).select('id'))
    exigir(r, 1, 'Renomear pasta')
    return { pasta_id, nome }
  }))

  servidor.registerTool('mover_arquivos', {
    title: 'Mover arquivos para uma pasta',
    description: 'Põe arquivos da biblioteca dentro de uma pasta (ou tira da pasta, com pasta_id nulo). Até 100 por vez. Não apaga nada.',
    inputSchema: { arquivo_ids: z.array(uuid).min(1).max(100), pasta_id: uuid.nullable() },
    annotations: escrita,
  }, seguro(async ({ arquivo_ids, pasta_id }: { arquivo_ids: string[]; pasta_id: string | null }) => {
    const ids = [...new Set(arquivo_ids)]
    const r = await ler(db.from('arquivos').update({ pasta_id }).in('id', ids).select('id'))
    exigir(r, ids.length, 'Mover arquivos')
    return { movidos: r.length, pasta_id }
  }))

  servidor.registerTool('renomear_arquivo', {
    title: 'Renomear arquivo',
    description: 'Muda o nome de um arquivo da biblioteca.',
    inputSchema: { arquivo_id: uuid, nome: nome_curto },
    annotations: escrita,
  }, seguro(async ({ arquivo_id, nome }: { arquivo_id: string; nome: string }) => {
    const r = await ler(db.from('arquivos').update({ nome }).eq('id', arquivo_id).select('id'))
    exigir(r, 1, 'Renomear arquivo')
    return { arquivo_id, nome }
  }))

  servidor.registerTool('enviar_imagem', {
    title: 'Enviar imagem pequena (base64)',
    description:
      'Envia uma imagem de até ~2 MB para a biblioteca da mesa (token, prop ou mapa pequeno), em base64. ' +
      'Token: mande já reduzido (até 512 px); o site faz isso no envio pelo navegador e aqui não há redução. ' +
      'Para arquivo maior (mapas) use preparar_envio.',
    inputSchema: {
      mesa_id: uuid, nome: nome_curto, tipo: z.enum(['mapa', 'chr', 'prop', 'mnt']), mime: mime_enum.describe('Ex.: image/png'),
      base64: z.string().min(20).max(MAX_BASE64), pasta_id: uuid.optional(),
    },
    annotations: escrita,
  }, seguro(async (a: { mesa_id: string; nome: string; tipo: string; mime: string; base64: string; pasta_id?: string }) => {
    if (!a.mime.startsWith('image/')) throw new Error('Esta ferramenta só aceita imagem.')
    const bytes = bytesDeBase64(a.base64)
    if (!confere(bytes, a.mime)) throw new Error('O conteúdo não bate com o tipo ' + a.mime + '.')
    const { id, path } = await criarLinhaArquivo(db, usuarioId, { ...a, tamanho: bytes.length })
    const up = await db.storage.from(BUCKET).upload(path, bytes, { contentType: a.mime, upsert: false })
    if (up.error) {
      await db.from('arquivos').delete().eq('id', id)
      throw new Error('Não consegui enviar: ' + up.error.message)
    }
    return { arquivo_id: id, nome: a.nome, tipo: a.tipo, bytes: bytes.length }
  }))

  servidor.registerTool('importar_arquivo_de_url', {
    title: 'Importar arquivo de um link',
    description:
      'Baixa uma imagem (ou áudio, só mestre) de um link https público e guarda na biblioteca da mesa. Até 20 MB, sem redirecionamento. ' +
      'Link de rede interna é recusado.',
    inputSchema: { mesa_id: uuid, nome: nome_curto, tipo: tipo_arquivo, url: z.string().url().max(2000), pasta_id: uuid.optional() },
    annotations: { ...escrita, openWorldHint: true },
  }, seguro(async (a: { mesa_id: string; nome: string; tipo: string; url: string; pasta_id?: string }) => {
    const u = new URL(a.url)
    if (!hostPermitido(u)) throw new Error('Só aceito link https de site público.')
    const r = await fetch(u, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
    if (r.status >= 300 && r.status < 400) throw new Error('O link redireciona; use o endereço final.')
    if (!r.ok) throw new Error('O site respondeu ' + r.status + '.')
    const mime = (r.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
    if (!EXT[mime]) throw new Error('Tipo não aceito: ' + (mime || 'desconhecido') + '.')
    if (a.tipo === 'aud' !== mime.startsWith('audio/')) throw new Error('O tipo do arquivo não combina com "' + a.tipo + '".')
    const bytes = new Uint8Array(await r.arrayBuffer())
    if (bytes.length > 20_000_000) throw new Error('Passa de 20 MB.')
    if (!confere(bytes, mime)) throw new Error('O conteúdo não bate com o tipo ' + mime + '.')
    const { id, path } = await criarLinhaArquivo(db, usuarioId, { ...a, mime, tamanho: bytes.length })
    const up = await db.storage.from(BUCKET).upload(path, bytes, { contentType: mime, upsert: false })
    if (up.error) {
      await db.from('arquivos').delete().eq('id', id)
      throw new Error('Não consegui enviar: ' + up.error.message)
    }
    return { arquivo_id: id, nome: a.nome, bytes: bytes.length }
  }))

  servidor.registerTool('preparar_envio', {
    title: 'Preparar envio de arquivo grande',
    description:
      'Para mapas e arquivos grandes (até 50 MB): cria o registro na biblioteca e devolve um endereço temporário de envio (2 horas). ' +
      'Depois mande o arquivo com PUT nesse endereço (cabeçalho Content-Type igual ao mime; corpo = bytes do arquivo) e chame confirmar_envio. ' +
      'Só funciona se quem envia consegue acessar o endereço do Supabase.',
    inputSchema: {
      mesa_id: uuid, nome: nome_curto, tipo: tipo_arquivo, mime: mime_enum,
      tamanho: z.number().int().min(1).max(MAX_ARQUIVO).describe('Tamanho em bytes'), pasta_id: uuid.optional(),
    },
    annotations: escrita,
  }, seguro(async (a: { mesa_id: string; nome: string; tipo: string; mime: string; tamanho: number; pasta_id?: string }) => {
    if (a.tipo === 'aud' !== a.mime.startsWith('audio/')) throw new Error('O tipo do arquivo não combina com "' + a.tipo + '".')
    const { id, path } = await criarLinhaArquivo(db, usuarioId, a)
    const s = await db.storage.from(BUCKET).createSignedUploadUrl(path)
    if (s.error || !s.data) {
      await db.from('arquivos').delete().eq('id', id)
      throw new Error('Não consegui gerar o endereço de envio: ' + (s.error?.message ?? 'sem resposta'))
    }
    return {
      arquivo_id: id, upload_url: s.data.signedUrl, metodo: 'PUT', content_type: a.mime,
      proximo_passo: 'Envie os bytes com PUT e depois chame confirmar_envio com este arquivo_id.',
    }
  }))

  servidor.registerTool('confirmar_envio', {
    title: 'Confirmar envio de arquivo',
    description:
      'Confere se o arquivo de um preparar_envio chegou ao armazenamento. Se não chegou e descartar_se_faltar for verdadeiro, ' +
      'remove o registro vazio da biblioteca (só registro sem arquivo, criado por esta conta).',
    inputSchema: { arquivo_id: uuid, descartar_se_faltar: z.boolean().optional() },
    annotations: apaga,
  }, seguro(async ({ arquivo_id, descartar_se_faltar }: { arquivo_id: string; descartar_se_faltar?: boolean }) => {
    const l = await umaLinha(db, 'arquivos', 'id,path,nome,tipo,tamanho,criado_por', arquivo_id, 'Arquivo')
    const s = await db.storage.from(BUCKET).createSignedUrl(l.path, 60)
    if (!s.error && s.data) return { chegou: true, arquivo_id, nome: l.nome }
    if (descartar_se_faltar && l.criado_por === usuarioId) {
      const r = await ler(db.from('arquivos').delete().eq('id', arquivo_id).select('id'))
      return { chegou: false, registro_removido: r.length === 1 }
    }
    return { chegou: false, aviso: 'O arquivo ainda não está lá. Envie de novo ou chame com descartar_se_faltar.' }
  }))

  // ---------- cenas ----------
  servidor.registerTool('criar_cena', {
    title: 'Criar cena',
    description: 'Cria uma cena nova (mapa jogável) no fim da lista da mesa. Só mestre e admin. Não mostra aos jogadores; use ativar_cena para isso.',
    inputSchema: {
      mesa_id: uuid, nome: nome_curto,
      grade_px: z.number().min(10).max(500).optional().describe('Pixels por quadrado (padrão 50)'),
      grade_m: z.number().min(0.1).max(100).optional().describe('Metros por quadrado (padrão 1,5)'),
      escuro: z.boolean().optional(), grade_visivel: z.boolean().optional(),
    },
    annotations: escrita,
  }, seguro(async (a: { mesa_id: string; nome: string; grade_px?: number; grade_m?: number; escuro?: boolean; grade_visivel?: boolean }) => {
    const ult = await ler(db.from('cenas').select('ordem').eq('mesa_id', a.mesa_id).order('ordem', { ascending: false }).limit(1))
    const id = crypto.randomUUID()
    const { error } = await db.from('cenas').insert({
      id, mesa_id: a.mesa_id, nome: a.nome, ordem: (ult[0]?.ordem ?? -1) + 1,
      escuro: a.escuro ?? false, escuridao: 0.92, grade_px: a.grade_px ?? 50, grade_m: a.grade_m ?? 1.5,
      grade_visivel: a.grade_visivel ?? true, nevoa: [], nevoa_cor: '#000000', nevoa_opacidade: 0.6,
      paredes: [], interiores: [], luzes: [],
    })
    if (error) throw new Error(error.message)
    return { cena_id: id, nome: a.nome }
  }))

  servidor.registerTool('configurar_cena', {
    title: 'Configurar cena',
    description: 'Muda nome, escuridão e grade de uma cena. Só os campos enviados mudam. Não mexe em névoa, paredes nem luzes.',
    inputSchema: {
      cena_id: uuid, nome: nome_curto.optional(), escuro: z.boolean().optional(),
      escuridao: z.number().min(0).max(1).optional().describe('0 = claro, 1 = breu'),
      grade_px: z.number().min(10).max(500).optional(), grade_m: z.number().min(0.1).max(100).optional(),
      grade_visivel: z.boolean().optional(),
    },
    annotations: escrita,
  }, seguro(async ({ cena_id, ...campos }: { cena_id: string } & Record<string, unknown>) => {
    const patch = Object.fromEntries(Object.entries(campos).filter(([, v]) => v !== undefined))
    if (!Object.keys(patch).length) throw new Error('Nada para mudar.')
    const r = await ler(db.from('cenas').update(patch).eq('id', cena_id).select('id'))
    exigir(r, 1, 'Configurar cena')
    return { cena_id, mudou: Object.keys(patch) }
  }))

  servidor.registerTool('ativar_cena', {
    title: 'Mostrar a cena aos jogadores',
    description: 'Define esta cena como a que os JOGADORES veem agora (muda a tela de todos). Avise o mestre antes.',
    inputSchema: { cena_id: uuid },
    annotations: escrita,
  }, seguro(async ({ cena_id }: { cena_id: string }) => {
    const { error } = await db.rpc('ativar_cena', { p_cena: cena_id })
    if (error) throw new Error(error.message)
    return { cena_ativa: cena_id }
  }))

  // ---------- mapas da cena ----------
  servidor.registerTool('colocar_mapa', {
    title: 'Colocar mapa na cena',
    description:
      'Põe um mapa da biblioteca (arquivo tipo mapa) numa cena. x e y em pixels (0,0 = canto); escala 1 = tamanho original. ' +
      'O site corta o mapa em pedaços para a névoa quando o mestre abre a mesa.',
    inputSchema: {
      cena_id: uuid, arquivo_id: uuid, x: z.number().min(-1_000_000).max(1_000_000).optional(), y: z.number().min(-1_000_000).max(1_000_000).optional(),
      escala: z.number().min(0.05).max(20).optional(), travado: z.boolean().optional(),
    },
    annotations: escrita,
  }, seguro(async (a: { cena_id: string; arquivo_id: string; x?: number; y?: number; escala?: number; travado?: boolean }) => {
    const cena = await umaLinha(db, 'cenas', 'id,mesa_id', a.cena_id, 'Cena')
    await checarArquivosDaMesa(db, cena.mesa_id, [a.arquivo_id])
    const ult = await ler(db.from('mapas_cena').select('ordem').eq('cena_id', a.cena_id).order('ordem', { ascending: false }).limit(1))
    const id = crypto.randomUUID()
    const { error } = await db.from('mapas_cena').insert({
      id, cena_id: a.cena_id, arquivo_id: a.arquivo_id, x: a.x ?? 0, y: a.y ?? 0, escala: a.escala ?? 1,
      travado: a.travado ?? false, ordem: (ult[0]?.ordem ?? -1) + 1,
    })
    if (error) throw new Error(error.message)
    return { mapa_id: id }
  }))

  servidor.registerTool('mover_mapa', {
    title: 'Mover ou redimensionar mapa na cena',
    description: 'Muda posição, escala ou trava de um mapa já colocado na cena (mapa_id vem de ler_cena).',
    inputSchema: {
      mapa_id: uuid, x: z.number().min(-1_000_000).max(1_000_000).optional(), y: z.number().min(-1_000_000).max(1_000_000).optional(),
      escala: z.number().min(0.05).max(20).optional(), travado: z.boolean().optional(),
    },
    annotations: escrita,
  }, seguro(async ({ mapa_id, ...campos }: { mapa_id: string } & Record<string, unknown>) => {
    const patch = Object.fromEntries(Object.entries(campos).filter(([, v]) => v !== undefined))
    if (!Object.keys(patch).length) throw new Error('Nada para mudar.')
    const r = await ler(db.from('mapas_cena').update(patch).eq('id', mapa_id).select('id'))
    exigir(r, 1, 'Mover mapa')
    return { mapa_id, mudou: Object.keys(patch) }
  }))

  servidor.registerTool('tirar_mapa_da_cena', {
    title: 'Tirar mapa da cena',
    description: 'Tira um mapa de dentro da cena. O arquivo continua na biblioteca; dá para colocar de novo.',
    inputSchema: { mapa_id: uuid },
    annotations: apaga,
  }, seguro(async ({ mapa_id }: { mapa_id: string }) => {
    const r = await ler(db.from('mapas_cena').delete().eq('id', mapa_id).select('id'))
    exigir(r, 1, 'Tirar mapa')
    return { tirado: mapa_id }
  }))

  // ---------- tokens ----------
  const token_novo = z.object({
    nome: nome_curto, imagem_id: uuid.optional().describe('Arquivo da biblioteca (tipo chr, prop ou mnt)'),
    ...posicao,
    tam: z.number().min(0.25).max(20).optional().describe('Tamanho em quadrados (padrão 1)'),
    categoria: z.enum(['chr', 'prop', 'mnt']).optional(), oculto: z.boolean().optional().describe('Escondido dos jogadores'),
    travado: z.boolean().optional(), personagem_id: uuid.optional().describe('Liga a uma ficha'), dados: dados_token.optional(),
  })

  servidor.registerTool('criar_tokens', {
    title: 'Criar tokens na cena',
    description:
      'Põe até 50 tokens numa cena. Posição por col/lin (quadrados) ou x/y (pixels); sem posição, vão em fila no topo. ' +
      'Token sem "oculto" aparece para os jogadores se a cena estiver ativa: avise o mestre antes de criar visíveis.',
    inputSchema: { cena_id: uuid, tokens: z.array(token_novo).min(1).max(50) },
    annotations: escrita,
  }, seguro(async ({ cena_id, tokens }: { cena_id: string; tokens: z.infer<typeof token_novo>[] }) => {
    const cena = await umaLinha(db, 'cenas', 'id,mesa_id,grade_px', cena_id, 'Cena')
    await checarArquivosDaMesa(db, cena.mesa_id, tokens.map((t) => t.imagem_id ?? ''))
    const g = Number(cena.grade_px) || 50
    const linhas = tokens.map((t, i) => {
      const p = xy(g, t, { col: i, lin: 0 })
      return {
        id: crypto.randomUUID(), cena_id, nome: t.nome, categoria: t.categoria ?? 'chr', imagem_id: t.imagem_id ?? null,
        x: p.x, y: p.y, tam: t.tam ?? 1, rot: 0, travado: t.travado ?? false, oculto: t.oculto ?? false, caido: false,
        personagem_id: t.personagem_id ?? null, dados: t.dados ?? {}, criado_por: usuarioId,
      }
    })
    const r = await ler(db.from('tokens').insert(linhas).select('id,nome'))
    return { criados: r }
  }))

  servidor.registerTool('atualizar_token', {
    title: 'Atualizar um token',
    description: 'Muda nome, posição, tamanho, giro, estado (oculto, travado, caído), imagem ou ficha ligada. Só os campos enviados mudam. "dados" é mesclado com os atuais.',
    inputSchema: {
      token_id: uuid, nome: nome_curto.optional(), ...posicao,
      tam: z.number().min(0.25).max(20).optional(), rot: z.number().min(-3600).max(3600).optional(),
      oculto: z.boolean().optional(), travado: z.boolean().optional(), caido: z.boolean().optional(),
      imagem_id: uuid.nullable().optional(), personagem_id: uuid.nullable().optional(), dados: dados_token.optional(),
    },
    annotations: escrita,
  }, seguro(async (a: { token_id: string; nome?: string; col?: number; lin?: number; x?: number; y?: number } & Record<string, unknown>) => {
    const { token_id, col, lin, x, y, dados, ...resto } = a
    const t = await umaLinha(db, 'tokens', 'id,cena_id,dados', token_id, 'Token')
    const patch: Record<string, unknown> = Object.fromEntries(Object.entries(resto).filter(([, v]) => v !== undefined))
    if ((x !== undefined && y !== undefined) || col !== undefined || lin !== undefined) {
      const cena = await umaLinha(db, 'cenas', 'id,mesa_id,grade_px', t.cena_id, 'Cena')
      const g = Number(cena.grade_px) || 50
      const atual = await umaLinha(db, 'tokens', 'x,y', token_id, 'Token')
      const p = x !== undefined && y !== undefined
        ? { x: Math.round(x), y: Math.round(y) }
        : { x: col !== undefined ? Math.round(col * g) : Number(atual.x), y: lin !== undefined ? Math.round(lin * g) : Number(atual.y) }
      Object.assign(patch, p)
    }
    if (typeof patch.imagem_id === 'string') {
      const cena = await umaLinha(db, 'cenas', 'id,mesa_id', t.cena_id, 'Cena')
      await checarArquivosDaMesa(db, cena.mesa_id, [patch.imagem_id])
    }
    if (dados) patch.dados = { ...(t.dados ?? {}), ...dados }
    if (!Object.keys(patch).length) throw new Error('Nada para mudar.')
    const r = await ler(db.from('tokens').update(patch).eq('id', token_id).select('id'))
    exigir(r, 1, 'Atualizar token')
    return { token_id, mudou: Object.keys(patch) }
  }))

  servidor.registerTool('mover_tokens', {
    title: 'Mover vários tokens',
    description: 'Muda a posição de até 50 tokens da MESMA cena de uma vez (col/lin em quadrados ou x/y em pixels).',
    inputSchema: {
      cena_id: uuid,
      movimentos: z.array(z.object({ token_id: uuid, ...posicao })).min(1).max(50),
    },
    annotations: escrita,
  }, seguro(async ({ cena_id, movimentos }: { cena_id: string; movimentos: ({ token_id: string; col?: number; lin?: number; x?: number; y?: number })[] }) => {
    const cena = await umaLinha(db, 'cenas', 'id,grade_px', cena_id, 'Cena')
    const g = Number(cena.grade_px) || 50
    const ids = movimentos.map((m) => m.token_id)
    const atuais = await ler(db.from('tokens').select('id,x,y').eq('cena_id', cena_id).in('id', ids))
    const pos = new Map(atuais.map((t: { id: string; x: number; y: number }) => [t.id, t]))
    for (const m of movimentos) {
      if (!pos.has(m.token_id)) throw new Error('O token ' + m.token_id + ' não está nesta cena.')
    }
    let feitos = 0
    for (let i = 0; i < movimentos.length; i += 8) {
      const lote = movimentos.slice(i, i + 8)
      const rs = await Promise.all(lote.map((m) => {
        const a = pos.get(m.token_id) as { x: number; y: number }
        const p = m.x !== undefined && m.y !== undefined
          ? { x: Math.round(m.x), y: Math.round(m.y) }
          : { x: m.col !== undefined ? Math.round(m.col * g) : Number(a.x), y: m.lin !== undefined ? Math.round(m.lin * g) : Number(a.y) }
        return ler(db.from('tokens').update(p).eq('id', m.token_id).select('id'))
      }))
      feitos += rs.reduce((n, r) => n + r.length, 0)
    }
    exigir(Array(feitos).fill(0), movimentos.length, 'Mover tokens')
    return { movidos: feitos }
  }))

  servidor.registerTool('remover_tokens', {
    title: 'Tirar tokens da cena',
    description: 'Apaga tokens da cena (até 50). Não apaga a imagem nem a ficha ligada. Confirme com o mestre antes.',
    inputSchema: { token_ids: z.array(uuid).min(1).max(50) },
    annotations: apaga,
  }, seguro(async ({ token_ids }: { token_ids: string[] }) => {
    const ids = [...new Set(token_ids)]
    const r = await ler(db.from('tokens').delete().in('id', ids).select('id'))
    exigir(r, ids.length, 'Remover tokens')
    return { removidos: r.length }
  }))
}
