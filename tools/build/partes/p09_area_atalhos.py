"""Fase 2: áreas de efeito na régua (mesa-area.js) e atalhos personalizáveis (mesa-camera.js).

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    # ---- áreas de efeito na régua (mesa-area.js, 03/12/2026) ----
    b.rep("if(ruler){const{a,b}=ruler,q=", "if(window.AREA)AREA.outras(x,v);if(ruler&&!(window.AREA&&AREA.desenha(x,v,g,ruler))){const{a,b}=ruler,q=")
    b.rep("else if(drag.k=='rul')ruler.b=p;", "else if(drag.k=='rul'){ruler.b=p;window.AREA&&AREA.envia(ruler)}")
    b.rep("`<h5>Régua</h5><p class=m>Arraste no mapa para medir. Cada quadrado vale ${S.gm} m (mude em Ajustes).</p>`", "(window.AREA?AREA.opts():`<h5>Régua</h5><p class=m>Arraste no mapa para medir. Cada quadrado vale ${S.gm} m (mude em Ajustes).</p>`)")

    # ---- atalhos personalizáveis (mesa-camera.js, 03/12/2026) ----
    b.rep("const m={v:'sel',f:'fog',r:'rul',w:'wall',i:'int',l:'lz'}[k];", "const m=(window.ATALHOS?ATALHOS.mapa():{v:'sel',f:'fog',r:'rul',w:'wall',i:'int',l:'lz'})[k];")
