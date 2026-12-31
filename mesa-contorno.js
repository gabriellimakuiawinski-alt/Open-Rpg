/* mesa-contorno.js — seleção que segue o desenho, alças laterais e espelhar (31/12/2026). window.CONTORNO.
   - A seleção de um token contorna a imagem sem fundo (acompanha giro, caído e espelho). Imagem com fundo: o retângulo dela.
   - Alças dos dois lados mudam o tamanho; o lado oposto fica parado. Passou para o outro lado: o token vira espelhado e volta a crescer.
   - Botão de baixo espelha no lugar, com o mesmo tamanho. Bolinha de cima gira. Espelhado fica em t.esp (vai sozinho para `dados` do token no banco).
   CONTORNO.traca(x,v,o,{cor,larg,fundo,traco}) contorna um token (ou mapa sem fundo) com outra cor: usado pelo laço e pelos grupos.
   O contorno é calculado uma vez por imagem, no primeiro uso (até 768 px, com precisão menor que um ponto). */
(function(){
  'use strict';
  const LADO=768,ALFA=40,M=new WeakMap,COR='#ff4655';
  const pronta=im=>im&&im.complete&&im.width&&im.height;

  /* ---------- contorno da imagem: {p:Path2D em px do molde, w, h, u0,v0,u1,v1 (0..1), cheio} ---------- */
  function forma(im){
    const k=(im.src||'')+'|'+im.width+'x'+im.height;let o=M.get(im);if(o&&o.k===k)return o.f;
    let f=null;try{f=calcula(im)}catch(e){f=null}
    M.set(im,{k,f});return f}
  function calcula(im){
    const e=Math.min(1,LADO/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*e)),h=Math.max(1,Math.round(im.height*e)),c=document.createElement('canvas');
    c.width=w;c.height=h;const q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(im,0,0,w,h);
    const D=q.getImageData(0,0,w,h).data,W=w+2,H=h+2,N=W*H,A=new Uint8Array(N),fora=new Uint8Array(N),pil=[0];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)A[(y+1)*W+x+1]=D[(y*w+x)*4+3];
    /* o que é transparente e liga na borda está fora; buraco fechado conta como desenho (igual ao toque) */
    fora[0]=1;const poe=i=>{if(!fora[i]&&A[i]<=ALFA){fora[i]=1;pil.push(i)}};
    while(pil.length){const i=pil.pop(),x=i%W;if(x)poe(i-1);if(x<W-1)poe(i+1);if(i>=W)poe(i-W);if(i<N-W)poe(i+W)}
    for(let i=0;i<N;i++)if(!fora[i]&&A[i]<=ALFA)A[i]=255;
    /* quadrados marchantes: aresta de cima da célula = 2i, da esquerda = 2i+1; prox liga uma aresta à seguinte */
    const L=ALFA+.5,prox=new Int32Array(N*2).fill(-1);
    for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){
      const i=y*W+x,n=(A[i]>L?1:0)|(A[i+1]>L?2:0)|(A[i+W+1]>L?4:0)|(A[i+W]>L?8:0);if(!n||n==15)continue;
      const T=2*i,E=2*i+1,R=2*(i+1)+1,B=2*(i+W);
      switch(n){case 1:prox[E]=T;break;case 2:prox[T]=R;break;case 4:prox[R]=B;break;case 8:prox[B]=E;break;
        case 3:prox[E]=R;break;case 6:prox[T]=B;break;case 12:prox[R]=E;break;case 9:prox[B]=T;break;
        case 14:prox[T]=E;break;case 13:prox[R]=T;break;case 11:prox[B]=R;break;case 7:prox[E]=B;break;
        case 5:prox[E]=T;prox[R]=B;break;case 10:prox[T]=R;prox[B]=E;break}}
    const pt=a=>{const i=a>>1,x=i%W,y=(i/W)|0,j=a&1?i+W:i+1,s=(L-A[i])/(A[j]-A[i]);return a&1?[x-.5,y+s-.5]:[x+s-.5,y-.5]};
    const voltas=[];
    for(let a=0;a<prox.length;a++){if(prox[a]<0)continue;
      const P=[];let b=a;while(b>=0&&prox[b]>=0){P.push(pt(b));const n=prox[b];prox[b]=-1;b=n}
      if(P.length<3)continue;
      let ar=0;for(let i=0,j=P.length-1;i<P.length;j=i++)ar+=P[j][0]*P[i][1]-P[i][0]*P[j][1];
      voltas.push({P,ar:Math.abs(ar)/2})}
    if(!voltas.length)return null;
    /* sujeira solta do recorte (pontinhos) não vira contorno; o pedaço maior sempre fica */
    const maior=Math.max(...voltas.map(o=>o.ar)),min=Math.min(maior,w*h*.0002),p=new Path2D;
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,area=0;
    for(const o of voltas){if(o.ar<min)continue;area+=o.ar;
      const P=enxuga(alisa(alisa(o.P)));P.forEach(([a,b],i)=>{i?p.lineTo(a,b):p.moveTo(a,b);if(a<x0)x0=a;if(a>x1)x1=a;if(b<y0)y0=b;if(b>y1)y1=b});p.closePath()}
    return{p,w,h,u0:Math.max(0,x0/w),u1:Math.min(1,x1/w),v0:Math.max(0,y0/h),v1:Math.min(1,y1/h),cheio:area>=w*h*.985}}
  /* tira o serrilhado de recorte duro */
  const alisa=P=>P.length<8?P:P.map((b,i)=>{const a=P[i?i-1:P.length-1],c=P[i<P.length-1?i+1:0];return[(a[0]+2*b[0]+c[0])/4,(a[1]+2*b[1]+c[1])/4]});
  /* pontos em linha reta não precisam existir (menos trabalho a cada quadro) */
  function enxuga(P){
    if(P.length<8)return P;const R=[P[0]];let a=0;
    for(let i=2;i<P.length;i++){
      const[ax,ay]=P[a],[bx,by]=P[i],dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy)||1;let fora=i-a>40;
      for(let j=a+1;j<i&&!fora;j++)if(Math.abs((P[j][0]-ax)*dy-(P[j][1]-ay)*dx)/l>.18)fora=true;
      if(fora){a=i-1;R.push(P[a])}}
    R.push(P[P.length-1]);return R}

  /* ---------- medidas do token no mapa ---------- */
  const deitado=t=>t.dn&&!t.di;
  function geo(t){
    const r=LIB.get(t.dn&&t.di?t.di:t.i),im=r&&r.img,b=t.z*S.gs,g=((t.r||0)+(deitado(t)?90:0))*Math.PI/180,cx=t.x+b/2,cy=t.y+b/2;
    let L=b,A=b,f=null;if(pronta(im)){const k=Math.min(b/im.width,b/im.height);L=im.width*k;A=im.height*k;f=forma(im)}
    const q=f||{u0:0,u1:1,v0:0,v1:1};let x0=(q.u0-.5)*L,x1=(q.u1-.5)*L;if(t.esp)[x0,x1]=[-x1,-x0];
    return{f,b,g,cx,cy,L,A,x0,x1,y0:(q.v0-.5)*A,y1:(q.v1-.5)*A}}
  const mundo=(G,x,y,g)=>{const c=Math.cos(g),s=Math.sin(g);return{x:G.cx+x*c-y*s,y:G.cy+x*s+y*c}};
  const RAIO=COARSE?15:11,VAO=COARSE?30:24;
  function alcas(t,G){
    G=G||geo(t);const d=VAO/S.v.z,m=(G.y0+G.y1)/2,topo=deitado(t)?G.x0:G.y0,pe=deitado(t)?G.x1:G.y1,gr=(t.r||0)*Math.PI/180,barras=t.bar||t.sv?Math.max(0,G.b/2+24-pe):0;/* as barras de vida ficam embaixo do quadrado */
    return{e:mundo(G,G.x0-d,m,G.g),d:mundo(G,G.x1+d,m,G.g),rot:mundo(G,0,topo-d,gr),esp:mundo(G,0,pe+d+barras,gr)}}

  /* ---------- desenho ---------- */
  function linha(x,z,p,o){/* p em px do molde; o.e = quanto vale 1 px do molde no mapa */
    const e=o.e;x.scale(e,e);x.lineJoin=x.lineCap='round';
    if(o.fundo){x.fillStyle=o.fundo;x.fill(p)}
    const l=(o.larg||2)/z/e;
    if(o.traco)x.setLineDash(o.traco.map(n=>n/z/e));
    else{x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=l*2;x.stroke(p)}
    x.strokeStyle=o.cor||COR;x.lineWidth=l;x.stroke(p)}
  const ret=(w,h)=>{const p=new Path2D;p.rect(0,0,w,h);return p};
  function traca(x,v,o,op){
    op=op||{};x.save();
    try{
      if(o.s!==undefined){const f=formaMapa(o);if(!f)return false;const r=mrect(o);x.translate(r.x,r.y);linha(x,v.z,f.p,{...op,e:r.w/f.w});return true}
      const G=geo(o),f=G.f;x.translate(G.cx,G.cy);x.rotate(G.g);if(o.esp)x.scale(-1,1);x.translate(-G.L/2,-G.A/2);
      linha(x,v.z,f&&!f.cheio?f.p:ret(G.L,G.A),{...op,e:f&&!f.cheio?G.L/f.w:1});return true
    }finally{x.restore()}}
  /* mapa: só imagem inteira e sem fundo; o resto continua com o retângulo de sempre */
  function formaMapa(o){if(window.NITIDO&&NITIDO.de(o))return null;const im=(LIB.get(o.i)||{}).img;if(!pronta(im)||!(im instanceof HTMLImageElement))return null;const f=forma(im);return f&&!f.cheio?f:null}
  const ICO={e:'M-5 -5V5M5 0H-2M1 -3L-2 0L1 3',d:'M5 -5V5M-5 0H2M-1 -3L2 0L-1 3',esp:'M0 -6V6M-2.5 -4V4L-6.5 4ZM2.5 -4V4L6.5 4Z',rot:'M4.2 -2.6A5 5 0 1 0 5 1M4.8 -6V-2.2H1'},IP={};
  function desenha(x,v,t){
    traca(x,v,t);
    if(!canEditTok(t)||tool!='sel'||(drag&&drag.k=='tok'&&drag.mv))return;
    const G=geo(t),H=alcas(t,G);
    for(const k in H){x.save();x.translate(H[k].x,H[k].y);x.scale(1/v.z,1/v.z);
      const on=drag&&(drag.k=='rot'?k=='rot':drag.k=='rs'&&drag.al&&drag.al.k==k);
      x.beginPath();x.arc(0,0,RAIO,0,7);x.fillStyle=on?COR:'#3b4056';x.fill();x.lineWidth=1.5;x.strokeStyle='rgba(0,0,0,.5)';x.stroke();
      x.rotate(k=='e'||k=='d'?G.g:k=='esp'?(t.r||0)*Math.PI/180:0);x.scale(RAIO/11,RAIO/11);x.lineWidth=1.8;x.lineCap=x.lineJoin='round';x.strokeStyle='#fff';x.stroke(IP[k]=IP[k]||new Path2D(ICO[k]));x.restore()}}

  /* ---------- toque nas alças ---------- */
  /* devolve o drag pronto, ou null se o ponto não está numa alça */
  function pega(t,p,tipo){
    const G=geo(t),H=alcas(t,G),R=(tipo=='touch'?24:15)/S.v.z;let k=null,m=R;
    for(const n in H){const d=Math.hypot(p.x-H[n].x,p.y-H[n].y);if(d<m){m=d;k=n}}
    if(!k)return null;if(k=='rot'||k=='esp')return{k};
    const lado=k=='d'?1:-1,W=G.x1-G.x0,a=mundo(G,lado>0?G.x0:G.x1,(G.y0+G.y1)/2,G.g),c=Math.cos(G.g),s=Math.sin(G.g);
    /* tudo por unidade de tamanho (z): largura do desenho e quanto o meio dele foge do meio da imagem */
    return{k:'rs',o:t,al:{k,lado,a,c,s,esp:!!t.esp,w:W/t.z,mx:(G.x0+G.x1)/2/t.z,my:(G.y0+G.y1)/2/t.z,folga:((p.x-a.x)*c+(p.y-a.y)*s)*lado-W}}}
  function arrasta(dr,p,quartos){
    const t=dr.o,a=dr.al,d=((p.x-a.a.x)*a.c+(p.y-a.a.y)*a.s)*a.lado-a.folga,virou=d<0;
    let z=Math.max(.25,Math.min(100,Math.abs(d)/a.w));z=quartos?Math.max(.25,Math.round(z*4)/4):Math.round(z*100)/100;
    const antes=t.z;t.z=z;if(a.esp!==virou)t.esp=1;else delete t.esp;
    /* quem não pode mover (travado pelo mestre) muda só o tamanho: o banco recusaria a posição nova */
    if(!canMove(t))return antes!==z;
    const mx=(virou?-a.mx:a.mx)*z,my=a.my*z,q=a.lado*(virou?-1:1)*a.w*z/2-mx,b=z*S.gs;
    t.x=a.a.x+q*a.c+my*a.s-b/2;t.y=a.a.y+q*a.s-my*a.c-b/2;return true}

  /* espelha com o mesmo tamanho e o desenho no mesmo lugar */
  function espelha(t){
    const G=geo(t),m=G.x0+G.x1;if(t.esp)delete t.esp;else t.esp=1;
    if(canMove(t)){t.x+=m*Math.cos(G.g);t.y+=m*Math.sin(G.g)}}

  window.CONTORNO={espelha,desenha,traca,pega,arrasta,alcas,geo,forma,temMapa:o=>!!formaMapa(o)};
})();
