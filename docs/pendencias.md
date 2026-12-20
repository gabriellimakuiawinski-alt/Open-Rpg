# Pendências e ideias

## Do usuário
- Etapa 21 (Fase 0): SQL rodado e PR #51 mesclado em 03/12/2026. Falta desligar **Allow public access** em Realtime > Settings no painel do Supabase e testar com 2 contas: música, dados, quadro, loja.
- Opcional: ligar a proteção contra senhas vazadas (Authentication, se o plano permitir).

## Diagnóstico e roadmap (03/12/2026)
Diagnóstico completo (estado, problemas A–M, roadmap P0–P3 em fases 0 a 4) no doc "Open RPG — Diagnóstico e roadmap (dez/2026)" (https://claude.ai/artifact/5XQfzxfa7fdoZ915wTrgNs). Fase 0 (P0) feita e publicada: rolagem segura + canais privados (etapa 21). Fase 1 (03/12/2026, PR #53 mesclado, etapa 22 rodada): reconexão salva o pendente antes de recarregar, indicador de conectados, Supabase JS no próprio site + CSP em todas as páginas, limites de tamanho e de ritmo (etapa 22), testes automáticos no GitHub Actions, SQL de desfazer em toda etapa. Fase 2 (03/12/2026): áreas de efeito, câmera suave e atalhos, Central do mestre (etapa 23), histórico da mesa (etapa 24), restaurar cenas de um backup e importar a Central. Núcleo do tabletop organizado (04/12/2026): `build.py` em partes por assunto, cortes por assinatura, ganchos `NUCLEO` (`mesa-nucleo.js`) para ferramentas, camadas e luzes; interior e luzes migrados. **Fase 2 completa.** Ideias do núcleo para depois: botão da barra criado pelo `NUCLEO` (hoje estático), ganchos para campos da cena (hoje `ints`/`luzes` têm rep próprio), atalhos de ferramentas registradas. Ficou para depois: filtrar o tempo real da `ficha.html` (o canal `fichas` recebe toda ficha que o RLS deixa ver; não dá para filtrar "minhas + da campanha" num filtro só) e a proteção contra senhas vazadas (painel).

## Antigo (já rodado)
As etapas 3b a 20 já estão rodadas no projeto (conferido em 30/11/2026); as notas "pendente do usuário" abaixo são históricas.

## Já publicado
Visual dossiê, animações do mapa, ícones SVG, música e efeitos compartilhados, PV/PE/SAN sincronizados, rolagens compartilhadas/secretas, Documentos na ficha, caderno do jogador, exportações, sons e trilha na página inicial.

## Etapa 5 (publicada)
Sistema por campanha (Ordem Paranormal automática / Modular), loja e dinheiro, homebrews com efeito automático, luz do token pelo inventário.
## Etapa 6 (em andamento)
Feito: habilidades de classe, poderes de classe e trilhas do livro básico (130 linhas) + botão "Do livro". **Pendente do usuário:** rodar `schema_etapa6_livro.sql` (depois do etapa5).
Rituais do livro básico: FEITO (82, `schema_etapa6b_rituais.sql`; pendente do usuário rodar). Ideia: aviso de "aprender ritual" a cada NEX do ocultista (hoje ele escolhe em "Do livro").
Origens (26) e poderes paranormais (22) do livro básico: FEITO (`schema_etapa6c_origens.sql`; pendente do usuário rodar). Itens e armas do livro básico (110): FEITO (`schema_etapa6d_itens.sql`; pendente do usuário rodar). Falta: itens amaldiçoados (livro p.144), rituais do Sobrevivendo ao Horror; trilhas/poderes dos outros livros.

Próximos passos possíveis: origens com efeitos prontos, munição gasta ao atacar, rolagens da ficha no log da mesa.

## Ideias (não feitas)
- Rolagens da ficha no log da mesa; imagem do personagem compartilhada ficha↔token; abrir a ficha pelo token.
- Handouts, iniciativa na tela, ping no mapa, backup, PWA.
- Pacote de sistema **Ordem Paranormal** (escolher sistema muda a ficha; rituais em poderes; catálogo de itens/armas). Dados ficam no Supabase atrás de login, não no repositório. Precisa do PDF do usuário.
- Loja de créditos, bot do Discord, quadro de investigação.
- Tokens PNG: já funcionam (imagens da biblioteca).
Quadro de investigação (PR do quadro): FEITO (`schema_etapa7_quadro.sql`; pendente do usuário rodar). Ideias: mover papéis de outros jogadores, anexar PDF, texto sobre os fios, revelar um papel a um jogador só.
Feito em 27/10/2026: itens amaldiçoados, ritual por NEX, Ameaças da Realidade (18), condições, perigos e cálculos. Ainda não catalogado do livro: descrição das perícias (cap. 2), ações e manobras de combate (cap. 4), Aliados (p.170), regras opcionais (p.171), gerador de missões, sanidade/exposição, entidades do Outro Lado e o mundo de OP (lore). Rituais do Sobrevivendo ao Horror: fora de escopo por ora.

## Complementos (27/10/2026, em andamento)
Feito: estrutura (escolha na campanha, etiqueta SaH, filtro) e os 91 itens do SaH (armas, munição, modificações, acessórios, explosivos, operacionais, medicamentos, paranormais e amaldiçoados). **Pendente do usuário:** rodar `schema_etapa13_sah_itens_celular.sql`.
Falta do SaH: origens (20), poderes gerais (34), poderes paranormais (8), rituais (16, confirmar se entram), poderes e trilhas de classe, conferir a classe Sobrevivente, criaturas (12) e Ameaças da Realidade, regras opcionais (evolução por patentes, limite de itens vestidos etc.). Depois: livros dos arquivos secretos. Pontos a confirmar do livro: Revólver compacto (dano P), Bastão policial (alcance Curto), categoria da Lente de Revelação (inferida) e ficha do Fuzil Alheio (inferida).

**31/10/2026:** SaH completo no site (etapa 15): origens, poderes gerais, poderes e trilhas de classe, Sobrevivente pelo livro, paranormais, rituais, bestiário e regras novas/opcionais. SQL rodado em 31/10/2026 (pelo MCP). Regras opcionais: só "limite de itens vestidos" tem aviso automático; as outras ficam marcadas na campanha e explicadas em `regras.html`.

## Search For Light (28/10/2026)
Feito: sistema `sfl` (ficha automática, classes, trilhas, origens, linhas de poder, armas com crítico por arma, catálogo e loja em euro). **Pendente do usuário:** rodar `schema_etapa14_sfl_celular.sql` no Supabase (libera o sistema 'sfl'). Falta: base da campanha, bestiário/infectados únicos, chefes, veículos, rolagens no log da mesa, token com Medo/Infecção. Valores [PROPOSTA] do sistema podem mudar após a mesa de teste (regenerar `sfl-dados.js`).

## Mapas de interior (04/11/2026)
Feito (etapa 16, SQL já rodado pelo MCP). Ideias: telhado some sozinho quando um personagem entra; paredes e luz próprias do interior; esconder a imagem do interior do jogador até tirar o telhado.

## Varredura de 30/11/2026 (feito e o que ficou)
Feito: ver histórico no doc de contexto do projeto e a etapa 20 em docs/banco.md. Ficou como ideia (não mexi por risco/benefício):
- Tabletop: o salvamento compara a mesa inteira (todas as cenas, inclusive névoa) a cada mudança (`diffs()` em `nuvem.js`). Com muitas cenas de névoa grande pode pesar no celular; dá para comparar só a cena atual quando a mudança é só de token.
- Tabletop: o tempo real de `tokens` e `mapas_cena` não tem filtro por mesa (o banco já filtra pelo RLS, o cliente ignora o resto). Só pesa com muitas mesas abertas ao mesmo tempo.
- Supabase: "Leaked password protection" (senhas vazadas) é uma opção do painel Auth, não SQL.

## Fase 3 (04/12/2026, em andamento)
- **Quadro de investigação v2** (etapa 25, PR da Fase 3): etiquetas, busca, linha do tempo, nota privada, revelar para um jogador, fios com estilo/cor/texto, histórico de descobertas. Etapa 25 rodada e publicada (04/12/2026). Ficou de fora: áudio no quadro (o prompt cita; precisa decidir se vai no Storage).
- **Ambientação** (etapa 26, `mesa-ambiente.js`): clima e partículas com qualidade, hora do dia, até 4 sons de ambiente juntos, transição suave, presets. Etapa 26 rodada e publicada (04/12/2026). Ideias: clima por cena (hoje é da mesa), som de chuva sintetizado sem arquivo.
- **Direção cinematográfica** (etapa 27, `mesa-cinema.js`): sequências do mestre, prévia, mostrar a todos, pular e reduzir movimento. Etapa 27 rodada e publicada (04/12/2026). Falta: vídeo (precisa de tipo de arquivo novo e limite no Storage).
- **Grupos e camadas** (`mesa-camadas.js`, sem SQL): camadas por aparelho (mostrar/esconder, travar) e grupos de tokens que andam juntos. **Fase 3 completa** (falta só vídeo no cinematográfico e áudio no quadro).
- **Fase 4 — editor universal de sistemas** (etapa 28): `sistema.html` + `formula.js` + `sistema-proprio.js`. Etapa 28 rodada e publicada (04/12/2026). Ideias: rolagem do sistema próprio no log da mesa, condições e listas (poderes/itens) definidas pelo sistema.
- **Áudio espacial** (etapa 29): fontes de som no mapa com volume pela distância. Etapa 29 rodada e publicada (04/12/2026).
- **Temas, janelas e tutorial** (sem SQL): `temas.js`, `tutorial.js`, `mesa-janelas.js`.
- **Névoa no servidor** (etapa 30, `mesa-ladrilhos.js`): o mestre corta o mapa em pedaços e o jogador só baixa os pedaços que a névoa mostra (escolha do usuário: "mapa em pedaços"). Ideias: contar também a escuridão; tirar o mapa inteiro de quem já tinha baixado antes do corte (hoje só ao recarregar).
- Falta da Fase 4: dividir a cidade (`cidade.html` reaberto em 06/12/2026, botão só em campanha SFL; dá para testar).

## Estado em 04/12/2026 (fim do dia)
- Fases 0 a 3 do roadmap feitas e publicadas; Fase 4 publicada menos dois itens. **Todos os SQLs até a etapa 29 estão rodados** (conferido no banco).
- **Névoa no servidor feita** (etapa 30). Etapa 30 rodada pelo MCP em 04/12/2026 (conferido: 4 colunas, 3 funções, 3 políticas do Storage).
- Falta (decisão do usuário): **dividir `cidade.html`** (mapa reaberto em 06/12/2026; botão só nas campanhas SFL).
- Pendente no painel do Supabase: desligar "Allow public access" em Realtime > Settings; opcional: proteção contra senhas vazadas.
- SQL pelo celular: o editor do Supabase acrescenta `_crypto_aead_det_decrypt` no fim do texto colado; avise o usuário para apagar antes do Run.

## Mapa da cidade SFL 2 (07/12/2026)
Feito (sem SQL): bases das facções, territórios com níveis, interruptor de territórios para os jogadores, subsolo dos Anárquicos, castelo secreto fora da cidade (docs/cidade.md, pacote v9). Ideias: interiores prontos (cenas) para os prédios da Base, a fortaleza e o salão das assembleias; NPCs de exemplo (Andres Vaher, Armin Välk, Kaur Sild, Jaan Raud, Tanel Kivisaar) como marcadores escondidos; desenhar a área de influência com polígono em vez de círculo. Dividir o `cidade.html` continua pendente.

## SFL livro do Jogador V1.2 completo (08/12/2026)
Feito: catálogo V1.2 (10 classes de infectado, classes humanas, trilhas e origens conferidas), motor `sfl-motor.js`, ficha e mesa (ver `docs/sfl/motor-v12.md`), etapa 31 no banco. **Rodar a etapa 31** (`schema_etapa31_sfl_acoes_celular.sql`) antes de publicar. Decisões abertas para o mestre confirmar: faixa da Infecção depois de pagar, reação fixa 10 com empate do defensor, volta com 9 da transformação, números sugeridos dos infectados. Ideias: base com cômodos e materiais, bestiário do SFL com fichas do mestre, zonas de escuridão e UV desenhadas no mapa, reputação mudando preço na loja.


## Cidade: só o descoberto aparece para o jogador (08/12/2026)
Feito (sem SQL): caixa "Descoberto pelos jogadores" nos locais, botões por bairro, lista/busca/Explorar de perto filtrados, versão pública só com o descoberto (docs/cidade.md, v10). O mestre precisa abrir o mapa uma vez para regravar a versão dos jogadores. Ideia: marcar descoberto também em NPCs e rotas.

## Chamadas de voz e vídeo — etapa A, perfil (11/12/2026)
Plano completo no doc "claude/plano-chamadas.md" do Projeto (SFU da Cloudflare, até 10 pessoas, chamada que segue em segundo plano, canais de voz). Feito: etapa 35 (foto da conta, nome, apelido por campanha; `conta.html`). Próximas: B (configurações de voz), C (casca da campanha e canais), D (chamada), E (câmera e tela), F (integração com a mesa).

## Cobertura adicional SFL V1.2 (etapa 39)
- Aplicar migração 39 no Supabase de produção após verificar CI. A plataforma não executa migrações automaticamente.
- Completar automação específica dos efeitos dos poderes ainda narrativos/manuais, ações extras, movimentos e controle espacial (alcance, cones, duração e consumo UV). Ver `docs/sfl/motor-v12.md`.
- Conferir fluxo da loja/ficha/mesa e leitor em navegador real antes de promover para produção.
