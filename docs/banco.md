# Banco (Supabase)

Projeto "Open Rpg" (`riltokltdqpccckpqmal`). Postgres + RLS + Realtime + Storage. **Quem protege é o RLS**; o cliente usa só a chave publishable.

## Ordem dos SQL (rodar no SQL Editor; todos re-executáveis)
1. `schema.sql` 2. `schema_etapa2.sql` 3. `schema_etapa2b.sql` 4. `schema_etapa3.sql` 5. `schema_etapa3b_musica.sql` 6. `schema_etapa4.sql` 7. `schema_etapa5.sql` 8. `schema_etapa6_livro.sql` 9. `schema_etapa6b_rituais.sql` 10. `schema_etapa6c_origens.sql` 11. `schema_etapa6d_itens.sql` 12. `schema_etapa7_quadro.sql`
Todas as etapas até a 20 já estão rodadas no projeto (conferido em 30/11/2026). A lista completa e a ordem estão em `tools/tests/t/mkdb.sh`.

## Tabelas
`profiles, campanhas, campanha_membros, mesas (campanha_id opcional, musica_id), membros, cenas, mapas_cena, tokens, personagens, pastas, arquivos, playlists, notas (do mestre), notas_jogador (PK mesa_id+user_id, só o dono lê/escreve)`.
- `cenas`: escuro, escuridao, nevoa, paredes, versao. `tokens`: personagem_id, `dados` jsonb (hp, pv, mn, mm, sn, sm, lo, lz…).
- `personagens.dados` jsonb: info, attrs, stats `[{id,n,cur,max,c}]`, skills, inv, poderes, docs, notas.
- `arquivos`: tipo (aud/mapa/chr/prop/mnt), efeito, atalho, path `<mesa>/<id>-nome`. Storage privado `mesa-arquivos`, acesso por URL assinada.

## Etapa 5 (sistema, dinheiro, lojas, homebrew, luz)
- `campanhas.sistema` ('op' | 'modular', padrão 'op') e `campanhas.config` jsonb (`moeda`, `determinacao`, `catalogoLivre`).
- `personagens.dinheiro`: só o mestre da campanha muda (trigger `ficha_dinheiro_protegido`); ficha nova nasce com 0. A RPC `comprar(p_item,p_ficha,p_qtd)` é a única outra via (liga `openrpg.compra`).
- `lojas` (aberta = jogadores veem), `loja_itens` (item jsonb como vai para o inventário, preço, estoque null = ∞), `loja_compras` (histórico; só `comprar()` grava).
- `catalogo` (homebrews/itens da campanha): jogador cria pendente; só o mestre aprova.
- Luz: `luz_da_ficha(dados)` → melhor `{c,l}` em metros dos itens com `luz:{t:'c'|'l',m}`. Trigger `token_luz_auto` (tokens ligados a ficha em campanha 'op') força `lz = m / grade_m` e apaga se não houver fonte. `ficha_luz_tokens` recalcula ao mudar o inventário.

## Etapa 6 (habilidades do livro)
- `livro_habilidades` (ref PK, sistema, fonte, classe, grupo `classe|poder|trilha`, trilha, nex, ordem, nome, `dados` jsonb já no formato de poder da ficha: tipo, desc, pe, ef[]). **Global e só leitura** para `authenticated` (sem policy de escrita; quem altera é o dono rodando SQL). Rituais e outros livros entram na mesma tabela (coluna `fonte`).
- O SQL é GERADO por `python3 tools/livro/gerar_op_basico.py` (edite os dados lá, não o `.sql`). Textos são resumos da mecânica (livro v1.2), não cópia.
- Rituais (`schema_etapa6b_rituais.sql`, gerado por `tools/livro/gerar_op_rituais.py`): 82 linhas `grupo='ritual'`, `classe` null, colunas `circulo` (1–4) e `elemento` (null = Amaldiçoar Arma, escolhe ao aprender); `dados` = `{tipo:'ritual', circ, el, pe (custo do círculo 1/3/6/10), desc (parâmetros + efeito + formas discente/verdadeira), ef:[]}`. Sem efeito automático.
- Origens e poderes paranormais (`schema_etapa6c_origens.sql`, gerado por `tools/livro/gerar_op_origens.py`): 26 linhas `grupo='origem'` (dados: `pericias[]`, `origem`, `desc`, `ef`) e 22 `grupo='paranormal'` (coluna `elemento`; dados: `pre`, `desc`, `ef`). `classe` null. Rode depois do 6b (o 6c só troca o check de `grupo`).
- Itens e armas (`schema_etapa6d_itens.sql`, gerado por `tools/livro/gerar_op_itens.py`): tabela nova `livro_itens` (global, só leitura, mesmo RLS). 110 linhas: 35 armas, 6 munições, 3 proteções, 3 acessórios, 5 explosivos, 19 operacionais, 16 paranormais, 23 modificações. `dados` já no formato do item da ficha (`tipo, catg, esp, arma{dano,crit,alc,td,per}, def, sub, ef, luz, desc`); `mc` = classe para modificações (corpo/disparo/fogo/municao/protecao/acessorio); modificações têm `aplica[]` e `mod{catg,esp,def}`. Sem dependência dos outros SQLs.

