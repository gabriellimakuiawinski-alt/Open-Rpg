# Tabletop (mesa.html)

Mapa com cenas, tokens, fog/escuridão, paredes e luzes, biblioteca de arquivos, log, anotações do mestre. Base: `tools/build/original/mesa-paranormal-v10.html` + camada de nuvem (`tools/build/nuvem.js`).

## Núcleo e ganchos (04/12/2026, Fase 2)
`mesa-nucleo.js` é carregado no `<head>` (antes do script principal), então `window.NUCLEO` sempre existe. **Recurso novo no tabletop = módulo `mesa-*.js` que usa estes ganchos**, sem `rep()` novo no `build.py`:
- `NUCLEO.ferramenta(id,{soMestre,opts(),down(p,dbl),move(p),up(drag,ponto)})` — ferramenta da barra. `id` em minúsculas (até 16 letras); `sel`, `fog`, `rul` e `wall` são do tabletop e não podem ser trocados. Para receber `move`/`up`, o `down` põe `drag={k:id,...}`. `soMestre:1` = jogador não consegue `setTool(id)` (o botão ainda precisa de `body.jog [data-t=id]{display:none}` no CSS do módulo). O botão (`<button data-t="id">`) ainda é estático no `build.py` para interior e luzes; módulo novo pode criar o próprio.
- `NUCLEO.camada(ponto,fn)` — desenho extra: `'mapas'` `(x,v,Q,VX0,VY0,VX1,VY1)` logo depois dos mapas (antes de grade e tokens); `'marcas'` `(x,v)` marcas do mestre (antes das paredes e da régua); `'luz'` `(x,v,Q,lg)` por cima da escuridão. Cada gancho roda entre `save()`/`restore()`.
- `NUCLEO.fonteLuz(fn)` — luzes extras no formato de `lightsData()` (`{cx,cy,R,la,ld,p:vis(...),c,a}`); fora do formato é ignorada.
- Erro dentro de um gancho vai uma vez para o console (`[NUCLEO] ...`) e não derruba o desenho. Interior (`int`) e Luz fixa (`lz`) já usam os ganchos. Teste t56.
- O `build.py` agora é só o orquestrador: corta o original por **assinatura de linha** (não por número) e aplica as partes de `tools/build/partes/` na ordem de `ORDEM` (cabeçalho, nuvem, permissões, ficha/dados, desempenho, luz pelo inventário, interior/luzes, fontes/PWA, área/atalhos). A lista de módulos e versões fica em `MODULOS`. Ver docs/arquitetura.md.

