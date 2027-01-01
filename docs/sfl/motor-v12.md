# Search For Light na mesa — livro do Jogador V1.2 (08/12/2026)

Como o Open RPG aplica as regras do livro V1.2. Regras de jogo: os outros arquivos desta pasta. Aqui: onde cada regra mora no código, o que é automático e o que fica com o mestre.

## Arquivos
| Arquivo | O que faz |
|---|---|
| `sfl-dados.js` | catálogo gerado por `tools/livro/gerar_sfl_dados.py` (classes, trilhas, origens, armas, itens, modificações, receitas e `docs/sfl/poderes-v12.json`) |
| `docs/sfl/poderes-v12.json` | as 10 classes de infectado (90 opções de nível, 120 habilidades de trilha). A mecânica de cada poder (`teste`, `dano`, `alcance`, `cura`…) entra por `tools/livro/poderes_v12_regras.py` |
| `sfl-regras.js` | `SIS.sfl`: ficha base (atributos, perícias, Vida, Fôlego, espaços, itens, modificações, parkour) |
| `sfl-motor.js` | `SIS.sflm`: regras do V1.2 usadas pela ficha **e** pela mesa (funções puras, não gravam nada) |
| `ficha-sfl.js` | a ficha (criação, quem você era, classe de infectado, habilidade própria, combate, condições, descanso) |
| `mesa-sfl.js` | a mesa (painel do token, ações com alvo, reações, Infecção 10, pedido de teste, painel do mestre) |
| `schema_etapa31_sfl_acoes.sql` | banco: ações, segredo da ficha e travas do mestre |

## O motor (`SIS.sflm`)
- **Tempo de jogo** (`relogio(camp)`): `campanhas.config.sfl = {cena, sessao, dia, hora, rodada, alerta, fechado, escuro, uv, base{energia,comida,uv,moral}, rep{facção: −3..+3}}`. Só o mestre grava (RLS de `campanhas`).
- **Usos limitados**: `ficha.sfl.usos[chave] = {c, s, d}` (cena, sessão, dia). "1 vez por cena" compara com a cena atual; "Nova cena" e "Nova sessão" no painel do mestre liberam de novo.
- **Poder** (`usarPoder`): custo em Infecção, fraqueza da classe que cobra no uso (Espinho −1 PV, Veloz −1 Fôlego e trava com Fôlego 0, Eco Alerta +1, Mente enxaqueca, Carne Viva +1 ao curar, uma vez por cena), Medo do poder, +2 no teste com Infecção 3 a 5, dado de descontrole com 6 a 9 (d12, d10, d8, d6; no máximo perde a rodada) e transformação em 10. Fraquezas de fim de cena (Predador, Toxina) no botão "Fim de cena" da ficha.
- **Tipo de teste do poder** (cap. 7): `ataque` = atributo da arma (Corpo perto, Reflexo longe) + treino de Vontade, o alvo reage; `mente` = Presença + Vontade contra DT (humanos rolam Vontade); `livre` = sem teste.
- **Habilidade própria** (cap. 8): molde, mutações (1 no grau 1, 2 nos graus 2 e 3), fraqueza; custo = 1 + mutações. `sfl.hpOk` guarda a versão aprovada pelo mestre: mudou depois, volta a pedir aprovação. Grau 2 no marco 6 e grau 3 no 8, ocupando a escolha do marco.
- **Criação** (`criacao`): 10 pontos (máx. 4), perícias sem repetir (2 da origem, 2 da classe e 1 livre; Técnico 2 livres), arma especial (2 no Militar), classe de infectado com a opção do Nível 1, habilidade própria aprovada, segredo e última lembrança.
- **Ataque** (`golpe` → `rolaGolpe` → `resolve`): bônus de trilha e de poder (Corte limpo, Rastreador, Ponta certa, Mão firme, Faca nas costas, Golpe rápido, Tiro certeiro, Garras…), desvantagens (Medo 3+ em qualquer ataque à distância, tiro depois de correr, sem Fôlego no corpo a corpo), munição, Alerta. **Quem ataca rola o ataque e o dano** (normal e crítico); o alvo só escolhe a reação.
- **Reações** (`reacoes`): esquiva (gasta Fôlego; Pé leve, Evasão, Reflexo felino), bloqueio e contra-ataque só contra corpo a corpo, Escapa por pouco, não reagir. Empate favorece quem defende. Crítico que erra não faz nada. Bloqueio reduz antes, armadura depois, dano nunca abaixo de 0. "1 natural" é **qualquer** dado da reserva mostrando 1 num ataque que falhou.
- **Munição** (`municaoDe`): pente (`carga`) das pistolas, revólveres, cano duplo e pump; balas da reserva nas armas sem pente no livro (rifle, fuzil, submetralhadora); flechas da reserva (metade volta depois da luta); arremesso gasta a própria arma (faca e machadinha de arremesso voltam). Rajada gasta 2. Recarga lenta = ação e movimento (Recarga rápida e Carregador rápido mudam).
- **Condições**: sangramento (vale o maior), queimando e veneno (por rodadas), atordoado, lento, preso, agarrado, derrubado, caído (0 PV, 3 rodadas), estabilizado. "Próxima rodada" (mestre) aplica o dano e desconta as durações.