## Etapa 7 (quadro de investigação)
- `quadro_itens` (campanha_id, autor, tipo nota|documento|foto, titulo, texto, imagem = data URL reduzida ≤ 900 mil caracteres, cor, x, y, rot, `so_mestre`) e `quadro_ligacoes` (de, para = fios). RLS: membro da campanha vê e cria; só o autor ou mestre/admin edita/apaga; `so_mestre` esconde do jogador. Trigger trava `autor`/`campanha_id`. Realtime ligado. Página `quadro.html?camp=ID` (botão "Quadro de investigação" na tela da campanha). Teste t21.
- Efeito automático (`ef`) só onde a regra é exata: Reflexos Defensivos, Casca Grossa (PV × nível), Iniciativa Aprimorada, Gatuno. O resto fica na descrição.

## Funções-chave (security definer)
Permissão: `eh_membro, eh_mestre, pode_gerir, c_membro, c_mestre, c_gerir, c_usuario, usuario_na_mesa, cena_visivel, arquivo_em_uso, musica_em_uso`.
RPCs usadas pelo site: `entrar_na_campanha, entrar_na_mesa, marcar_acesso_mesa, ativar_cena, mover_token`.
Sincronia ficha↔token: `token_para_ficha, ficha_para_tokens, stats_aplica, barras_da_ficha` + triggers (cuidado com laço: usa `pg_trigger_depth`).

## Realtime
- **Todo canal do site é privado** (`config:{private:true}`) desde a etapa 21. Canal novo precisa de regra em `openrpg_canal_ler` (e em `openrpg_canal_enviar` se mandar broadcast/presence), senão ninguém entra.
- `postgres_changes` nas tabelas da mesa.
- Broadcast no canal `mesa:<id>`: eventos `musica` (mestre→jogadores) e `dado` (rolagens; a secreta não é enviada). A rolagem viaja como pedaços de texto `p:[[texto,negrito]]` (ver docs/mesa.md), nunca como HTML.

## Regras de ouro
- Toda tabela nova: `enable row level security` + policies; testar no `tools/tests/m/`.
- Nunca confiar em checagem só no cliente.

- Etapa 8 (`schema_etapa8_pedidos.sql`, independente; precisa só de etapa 3 e personagens): tabela `pedidos` (campanha_id, personagem_id, autor, tipo `modificacao`, titulo, detalhe, dados jsonb, estado `pendente|aprovado|recusado|aplicado`, resposta). Jogador (dono da ficha) cria pendente; mestre/admin (`c_gerir`) decide pendente→aprovado/recusado; o autor só marca aprovado→aplicado (trigger `pedidos_travas`). Select: autor ou gerir. Realtime ligado.