## Módulos (carregados por `?v=N` injetado em `build.py`)
- `mesa-fx.js` — canvas `#fx` por cima do mapa: `MesaFX.onda/burst`, anel de seleção, poeira, cortina ao trocar de cena, overlay do resultado de dado (lê o 1º segmento antes do `<br>` em `#log`). Desligado com `prefers-reduced-motion`.
- `mesa-ficha.js` — ficha e inventário no tabletop: no menu do token ligado a ficha (campanha OP), dono e mestre rolam perícia, atacam/rolam dano, equipam e usam itens (grava `personagens.dados` lendo o mais recente antes). Usa `SIS` (mesmos números da ficha). `PERS` agora guarda o `dados` completo.
- Sem emojis nos botões: texto puro em todas as telas (não reintroduzir). Roda do mouse com um token sendo arrastado gira o token em passos de 15 graus.
- `mesa-musica.js` — mestre: botão `#mtx` (transmitir); jogadores: pílula `#mx-musica`; efeitos sonoros compartilhados (sobrescreve `fx`). Expõe `MusicaSync.conectou()`.
- `mesa-dados.js` — `DadoHook/DadoRx`: rolagens compartilhadas no canal; checkbox `#dsec` = rolagem secreta (só o mestre vê). **Segurança (03/12/2026)**: a rolagem viaja como `p:[[texto,negrito]]` (no máximo 40 pedaços, 300 letras, nome com 40), feita por `pedacos()` num documento inerte (`DOMParser`); quem recebe monta o HTML com `esc()` em `monta()`. O campo `h` ainda vai (já escapado) para quem está com a versão antiga; ao receber `h` de versão antiga, ele também passa por `pedacos()`. Nunca jogar HTML recebido pelo canal direto no `innerHTML`.
- `mesa-area.js` (03/12/2026) — áreas de efeito na ferramenta Régua (R), pelo livro de OP p.120: **Régua**, **Linha** (1 quadrado de largura, começa adjacente: o quadrado de origem não conta), **Esfera** (centro no cruzamento de quadrados mais próximo, raio em quadrados inteiros), **Cone** (largura final = alcance), **Cubo** (canto do quadrado tocado, lado em quadrados inteiros). Pinta os quadrados atingidos (centro dentro da área) e lista os tokens atingidos (só os que a pessoa vê). "Mostrar a todos" (padrão ligado) manda a área no canal (`broadcast` `area`, ~8 por segundo e uma final ao soltar); quem recebe vê em azul tracejado com o nome, por 6 s depois de soltar. Ganchos no `build.py` (render, movimento da régua, painel). Modo guardado em `localStorage.area_modo`. Teste t51.
- `mesa-camera.js` (03/12/2026) — câmera suave e atalhos. `window.CAMERA` (não `CAM`: o tabletop já tem `const CAM` do cache de camadas). `CAMERA.ir(cx,cy,z)` anima a visão (0,5 s; na hora com "menos movimento" ou modo Leve). Tecla **C** centraliza no token/mapa selecionado; **0** ajusta à tela com animação. Mestre/admin: menu "Levar a câmera de todos para cá" (broadcast `camera` {c,x,y,z}); jogador na mesma cena desliza até lá (valores conferidos). Menu "Atalhos do teclado": troca a tecla de cada ferramenta e das ações (salvo em `localStorage.atalhos`; tecla repetida sai da ação anterior; Esc cancela; "Voltar ao padrão"); os títulos dos botões mostram a tecla. O `build.py` troca o mapa fixo de teclas por `ATALHOS.mapa()`. Teste t53.
- `mesa-historico.js` (03/12/2026, etapa 24) — menu "Histórico da mesa": as últimas 100 entradas ("há 3 min — Mestre mostrou a cena…"), ao vivo (`postgres_changes` INSERT em `mesa_historico` no canal da mesa); linhas `so_gerir` marcadas "só mestre" (o jogador nem recebe). Teste t54.
- `mesa-presenca.js` — quem está conectado (Presence do canal `mesa:<id>`, chave = id da conta; duas abas contam uma vez). Linha "Conectados (N)" logo abaixo do status (`#mx-online`, no painel da sala); mestre/admin recebem aviso quando alguém entra ou sai. A janela do espectador não entra. `Presenca.entrou()` é chamado no SUBSCRIBED; `Presenca.sync()` no evento `presence/sync`.
- `mesa-notas.js` — "Meu caderno" (para quem não é DONO), `upsert` em `notas_jogador` com `onConflict:'mesa_id,user_id'`.
- `mesa-exportar.js` — botão "Exportar mesa" (DONO).
- `mesa-restaurar.js` (03/12/2026) — menu "Restaurar cenas de um backup" (DONO): lê o arquivo do "Exportar mesa" ou do "Exportar campanha" (escolhe a mesa), mostra as cenas com caixinhas e devolve as marcadas como **cenas novas** "… (restaurada)" (névoa, paredes, luzes, interiores, mapas e tokens, ids novos). Nunca apaga nem troca nada. Imagem/mapa que não existe mais nesta mesa fica de fora (token volta sem imagem); ficha ligada só volta se for desta campanha. Depois chama `resync()`. Teste t55.

## Sincronização PV/PE/SAN
Token ↔ ficha por triggers no banco (`dados` do token ↔ `stats` da ficha). Barras no token: `hp/pv`, `mn/mm` (PE), `sn/sm` (SAN), `lo/lz` (luz).

## Luz pelo inventário (campanha Ordem Paranormal)
Token ligado a ficha: botões Lanterna/Lampião só ligam se a ficha tem item com `luz` do tipo; alcance = melhor item (`luzInv`, metros ÷ `S.gm`). Sem campo de alcance para ninguém nesse caso. O banco garante (`token_luz_auto`). Menu mostra o inventário (mestre e dono). `SISM` = sistema da campanha; `PERS` traz `inv`; `rtPers` atualiza ao vivo.

## Fog e luz
Escuro/escuridão/névoa por cena; `lightsData` gera luz dos tokens; `cena_visivel` decide o que o jogador recebe. Testado para mestre e jogador (`tools/tests/e/fog.py`).

## Tema
`tema-mesa.css`: painéis escuros, interruptores com carimbo, chips, aba ativa em papel, campos numéricos; animações `painel/sobe/pulso/chacoalha`. No celular `#rm` não pode cobrir os botões do topo (`#dcb,#mpb` ficam `position:fixed` — **não** pôr `position:relative` neles).

