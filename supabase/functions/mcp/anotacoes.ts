// Anotações do mestre em token, objeto ou local da mesa (etapa 48). Tabela mesa_anotacoes: só o mestre da mesa lê e grava (RLS).
// O tabletop aberto do mestre atualiza sozinho pelo tempo real do banco.
import { z } from 'npm:zod@^4.1.13'
import { ler, seguro, uuid } from './util.ts'

// deno-lint-ignore no-explicit-any
type Banco = any
// deno-lint-ignore no-explicit-any
type Servidor = any
type Nota = {
  id: string; mesa_id: string; cena_id: string | null; token_id: string | null
  x: number | null; y: number | null; w: number | null; h: number | null; titulo: string; texto: string; atualizado_em: string
}
type Pedido = {
  anotacao_id?: string; token_id?: string; cena_id?: string; col?: number; lin?: number; larg?: number; alt?: number
  titulo?: string; texto?: string; acrescentar?: boolean
}

const COLUNAS = 'id,mesa_id,cena_id,token_id,x,y,w,h,titulo,texto,atualizado_em'
const arred = (n: number) => Math.round(n * 100) / 100

const pedido = z.object({
  anotacao_id: uuid.optional().describe('Muda uma anotação que já existe (id de listar_anotacoes)'),
  token_id: uuid.optional().describe('Anotação de um token ou objeto. Cada token tem uma só: se já existir, ela é atualizada'),
  cena_id: uuid.optional().describe('Anotação de um local: a cena, junto com col e lin'),
  col: z.number().min(-1000).max(1000).optional().describe('Local: coluna em quadrados (0 = esquerda)'),
  lin: z.number().min(-1000).max(1000).optional().describe('Local: linha em quadrados (0 = topo)'),
  larg: z.number().min(0.25).max(1000).optional().describe('Local: largura em quadrados (padrão 1)'),
  alt: z.number().min(0.25).max(1000).optional().describe('Local: altura em quadrados (padrão 1)'),
  titulo: z.string().max(200).optional(),
  texto: z.string().max(10000).optional().describe('Texto puro, com quebras de linha'),
  acrescentar: z.boolean().optional().describe('Põe o texto no fim do que já existe, em vez de trocar'),
})

