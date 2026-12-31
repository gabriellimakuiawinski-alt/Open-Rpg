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

## Etapas 2, 3 e 4 (11/12/2026): o conector grava
Arquivos em `supabase/functions/mcp/`: `util.ts` (ajudantes), `ferramentas.ts` (leitura), `escrita.ts` (etapa 2), `fichas.ts` (etapa 3). Tudo roda com o token do mestre: RLS, `limite_tamanho`, `limite_ritmo` e histórico valem igual ao site. Nenhuma ferramenta apaga cena, arquivo, ficha ou campanha.
- **Etapa 2** (`escrita.ts`): `criar_pasta`, `renomear_pasta`, `mover_arquivos`, `renomear_arquivo`, `enviar_imagem` (base64 até ~2 MB), `importar_arquivo_de_url` (https público, 20 MB, sem redirecionamento, rede interna recusada), `preparar_envio` + `confirmar_envio` (arquivo grande por PUT em URL assinada; exige que quem envia alcance o Supabase), `criar_cena`, `configurar_cena`, `ativar_cena`, `colocar_mapa`, `mover_mapa`, `tirar_mapa_da_cena`, `criar_tokens` (até 50), `atualizar_token`, `mover_tokens`, `remover_tokens`. Posição por `col`/`lin` (quadrados) ou `x`/`y` (pixels). O tabletop aberto atualiza sozinho pelo tempo real do banco. Update/delete barrado pelo RLS volta 0 linhas sem erro: as ferramentas conferem a contagem (`exigir`).
- **Etapa 3** (`fichas.ts`): `buscar_item_livro`, `criar_ficha` (dona = conta do mestre; o site completa perícias ao abrir), `atualizar_ficha` (troca um campo inteiro; trava otimista por `atualizado_em`; `inv`, `id` e `v` não), `dar_item` (soma se já existe), `tirar_item`, `dar_dinheiro` (só o mestre da campanha; saldo não fica negativo).
- **Etapa 4** (`schema_etapa33_historico_conector.sql`, com `_desfazer` e `_celular`): `historico_anota` põe " (pelo conector)" depois do nome quando o token tem `client_id` (token OAuth). Teste: `tools/tests/m/perm14.sql`. Rodada no banco em 11/12/2026.
- Não testado ao vivo ainda: login OAuth do Claude e upload ao Storage (URL assinada). Gravações no banco foram conferidas numa transação desfeita.

## Etapa 34
`criar_pasta` aceita `pasta_pai`; `listar_pastas` devolve `pai_id`; nova `ligar_mesa_a_campanha` (34 ferramentas). A função precisa de redeploy a cada mudança em `supabase/functions/mcp`.

## Anotações do mestre (31/12/2026, etapa 48)
`anotacoes.ts` (37 ferramentas no total; agora são 6 arquivos no deploy):
- `listar_anotacoes` (mesa ou cena, `busca` opcional): alvo (token com nome, ou local em quadrados `col, lin, larg, alt`), título e texto.
- `salvar_anotacoes` (até 50): cada uma com um alvo só: `token_id` (atualiza se o token já tem), `cena_id`+`col`+`lin` (local) ou `anotacao_id`. `acrescentar` põe o texto no fim. Confere o formato de todas antes de gravar a primeira.
- `remover_anotacoes`: apaga (sem desfazer).
Só o mestre da mesa: para outra conta o RLS devolve vazio e recusa gravar. Aparece na mesa aberta pelo tempo real.
