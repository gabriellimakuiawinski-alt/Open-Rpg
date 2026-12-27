# Open RPG — guia para o Claude

Mesa virtual de RPG própria (inspirada no Owlbear Rodeo) com contas na nuvem. O dono é o **mestre** do grupo, fala **pt-BR**, usa **celular**: respostas curtas, sem jargão.
Site: https://gabriellimakuiawinski-alt.github.io/Open-Rpg/ (GitHub Pages, branch `main`). Supabase: projeto "Open Rpg" (`riltokltdqpccckpqmal`).

## Leia só o que precisar (um arquivo por assunto)
| Vou mexer em… | Leia |
|---|---|
| estrutura, cache, como gerar `mesa.html` | docs/arquitetura.md |
| tabelas, permissões, SQL | docs/banco.md |
| tabletop (mapa, tokens, fog, música, dados, caderno) | docs/mesa.md |
| tela inicial, ficha, sistemas e loja | docs/inicio-ficha.md |
| sons e trilha | docs/som.md |
| testes (inclusive varredura visual `vis.py`) | docs/testes.md |
| dados do livro (habilidades, rituais) | tools/livro/ + docs/banco.md |
| mapa da cidade (grupo no mapa, interiores, névoa) | docs/cidade.md |
| sistema Search For Light (SFL 2) | docs/inicio-ficha.md (seção SFL) + docs/sfl/ |
| sistema Cai pra Treta! | docs/treta.md |
| conector do Claude (MCP, `supabase/functions/mcp`, `autorizar.html`) | docs/conector.md |
| o que falta / ideias | docs/pendencias.md |

## Regras que não mudam
- **Nenhum script de fora**: o Supabase JS fica em `libs/` e toda página tem CSP. Host externo novo = adicionar na CSP de todas as páginas e no `build.py` (docs/arquitetura.md).
- Testes rodam sozinhos no GitHub Actions em todo PR (`tools/tests/ci.sh`); só mesclar com o check verde. Teste novo entra num grupo do `.github/workflows/testes.yml`.
- Tabela nova com dados de usuário: gatilhos `limite_tamanho` e `limite_ritmo` (etapa 22, docs/banco.md).
- **Nunca** chave `secret`/`service_role` nem senha de banco no código. Só a chave *publishable* (em `comum.js`). Quem protege os dados é o RLS.
- **`mesa.html` é GERADO** por `python3 tools/build/build.py` (a partir de `tools/build/original/` + `nuvem.js` + as partes de `tools/build/partes/`). Não edite o `mesa.html` à mão. Recurso novo no tabletop: módulo `mesa-*.js` com os ganchos do `NUCLEO` (`mesa-nucleo.js`, docs/mesa.md); `rep()` novo só sem gancho, na parte do assunto. Versões dos módulos: lista `MODULOS` do `build.py`.
- Mudou CSS/JS? Suba o `?v=N` nas tags (no `index.html`, `ficha.html` e nas injeções do `build.py`), senão o celular fica com cache antigo.
- Arquivos que o usuário enviar são originais: trabalhe numa cópia.
- SQL novo: arquivo `schema_etapaN*.sql` **re-executável** (`if not exists`, `create or replace`, `drop policy if exists`). O MCP do Supabase costuma dar "cancelled": o usuário roda o SQL manualmente no SQL Editor. Diga a ordem exata.
- Não contorne o proxy do ambiente.

## Publicar (o usuário quer que o Claude faça sozinho)
```
git fetch origin main; git checkout main; git reset --hard FETCH_HEAD
git checkout -b <branch>; (alterar/copiar arquivos); git add -A; git commit
git push -u origin <branch>
gh api -X POST repos/gabriellimakuiawinski-alt/Open-Rpg/pulls -f title=… -f head=<branch> -f base=main -f body=…
sleep 3; gh api -X PUT repos/…/pulls/N/merge -f merge_method=squash   # 405 "Base branch was modified": esperar e repetir
git checkout main; git fetch origin main; git reset --hard FETCH_HEAD; git branch -D <branch>
```
Não dá para conferir o deploy do Pages daqui; avise o usuário para abrir em aba anônima.
Antes de publicar: `python3 tools/build/build.py` e rode os testes (docs/testes.md).

## Estado atual
Ver docs/pendencias.md (seção do fim tem o resumo mais novo). **Todos os SQLs até a etapa 29 estão rodados (04/12/2026). Etapa 30 (névoa no servidor) rodada pelo MCP em 04/12/2026 (conferido).** **Etapas 31 (ações do SFL) e 32 (PIN do SFL) rodadas pelo MCP em 08/12/2026.** **Etapa 35 (perfil: foto e apelido, 11/12/2026)**: ver docs/banco.md. O PIN do SFL nunca vai para o repositório (só o hash no banco; testes usam PIN falso). O histórico completo e as decisões ficam no doc "claude/Contexto" do Projeto do claude.ai (fora do repositório). **Etapa 21 (03/12/2026): todo canal de tempo real é privado** (`config:{private:true}`); canal novo precisa de regra nas políticas `openrpg_canal_ler`/`openrpg_canal_enviar` (docs/banco.md). Nunca pôr HTML recebido pelo canal direto no `innerHTML` (docs/mesa.md, rolagens). Etapa nova de SQL vem com `_desfazer.sql`. Todos os SQLs até a etapa 17 estão rodados (04/11/2026). Etapa 18 (mapa da cidade) rodada em 18/11/2026. Etapa 19 (cenários da cidade) rodada (conferido em 30/11/2026). Etapas 23 (Central do mestre) e 24 (histórico da mesa) rodadas pelo usuário em 03/12/2026 (conferido). Etapa 22 (limites) rodada pelo usuário em 03/12/2026 (conferido: 29 gatilhos). Etapa 21 (canais privados) rodada pelo usuário em 03/12/2026 (o `apply_migration` do MCP pediu confirmação e cancelou; mande o `_celular.sql`). Etapa 20 (otimização de RLS, grants, índices) rodada pelo MCP em 30/11/2026: função nova no `public` nasce executável por `anon`; rode a etapa 20 de novo ou revogue à mão. SQL grande não cola no editor do celular: rode pelo MCP do Supabase (escrita funcionou; a extensão `http` está instalada e dá para baixar o arquivo do GitHub conferindo o md5).