export function registrarAnotacoes(servidor: Servidor, db: Banco) {
  servidor.registerTool('listar_anotacoes', {
    title: 'Ler as anotações do mestre',
    description:
      'Anotações secretas que o mestre pôs em tokens, objetos e locais da mesa (só o mestre vê). Diga a mesa ou uma cena; ' +
      '"busca" procura no título, no texto e no nome do token. Local vem em quadrados: col, lin, larg, alt.',
    inputSchema: { mesa_id: uuid.optional(), cena_id: uuid.optional(), busca: z.string().max(100).optional() },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, seguro(async (a: { mesa_id?: string; cena_id?: string; busca?: string }) => {
    let mesa = a.mesa_id
    if (a.cena_id) {
      const c = (await ler(db.from('cenas').select('mesa_id').eq('id', a.cena_id)))[0]
      if (!c) throw new Error('Cena não encontrada, ou esta conta não pode vê-la.')
      if (mesa && mesa !== c.mesa_id) throw new Error('Esta cena não é desta mesa.')
      mesa = c.mesa_id
    }
    if (!mesa) throw new Error('Diga mesa_id ou cena_id.')
    const cenas: { id: string; nome: string; grade_px: number }[] = await ler(db.from('cenas').select('id,nome,grade_px').eq('mesa_id', mesa))
    const cena = new Map(cenas.map((c) => [c.id, c]))
    const notas: Nota[] = await ler(db.from('mesa_anotacoes').select(COLUNAS).eq('mesa_id', mesa).order('criado_em'))
    const ids = notas.map((n) => n.token_id).filter(Boolean) as string[]
    const tokens: { id: string; nome: string; cena_id: string }[] = []
    for (let i = 0; i < ids.length; i += 100) {
      tokens.push(...await ler(db.from('tokens').select('id,nome,cena_id').in('id', ids.slice(i, i + 100))))
    }
    const tok = new Map(tokens.map((t) => [t.id, t]))
    const b = a.busca?.trim().toLowerCase()
    return notas.map((n) => {
      const t = n.token_id ? tok.get(n.token_id) : null
      const onde = n.token_id ? t?.cena_id : n.cena_id
      const g = Number(cena.get(onde ?? '')?.grade_px) || 50
      return {
        anotacao_id: n.id, titulo: n.titulo, texto: n.texto, cena_id: onde ?? null, cena: cena.get(onde ?? '')?.nome ?? null,
        ...(n.token_id
          ? { token_id: n.token_id, token: t?.nome ?? null, ...(t ? {} : { token_excluido: true }) }
          : { local: { col: arred(Number(n.x) / g), lin: arred(Number(n.y) / g), larg: arred(Number(n.w) / g), alt: arred(Number(n.h) / g) } }),
        atualizado_em: n.atualizado_em,
      }
    }).filter((n) => (!a.cena_id || n.cena_id === a.cena_id) &&
      (!b || [n.titulo, n.texto, (n as { token?: string | null }).token ?? ''].some((s) => s.toLowerCase().includes(b))))
  }))

  servidor.registerTool('salvar_anotacoes', {
    title: 'Criar ou mudar anotações do mestre',
    description:
      'Cria ou muda até 50 anotações secretas do mestre. Cada uma aponta para UM alvo: token_id (token ou objeto), ' +
      'cena_id + col + lin (local) ou anotacao_id (mudar uma que existe). Só os campos enviados mudam. ' +
      'O mestre lê com dois cliques no token ou no local; os jogadores nunca recebem.',
    inputSchema: { anotacoes: z.array(pedido).min(1).max(50) },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, seguro(async ({ anotacoes }: { anotacoes: Pedido[] }) => {
    // confere todos os alvos antes de gravar o primeiro
    anotacoes.forEach((p, i) => {
      const n = [p.anotacao_id, p.token_id, p.cena_id].filter(Boolean).length
      if (n !== 1) throw new Error(`Anotação ${i + 1}: diga um alvo só (anotacao_id, token_id ou cena_id).`)
      if (p.cena_id && (p.col === undefined || p.lin === undefined)) throw new Error(`Anotação ${i + 1}: local precisa de col e lin.`)
      if (!p.anotacao_id && !p.titulo?.trim() && !p.texto?.trim()) throw new Error(`Anotação ${i + 1}: falta título ou texto.`)
    })
    const feitas: unknown[] = []
    for (const [i, p] of anotacoes.entries()) {
      try {
        feitas.push(await salvar(db, p))
      } catch (e) {
        const m = e instanceof Error ? e.message : String(e)
        throw new Error(`anotação ${i + 1}: ${m}. Gravadas antes dela: ${JSON.stringify(feitas)}`)
      }
    }
    return { salvas: feitas }
  }))

  servidor.registerTool('remover_anotacoes', {
    title: 'Apagar anotações do mestre',
    description: 'Apaga até 50 anotações do mestre (o token e o mapa ficam). Não dá para desfazer: confirme com o mestre antes.',
    inputSchema: { anotacao_ids: z.array(uuid).min(1).max(50) },
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
  }, seguro(async ({ anotacao_ids }: { anotacao_ids: string[] }) => {
    const ids = [...new Set(anotacao_ids)]
    const r = await ler(db.from('mesa_anotacoes').delete().in('id', ids).select('id'))
    if (r.length < ids.length) throw new Error(`Só ${r.length} de ${ids.length} foram apagadas: as outras não existem ou esta conta não é o mestre da mesa.`)
    return { apagadas: r.length }
  }))
}

async function salvar(db: Banco, p: Pedido) {
  let atual: Nota | undefined
  let mesa: string | undefined
  let grade = 50
  const gradeDe = async (cena_id: string) => {
    const c = (await ler(db.from('cenas').select('mesa_id,grade_px').eq('id', cena_id)))[0]
    if (!c) throw new Error('cena não encontrada')
    mesa = c.mesa_id
    grade = Number(c.grade_px) || 50
  }
  if (p.anotacao_id) {
    atual = (await ler(db.from('mesa_anotacoes').select(COLUNAS).eq('id', p.anotacao_id)))[0]
    if (!atual) throw new Error('não encontrada, ou esta conta não é o mestre da mesa')
    if (atual.cena_id) await gradeDe(atual.cena_id)
  } else if (p.token_id) {
    const t = (await ler(db.from('tokens').select('cena_id').eq('id', p.token_id)))[0]
    if (!t) throw new Error('token não encontrado')
    await gradeDe(t.cena_id)
    atual = (await ler(db.from('mesa_anotacoes').select(COLUNAS).eq('mesa_id', mesa).eq('token_id', p.token_id)))[0]
  } else await gradeDe(p.cena_id!)

  const campos: Record<string, unknown> = {}
  if (p.titulo !== undefined) campos.titulo = p.titulo.trim()
  if (p.texto !== undefined) campos.texto = p.acrescentar && atual?.texto ? atual.texto + '\n' + p.texto : p.texto
  const pos = { x: p.col, y: p.lin, w: p.larg, h: p.alt }
  if (Object.values(pos).some((v) => v !== undefined)) {
    if (p.token_id || atual?.token_id) throw new Error('anotação de token não tem posição; ela anda com o token')
    for (const [k, v] of Object.entries(pos)) if (v !== undefined) campos[k] = arred(v * grade)
  }
  if (!Object.keys(campos).length) throw new Error('nada para mudar')
  if (atual) {
    const r = await ler(db.from('mesa_anotacoes').update(campos).eq('id', atual.id).select('id'))
    if (!r.length) throw new Error('não foi aceita: só o mestre da mesa grava')
    return { anotacao_id: atual.id, mudou: Object.keys(campos) }
  }
  const alvo = p.token_id ? { token_id: p.token_id } : { cena_id: p.cena_id, w: grade, h: grade }
  const r = await ler(db.from('mesa_anotacoes').insert({ mesa_id: mesa, ...alvo, ...campos }).select('id'))
  return { anotacao_id: r[0]?.id, criada: true }
}
