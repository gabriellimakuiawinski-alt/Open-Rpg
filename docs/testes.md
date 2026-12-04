# Testes e gerador

Tudo em `tools/`. Precisa de Postgres 16 local (porta 54329, socket `/tmp/pgtest`), Playwright (Chromium) e `psql`.

## Preparar (cada sessão nova)
```
# iniciar o cluster de teste (se ainda não existir, criar: initdb em /tmp/pgtest/data)
pg_isready -h /tmp/pgtest -p 54329 || su postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /tmp/pgtest/data -o '-p 54329 -k /tmp/pgtest' -l /tmp/pgtest/log start"
# cluster novo: criar os papéis uma vez
psql -h /tmp/pgtest -p 54329 -U postgres -c "create role authenticated nologin" -c "create role anon nologin" -c "create role service_role nologin bypassrls"
bash tools/tests/t/mkdb.sh        # recria o banco e2e com os schemas reais
```
## Rodar
- E2E (Playwright com cliente Supabase simulado `mock2.js` + banco real via `pgx.py`): `cd tools/tests/e && python3 t1.py` … `t14.py`, `fx.py`, `fog.py`. Cada arquivo termina com `report()` (imprime `FALHOU: n`). Capturas vão para `/tmp/open-rpg-shots/`.
- SQL de permissões: `bash tools/tests/m/run3.sh` (66 ok esperado); `perm4.sql`/`perm5.sql` rodam com `psql -d e2e -f` depois do `mkdb.sh`; `m/mig.sh` testa a migração da etapa 3.
- `lib.py` = harness do tabletop; `lib2.py` = harness de index/ficha.

