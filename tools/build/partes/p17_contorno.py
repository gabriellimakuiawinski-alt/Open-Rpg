"""31/12/2026: seleção pelo contorno da imagem, alças laterais e token espelhado. O resto fica em mesa-contorno.js.

Token: contorno + alças (CONTORNO.desenha/pega/arrasta). Mapa: continua com o quadrado do canto; sem fundo, ganha o contorno."""

def aplicar(b):
    # desenho espelhado
    b.rep("x.drawImage(mip(m.img,a*v.z*Q),-a/2,-h/2,a,h)", "if(t.esp)x.scale(-1,1);x.drawImage(mip(m.img,a*v.z*Q),-a/2,-h/2,a,h)")
    # seleção
    b.rep("if(!VIEW){const o=(sel&&!canEditTok(sel))?null:(sel||selM);if(o){const r=RC(o),hs=HZ/v.z;x.strokeStyle='#bb99ff';x.lineWidth=2/v.z;x.setLineDash([6/v.z,4/v.z]);x.strokeRect(r.x,r.y,r.w,r.h);x.setLineDash([]);x.fillStyle='#bb99ff';if(sel||!selM.l)x.fillRect(",
          "if(!VIEW&&sel)CONTORNO.desenha(x,v,sel);else if(!VIEW){const o=selM;if(o){const r=RC(o),hs=HZ/v.z;if(!CONTORNO.traca(x,v,o)){x.strokeStyle='#bb99ff';x.lineWidth=2/v.z;x.setLineDash([6/v.z,4/v.z]);x.strokeRect(r.x,r.y,r.w,r.h);x.setLineDash([])}x.fillStyle='#bb99ff';if(!o.l)x.fillRect(")
    b.rep("if(sel){const q=rotH(sel);x.beginPath();x.moveTo(r.x+r.w/2,r.y);x.lineTo(q.x,q.y);x.stroke();x.beginPath();x.arc(q.x,q.y,hs*.55,0,7);x.fill()}}}", "}}")
    # toque nas alças
    b.rep("if(sel&&canEditTok(sel)){const q=rotH(sel);if(Math.hypot(p.x-q.x,p.y-q.y)<HZ/S.v.z){drag={k:'rot'};draw();return}}const o=sel?(canEditTok(sel)?sel:null):(selM&&GER&&!selM.l?selM:null);",
          "if(sel&&canEditTok(sel)){const q=CONTORNO.pega(sel,p,e.pointerType);if(q){drag=q;draw();return}}const o=!sel&&selM&&GER&&!selM.l?selM:null;")
    b.rep("o.s=Math.max(.05,(p.x-o.x)/bw)}else o.z=Math.max(.25,Math.round((p.x-o.x)/S.gs*4)/4);sync()}",
          "o.s=Math.max(.05,(p.x-o.x)/bw)}else CONTORNO.arrasta(drag,p,e.shiftKey);sync()}")
    # tamanho agora é livre: o campo do menu aceita qualquer valor
    b.rep("data-f=z step=.25 min=.25", "data-f=z step=any min=.25")