## Ações na mesa (etapa 31)
1. Quem ataca escolhe o alvo no menu do token e clica Atacar (ou Usar poder). A mesa grava munição/custo na própria ficha (`sfl_ajustar`) e cria a ação em `sfl_acoes` com as rolagens.
2. O dono da ficha atacada (ou o mestre, por NPC, token sem ficha ou jogador ausente) vê no botão **SFL** e escolhe a reação. Contra o Viral (2 ataques), escolhe a qual reagir; o outro vai contra 10.
3. `sfl_responder` grava os efeitos na mesma transação que fecha a ação: só uma resposta vale (dois cliques não aplicam duas vezes) e a ficha muda só nos campos do efeito.
4. Infecção 10 abre uma janela: os outros jogadores intervêm (Segurar a mão, Segurar o dom, Carregar juntos, Cura para tudo, Vacina, laço humano, estabilizador) e rolam a Persuasão do grupo; quem se transforma rola Vontade DT 15. Se a Infecção cair abaixo de 10, não há transformação. Se não voltar, o mestre registra: morreu ou infectado para sempre.
5. O mestre pede testes (DT visível ou escondida; dois ou mais = teste em grupo, passa com metade ou mais).

## Decisões abertas (o livro deixa para o mestre) — valores atuais em `ADJ` no `sfl-motor.js`
- A faixa da Infecção (+2, descontrole) vale **depois** de pagar o custo do poder.
- Ataque sem reação contra personagem vence a reação fixa **10** com 11 ou mais (empate favorece quem defende). Contra infectado comum, que não reage, acerta com **10 ou mais** (texto do livro).
- Quem resiste à Infecção 10 volta com **9**.
- Os números dos infectados (Comum, Viral, Volátil, Brutamonte, Único) no "Criar infectado" são **sugestão**: o livro do jogador não traz a ficha deles. O mestre ajusta na ficha do NPC.

## O que fica com o mestre
O efeito de um susto, a DT, se o lugar é seguro no descanso longo, quem ouve barulho em lugar fechado, o que é um laço humano marcante, efeitos narrativos das habilidades (pistas, rotas, favores) e qualquer habilidade própria que surpreenda a cena (ajuste manual de dano/cura no menu do token, com registro no log).

## Etapa 39 — cobertura adicional do livro e leitor
- O mestre inicia a contagem com **Próxima rodada**. A partir da rodada 1, ataques/poderes de ação, recargas de ação ou movimento e reações registram usos por cena/sessão/rodada. Nova cena/sessão volta a 0. Arrastar tokens continua livre (exploração e reposicionamento pelo mestre); movimento completo, ações livres e habilidades especiais que concedem ações adicionais ainda requerem adjudicação.
- Descontrole: ao tirar o máximo do dado, o poder paga o custo mas não resolve o efeito; a marca bloqueia o resto da rodada. Medo 5 registra pânico ao avançar a rodada (congela ou foge, decisão do mestre); reativa depois de cair abaixo de 5.
- **Novo dia** (de exploração) consome uma Ração e uma Água (garrafa) por PJ; sem suprimento, registra desvantagem e, a partir do segundo dia consecutivo sem um dos recursos, retira 1d4 PV sem armadura. **Processar suprimentos** permite repetir o processamento se alguma ficha falhar (o mesmo dia por ficha não é cobrado duas vezes). Não altera NPCs. Abrigo/frio continua decisão do mestre.
- Em **zona UV**, selecione o token no centro e informe raio em quadrados; afeta os tokens no mapa/cena atual e pode ser removida. O modo UV geral permanece disponível. Sombra e fraqueza UV da habilidade aprovada recebem dano por rodada; Voláteis recebem 1d6. Impedir avanço, formas de cone, duração e consumo de pilha/granada permanecem responsabilidade do mestre.
- Energia 0 zera Luz UV da base. Comida 0 reduz Moral em 1 a cada novo dia (critério de implementação, não valor explícito do livro). O mestre restaura recursos quando apropriado.
- Loja SFL pode ser vinculada a uma facção da reputação da campanha. Gabriel aprovou +3 = 80%, 0 = 100%, −3 = 140%, interpolação linear em cada lado e preço unitário arredondado a centavos. Compra recalcula no banco; outros sistemas e lojas sem vínculo mantêm o preço normal.
- Poderes com armadura ganham condição por cena; outros efeitos sem teste aparecem na orientação do log. O catálogo não é um motor universal de efeitos: controle, área, deslocamento, levantar aliados, efeitos narrativos e transferências positivas de infecção pedem tratamento manual até implementação específica.
- Livro público: `livro-sfl.html` usa PDF.js local para renderizar uma página por vez, com contagem de páginas, metadados, sumário e links internos obtidos do PDF. O livro atual é V1.3 (31/12/2026, 54 páginas); a ficha ainda não tem Pilotagem, veículos (cap. 14) nem a base do cap. 15. Para publicar qualquer versão nova, substitua somente `livros/sfl.pdf` (mesmo nome e caminho); não há imagens a gerar nem números de páginas no código. Sem download do livro ou da biblioteca ao iniciar ficha/mesa. Ver `docs/sfl/livro.md`.
