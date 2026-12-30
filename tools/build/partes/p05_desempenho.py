"""Desempenho: mipmaps, desenhar só o visível, token leve no envio, névoa e escuridão em cache com margem, modo Leve.

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    # ---- desempenho: mipmaps das imagens, só desenha o que está na tela, tokens leves no envio ----
    b.rep("let rq=0;function draw(){",
        "const MIPC=new WeakMap;/* cópias reduzidas (metade, um quarto...) das imagens grandes: desenhar uma imagem 5000px em 300px a cada quadro trava celular */\n"
        "function mip(im,w){w=Math.max(w,24);if(!(im.width>w*2)||im.width<256)return im;let L=MIPC.get(im);if(!L){L=[im];MIPC.set(im,L)}let i=0,novo=0;"
        "while(L[i].width>w*2){if(!L[i+1]){if(novo){draw();break}const p=L[i],c=document.createElement('canvas');c.width=Math.max(1,p.width>>1);c.height=Math.max(1,p.height>>1);const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(p,0,0,c.width,c.height);L.push(c);novo=1}i++}return L[i]}\n"
        "let rq=0;function draw(){")
    b.rep("S.maps.forEach(m=>{const r=mrect(m),im=(LIB.get(m.i)||{}).img;if(im&&im.complete&&im.width)x.drawImage(im,r.x,r.y,r.w,r.h);",
        "const VX0=-v.x/v.z,VY0=-v.y/v.z,VX1=(cw-v.x)/v.z,VY1=(ch-v.y)/v.z;\nS.maps.forEach(m=>{const r=mrect(m),im=(LIB.get(m.i)||{}).img;if(r.x>VX1||r.y>VY1||r.x+r.w<VX0||r.y+r.h<VY0)return;if(im&&im.complete&&im.width)x.drawImage(mip(im,r.w*v.z*Q),r.x,r.y,r.w,r.h);")
    b.rep("cx=t.x+bw/2,cy=t.y+bw/2,by=t.y+bw+3;x.globalAlpha=",
        "cx=t.x+bw/2,cy=t.y+bw/2,by=t.y+bw+3;if(t.x+bw<VX0-3*g||t.x>VX1+3*g||t.y+bw+24<VY0||t.y-g>VY1)return;x.globalAlpha=")
    b.rep("x.drawImage(m.img,-a/2,-h/2,a,h)", "x.drawImage(mip(m.img,a*v.z*Q),-a/2,-h/2,a,h)")
    b.rep("const b=await paraImagemOk(q);if(!b){toast('Formato não aceito: '+q.name);continue}",
        "let b=await paraImagemOk(q);if(!b){toast('Formato não aceito: '+q.name);continue}if(fk!='map')b=await reduzTok(b);")
    b.rep("async function paraImagemOk(f){",
        "/* token não precisa de mais que 512px: arquivo menor = carrega mais rápido e gasta menos memória */\n"
        "async function reduzTok(b){try{if(b.type=='image/gif')return b;const bm=await createImageBitmap(b),k=512/Math.max(bm.width,bm.height);if(!(k<1)){bm.close&&bm.close();return b}const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bm.width*k));c.height=Math.max(1,Math.round(bm.height*k));const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();return await new Promise(r=>c.toBlob(x=>r(x&&x.size<b.size?x:b),'image/webp',.9))}catch(e){return b}}\n"
        "async function paraImagemOk(f){")

    # ---- desempenho: névoa e escuridão em cache com margem (arrastar o mapa não redesenha tudo a cada quadro) ----
    b.rep("let rq=0;function draw(){",
        "const CAM={f:{},d:{}};let CAMT=0;\n"
        "function camada(L,c,sig,k,cw,ch,v,paint){const X0=-v.x/v.z,Y0=-v.y/v.z,VW=cw/v.z,VH=ch/v.z;"
        "if(sig!==L.sig||!(v.z/L.z<1.25&&L.z/v.z<1.25)||X0<L.X||Y0<L.Y||X0+VW>L.X+L.W||Y0+VH>L.Y+L.H){"
        "L.sig=sig;L.z=v.z;L.X=X0-VW*.25;L.Y=Y0-VH*.25;L.W=VW*1.5;L.H=VH*1.5;let s=v.z*k;const mx=4096/Math.max(L.W*s,L.H*s);if(mx<1)s*=mx;L.s=s;"
        "const a=Math.max(1,Math.round(L.W*s)),b=Math.max(1,Math.round(L.H*s));if(c.width!=a||c.height!=b){c.width=a;c.height=b}paint(s,-L.X*s,-L.Y*s)}"
        "else if(L.z!=v.z){clearTimeout(CAMT);CAMT=setTimeout(()=>{CAM.f.sig=CAM.d.sig=null;draw()},200)}}\n"
        "let rq=0;function draw(){")
    b.rep("sz(cv,Q);const rf=sz(fcv,QF),rd=sz(dcv,QD);", "sz(cv,Q);")
    b.rep("sig=[cw,ch,QD,v.x,v.y,v.z,WV,lg.map(", "sig=[QD,WV,lg.map(")
    b.rep("if(rd||sig!=DK){DK=sig;drawDarkLayer(lg,v,QD)}x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=pv?S.dl:Math.min(S.dl,.6);x.drawImage(dcv,0,0,cv.width,cv.height);x.restore()}",
        "if(sig!==DK){DK=sig;CAM.d.sig=null}camada(CAM.d,dcv,sig,QD,cw,ch,v,(s,ox,oy)=>drawDarkLayer(lg,{z:s,x:ox,y:oy},1));const L=CAM.d;x.save();x.setTransform(v.z*Q,0,0,v.z*Q,v.x*Q,v.y*Q);x.globalAlpha=pv?S.dl:Math.min(S.dl,.6);x.drawImage(dcv,L.X,L.Y,dcv.width/L.s,dcv.height/L.s);x.restore()}")
    b.rep("const fkey=[cw,ch,QF,v.x,v.y,v.z,WV,S.fcol].join();if(rf||fkey!=FK){FK=fkey;f.setTransform(1,0,0,1,0,0);f.globalCompositeOperation='source-over';f.clearRect(0,0,fcv.width,fcv.height);f.setTransform(v.z*QF,0,0,v.z*QF,v.x*QF,v.y*QF);S.fg.forEach(",
        "const fkey=[QF,WV,S.fcol].join();if(fkey!==FK){FK=fkey;CAM.f.sig=null}if(S.fg.length)camada(CAM.f,fcv,fkey,QF,cw,ch,v,(sc,ox,oy)=>{f.setTransform(1,0,0,1,0,0);f.globalCompositeOperation='source-over';f.clearRect(0,0,fcv.width,fcv.height);f.setTransform(sc,0,0,sc,ox,oy);S.fg.forEach(")
    b.rep("else f.fill(P)})}\nif(S.fg.length){x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=pv?1:S.fa;x.drawImage(fcv,0,0,cv.width,cv.height);x.restore()}",
        "else f.fill(P)})});\nif(S.fg.length){const L=CAM.f;x.save();x.globalAlpha=pv?1:S.fa;if(Math.abs(v.z*Q/L.s-1)<1e-6){x.setTransform(1,0,0,1,0,0);x.drawImage(fcv,Math.round((L.X*v.z+v.x)*Q),Math.round((L.Y*v.z+v.y)*Q))}else{x.setTransform(v.z*Q,0,0,v.z*Q,v.x*Q,v.y*Q);x.drawImage(fcv,L.X,L.Y,fcv.width/L.s,fcv.height/L.s)}x.restore()}")

    b.rep("S.q=COARSE||(navigator.hardwareConcurrency||4)<=4?'l':'n';", "S.q=COARSE||window.LEVE||(navigator.hardwareConcurrency||4)<=4?'l':'n';")

    # ---- nitidez (30/12/2026): no modo Leve a tela era desenhada a 1 ponto por px de CSS e esticada (borrão em celular de tela densa).
    # Parado: pontos reais da tela (até 3x, 8 milhões de pontos). Em movimento: leve. Névoa e escuridão seguem na resolução de antes. ----
    b.rep("let rq=0;function draw(){",
        "const NIT={u:-1e9,t:0,f:0};function nitQ(cw,ch){const d=window.devicePixelRatio||1,leve=S.q!='n',cheio=Math.max(1,Math.min(d,3,Math.sqrt(8e6/Math.max(1,cw*ch)))),mov=Math.min(cheio,leve?1.25:2),n=performance.now(),g=n-NIT.u;NIT.u=n;"
        "clearTimeout(NIT.t);if(cheio<=mov||NIT.f||g>140){NIT.f=0;return cheio}NIT.t=setTimeout(()=>{NIT.f=1;draw()},180);return mov}\n"
        "let rq=0;function draw(){")
    b.rep("Q=S.q=='n'?Math.min(window.devicePixelRatio||1,2):1,QF=S.q=='n'?Q:Q*.5,QD=Q*.5;",
        "Q=nitQ(cw,ch),QB=S.q=='n'?Math.min(window.devicePixelRatio||1,2):1,QF=S.q=='n'?QB:QB*.5,QD=QB*.5;")
    b.rep("Leve usa menos memória e processador. Se a imagem ficar borrada, use Normal.", "Leve usa menos memória e processador: a imagem fica mais simples enquanto você arrasta e nítida quando para.")
