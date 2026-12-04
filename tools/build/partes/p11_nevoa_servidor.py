"""Fase 4 (04/12/2026, etapa 30): névoa no servidor (mapa em pedaços, mesa-ladrilhos.js).

No aparelho do jogador, um mapa cortado vira uma tela (canvas) montada com os pedaços abertos, que pode ser
menor que o mapa (limite de memória do celular). O tamanho real fica em im.lw/im.lh: o mapa ocupa o mesmo
lugar e a grade continua igual."""

def aplicar(b):
    b.rep("w:(ok?im.width:500)*m.s,h:(ok?im.height:500)*m.s}",
          "w:(ok?(im.lw||im.width):500)*m.s,h:(ok?(im.lh||im.height):500)*m.s}")
