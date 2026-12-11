// Etapa 3 do conector: fichas, itens e dinheiro.
// Fichas criadas por aqui pertencem à conta do mestre (user_id = mestre), como as que o mestre cria no site.
// O site completa o que faltar na ficha (perícias, poderes...) quando ela é aberta.
import { z } from 'npm:zod@^4.1.13'
import { ler, seguro, uuid } from './util.ts'

// deno-lint-ignore no-explicit-any
type Banco = any
// deno-lint-ignore no-explicit-any
type Servidor = any

const escrita = { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
const leitura = { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
const CATEGORIA: Record<string, string> = {
  arma: 'Arma', protecao: 'Proteção', municao: 'Munição', consumivel: 'Consumível', geral: 'Geral',
}
const ATRIBUTOS = [['agi', 'Agilidade'], ['for', 'Força'], ['int', 'Intelecto'], ['pre', 'Presença'], ['vig', 'Vigor']] as const
const nome_curto = z.string().trim().min(1).max(100)
const CAMPO = /^[A-Za-z0-9_]{1,30}$/

const esc = (s: string) => s.replace(/[%_,()\\]/g, ' ').trim()

async function lerFicha(db: Banco, id: string) {
  const f = (await ler(db.from('personagens').select('id,nome,campanha_id,npc,dinheiro,atualizado_em,dados').eq('id', id)))[0]
  if (!f) throw new Error('Ficha não encontrada, ou esta conta não pode ver.')
  return f
}

// Grava só se ninguém mexeu na ficha desde a leitura (trava otimista pelo atualizado_em).
async function gravarDados(db: Banco, f: { id: string; atualizado_em: string }, dados: unknown, extra: Record<string, unknown> = {}) {
  const r = await ler(
    db.from('personagens').update({ dados, ...extra }).eq('id', f.id).eq('atualizado_em', f.atualizado_em).select('id,atualizado_em'),
  )
  if (!r.length) {
    throw new Error('A ficha mudou enquanto eu mexia (ou esta conta não pode alterá-la). Leia de novo com ler_ficha e repita.')
  }
  return r[0]
}

export function registrarFichas(servidor: Servidor, db: Banco, usuarioId: string) {
  servidor.registerTool('buscar_item_livro', {
    title: 'Buscar item no livro',
    description:
      'Procura itens, armas e equipamentos nos livros cadastrados (ordem paranormal e complementos). Devolve a "ref" para usar em dar_item. ' +
      'Resumo curto; o texto completo vem em dar_item.',
    inputSchema: {
      texto: z.string().trim().min(2).max(60), sistema: z.string().max(20).optional().describe('Ex.: op, sfl'),
      grupo: z.string().max(30).optional().describe('Ex.: arma, protecao, municao'), limite: z.number().int().min(1).max(30).optional(),
    },
    annotations: leitura,
  }, seguro(async (a: { texto: string; sistema?: string; grupo?: string; limite?: number }) => {
    let q = db.from('livro_itens').select('ref,sistema,fonte,grupo,nome').ilike('nome', `%${esc(a.texto)}%`)
    if (a.sistema) q = q.eq('sistema', a.sistema)
    if (a.grupo) q = q.eq('grupo', a.grupo)
    return { itens: await ler(q.order('nome').limit(a.limite ?? 15)) }
  }))

  servidor.registerTool('criar_ficha', {
    title: 'Criar ficha',
    description:
      'Cria uma ficha numa campanha (padrão: NPC, escondida dos jogadores só se privada=true). Atributos 0 a 20, pontos de vida/esforço/sanidade em "stats". ' +
      'Perícias e poderes: o site completa ao abrir; use atualizar_ficha depois para preencher.',
    inputSchema: {
      campanha_id: uuid, nome: nome_curto, npc: z.boolean().optional().describe('Padrão: verdadeiro'), privada: z.boolean().optional(),
      info: z.record(z.string().max(30), z.string().max(100)).optional().describe('Ex.: {"Origem":"Policial","NEX":"5%"}'),
      atributos: z.object({
        agi: z.number().int().min(0).max(20).optional(), for: z.number().int().min(0).max(20).optional(),
        int: z.number().int().min(0).max(20).optional(), pre: z.number().int().min(0).max(20).optional(),
        vig: z.number().int().min(0).max(20).optional(),
      }).optional(),
      pv: z.number().int().min(0).max(9999).optional(), pe: z.number().int().min(0).max(9999).optional(),
      san: z.number().int().min(0).max(9999).optional(), notas: z.string().max(5000).optional(),
    },
    annotations: escrita,
  }, seguro(async (a: {
    campanha_id: string; nome: string; npc?: boolean; privada?: boolean; info?: Record<string, string>
    atributos?: Record<string, number>; pv?: number; pe?: number; san?: number; notas?: string
  }) => {
    const id = crypto.randomUUID()
    const info = ['Jogador', 'Origem', 'Classe', 'Trilha', 'NEX', 'Patente', 'Defesa', 'Deslocamento'].map((n) => ({ n, v: a.info?.[n] ?? '' }))
    for (const [n, v] of Object.entries(a.info ?? {})) if (!info.some((x) => x.n === n)) info.push({ n, v })
    const stat = (sid: string, n: string, c: string, v?: number) => ({ id: sid, n, cur: v ?? 0, max: v ?? 0, c })
    const dados = {
      v: 1, id, nome: a.nome, info,
      attrs: ATRIBUTOS.map(([aid, n]) => ({ id: aid, n, v: a.atributos?.[aid] ?? 1 })),
      stats: [stat('pv', 'PV', '#ee4444', a.pv), stat('pe', 'PE', '#b980ff', a.pe), stat('san', 'SAN', '#44aaff', a.san)],
      inv: { capAttr: 'for', capMult: 5, capExtra: 0, items: [] }, poderes: [], notas: a.notas ?? '',
    }
    const { error } = await db.from('personagens').insert({
      id, user_id: usuarioId, campanha_id: a.campanha_id, nome: a.nome, dados, privada: !!a.privada, npc: a.npc ?? true,
    })
    if (error) throw new Error(error.message)
    return { ficha_id: id, nome: a.nome }
  }))

  servidor.registerTool('atualizar_ficha', {
    title: 'Atualizar um campo da ficha',
    description:
      'Troca UM campo de dados da ficha (ex.: "notas", "poderes", "skills", "attrs", "stats", "info") pelo valor novo, inteiro. ' +
      'Leia a ficha antes com ler_ficha e mande de volta o campo já com a mudança (a lista inteira, não só o item novo). ' +
      'Passe o "atualizado_em" lido: se alguém mexer entre a leitura e a gravação, a mudança é recusada. ' +
      'Para itens use dar_item; para dinheiro, dar_dinheiro.',
    inputSchema: {
      ficha_id: uuid, atualizado_em: z.string().min(10).max(40), campo: z.string().regex(CAMPO),
      valor: z.unknown().describe('Novo valor do campo (JSON)'), nome: nome_curto.optional().describe('Novo nome da ficha, se mudar'),
    },
    annotations: escrita,
  }, seguro(async (a: { ficha_id: string; atualizado_em: string; campo: string; valor: unknown; nome?: string }) => {
    if (a.campo === 'id' || a.campo === 'v' || a.campo === 'inv') {
      throw new Error(a.campo === 'inv' ? 'O inventário muda por dar_item.' : 'Este campo não pode ser trocado.')
    }
    if (JSON.stringify(a.valor ?? null).length > 200000) throw new Error('Valor grande demais.')
    const f = await lerFicha(db, a.ficha_id)
    if (String(f.atualizado_em) !== a.atualizado_em) throw new Error('A ficha mudou desde a sua leitura. Leia de novo com ler_ficha.')
    const dados = { ...(f.dados ?? {}), [a.campo]: a.valor }
    if (a.nome) dados.nome = a.nome
    const r = await gravarDados(db, f, dados, a.nome ? { nome: a.nome } : {})
    return { ficha_id: f.id, mudou: a.campo, atualizado_em: r.atualizado_em }
  }))

  servidor.registerTool('dar_item', {
    title: 'Dar item a uma ficha',
    description:
      'Põe um item no inventário da ficha. Use "livro_ref" (de buscar_item_livro) para trazer o item completo do livro, ' +
      'ou "nome" para um item livre. Se já houver item igual (mesmo nome) soma a quantidade. Avise o mestre: o jogador vê na hora.',
    inputSchema: {
      ficha_id: uuid, livro_ref: z.string().max(120).optional(), nome: nome_curto.optional(),
      qtd: z.number().int().min(1).max(999).optional(), desc: z.string().max(2000).optional(),
      cat: z.enum(['Arma', 'Proteção', 'Munição', 'Consumível', 'Geral']).optional(), eq: z.boolean().optional(),
      peso: z.number().min(0).max(1000).optional(),
    },
    annotations: escrita,
  }, seguro(async (a: { ficha_id: string; livro_ref?: string; nome?: string; qtd?: number; desc?: string; cat?: string; eq?: boolean; peso?: number }) => {
    if (!a.livro_ref && !a.nome) throw new Error('Diga o item: livro_ref ou nome.')
    let base: Record<string, unknown> = {}
    let nome = a.nome ?? ''
    if (a.livro_ref) {
      const l = (await ler(db.from('livro_itens').select('ref,nome,dados').eq('ref', a.livro_ref)))[0]
      if (!l) throw new Error('Item do livro não encontrado. Use buscar_item_livro.')
      base = JSON.parse(JSON.stringify(l.dados ?? {}))
      nome = a.nome ?? l.nome
    }
    const f = await lerFicha(db, a.ficha_id)
    const dados = { ...(f.dados ?? {}) }
    const inv = { capAttr: 'for', capMult: 5, capExtra: 0, items: [], ...(dados.inv ?? {}) }
    const items = Array.isArray(inv.items) ? [...inv.items] : []
    if (items.length >= 300) throw new Error('Inventário cheio (300 itens).')
    const qtd = a.qtd ?? 1
    const existente = items.findIndex((i: { n?: string; livro_ref?: string }) => i.n === nome && (!a.livro_ref || i.livro_ref === a.livro_ref || !i.livro_ref))
    if (existente >= 0) {
      items[existente] = { ...items[existente], qtd: Math.min(9999, (Number(items[existente].qtd) || 1) + qtd) }
    } else {
      const tipo = String((base as { tipo?: string }).tipo ?? 'geral')
      items.push({
        ...base, n: nome, id: crypto.randomUUID(), cat: a.cat ?? CATEGORIA[tipo] ?? 'Geral', qtd, eq: a.eq ?? false,
        desc: a.desc ?? (base as { desc?: string }).desc ?? '', ...(a.peso !== undefined ? { peso: a.peso } : {}),
        ...(a.livro_ref ? { livro_ref: a.livro_ref } : {}),
      })
    }
    dados.inv = { ...inv, items }
    await gravarDados(db, f, dados)
    return { ficha_id: f.id, item: nome, qtd, somou_ao_existente: existente >= 0 }
  }))

  servidor.registerTool('tirar_item', {
    title: 'Tirar item da ficha',
    description: 'Tira (ou diminui a quantidade de) um item do inventário da ficha, pelo id do item (vem de ler_ficha). Confirme com o mestre antes.',
    inputSchema: { ficha_id: uuid, item_id: z.string().min(8).max(60), qtd: z.number().int().min(1).max(9999).optional().describe('Sem isso, tira o item todo') },
    annotations: { ...escrita, destructiveHint: true },
  }, seguro(async (a: { ficha_id: string; item_id: string; qtd?: number }) => {
    const f = await lerFicha(db, a.ficha_id)
    const dados = { ...(f.dados ?? {}) }
    const items: { id?: string; n?: string; qtd?: number }[] = Array.isArray(dados.inv?.items) ? [...dados.inv.items] : []
    const i = items.findIndex((x) => x.id === a.item_id)
    if (i < 0) throw new Error('Item não encontrado na ficha.')
    const tinha = Number(items[i].qtd) || 1
    if (a.qtd && a.qtd < tinha) items[i] = { ...items[i], qtd: tinha - a.qtd }
    else items.splice(i, 1)
    dados.inv = { ...dados.inv, items }
    await gravarDados(db, f, dados)
    return { ficha_id: f.id, item: a.item_id, restante: a.qtd && a.qtd < tinha ? tinha - a.qtd : 0 }
  }))

  servidor.registerTool('dar_dinheiro', {
    title: 'Dar ou tirar dinheiro da ficha',
    description: 'Soma "delta" ao dinheiro da ficha (negativo tira; o saldo não fica abaixo de zero). Só o mestre da campanha pode mexer no dinheiro.',
    inputSchema: { ficha_id: uuid, delta: z.number().int().min(-1_000_000).max(1_000_000) },
    annotations: escrita,
  }, seguro(async ({ ficha_id, delta }: { ficha_id: string; delta: number }) => {
    const f = await lerFicha(db, ficha_id)
    const saldo = Number(f.dinheiro) || 0
    if (saldo + delta < 0) throw new Error(`Saldo insuficiente: a ficha tem ${saldo}.`)
    const r = await ler(
      db.from('personagens').update({ dinheiro: saldo + delta }).eq('id', ficha_id).eq('atualizado_em', f.atualizado_em).select('id,dinheiro'),
    )
    if (!r.length) throw new Error('Não deu: a ficha mudou agora há pouco, ou só o mestre da campanha mexe no dinheiro. Tente de novo.')
    return { ficha_id, antes: saldo, depois: r[0].dinheiro }
  }))
}