## Quando rodar
Antes de publicar: `python3 tools/build/build.py` (mesa.html), e as suítes da área mexida (mesa → t1–t6, t9–t12, t15, fx, fog; início/ficha/loja → t7, t8, t13, t14, t15, t16, t17, t18, t19 e t20 (habilidades, avisos de NEX, rituais, origens, poderes paranormais e itens do livro), t21 (quadro de investigação), t23 (aba Criadas), t24 (modificações na arma), t25 (pedido ao mestre), t26 (botão Modificar), t27 (mestre livre em NPC), t28 (excluir), t29 (inimigos), t30 (bestiário do livro), t31 (ficha de monstro), t32 (calculador de VD), t33 (aba Combate), t34 (treino de perícias) e t22 (giro do token com a roda + ficha no menu do token); banco → m/*, inclusive `perm6.sql` da etapa 5).
Teste novo: copie um `tN.py`, use `chk()` e termine com `report()`.

Falhas `ERR_TUNNEL_CONNECTION_FAILED` são as fontes do Google bloqueadas no ambiente, não erro do código.

## Limites
O mock não prova o realtime real nem multi-dispositivo. Validar no site com 2 contas depois de rodar os SQL.
- t35 (treino por grau: 2/5/3 + Int, NEX 70) e t36 (editar monstro na ficha + token ao usar inimigo) em `tools/tests/e`.
- t37 (itens amaldiçoados), t38 (ritual por NEX do ocultista), t39 (condições e página de regras). Ao rodar vários testes, recrie o banco com `tools/tests/t/mkdb.sh` (t29 espera zero inimigos; o t30 cria um).
- t41 (complementos SaH no catálogo, Equipar, aliado, Bateria Potente) e t42 (escolha de complementos na campanha). `mkdb.sh` agora roda também a etapa 13. Num `pg.evaluate` de função que abre janela (ex. `novaCamp`) use `setTimeout(fn,0)`, senão o teste trava esperando a janela fechar.
- t45 (SaH completo: origens, poderes gerais com treino automático, trilhas, rituais, paranormais, Sobrevivente pelo livro, regras opcionais da campanha, bestiário e regras.html). `mkdb.sh` roda também a etapa 15.
- t43 (ficha Search For Light: classe, origem, marcos, escolhas, rolagens, crítico, poder, Infecção, catálogo) e t44 (criar campanha SFL, moeda € e catálogo na loja). `mkdb.sh` roda também a etapa 14.
- t46 (mapas de interior: marcar, telhado, salvar, jogador, remover, desfazer). `mkdb.sh` roda também a etapa 16.
- t47 (parede automática na borda do interior + luzes fixas coloridas). `mkdb.sh` roda também a etapa 17.
- t48 (SFL livro V1.2: espaços, bolso, pilhas, armadura vestida, mochila, prontos, sobrecarga, modificações, quebra e conserto, fabricação, bandagem, adrenalina, descanso, parkour em perseguição, itens antigos e munição em pilha).
- t48 já citado. **Varredura visual** (30/11/2026): `vis.py` abre início, campanha, ficha, loja, quadro, inimigos, regras e mesa (mestre e jogador, celular 390×844 e computador 1366×800), junta erros de console e procura rolagem de lado, botões fora da tela, texto cortado em botão e botões sobrepostos; `vis_mesa.py` faz o mesmo para cada painel do tabletop (sala, menu, dados, música, assets, mapas, ordem, notas, token e ferramentas). Capturas e `res.json` em `/tmp/open-rpg-vis/`. No tabletop, "botões sobrepostos" entre painel aberto e barra de ferramentas é esperado (o painel fica por cima).
- `pgx.py` aceita `PGDB=<banco>` para rodar num banco separado (ex.: `create database vis template e2e` e `PGDB=vis python3 vis.py`) sem brigar com a suíte que usa o `e2e`.
- `mkdb.sh` agora roda também as etapas 18, 19 e 20.
- t49 (03/12/2026, Fase 0): canal da mesa aberto como privado; rolagem enviada em pedaços de texto; rolagem maliciosa (formato antigo `h` e novo `p`) não executa nada no log nem no efeito do dado; limites de tamanho. O mock (`mock2.js`) agora guarda os canais abertos em `window.__chans` (`{n, o}`).
- `m/perm7.sql` (etapa 21): quem entra e quem envia em cada canal privado (mesa, quadro, loja, cidade, pedidos, inicio, fichas); jogador removido perde o canal; de fora e sem login não entram. Rodar com `psql -h /tmp/pgtest -p 54329 -U postgres -d e2e -f tools/tests/m/perm7.sql` depois do `mkdb.sh`.
- t50 (03/12/2026, Fase 1): reconexão salva o pendente antes de recarregar (rede volta antes da nova tentativa; tempo real volta com a rede ainda fora); recusa do servidor não entra em laço; presença ("Conectados", nomes como texto, aviso de quem saiu). O mock guarda o callback do `subscribe` em `window.__subCb` e aceita `track()`/`presenceState()` (`window.__presence`, `window.__presCb.sync()`).
- `m/perm8.sql` (etapa 22): limites de tamanho (ficha, nome, anotação) e de ritmo (600 por minuto, por conta, volta depois de um minuto, sem acesso à tabela de contagem).
- **CSP nos testes**: por padrão os testes ignoram a CSP das páginas (`bypass_csp`), porque `wait_for_function` com texto usa eval. `CSP=1` liga a CSP (para `vis.py`, `vis_mesa.py` e qualquer teste); `lib.espera(pg, js)` espera sem eval. Violações vão para o console e para `window.__csp`.
- **Testes automáticos (GitHub Actions)**: `.github/workflows/testes.yml` roda em todo PR e push na `main`: checagens (`mesa.html` gerado em dia, `supabase.js` igual ao do npm), permissões (`run3.sh`, perm4 a perm8) e os testes de navegador em 4 grupos. Tudo por `tools/tests/ci.sh` (dá para rodar aqui também: `bash tools/tests/ci.sh banco-local`, `permissoes`, `e2e t1 t2 …`). Falhas só de rede (`net::ERR_`) não contam. Teste novo: incluir num grupo do `testes.yml`.
- t51 (03/12/2026, Fase 2): áreas de efeito (esfera 12 quadrados, cubo 4, linha adjacente, cone), tokens atingidos (o mestre vê o escondido), envio ao soltar, 'Mostrar a todos' desligado não envia, mensagens inválidas ignoradas, jogador também usa.
- t52 (03/12/2026, Fase 2): Central do mestre (diário, missão com passos, NPC ligado à ficha, anotações com busca, calendário em ordem e marcação de passado, apagar, exportar; admin e jogador não leem nem gravam; HTML em texto não roda). `mkdb.sh` roda a etapa 23.
- t53 (03/12/2026, Fase 2): atalhos (padrão, trocar, tecla repetida, Esc, voltar ao padrão, título do botão), C centraliza com animação, 0 ajusta, levar a câmera de todos (jogador vai ao ponto; outra cena/inválido ignorado), "menos movimento" sem animação.
- t54 (03/12/2026, Fase 2): histórico da mesa (ações reais anotadas pelo banco, mestre vê segredos marcados, ao vivo, jogador não vê token escondido nem recebe o evento). `m/perm9.sql` (etapa 24: o que é anotado, segredo, ninguém grava/apaga, 500 mais novas, apagar a mesa sem erro). O mock aceita `.limit(n)`.
- t55 (03/12/2026, Fase 2): restaurar cenas de um backup (exporta pelo botão, apaga a cena e um arquivo, restaura como "(restaurada)" com tokens/mapa, imagem que sumiu fica de fora, ficha da campanha continua ligada, arquivo inválido recusado, backup de campanha pergunta a mesa). t52 agora testa também importar a Central (não duplica, devolve o que foi apagado, recusa arquivo errado).
- t56 (04/12/2026, Fase 2): núcleo do tabletop (`NUCLEO`): existe antes dos módulos, interior e luzes registrados, nomes inválidos recusados, ferramenta nova recebe toque/arrasto/soltar e mostra painel, camadas na ordem com `save/restore`, gancho com erro não derruba o desenho e aparece uma vez no console, fonte de luz extra (formato errado ignorado), jogador não usa ferramenta só do mestre.
- t57 (04/12/2026, Fase 3): quadro v2 (etiquetas limpas, data, busca, filtro por etiqueta, linha do tempo em ordem e ir ao papel, HTML em título/etiqueta/texto do fio não roda, revelar só para um jogador com aviso ao vivo e sem vazar para o outro, nota privada que o mestre não vê, fio tracejado/azul/com texto, revelar a todos e painel de descobertas). `m/perm10.sql` (etapa 25: privada, visivel_para, travas, fios editáveis, descobertas sem escrita pela API). `mkdb.sh` roda a etapa 25.
- t58 (04/12/2026, Fase 3): ambientação (preset grava no banco, filtro de noite, partículas por qualidade e desligadas sem partículas, qualidade só local, 2 sons em laço com volume, preset do mestre, jogador recebe do banco ao entrar e pelo tempo real, acesso ao áudio só enquanto o som está ligado, aviso falso pelo canal não muda nada, valores inválidos descartados, jogador não grava, banco recusa 5 sons). `mkdb.sh` roda a etapa 26.
- t59 (04/12/2026, Fase 3): direção cinematográfica (botão no menu, criar sequência e passos, câmera guarda a visão, prévia só local com título como texto, editor some e volta, Pular, jogador não lê as sequências, imagem secreta liberada só enquanto toca, tocar para todos, quem entra no meio assiste, reduzir movimento salvo no aparelho, parar para todos, aviso falso não toca, jogador não grava, passos inválidos descartados, banco recusa 41 passos). `mkdb.sh` roda a etapa 27.
- t60 (04/12/2026, Fase 3): camadas e grupos (botão na barra, esconder tokens não deixa tocar, travar mapas, guardado no aparelho, mestre esconde a névoa para si, grupo por toque gravado em `dados.g`, arrastar leva o grupo e grava, token fora do grupo parado, jogador sem o botão/ferramenta, jogador não esconde névoa/camadas, jogador recebe o grupo).
- t61 (04/12/2026, Fase 4): sistema próprio (modelo salvo, erro de fórmula em português, HTML como texto, usar na campanha, ficha do jogador com recursos/atributos/valores calculados, recálculo na hora, limite do atributo, gravação, rolagens com dados e total, jogador só lê o editor e não muda o sistema, fórmula não roda código, banco recusa sistema desconhecido). `mkdb.sh` roda a etapa 28.
- t62 (04/12/2026, Fase 4): áudio espacial (criar fonte no ponto, alcance, arrastar, jogador ouve pelo token da ficha, permissão do áudio, perto alto e longe mudo, jogador sem o botão, outra cena não toca, tirar fecha o acesso, banco recusa 13 fontes, valores inválidos descartados). `mkdb.sh` roda a etapa 29.
