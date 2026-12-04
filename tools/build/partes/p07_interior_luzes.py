"""Etapas 16 e 17: mapas de interior (mesa-interior.js) e luzes fixas coloridas (mesa-luzes.js).

Desde 04/12/2026 os dois módulos se ligam pelos ganchos do NUCLEO (mesa-nucleo.js): aqui ficam só os
botões, a parede/luz no tabletop e os campos da cena (ints, luzes). Ferramenta nova não precisa de rep().

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    # ---- etapa 16: mapas de interior (mesa-interior.js) ----
    b.rep('<button data-t="wall" data-i="wall" title="Luz e paredes (W)"></button>', '<button data-t="wall" data-i="wall" title="Luz e paredes (W)"></button><button data-t="int" data-i="int" title="Interiores (I)"></button><button data-t="lz" data-i="lz" title="Luzes fixas (L)"></button>')
    b.rep("const PA={wall:", """const PA={int:'<path d="M3 11l9-7 9 7v9H3zM9 20v-6h6v6"/>',lz:'<circle cx="12" cy="10" r="5"/><path d="M9 17h6M10 20h4M12 1v2M3 10H1M23 10h-2"/>',wall:""")
    b.rep("body.jog [data-t=fog],body.jog [data-t=wall],", "body.jog [data-t=fog],body.jog [data-t=wall],body.jog [data-t=int],body.jog [data-t=lz],")
    b.rep("function setTool(t){if(!GER&&(t=='fog'||t=='wall'))return;", "function setTool(t){if(!GER&&(t=='fog'||t=='wall'||NUCLEO.soMestre(t)))return;")
    b.rep("{v:'sel',f:'fog',r:'rul',w:'wall'}[k]", "{v:'sel',f:'fog',r:'rul',w:'wall',i:'int',l:'lz'}[k]")
    b.rep(":tool=='wall'?wallOpts(B):", ":tool=='wall'?wallOpts(B):NUCLEO.F[tool]?NUCLEO.opts(tool):")
    b.rep("else if(tool=='wall')wallDown(p,dbl);", "else if(tool=='wall')wallDown(p,dbl);\nelse if(NUCLEO.F[tool])NUCLEO.down(tool,p,dbl);")
    b.rep("else if(drag.k=='rul')ruler.b=p;else if(drag.k=='fog')", "else if(NUCLEO.F[drag.k])NUCLEO.move(drag.k,p);else if(drag.k=='rul')ruler.b=p;else if(drag.k=='fog')")
    b.rep("if(drag.k=='fog')return fin();const k=drag.k;", "if(NUCLEO.F[drag.k]){const d0=drag;drag=null;NUCLEO.up(d0,w(e));return}if(drag.k=='fog')return fin();const k=drag.k;")
    b.rep("else{x.fillStyle='#242941';x.fillRect(r.x,r.y,r.w,r.h)}});", "else{x.fillStyle='#242941';x.fillRect(r.x,r.y,r.w,r.h)}});\nNUCLEO.desenha('mapas',x,v,Q,VX0,VY0,VX1,VY1);")
    b.rep("if(!VIEW&&(tool=='wall'||S.nt)){", "NUCLEO.desenha('marcas',x,v);if(!VIEW&&(tool=='wall'||S.nt)){")
    b.rep("s.fcol=S.fcol;s.fa=S.fa}WV++;", "s.fcol=S.fcol;s.fa=S.fa;s.ints=S.ints;s.luzes=S.luzes}WV++;")
    b.rep("m:S.maps,w:S.walls.filter(w=>!w.a)}", "m:S.maps,n:S.ints||[],l:S.luzes||[],w:S.walls.filter(w=>!w.a)}")
    b.rep("S.maps=o.m;S.walls=", "S.maps=o.m;S.ints=o.n||[];S.luzes=o.l||[];S.walls=")
    b.rep("maps:S.maps,nt:S.nt,dl:S.dl,lg:", "maps:S.maps,ints:S.ints||[],luzes:S.luzes||[],nt:S.nt,dl:S.dl,lg:")
    b.rep("[...s.maps.map(m=>m.i),", "[...s.maps.map(m=>m.i),...(s.ints||[]).map(o=>o.i),")

    # ---- etapa 17: luzes fixas coloridas (mesa-luzes.js) ----
    b.rep("function lightsData(){const g=S.gs;return S.tok.filter(t=>t.lo&&t.lz>0).map(t=>{", "function lightsData(){const g=S.gs;return NUCLEO.luzes().concat(S.tok.filter(t=>t.lo&&t.lz>0).map(t=>{")
    b.rep("ld:((t.r||0)-90)*Math.PI/180,p:c.p}})}", "ld:((t.r||0)-90)*Math.PI/180,p:c.p}}))}")
    b.rep("gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.7,'rgba(0,0,0,.9)');", "const A=L.a==null?1:L.a;gr.addColorStop(0,`rgba(0,0,0,${A})`);gr.addColorStop(.7,`rgba(0,0,0,${.9*A})`);")
    b.rep("L.p.length,L.p[0]&&L.p[0][0]].join()", "L.p.length,L.p[0]&&L.p[0][0],L.a].join()")
    b.rep("x.drawImage(dcv,L.X,L.Y,dcv.width/L.s,dcv.height/L.s);x.restore()}", "x.drawImage(dcv,L.X,L.Y,dcv.width/L.s,dcv.height/L.s);x.restore();NUCLEO.desenha('luz',x,v,Q,lg)}")
