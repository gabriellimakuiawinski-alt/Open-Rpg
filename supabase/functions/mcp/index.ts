// Conector (MCP) do Open RPG. Roda como Edge Function do Supabase; o Claude fala com ele pela internet.
// Login: OAuth 2.1 do próprio Supabase Auth (o mestre aprova na página autorizar.html do site).
// Cada pedido usa o token de quem aprovou, então o RLS vale como se o mestre estivesse usando o site.
// Nenhuma chave secreta aqui, só a publishable. Deploy com verify_jwt desligado: esta função confere o token sozinha
// (o portão do Supabase barraria o pedido de descoberta do OAuth, que não leva token).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2.118.0'
import { McpServer } from 'npm:@modelcontextprotocol/sdk@1.25.3/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from 'npm:@modelcontextprotocol/sdk@1.25.3/server/webStandardStreamableHttp.js'
import { INSTRUCOES, registrarFerramentas } from './ferramentas.ts'
import { registrarEscrita } from './escrita.ts'
import { registrarFichas } from './fichas.ts'
import { registrarAnotacoes } from './anotacoes.ts'

const BASE = Deno.env.get('SUPABASE_URL') ?? 'https://riltokltdqpccckpqmal.supabase.co'
// Chave publishable: a mesma pública do site (comum.js). Quem protege os dados é o RLS.
const CHAVE = Deno.env.get('SUPABASE_ANON_KEY') ?? 'sb_publishable_j_yGg0oW5UdCar9Wkfg-zw_Baf8JMwL'
const RECURSO = `${BASE}/functions/v1/mcp`
const META = `${RECURSO}/.well-known/oauth-protected-resource`

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, content-type, accept, mcp-protocol-version, mcp-session-id, last-event-id',
  'Access-Control-Expose-Headers': 'WWW-Authenticate, mcp-session-id',
}

function json(corpo: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json', ...CORS, ...extra } })
}

function naoAutorizado(motivo: string) {
  return json({ error: 'unauthorized', error_description: motivo }, 401, {
    'WWW-Authenticate': `Bearer resource_metadata="${META}"`,
  })
}

Deno.serve(async (req: Request) => {
  const caminho = new URL(req.url).pathname

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

  // Descoberta do OAuth (RFC 9728): diz ao Claude onde fica o servidor de login.
  if (caminho.endsWith('/.well-known/oauth-protected-resource')) {
    return json({
      resource: RECURSO,
      authorization_servers: [`${BASE}/auth/v1`],
      bearer_methods_supported: ['header'],
      resource_name: 'Open RPG',
    })
  }

  const auth = req.headers.get('authorization') ?? ''
  const token = /^Bearer\s+(\S+)$/i.exec(auth)?.[1]
  if (!token) return naoAutorizado('Falta entrar com a conta do Open RPG.')

  const db = createClient(BASE, CHAVE, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await db.auth.getUser(token)
  if (error || !data?.user) return naoAutorizado('Login inválido ou vencido.')

  // Um servidor novo por pedido: Edge Functions não guardam estado entre chamadas.
  const servidor = new McpServer({ name: 'open-rpg', version: '0.1.0' }, { instructions: INSTRUCOES })
  registrarFerramentas(servidor, db, data.user.id)
  registrarEscrita(servidor, db, data.user.id)
  registrarFichas(servidor, db, data.user.id)
  registrarAnotacoes(servidor, db)
  const transporte = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await servidor.connect(transporte)
  const resposta = await transporte.handleRequest(req)
  const cab = new Headers(resposta.headers)
  for (const [k, v] of Object.entries(CORS)) cab.set(k, v)
  return new Response(resposta.body, { status: resposta.status, headers: cab })
})
