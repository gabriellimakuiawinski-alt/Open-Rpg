// Função "voz" (etapa D das chamadas, 11/12/2026): ponte entre o site e o SFU da Cloudflare (Realtime).
// O site nunca vê a chave da Cloudflare. Cada pedido vem com o login da conta (o RLS e as funções
// voz_* do banco decidem quem pode o quê). Operações:
//   nova {canal}                         cria a sessão na Cloudflare e registra no banco
//   enviar {sessao, sdp, faixas:[{mid,nome}]}   publica faixas do aparelho (oferta -> resposta)
//   puxar {sessao, faixas:[{sessao,nome}]}      recebe faixas de outras pessoas do mesmo canal
//   renegociar {sessao, sdp}             resposta do aparelho a uma oferta da Cloudflare
//   fechar {sessao, mids:[], sdp?}       fecha faixas (sdp = nova oferta do aparelho)
//   ping {sessao, aud, vid, tela}        marca a sessão viva e soma o uso do mês
//   sair {sessao}
// Segredos: CF_SFU_APP_ID e CF_SFU_TOKEN (Supabase > Edge Functions > Secrets).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2.118.0'

const BASE = Deno.env.get('SUPABASE_URL') ?? 'https://riltokltdqpccckpqmal.supabase.co'
const CHAVE = Deno.env.get('SUPABASE_ANON_KEY') ?? 'sb_publishable_j_yGg0oW5UdCar9Wkfg-zw_Baf8JMwL'
const APP = Deno.env.get('CF_SFU_APP_ID') ?? ''
const TOKEN = Deno.env.get('CF_SFU_TOKEN') ?? ''
const CF = `https://rtc.live.cloudflare.com/v1/apps/${APP}`

const ORIGENS = ['https://gabriellimakuiawinski-alt.github.io']
function cors(req: Request): Record<string, string> {
  const o = req.headers.get('origin') ?? ''
  const ok = ORIGENS.includes(o) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)
  return {
    'Access-Control-Allow-Origin': ok ? o : ORIGENS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
    'Vary': 'Origin',
  }
}

const SESSAO = /^[A-Za-z0-9_-]{8,100}$/
const NOME = /^[A-Za-z0-9_-]{1,80}$/
const MID = /^[A-Za-z0-9_-]{1,16}$/
const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }]

async function cf(metodo: string, caminho: string, corpo?: unknown) {
  const r = await fetch(CF + caminho, {
    method: metodo,
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  })
  const t = await r.text()
  let j: Record<string, unknown> = {}
  try { j = JSON.parse(t) } catch { j = { errorDescription: t.slice(0, 200) } }
  if (!r.ok || j.errorCode) throw new Erro(502, 'O servidor de voz recusou: ' + String(j.errorDescription ?? j.errorCode ?? r.status))
  return j
}

class Erro extends Error { constructor(public status: number, msg: string) { super(msg) } }
const sdpOk = (s: unknown) => typeof s === 'string' && s.length > 10 && s.length < 200000

