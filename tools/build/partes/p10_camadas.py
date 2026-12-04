"""Fase 3 (04/12/2026): camadas independentes e grupos de tokens.

Ganchos do NUCLEO no desenho e no toque: NUCLEO.visivel('mapas'|'interiores'|'grade'|'tokens'|'nevoa'),
NUCLEO.travada('mapas'|'tokens') e NUCLEO.moveu(token, dx, dy). O módulo mesa-camadas.js decide o estado.
A névoa só pode sumir para quem gerencia a mesa (o jogador sempre vê)."""

def aplicar(b):
    # mapas (escondidos só neste aparelho)
    b.rep("S.maps.forEach(m=>{const r=mrect(m),im=(LIB.get(m.i)||{}).img;if(r.x>VX1",
          "S.maps.forEach(m=>{if(!NUCLEO.visivel('mapas'))return;const r=mrect(m),im=(LIB.get(m.i)||{}).img;if(r.x>VX1")
    # interiores = desenho no ponto 'mapas' dos módulos
    b.rep("NUCLEO.desenha('mapas',x,v,Q,VX0,VY0,VX1,VY1);", "if(NUCLEO.visivel('interiores'))NUCLEO.desenha('mapas',x,v,Q,VX0,VY0,VX1,VY1);")
    b.rep("if(S.grid&&g*v.z>=5){", "if(S.grid&&NUCLEO.visivel('grade')&&g*v.z>=5){")
    b.rep("ordT().forEach(t=>{if(VIEW&&t.hid)return;", "ordT().forEach(t=>{if(VIEW&&t.hid)return;if(!NUCLEO.visivel('tokens'))return;")
    b.rep("if(S.fg.length){const L=CAM.f;", "if(S.fg.length&&(VIEW||!GER||NUCLEO.visivel('nevoa'))){const L=CAM.f;")
    # travar: não seleciona
    b.rep("const t=ordT().reverse().find(t=>hit(RCT(t),p));",
          "const t=NUCLEO.travada('tokens')||!NUCLEO.visivel('tokens')?null:ordT().reverse().find(t=>hit(RCT(t),p));")
    b.rep("const m=GER?[...S.maps].reverse().find(m=>hit(mrect(m),p)):null;",
          "const m=GER&&!NUCLEO.travada('mapas')&&NUCLEO.visivel('mapas')?[...S.maps].reverse().find(m=>hit(mrect(m),p)):null;")
    # grupos: quem arrasta um token avisa quanto ele andou
    b.rep("else if(drag.k=='tok'){sel.x=p.x-drag.dx;sel.y=p.y-drag.dy;sync()}",
          "else if(drag.k=='tok'){const ox=sel.x,oy=sel.y;sel.x=p.x-drag.dx;sel.y=p.y-drag.dy;NUCLEO.moveu(sel,sel.x-ox,sel.y-oy);sync()}")
