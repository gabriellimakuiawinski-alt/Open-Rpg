# Conector do Claude (MCP) — etapa 1, só leitura (11/12/2026)

Deixa o Claude ler as campanhas do mestre direto no Open RPG (e, nas próximas etapas, criar pastas, pôr tokens e mapas, cadastrar fichas).

## Como funciona
- `supabase/functions/mcp/` é uma Edge Function (`index.ts` = login e protocolo, `ferramentas.ts` = as ferramentas). Fica na nuvem do Supabase: o PC do mestre não precisa estar ligado.
- URL do conector: `https://riltokltdqpccckpqmal.supabase.co/functions/v1/mcp`.
- Login: **OAuth 2.1 do Supabase Auth**. O Claude descobre o servidor de login em `/functions/v1/mcp/.well-known/oauth-protected-resource`, manda o mestre para `autorizar.html?authorization_id=…`, o mestre aprova, e o Claude recebe um token da **conta do mestre**.
- Cada chamada usa esse token com a chave publishable: **o RLS decide tudo**, como se o mestre estivesse no site. O conector nunca vê mais do que a conta vê. **Sem chave secret/service_role** (o CI confere).
- Deploy com `verify_jwt` **desligado**: a função confere o token sozinha (`auth.getUser`) e responde 401 com `WWW-Authenticate` + `resource_metadata`; o portão do Supabase barraria a descoberta do OAuth. Para publicar: `deploy_edge_function` do MCP do Supabase (nome `mcp`, arquivos `index.ts` e `ferramentas.ts`) ou `supabase functions deploy mcp --no-verify-jwt`.
- `autorizar.html` (mesma CSP das outras páginas): mostra quem pede, o destino do retorno e Aprovar/Negar. Sem `authorization_id` lista os apps aprovados com **Tirar acesso** (revoga o token na hora).

## Ferramentas (etapa 1, todas `readOnlyHint`)
`quem_sou_eu, listar_campanhas, listar_mesas, listar_cenas, ler_cena, listar_pastas, listar_arquivos, listar_fichas, ler_ficha`. Respostas passam de 60 mil letras? São cortadas com aviso. Paredes, interiores, luzes e névoa vêm só como contagem.

## Ajustes no painel do Supabase (uma vez)
Authentication > OAuth Server: ligar **OAuth server**, **Authorization Path** = `/Open-Rpg/autorizar.html` (o site fica em `…github.io/Open-Rpg/`; **Site URL** do Auth tem de ser `https://gabriellimakuiawinski-alt.github.io/Open-Rpg`), ligar **Allow dynamic OAuth apps** (o Claude se registra sozinho). Depois, no Claude: Configurações > Conectores > Adicionar conector personalizado com a URL acima.

## Segurança
- O token do OAuth do Supabase vale como a sessão inteira do mestre (não há escopos próprios ainda): quem o tiver faz no banco o que o mestre faz. Por isso a aprovação mostra o destino e o botão **Tirar acesso** revoga na hora. Aprovar só o conector que o próprio mestre adicionou.
- Tudo que as ferramentas devolvem é dado de usuário (nome de ficha, nota): as instruções do servidor mandam tratar como dado, nunca como ordem.
- Registro dinâmico deixa qualquer app pedir aprovação; nada acontece sem o mestre aprovar em `autorizar.html`. Conferir de tempos em tempos a lista de apps.

## Próximas etapas
2. pastas, tokens e mapas (envio ao Storage + `arquivos` + `mapas_cena`) e aviso pelo canal da mesa para o tabletop reler; 3. fichas, itens e dinheiro (respeitando `ficha_dinheiro_protegido`); 4. registro "feito pelo Claude" no histórico da mesa (`mesa_historico`) para ver e desfazer.
Escrita nova: sempre pelas mesmas tabelas e funções do site (RLS, gatilhos de limite), nunca por atalho.
