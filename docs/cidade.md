# Mapa da cidade (cidade.html)

Mapa 3D de uma cidade (HTML único, three.js embutido) ligado à campanha: `cidade.html?camp=<id>`. Reaberto em 06/12/2026. Botão "Mapa da cidade" no menu da campanha (`index.html`) **só em campanhas SFL** (`c.sistema=='sfl'`); nas outras, só pelo endereço direto. Funciona como mapa de jogo: o jogador vê só o que o grupo já explorou e onde o grupo está agora.

## Quem vê o quê
- **Mestre/admin** (`campanha_membros.papel`): edita tudo (bairros, locais, zonas, rumores, clima, hora, névoa, régua), vê segredos e locais escondidos. Grava em `cidade_mapa` (completo) e publica em `cidade_jogador` a versão sem segredos (`ORpublico` em `cidade.html`): sem `segredo`, rumores, encontros, locais/zonas `mestre`, link de battlemap; bairros não explorados saem sem descrição.
- **Locais descobertos (v10, 08/12/2026)**: cada local tem `descoberto` (caixa "Descoberto pelos jogadores" no editor do local; só o mestre marca). O jogador só vê o local com `descoberto:true`, sem `mestre` e dentro de bairro explorado (`locDesc`/`locVis`): mapa, lista, busca e versão pública (`ORpublico` tira os outros). Bairro não explorado some da lista de bairros (no mapa continua escuro). No editor do bairro: "Descobrir todos os locais deste bairro" / "Esconder todos". `visitado` (grupo passou perto) **não** descobre sozinho. Migração `migrateV10` (flag `locDescV10`): mapas antigos tornam descobertos só os locais já visitados, e o mestre regrava a versão pública ao abrir. Atalhos de "Explorar de perto" seguem `V10_SHOT` (bairro explorado ou um local descoberto); sem nenhum, a seção some.
- **Jogador**: só leitura. Lê `cidade_jogador` + `cidade_grupo`. Atualiza sozinho (realtime) quando o mestre muda algo ou move o grupo.
- Primeiro acesso do mestre: nasce com o mapa padrão, névoa ligada e todos os bairros "não explorados".

## Grupo (marcador)
`cidade_grupo`: posição `px,py` (plano do mapa, 1 px = 4 m na horizontal e 5 m na vertical), nome e `trilha` (pontos a cada ~90 m, até 1500). Mestre: botão "Mover grupo" e toque no mapa. Ao mover, revela a névoa ao redor (raio ajustável) ao longo do caminho, então o mapa guarda por onde o grupo já passou. Todos: "Ir ao grupo" e liga/desliga trilha.

## Interior = cena da mesa
No editor de um local (mestre) o campo "Interior (cena da mesa)" lista as cenas das mesas da campanha. O local guarda `cena`, `mesa`, `cenaNome`. Botão no local: mestre chama a RPC `ativar_cena` e vai para `mesa.html?mesa=<id>` (troca a cena dos jogadores); jogador só vai para a mesa. A imagem de battlemap local (IndexedDB) foi removida aqui: use as cenas da mesa.

## Como é gerado
`cidade.html` é o mapa original (sfl2-mapa-cidade) + trechos do Open RPG (dados em `ORinit/save`, grupo, interiores, realtime). Não há gerador no repositório: edite o `cidade.html` direto (blocos marcados com "Open RPG"). Mudou? Teste com mestre e jogador (o mapa leva ~10 s para montar).

