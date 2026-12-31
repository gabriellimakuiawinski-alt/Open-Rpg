/* Toque pelo contorno (28/12/2026): imagem sem fundo só é tocada onde tem desenho, não no quadrado inteiro.
   window.TOQUE.token(p,tipo) / .mapa(p,tipo) devolvem o que está debaixo do ponto (coordenadas do mapa; tipo = pointerType).
   - Um molde pequeno (até 160 px) da transparência de cada imagem, feito no primeiro toque e guardado enquanto a imagem existir.
   - Buraco fechado dentro do desenho (vão entre o braço e o corpo) conta como desenho: vale o contorno de fora.
   - Acompanha o giro, o espelho e a imagem de caído. Imagem que ainda não chegou ou que não dá para ler: vale o quadrado, como antes.
   - Primeiro procura quem está exatamente debaixo do dedo; só depois dá uma folga em volta do contorno (maior no toque e em token pequeno). */
(function(){
  'use strict';
  const LADO=160,ALFA=40,M=new WeakMap;
  function molde(im){
    const k=(im.src||'')+'|'+im.width+'x'+im.height;let o=M.get(im);if(o&&o.k===k)return o.m;
    let m=null;
    try{
      const e=Math.min(1,LADO/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*e)),h=Math.max(1,Math.round(im.height*e)),c=document.createElement('canvas');
      c.width=w;c.height=h;const q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(im,0,0,w,h);
      const D=q.getImageData(0,0,w,h).data,N=w*h,fora=new Uint8Array(N),pil=[];let cheio=0;
      for(let i=0;i<N;i++)if(D[i*4+3]>ALFA)cheio++;
      if(cheio){
        /* de fora para dentro: tudo o que é transparente e liga na borda está fora do contorno */
        const poe=i=>{if(!fora[i]&&D[i*4+3]<=ALFA){fora[i]=1;pil.push(i)}};
        for(let x=0;x<w;x++){poe(x);poe((h-1)*w+x)}for(let y=0;y<h;y++){poe(y*w);poe(y*w+w-1)}
        while(pil.length){const i=pil.pop(),x=i%w;if(x)poe(i-1);if(x<w-1)poe(i+1);if(i>=w)poe(i-w);if(i<N-w)poe(i+w)}
        m={w,h,fora}}
    }catch(e){m=null}
    M.set(im,{k,m});return m}
  /* ponto (lx,ly) dentro da imagem desenhada com L x A, a partir do canto; f = folga na mesma medida */
  function bate(m,lx,ly,L,A,f){
    const ex=m.w/L,ey=m.h/A,cx=lx*ex,cy=ly*ey,rx=f*ex,ry=f*ey;
    if(!f){const i=Math.floor(cx),j=Math.floor(cy);return i>=0&&j>=0&&i<m.w&&j<m.h&&!m.fora[j*m.w+i]}
    for(let j=Math.max(0,Math.floor(cy-ry)),j1=Math.min(m.h-1,Math.floor(cy+ry));j<=j1;j++)
      for(let i=Math.max(0,Math.floor(cx-rx)),i1=Math.min(m.w-1,Math.floor(cx+rx));i<=i1;i++){
        if(m.fora[j*m.w+i])continue;
        const dx=(Math.max(i,Math.min(cx,i+1))-cx)/ex,dy=(Math.max(j,Math.min(cy,j+1))-cy)/ey;if(dx*dx+dy*dy<=f*f)return true}
    return false}
  const pronta=im=>im&&im.complete&&im.width&&im.height;
  function noToken(t,p,f){
    const r=LIB.get(t.dn&&t.di?t.di:t.i),im=r&&r.img,m=pronta(im)?molde(im):null;
    if(!m)return hit(f?RCT(t):RC(t),p);
    const b=t.z*S.gs,k=Math.min(b/im.width,b/im.height),L=im.width*k,A=im.height*k,g=-((t.r||0)+(t.dn&&!t.di?90:0))*Math.PI/180;
    const dx=p.x-t.x-b/2,dy=p.y-t.y-b/2,c=Math.cos(g),s=Math.sin(g);
    if(f)f=Math.max(f,(40/S.v.z-b)/2);
    return bate(m,(t.esp?-1:1)*(dx*c-dy*s)+L/2,dx*s+dy*c+A/2,L,A,f)}
  function noMapa(o,p,f){
    const r=mrect(o),im=(LIB.get(o.i)||{}).img;
    /* canvas = mapa montado aos pedaços (muda com o tempo): fica o retângulo */
    const m=pronta(im)&&im instanceof HTMLImageElement?molde(im):null;
    return m?bate(m,p.x-r.x,p.y-r.y,r.w,r.h,f):hit(r,p)}
  const folga=tipo=>(tipo=='touch'?10:4)/S.v.z;
  const acha=(L,fn,p,tipo)=>L.find(o=>fn(o,p,0))||L.find(o=>fn(o,p,folga(tipo)))||null;
  window.TOQUE={token:(p,tipo)=>acha(ordT().reverse(),noToken,p,tipo),mapa:(p,tipo)=>acha([...S.maps].reverse(),noMapa,p,tipo)};
})();