## Reconexão (03/12/2026)
Sem rede, `cloudSave` desfaz o `LAST` e tenta de novo em 5 s (e na hora, no evento `online`). Quando o tempo real volta (`SUBSCRIBED` de novo), `resync()` **primeiro salva o pendente** (`cloudFlush`); se ainda não conseguiu salvar, não recarrega (`RESYNC_PEND`) e recarrega só depois do próximo salvamento que der certo. `resync(1)` (recusa do servidor, "sem permissão") recarrega direto e descarta a mudança recusada. Teste t50.

## Armadilhas já vividas
- `DONO` falso no load → iniciar só em `conectou()`.
- `upsert` sem `onConflict` assume PK `id`.
- Dado recebido: overlay deve usar só o texto do 1º `<br>`, lido com `DOMParser` (nunca `innerHTML` num elemento da página).
- O canal `mesa:<id>` é privado (etapa 21): se o banco recusar a entrada, `cs('tempo real caiu')` aparece e nada chega.

## Desempenho (não desfazer)
- `mip(im,w)` (build.py): mapas e tokens grandes são desenhados a partir de cópias reduzidas (metade, um quarto…), criadas aos poucos (uma por quadro).
- `camada()` (build.py): névoa e escuridão ficam em cache com margem de 25% em volta da tela; arrastar só move a imagem. Redesenha quando muda a névoa/luz (`WV`, `FK`/`DK`), sai da margem ou o zoom muda mais de 25% (e 200 ms depois de parar o zoom, para ficar nítido).
- Só desenha mapa/token que está na tela.
- `mesa-fx.js`: o laço só roda com efeito ativo; parado = 0% de CPU. Canvas de efeitos em 1x. No modo Leve (`S.q=='l'`): sem poeira e anel de seleção parado. É acordado pelo `render` (embrulhado no fim do arquivo).
- Token enviado é reduzido para no máximo 512px (`reduzTok`). Mapas não (o tamanho do mapa define a grade).
- Animações CSS infinitas: só `transform`/`opacity` (nunca `height`, que recalcula a página a cada quadro).

## Mapas de interior (04/11/2026, etapa 16)
`mesa-interior.js` (`window.INT`). Ferramenta **Interior** (botão da casinha, tecla I, só mestre/admin): arrastar no mapa marca um local (encaixa em meio quadrado), escolhe-se um mapa da biblioteca para o interior. Cada interior fica em `S.ints` = `{id,i,x,y,w,h,t,p}` (`t`=1 telhado ligado, interior escondido; `t`=0 telhado tirado, o mapa de dentro aparece no local; `p`=1 mantém a proporção). Dois toques na marca alternam o telhado; tocar seleciona (arrastar move, quadrado do canto redimensiona); painel tem Tirar/Pôr telhado, Trocar mapa, Remover, Tirar/Pôr todos. Marcas (laranja = telhado, verde = aberto) só o mestre vê (nunca na prévia do jogador nem no espectador). Desenho: logo depois dos mapas, antes da grade, então névoa e escuridão valem por cima. Salvo em `cenas.interiores` (jsonb, `schema_etapa16_interiores.sql`), entra no desfazer, na janela do espectador e no tempo real. `arquivo_em_uso` libera ao jogador a imagem do interior. Limites: o interior não tem paredes/luz próprias (desenhar paredes à mão); o mapa do interior fica baixável pelo jogador mesmo com telhado ligado. Teste: `t46.py`.

## Parede do interior e luzes fixas (04/11/2026, etapa 17)
- **Parede**: ao marcar um interior, a borda inteira vira 4 paredes (`S.walls` com `iid` = id do interior). Mover/redimensionar o interior refaz as paredes; remover o interior apaga as paredes dele. Bloqueiam a luz (tokens e luzes fixas).
- **Luzes fixas** (`mesa-luzes.js`, `window.LUZ`, ferramenta Luz fixa, tecla L, só mestre/admin): toque no mapa põe uma luz; toque numa luz edita/arrasta. Cada luz `{id,x,y,R (quadrados),c (cor),a (intensidade),t ('l' lampião | 'c' lanterna),la (abertura),d (direção em graus)}` em `S.luzes` / `cenas.luzes` (`schema_etapa17_luzes.sql`). Entram em `lightsData()` (furam a escuridão com a intensidade `a`) e `LUZ.tint` pinta o brilho colorido por cima (modo `screen`). Só valem com a cena escura ligada (botão no painel). Teste `t47.py`.