## Pacote v8 (18/11/2026)
- **Linha do tempo**: `DATA.dia`, `DATA.eventos` `{id,dia,titulo,desc,clima,revela,esconde,mestre,feito}`. Avançar o dia aplica os eventos (clima, mostrar/esconder zona). Voltar o dia não desfaz. Teclas `[` `]`. Jogador vê só eventos já ocorridos e não secretos (filtro em `ORpublico`). `DATA.diario` `{id,dia,texto}`: notas da sessão.
- **NPCs**: `DATA.npcs` `{id,nome,fac,px,py,desc,segredo,mestre}`; nascem escondidos. Rótulos HTML (`.nlabel`).
- **Rotas**: `DATA.rotas` `{id,nome,tipo,pts:[[px,py]],risco,desc,segredo,mestre}`; tipos em `ROTA_T` (velocidade para o tempo). Tubo 3D sempre visível + rótulo.
- **Comércio**: `local.com` `{on,fac,agua,comida,comb,mun,rem,preco}`; filtro "Comércio" na busca. `local.visitado`: marcado à mão ou quando o grupo passa a menos de 130 m.
- **Anotações pessoais**: `localStorage['or-cidade-notas-<camp>']` (só no aparelho, para qualquer papel).
- **Clima e hora** da campanha vão em `DATA.clima/DATA.hora` e o jogador recebe.
- **Imagem**: baixa a vista em 2x/4x; mestre envia para a biblioteca de mapas de uma mesa (`arquivos` + bucket `mesa-arquivos`, tipo `mapa`). Rótulos HTML não saem na imagem.
- **Cenários**: tabela `cidade_cenarios` (`schema_etapa19_cidade_cenarios.sql`, só mestre).
- **Som ambiente**: Web Audio gerado (vento, chuva, sirene, corvos, fogueira, cães à noite). Desligado por padrão.
- **Atalhos**: `?` mostra a lista. Celular: barra inferior Grupo/Buscar/Painel/Campanha.
- **Locais novos** (`V8_POIS`, migração `locaisV8`) com adereços 3D em `genV8()`; o marcador é movido para onde o adereço coube (`v8Fx.sitios`). `genV8` também faz acampamentos, gente, hordas, poças, vidro, passarelas caídas, canais bloqueados, entulho por bairro e corvos.
- Fonte: `cidade.html` é montado fora do repo (v7 + camadas Open RPG + v8). Para mudanças pequenas, editar o `cidade.html` direto.

## Pacote v9 — SFL 2: bases das facções (07/12/2026)
Lore: cofre `SFL` (pastas `Facções/` e `Mundo/`). Tudo no `cidade.html`, blocos `v9` (sem SQL novo).
- **Dados** (`migrateV9`, marca `sfl2V9`): facções `tri` (Tribais), `ana` (Anárquicos) e `vek` (facção secreta do castelo; para o jogador aparece como "Desconhecida"); `cor` virou "Corredores Noturnos". Tipos de local novos: fortaleza, controle, tunel, castelo, comunidade. Locais `V9_POIS` e zonas `V9_ZONAS` entram só se não existirem. Zonas de exemplo antigas (`zona-corredores`, `zona-ser`, `zona-amc`, `zona-ren`) só mudam se ainda estiverem como vieram (se o mestre editou, ficam). Textos padrão (`base`, `alfandega`, `rodoviaria`, `amc`, descrição do Porto) só mudam se ainda forem o texto original. A "Rua das Casas Ocupadas" vai para o quarteirão vizinho da fortaleza. Nada é apagado.
- **Segredo do castelo**: nome e notas da facção ficam codificados (`V9_SEG`, base64) e só são lidos quando o mestre abre o mapa; o local `vek_castelo`, a zona `z9-vek`, o subsolo e o salão das assembleias nascem "só mestre" e saem da versão pública (`ORpublico`). Não escreva o nome da facção em texto puro no `cidade.html` nem nos docs (o t65 confere).
- **Territórios**: tipo de zona `faccao` com `nivel` (`controle` = preenchido e borda cheia; `influencia` = borda tracejada), `disputada` (tracejado em duas cores), `neutra` (pontilhado), `controle` (ponto de controle, com facção e anel interno), `infestada` (vermelho com anel interno). O mestre liga/desliga "Mostrar territórios aos jogadores" (`DATA.territoriosJog`); desligado, a versão pública perde as zonas de território (perigo e infestação continuam).
- **Geometria** (mesmas listas instanciadas da cidade): áreas reservadas entre as ruas em `V9_AREAS` (`v9Reserve`). Estruturas com fachada: `v9BaseEstrutura` (3 prédios da Base, no `genPredios`), `v9ForteEstrutura` (casas do condomínio, no `genCasas`), `v9AnaEstrutura` (3 fábricas, no `genIndustrial`). Adereços em `genV9()`: muros, portões, torres, pontes entre os prédios, coberturas, luz UV (`v9uv`, só de noite), posto da rodoviária, bloqueios dos Tribais (portão da muralha, escadaria, alfândega, portão ferroviário, rua 1060), porto (fila da evacuação, guindaste caído, lacres, mata, mais infectados), castelo fora da cidade (trilha de terra até a Estrada da Mata) e comunidades pequenas em casas barricadas. RNG próprio (`V9.rr`), então o resto da cidade não muda de lugar. A luz vermelha da antena da Torre da AMC foi apagada (sem energia); a antena continua.
- **Subsolo dos Anárquicos**: camada "Subsolo dos Anárquicos (túneis)". Montado só na primeira vez que abre (`v9BuildSub`, camada 1 da câmera, chão transparente). O jogador só vê a opção quando o mestre revela o local `ana_subsolo`.
- **Atalhos**: botões "Renegados", "Anárquicos" e "Muralha e porto" em Explorar de perto.
- **Teste**: `tools/tests/e/t65.py` (abre o mapa com backend simulado; locais e zonas novos, segredos fora da versão pública, interruptor de territórios, jogador, migração).
- **Rampa do portão (07/12/2026)**: o Centro Histórico fica ~30 m acima da avenida. `H()` agora é `Hbase()` + a rampa `RAMPA` (176 m, ~17%): a Pärnu maantee sobe em aterro reto até o portão da muralha, com laje, muros de arrimo, parapeito e postes (`v9Rampa`). A rampa termina antes da rua da py 300, então nenhuma rua fica bloqueada.
- **Sem destaque ao passar o mouse e botão "Esconder tudo" (07/12/2026)**: o bairro não fica mais azul com o mouse em cima (só ao clicar). Botão "Esconder tudo" (canto de baixo à esquerda; no celular, canto de cima à direita; tecla O) some com painéis, nomes, zonas e bordas; "Mostrar tudo" volta (`v9SetLimpo`, classe `body.limpo`).