- Etapa 9 (`schema_etapa9_inimigos.sql`, independente): tabela `inimigos` (dono, nome, elemento, vd, dados jsonb). Só o dono vê e mexe (RLS). Inimigos prontos do livro: tabela global `livro_inimigos` (etapa 9b, à parte).
- Etapa 9b (`schema_etapa9b_bestiario.sql`, rodar depois da 9): tabela global `livro_inimigos` (49 criaturas do capítulo Ameaças, só leitura). Gerada por `tools/livro/gerar_op_inimigos.py <livro.pdf>` (leitor em `extrair_op_inimigos.py`, usa pdfplumber: lê posição e fonte de cada palavra). O PDF não fica no repositório. Só guarda o bônus fixo dos testes ("3O+15" vira 15). O Anfitrião tem VD 413 no livro (número estranho de propósito).
- Etapa 9c (`schema_etapa9c_ameacas.sql`, depois da 9b): 18 "Ameaças da Realidade" (criminosos, cultistas, policiais, animais; livro p.284-289) em `livro_inimigos` (ids 50 a 67, elemento Outro). Gerada por `tools/livro/gerar_op_ameacas.py <texto-do-livro.md>` a partir do texto guardado no projeto privado.
- Etapa 9d (`schema_etapa9d_enigmas.sql`, depois da 9c): "Enigma de Medo" como habilidade passiva em 17 criaturas, 4 habilidades que faltavam na Degolificada, correção de 5 ataques (Perturbado de Energia, Sukkalgir, Enraizado, Escutado, Succ) e remoção de habilidades que eram só cópias de ataque (títulos "Agredir (...)" do Anfitrião e do Ciborgue). Gerada por `tools/livro/gerar_op_enigmas.py` (textos em redação própria). Conferência feita comparando o bestiário com o texto do livro (cabeçalhos de ação, ataques TESTE/DANO e perícias).
- Etapa 12 (`schema_etapa12_itens_fx.sql`, depois da 10): campo `fx` em `livro_itens` (lista de pares [rótulo, valor], ex. ["Dano","8d6 perfuração"]) para explosivos, proteções, munição, acessórios, operacionais, paranormais e modificações (75 itens). Armas, maldições e amaldiçoados não precisam: as etiquetas vêm de `arma`, `elemento` e `desc`. Gerada por `tools/livro/gerar_op_itens_fx.py`.
- Etapa 10 (`schema_etapa10_amaldicoados.sql`, depois da 6d): amplia o check de `livro_itens.grupo` com `maldicao` (35 maldições de arma, proteção e acessório, tipo modificacao com flag `maldicao`) e `amaldicoado` (28 itens especiais, livro p.144-151). Gerada por `tools/livro/gerar_op_amaldicoados.py`.
- Etapa 11 (`schema_etapa11_regras.sql`, independente): tabela global `livro_regras` (grupo condicao, perigo ou regra; texto resumido, pagina). 36 condições, perigos (ambiente, armadilhas, doenças, venenos) e regras de cálculo. Gerada por `tools/livro/gerar_op_regras.py`.

- Etapa 13 (`schema_etapa13_sah_itens.sql`, depois da 12; versão de uma linha `_celular.sql`): complemento **Sobrevivendo ao Horror (SaH)**. Amplia o check de `livro_itens.grupo` com `medicamento`, cria índice por `fonte` e insere 91 itens com `fonte='sah'` e `dados.comp='sah'` (+ `dados.pag` = página do livro). Gerada por `tools/livro/gerar_sah_itens.py`. A escolha de complementos de cada campanha fica em `campanhas.config.complementos` (lista de ids, ex. `['sah']`), sem SQL.

- Etapa 15 (`schema_etapa15_sah_livro.sql`, depois da 13; versão de uma linha `_celular.sql`): resto do **Sobrevivendo ao Horror**. Em `livro_habilidades` (fonte `sah`, `dados.comp='sah'`, `dados.pag`): 20 origens, 38 poderes gerais (`classe='geral'`, valem para todas as classes; inclui os 4 do livro básico que viram gerais), 31 poderes de classe, 9 trilhas, classe `sobrevivente` (5 habilidades de classe e 3 trilhas com `nex` = estágio), 8 poderes paranormais e 16 rituais. Em `livro_inimigos` (nova coluna `fonte`, ids 101+): 12 criaturas, o Terminal e 17 Ameaças da Realidade. Em `livro_regras` (grupos novos `jogo` e `opcional`): 47 regras. Gerada por `tools/livro/gerar_sah_livro.py` (dados em `sah_habilidades.py`, `sah_ameacas.py`, `sah_regras.py`). Campos novos em poderes: `treina` (perícia que o poder treina; se já treinada vira +2) e `ef.min` (efeito só a partir do nível/estágio). Regras opcionais em uso ficam em `campanhas.config.regrasSah`.

- Etapa 14 (`schema_etapa14_sfl.sql`, depois da 5; versão de uma linha `_celular.sql`): libera `'sfl'` (Search For Light) no check `campanhas_sistema_ok`. Só isso: os dados do SFL (classes, trilhas, origens, poderes, armas) ficam no repositório (`sfl-dados.js`), porque são regras próprias do mestre, não de livro.

- `cenas.interiores` (etapa 16): lista jsonb de interiores da cena (ver docs/mesa.md). `arquivo_em_uso` também libera arquivos usados em interiores de cena visível.

- `cenas.luzes` (etapa 17): luzes fixas da cena (jsonb array; ver docs/mesa.md).

- Etapa 18 (`schema_etapa18_cidade.sql`, depende só da etapa 3): mapa da cidade (`cidade.html`). Três tabelas por campanha (PK `campanha_id`): `cidade_mapa` (mapa completo com segredos; só `c_gerir`), `cidade_jogador` (versão pública + `nevoa` = PNG do que já foi explorado; membros leem, `c_gerir` grava) e `cidade_grupo` (`px,py,nome,trilha`; membros leem, `c_gerir` grava). Realtime em `cidade_jogador` e `cidade_grupo`.
- Etapa 19 (`schema_etapa19_cidade_cenarios.sql`, depois da 18): `cidade_cenarios` (id, campanha_id, nome, dados jsonb, criado_em). Só `c_gerir`.

