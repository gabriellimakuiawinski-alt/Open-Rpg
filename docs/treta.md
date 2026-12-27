# Cai pra Treta! (sistema `treta`)
Homebrew do Gabriel, estilo GTA, sem poderes. Regras no `treta.js` (`SIS.treta`, usado pela ficha, loja e mesa), ficha em `ficha-treta.js`/`ficha-treta.css`, tabletop em `mesa-treta.js`. Banco: etapa 45. Dados em `dados.treta`; atributos, PV, PE e inventário nos campos comuns; `f.skills` (Ordem) não é tocado, então trocar de sistema não apaga nada.

## Regras
- Teste: 1d20 por ponto do atributo, fica o maior; treinada +5. Iniciativa: só Agilidade, sem somar nada.
- Atributos começam em 1, 4 pontos, zerar devolve 1; máximo 3 no estágio 1 e 5 a partir do 2.
- PV 8+Vig, +2+Vig por estágio. PE 3+Pre, o resto o mestre dá. CA 10+Agi+treino de Fortitude ou Reflexos. Espaço 5+5×Força.
- 0 PV: morrendo, 3 rodadas para ser levantado. Arquétipos, estágios e armas: ver `treta.js`.

## Decisões (confirmadas pelo mestre em 27/12/2026)
- Atributo 0: 2d20 e fica o pior (como em Ordem). CA usa o maior entre Fortitude e Reflexos.
- Gostosão: escolhe uma das três (Desenrolar, Intimidação ou Desconfiança), mais 3 à escolha.
- Crítico como em Ordem: vale o número do dado, sem bônus; número sozinho = margem com x2; margem acima de 20 na tabela (21, 22, 25, 30) conta como 20; "+9" soma 9 no dano; "x1" não multiplica; multiplicador vale para os dados e, em dano fixo, para o número.
- Levantado volta com 1 PV. Dano não soma Força. Arma com "a/b" na tabela virou dois modos.
- Armas de Ordem fora: repetidas da tabela (Picareta, Shuriken, Estilingue, Pregador pneumático, Espingarda de cano duplo) e amaldiçoadas.

## Travas do mestre (banco, `treta_travas`)
`estagio`, `peMestre`, `ptsMestre`: só o mestre da campanha muda. Não grave esses campos com valor padrão na ficha: o banco tira e a ficha entraria em laço.

Testes: `tools/tests/u/treta.test.js`, `m/perm25.sql`, `e/t80.py`.