## Pacote v11 — estádio e Torre da AMC em 3D (14/12/2026)
Tudo no `cidade.html`, bloco `V11` (antes de "Centro Comercial"; sem SQL novo). Modelos feitos antes como artefatos e embutidos em funções `createStadium()` e `createAMC()`.
- **Estádio** (`v11Estadio`): substitui a pista de atletismo da escola. Versão "base de facção", paleta azul/amarelo. Fica sobre uma plataforma plana: `H(x,z)` agora passa por `v11Pad` (nivela ~230×212 m e suaviza 55 m em volta; `H0` é a altura antiga). De noite só materiais emissivos (`v11Noite`), **sem PointLight/SpotLight** (pesaria em todos os materiais da cidade). Animação em `v11Frame`.
- **Torre da AMC** (`v11Torre`): substitui `tower(712,330,...)` no `genComercial`, escala 0,6 (raio do pódio ≈25 m, cabe no `markDisk` do local; ~178 m de altura). Sem nenhuma luz (janelas e antena apagadas). Detalhes: base e 3 primeiros andares quase intactos, 3 explosões, abandono antigo com ferrugem e pouca vegetação, interiores, ar-condicionado, tubulações, passarelas e letreiros.
- O three embutido é enxuto: não tem `CubeTexture` nem `Object3D`; os modelos usam `Group`, sem `envMap` e metalness ≤ 0,2.
- Peso: ~90 KB a mais no `cidade.html`; sem LOD (se o celular pesar, reduzir pelo `set()` dos modelos).
- **Ruas do estádio e da torre (14/12/2026)**: as ruas px 225 e 315 voltam a atravessar o quarteirão da antiga pista; a px 270 vira a avenida de acesso (sul até o portão do estacionamento, norte até o estádio); duas vias de serviço (py 490) ligam o estacionamento às ruas 225 e 315. O cercado do estacionamento ganhou 3 portões (sul, leste, oeste) e sacos de areia no portão sul. A Torre da AMC ganhou praça de pedra (raio 34 m) que encosta nas ruas. Tudo em `RUAS` (antes de `SOUTH_COLLECTORS`) e no bloco `V11`.