- Etapa 20 (`schema_etapa20_otimizacao.sql`, 30/11/2026, depois da 19; **já rodada pelo MCP**): varredura de segurança e desempenho, sem mudar regras. Políticas RLS com `(select auth.uid())` (calcula uma vez por consulta); `anon`/`public` não executam nenhuma função do Open RPG e funções de gatilho não são chamáveis pela API; `search_path` fixo nas 7 funções auxiliares que faltavam; 20 índices em chaves estrangeiras; `lojas`, `loja_itens`, `cidade_grupo` e `cidade_jogador` com políticas do mestre separadas por ação (`*_mestre_criar/editar/apagar`) em vez de `ALL` duplicando o SELECT; `token_luz_auto` não recalcula a luz quando o token só anda, gira ou muda de tamanho. Função nova: rode a etapa 20 de novo (ela tira `anon` e acerta os grants) ou faça o `revoke ... from public, anon` à mão. Tabelas `sm_*` (outro projeto no mesmo Supabase) ficam de fora.

- Etapa 21 (`schema_etapa21_realtime.sql`, 03/12/2026, depois da 20; desfazer: `schema_etapa21_realtime_desfazer.sql`): canais de tempo real privados. Função `topico_id(topico, prefixo)` (tira o uuid do nome do canal; nome inválido = null). Políticas em `realtime.messages`: `openrpg_canal_ler` (mesa:<mesa> membro; quadro:/loja:/cidade:<campanha> membro ou mestre; ped-<ficha> quem vê a ficha; inicio e fichas qualquer conta logada) e `openrpg_canal_enviar` (só broadcast/presence em mesa:<mesa>, membro). Depois de rodar e publicar o site: painel do Supabase, Realtime > Settings, desligar **Allow public access**. Teste: `tools/tests/m/perm7.sql` (o `stub.sql` imita `realtime.messages` e `realtime.topic()`).

- Etapa 22 (`schema_etapa22_limites.sql`, 03/12/2026, depois da 21; desfazer: `_desfazer.sql`; versões de uma linha `_celular.sql`): limites. `limite_tamanho(coluna, bytes, …)` (gatilho BEFORE INSERT/UPDATE) recusa campo grande demais com mensagem em português ("Não salvei: a ficha ficou grande demais (… de no máximo 10.0 MB). …"): ficha 10 MB, token 64 KB, névoa/paredes 2 MB, anotações 200 KB, nomes 300 letras etc. `limite_ritmo(n)` conta gravações por conta e por tabela num minuto (`limite_uso`, sem acesso pela API) e recusa a partir de n+1: tokens 3000, ficha/cena/arquivos/quadro 600, mapas 1200, notas/inimigos/catálogo 300, pedidos 120. Gravação de gatilho dentro de gatilho e sem conta logada não conta. Tabela nova com dados de usuário: pôr os dois gatilhos. Teste `tools/tests/m/perm8.sql`.

- Etapa 23 (`schema_etapa23_central_mestre.sql`, 03/12/2026, depois da 22; desfazer: `_desfazer.sql`, que APAGA a Central): tabela `mestre_entradas` (campanha_id, tipo `sessao|missao|npc|nota|evento`, titulo, dados jsonb, criado_em, atualizado_em). RLS: só `c_mestre` lê e grava (nem o admin). Gatilhos `limite_tamanho` (título 300, dados 1 MB) e `limite_ritmo` (300/min). "Hoje no jogo" fica em `campanhas.config.hojeJogo`.
- Etapa 24 (`schema_etapa24_historico.sql`, 03/12/2026, depois da 22; desfazer: `_desfazer.sql`): tabela `mesa_historico` (mesa_id, user_id, quem, texto, so_gerir, quando), escrita só pelos gatilhos `historico` em `mesas` (cena mostrada), `cenas` (criar/apagar/renomear), `tokens` (pôr/tirar/revelar/esconder; movimento não), `membros` (entrou/saiu) e `arquivos` (enviou). `historico_anota` não anota quando a mesa está sendo apagada nem os tokens de uma cena apagada; guarda as 500 mais novas por mesa. RLS: membro vê; `so_gerir` só mestre/admin; ninguém grava/apaga pela API. Realtime ligado. Teste `m/perm9.sql`.