Deno.serve(async (req: Request) => {
  const CORS = cors(req)
  const json = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: { 'Content-Type': 'application/json', ...CORS } })
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json({ erro: 'Use POST.' }, 405)
  if (!APP || !TOKEN) return json({ erro: 'A chamada ainda não foi configurada (faltam as chaves da Cloudflare no Supabase).' }, 503)

  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '')?.[1]
  if (!token) return json({ erro: 'Entre na sua conta.' }, 401)
  const db = createClient(BASE, CHAVE, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data: u, error: ue } = await db.auth.getUser(token)
  if (ue || !u?.user) return json({ erro: 'Login inválido ou vencido.' }, 401)

  let b: Record<string, any>
  try { b = await req.json() } catch { return json({ erro: 'Pedido inválido.' }, 400) }
  const rpc = async (fn: string, args: Record<string, unknown>) => {
    const { data, error } = await db.rpc(fn, args)
    if (error) throw new Erro(error.code === '42501' ? 403 : 400, error.message)
    return data
  }
  const dono = async (s: unknown) => {
    if (typeof s !== 'string' || !SESSAO.test(s)) throw new Erro(400, 'Sessão inválida.')
    if (!(await rpc('voz_dono', { p_sessao: s }))) throw new Erro(403, 'Esta sessão não é sua (ou o canal foi fechado).')
    return s
  }

  try {
    switch (b.op) {
      case 'nova': {
        if (typeof b.canal !== 'string' || !/^[0-9a-f-]{36}$/i.test(b.canal)) throw new Erro(400, 'Canal inválido.')
        const uso = await rpc('voz_uso_mes', {})
        if (Number(uso?.gb) >= Number(uso?.limite ?? 800)) throw new Erro(429, 'O limite grátis de chamadas deste mês acabou. Volta no dia 1.')
        if (!(await rpc('voz_pode', { p_canal: b.canal }))) throw new Erro(403, 'Você não pode entrar neste canal.')
        const s = await cf('POST', '/sessions/new')
        const sessao = String(s.sessionId ?? '')
        if (!SESSAO.test(sessao)) throw new Erro(502, 'O servidor de voz não criou a sessão.')
        await rpc('voz_registrar', { p_canal: b.canal, p_sessao: sessao })
        return json({ sessao, ice: ICE, uso })
      }
      case 'enviar': {
        const s = await dono(b.sessao)
        if (!sdpOk(b.sdp)) throw new Erro(400, 'Oferta inválida.')
        const fx = Array.isArray(b.faixas) ? b.faixas.slice(0, 6) : []
        if (!fx.length || fx.some((f: any) => !MID.test(String(f?.mid)) || !NOME.test(String(f?.nome)) || !String(f.nome).startsWith(u.user.id.slice(0, 8))))
          throw new Erro(400, 'Faixas inválidas.')
        const r = await cf('POST', `/sessions/${s}/tracks/new`, {
          sessionDescription: { type: 'offer', sdp: b.sdp },
          tracks: fx.map((f: any) => ({ location: 'local', mid: String(f.mid), trackName: String(f.nome) })),
        })
        return json(r)
      }
      case 'puxar': {
        const s = await dono(b.sessao)
        const fx = Array.isArray(b.faixas) ? b.faixas.slice(0, 24) : []
        if (!fx.length) throw new Erro(400, 'Nenhuma faixa.')
        for (const f of fx) {
          if (!SESSAO.test(String(f?.sessao)) || !NOME.test(String(f?.nome))) throw new Erro(400, 'Faixa inválida.')
          if (!(await rpc('voz_pode_puxar', { p_minha: s, p_remota: String(f.sessao) }))) throw new Erro(403, 'Essa pessoa não está no seu canal.')
        }
        const r = await cf('POST', `/sessions/${s}/tracks/new`, {
          tracks: fx.map((f: any) => ({ location: 'remote', sessionId: String(f.sessao), trackName: String(f.nome) })),
        })
        return json(r)
      }
      case 'renegociar': {
        const s = await dono(b.sessao)
        if (!sdpOk(b.sdp)) throw new Erro(400, 'Resposta inválida.')
        return json(await cf('PUT', `/sessions/${s}/renegotiate`, { sessionDescription: { type: 'answer', sdp: b.sdp } }))
      }
      case 'fechar': {
        const s = await dono(b.sessao)
        const mids = Array.isArray(b.mids) ? b.mids.slice(0, 30).map(String).filter((m: string) => MID.test(m)) : []
        if (!mids.length) throw new Erro(400, 'Nada para fechar.')
        const corpo: Record<string, unknown> = { tracks: mids.map((mid: string) => ({ mid })), force: !sdpOk(b.sdp) }
        if (sdpOk(b.sdp)) corpo.sessionDescription = { type: 'offer', sdp: b.sdp }
        return json(await cf('PUT', `/sessions/${s}/tracks/close`, corpo))
      }
      case 'ping': {
        const s = await dono(b.sessao)
        return json(await rpc('voz_ping', { p_sessao: s, p_aud: Number(b.aud) | 0, p_vid: Number(b.vid) | 0, p_tela: Number(b.tela) | 0 }))
      }
      case 'sair': {
        if (typeof b.sessao === 'string' && SESSAO.test(b.sessao)) await rpc('voz_sair', { p_sessao: b.sessao })
        return json({ ok: true })
      }
      default: return json({ erro: 'Operação desconhecida.' }, 400)
    }
  } catch (e) {
    const st = e instanceof Erro ? e.status : 500
    return json({ erro: e instanceof Error ? e.message : 'Erro.' }, st)
  }
})
