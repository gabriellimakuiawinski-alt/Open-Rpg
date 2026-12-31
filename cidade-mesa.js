/* Área em detalhe: escolhe um pedaço do mapa 3D da cidade, redesenha de cima com texturas de perto e leva para a mesa
   como cena pronta (imagem, grade em escala, paredes, portas e luzes). Só mestre/admin. Carregado pelo cidade.html (AREA_CTX).
   Tudo é montado numa cena 3D à parte: a cidade não é alterada. Detalhes em docs/cidade.md. */
(function(){
'use strict';
let C,T; // C = contexto do mapa, T = three embutido
const MPQ=1.5;let PPQ=80,PPM=PPQ/MPQ; // metros por quadrado; pixels por quadrado (menos na área grande: a imagem precisa ficar abaixo de 16 milhões de pontos)
const TAM={p:[60,40,'Pequena'],m:[90,60,'Média'],g:[120,75,'Grande']};
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pausa=()=>new Promise(r=>setTimeout(r,0));

/* =============== texturas pintadas (feitas uma vez) =============== */
let TX=null;const VER='-v3';
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,rep){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
const G=(v,a=1)=>`rgba(${v|0},${v|0},${v|0},${a})`;
/* repete o traço nas bordas para a textura emendar */
function emenda(g,w,h,x,y,r,f){for(const ox of [0,w,-w])for(const oy of [0,h,-h]){const X=x+ox,Y=y+oy;if(X>-r&&X<w+r&&Y>-r&&Y<h+r){g.save();g.translate(X,Y);f();g.restore()}}}
function pintaGrama(){const R=rng(11);return cv(1024,1024,(g,w,h)=>{
  g.fillStyle='#23240f';g.fillRect(0,0,w,h);
  for(let i=0;i<260;i++){const x=R()*w,y=R()*h,r=20+R()*70,c=R()<.5?'40,34,20':'30,38,16';emenda(g,w,h,x,y,r,()=>{const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${c},.5)`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r)})}
  g.lineCap='round';
  for(let i=0;i<17000;i++){const k=i/17000,x=R()*w,y=R()*h,a=R()*6.283,L=7+R()*17,s=R();
    const seca=s<.16,l=(20+k*30+R()*14);g.strokeStyle=seca?`hsl(${40+R()*12},${30+R()*16}%,${l*.95}%)`:`hsl(${66+R()*30},${28+R()*20}%,${l*.68}%)`;g.lineWidth=1+R()*1.7;
    const dx=Math.cos(a)*L,dy=Math.sin(a)*L,b=(R()-.5)*L*.7;emenda(g,w,h,x,y,26,()=>{g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(dx*.5-dy/L*b,dy*.5+dx/L*b,dx,dy);g.stroke()})}
})}
function pintaTerra(){const R=rng(22);return cv(1024,1024,(g,w,h)=>{
  g.fillStyle='#4a3c2b';g.fillRect(0,0,w,h);
  for(let i=0;i<420;i++){const x=R()*w,y=R()*h,r=14+R()*90,c=R()<.5?'30,22,14':'112,92,66';emenda(g,w,h,x,y,r,()=>{const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${c},${.12+R()*.16})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r)})}
  for(let i=0;i<26000;i++){const v=R();g.fillStyle=v<.5?`rgba(22,16,10,${.1+R()*.35})`:`rgba(150,128,98,${.08+R()*.28})`;const s=1+R()*2.4;g.fillRect(R()*w,R()*h,s,s)}
  for(let i=0;i<620;i++){const x=R()*w,y=R()*h,s=1.8+Math.pow(R(),3)*9,l=26+R()*30,a=R()*3;emenda(g,w,h,x,y,14,()=>{g.rotate(a);g.fillStyle='rgba(12,8,4,.55)';g.beginPath();g.ellipse(s*.25,s*.35,s*1.05,s*.8,0,0,7);g.fill();g.fillStyle=`hsl(${28+R()*14},${8+R()*12}%,${l}%)`;g.beginPath();g.ellipse(0,0,s,s*.72,0,0,7);g.fill();g.fillStyle='rgba(255,240,215,.16)';g.beginPath();g.ellipse(-s*.25,-s*.2,s*.5,s*.32,0,0,7);g.fill()})}
})}
function pintaBrita(){const R=rng(33);return cv(1024,1024,(g,w,h)=>{
  g.fillStyle='#2c2925';g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){const x=R()*w,y=R()*h,s=3+R()*7,l=24+R()*34,a=R()*3,k=5+(R()*3|0);emenda(g,w,h,x,y,12,()=>{g.rotate(a);const p=[];for(let j=0;j<k;j++){const q=j/k*6.283,r=s*(.7+R()*.4);p.push([Math.cos(q)*r,Math.sin(q)*r*.8])}
    const f=(o,c)=>{g.fillStyle=c;g.beginPath();p.forEach((v,j)=>j?g.lineTo(v[0]+o,v[1]+o):g.moveTo(v[0]+o,v[1]+o));g.fill()};f(1.3,'rgba(0,0,0,.55)');f(0,`hsl(${30+R()*20},${3+R()*8}%,${l}%)`);f(-1,`rgba(255,250,240,.05)`)})}
})}
/* copa de árvore vista de cima, em cinza claro (a cor vem de cada árvore) */
function pintaCopa(g,S,R,seca){const c=S/2,lob=[...Array(9)].map(()=>[.72+R()*.3,R()*6.283]);
  const raio=a=>{let m=0;for(const [k,b] of lob)m=Math.max(m,k*(.82+.18*Math.cos((a-b)*2.2))*(Math.cos(a-b)>.2?1:.9));return Math.min(1,m)*S*.455};
  if(seca||R()<.9){g.lineCap='round';for(let i=0;i<9;i++){let a=i/9*6.283+R()*.5,x=c,y=c;g.strokeStyle=seca?'#6b5d4c':'#3a3228';for(let k=0;k<6;k++){const L=raio(a)/6.4;g.lineWidth=Math.max(1,(6-k)*(seca?2:1.6));g.beginPath();g.moveTo(x,y);x+=Math.cos(a)*L;y+=Math.sin(a)*L;g.lineTo(x,y);g.stroke();a+=(R()-.5)*.8;
      if(seca&&k>1)for(let j=0;j<2;j++){const b=a+(R()-.5)*2;g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(b)*L*1.1,y+Math.sin(b)*L*1.1);g.stroke()}}}}
  const tu=[...Array(26)].map(()=>{const a=R()*6.283,d=Math.sqrt(R())*S*.4;return [c+Math.cos(a)*d,c+Math.sin(a)*d,S*(.07+R()*.08),R()]});
  const N=seca?260:6400;
  for(let i=0;i<N;i++){const k=i/N,a=R()*6.283,rr=raio(a)*(1-k*.42),d=Math.sqrt(R())*rr,sh=k*S*.035;
    const x=c+Math.cos(a)*d-sh,y=c+Math.sin(a)*d-sh;
    let cl=-.9;for(const q of tu){const dx=x-q[0],dy=y-q[1],e=1-(dx*dx+dy*dy)/(q[2]*q[2]);if(e>0)cl=Math.max(cl,-.5+e*.9-(dx+dy)/q[2]*.55+q[3]*.4)}
    const l=20+k*30+cl*21+(R()-.5)*15,s=S*(.0075+R()*.0085);
    g.save();g.translate(x,y);g.rotate(R()*6.283);g.fillStyle=`hsla(${58+R()*34},${14+R()*12}%,${Math.max(15,Math.min(92,l))}%,.96)`;g.beginPath();g.ellipse(0,0,s*1.5,s*.78,0,0,7);g.fill();g.restore()}
}
function pintaPinho(g,S,R){const c=S/2;g.lineCap='round';for(let k=0;k<9;k++){const r=S*.46*(1-k*.105),n=17-k;for(let i=0;i<n;i++){const a=(i+R()*.6)/n*6.283+k*.7,L=r*(.8+R()*.2);
  for(let j=0;j<26;j++){const t=.12+j/26*.88,x=c+Math.cos(a)*L*t,y=c+Math.sin(a)*L*t,w=S*.05*(1.15-t);for(const s of [-1,1]){const b=a+s*(.75+R()*.35);g.strokeStyle=`hsl(${70+R()*40},${10+R()*10}%,${20+k*7+R()*18-(s>0?6:0)}%)`;g.lineWidth=1+R()*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(b)*w,y+Math.sin(b)*w);g.stroke()}}}}}
/* veículos vistos de cima (frente para cima). Carroceria em cinza claro: a cor vem de cada carro */
function pintaCarro(g,W,H,R,tipo,ruim){
  const m=W*.09,x0=m,x1=W-m,L=x1-x0,rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
  const lat=()=>{const q=g.createLinearGradient(x0,0,x1,0);q.addColorStop(0,'#8a8a8a');q.addColorStop(.12,'#d6d6d6');q.addColorStop(.5,'#efefef');q.addColorStop(.88,'#c6c6c6');q.addColorStop(1,'#6f6f6f');return q};
  const vid=(p,cor='#141a1f')=>{g.fillStyle=cor;g.beginPath();p.forEach((v,i)=>i?g.lineTo(x0+v[0]*L,v[1]*H):g.moveTo(x0+v[0]*L,v[1]*H));g.closePath();g.fill();g.save();g.clip();
    g.strokeStyle='rgba(190,215,230,.22)';g.lineWidth=W*.05;g.beginPath();g.moveTo(x0+L*.1,p[0][1]*H+H*.09);g.lineTo(x0+L*.55,p[0][1]*H-H*.03);g.stroke();
    if(ruim){g.strokeStyle='rgba(225,235,240,.55)';g.lineWidth=1;const cx=x0+L*(.25+R()*.5),cy=(p[0][1]+p[2][1])/2*H;for(let i=0;i<13;i++){const a=R()*6.283;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*W*.3,cy+Math.sin(a)*W*.3);g.stroke()}}g.restore()};
  if(tipo==='car'){
    g.fillStyle='#151515';for(const y of [.17,.72])for(const x of [x0-W*.02,x1-W*.05]){rr(x,H*y,W*.07,H*.13,4);g.fill()}
    g.fillStyle=lat();rr(x0,H*.015,L,H*.97,[W*.24,W*.24,W*.17,W*.17]);g.fill();
    g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=2;for(const s of [.2,.8]){g.beginPath();g.moveTo(x0+L*s,H*.05);g.quadraticCurveTo(x0+L*(s<.5?.13:.87),H*.16,x0+L*(s<.5?.11:.89),H*.27);g.stroke()}
    g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;g.beginPath();g.moveTo(x0+L*.36,H*.06);g.lineTo(x0+L*.31,H*.25);g.moveTo(x0+L*.64,H*.06);g.lineTo(x0+L*.69,H*.25);g.stroke();
    vid([[.1,.285],[.9,.285],[.82,.385],[.18,.385]]);vid([[.18,.735],[.82,.735],[.9,.81],[.1,.81]]);
    vid([[.045,.32],[.1,.39],[.1,.55],[.035,.55]]);vid([[.035,.57],[.1,.57],[.1,.72],[.05,.77]]);vid([[.955,.32],[.9,.39],[.9,.55],[.965,.55]]);vid([[.965,.57],[.9,.57],[.9,.72],[.95,.77]]);
    const q=g.createLinearGradient(x0,H*.38,x1,H*.74);q.addColorStop(0,'#ffffff');q.addColorStop(1,'#bdbdbd');g.fillStyle=q;rr(x0+L*.13,H*.385,L*.74,H*.35,W*.07);g.fill();
    g.fillStyle='#cfcfcf';for(const x of [x0-W*.055,x1-W*.02]){rr(x,H*.315,W*.075,H*.028,4);g.fill()}
    g.fillStyle='#fffbe0';for(const x of [.05,.75]){rr(x0+L*x,H*.022,L*.2,H*.028,6);g.fill()}g.fillStyle='#ff4636';for(const x of [.04,.76]){rr(x0+L*x,H*.952,L*.2,H*.02,4);g.fill()}
    g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1.5;g.beginPath();g.moveTo(x0+L*.1,H*.86);g.lineTo(x0+L*.9,H*.86);g.stroke();
    if(ruim){g.fillStyle='rgba(12,10,9,.9)';g.beginPath();g.moveTo(x0+L*.2,H*.07);g.lineTo(x0+L*.84,H*.05);g.lineTo(x0+L*.78,H*.23);g.lineTo(x0+L*.24,H*.25);g.fill();for(let i=0;i<16;i++){g.fillStyle=G(40+R()*70);g.fillRect(x0+L*(.27+R()*.45),H*(.08+R()*.13),W*(.04+R()*.1),H*(.01+R()*.03))}}
  }else{
    const onibus=tipo==='bus',cab=onibus?0:.27;
    if(!onibus){g.fillStyle='#1a1a1a';rr(x0+L*.1,H*.2,L*.8,H*.75,4);g.fill();g.fillStyle=lat();rr(x0+L*.02,H*.012,L*.96,H*.235,[W*.14,W*.14,6,6]);g.fill();vid([[.07,.035],[.93,.035],[.88,.09],[.12,.09]]);g.fillStyle='#c9c9c9';for(const x of [x0-W*.07,x1]){rr(x,H*.05,W*.07,H*.03,3);g.fill()}
      g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;rr(x0+L*.14,H*.105,L*.72,H*.12,8);g.stroke()}
    const q=g.createLinearGradient(x0,0,x1,0);q.addColorStop(0,'#8d8a80');q.addColorStop(.06,'#d9d5c8');q.addColorStop(.94,'#c7c3b6');q.addColorStop(1,'#77746b');g.fillStyle=onibus?lat():q;rr(x0,H*(onibus?.01:cab),L,H*(onibus?.98:.99-cab),onibus?W*.12:5);g.fill();
    g.lineWidth=2;const y0=onibus?.05:cab+.02;for(let y=y0;y<.97;y+=onibus?.115:.033){g.strokeStyle='rgba(0,0,0,.28)';g.beginPath();g.moveTo(x0+3,H*y);g.lineTo(x1-3,H*y);g.stroke();g.strokeStyle='rgba(255,255,255,.3)';g.beginPath();g.moveTo(x0+3,H*y+2);g.lineTo(x1-3,H*y+2);g.stroke()}
    if(onibus){g.fillStyle='#8f8f8f';for(const y of [.24,.68]){rr(x0+L*.27,H*y,L*.46,H*.075,6);g.fill();g.strokeStyle='#3a3a3a';g.lineWidth=2;g.stroke()}vid([[.06,.012],[.94,.012],[.9,.035],[.1,.035]])}
  }
  // sujeira, poeira e ferrugem só em cima do desenho
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<(ruim?70:26);i++){const x=x0+R()*L,y=R()*H,r=W*(.04+R()*.16),k=ruim&&R()<.6?'104,48,20':'52,42,30';const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${k},${ruim?.5:.22})`);q.addColorStop(1,`rgba(${k},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<500;i++){g.fillStyle=R()<.6?'rgba(30,22,14,.35)':'rgba(255,255,255,.16)';g.fillRect(x0+R()*L,R()*H,1+R()*2,1+R()*2)}
  for(let i=0;i<(ruim?40:12);i++){g.fillStyle=`hsla(${30+R()*50},40%,${20+R()*18}%,.9)`;g.save();g.translate(x0+R()*L,R()*H);g.rotate(R()*6);g.beginPath();g.ellipse(0,0,W*.022,W*.011,0,0,7);g.fill();g.restore()}
  g.globalCompositeOperation='source-over';
}
/* folha de miudezas 4×4: 0-3 mato, 4 folhas secas, 5 pedras, 6 papéis, 7 óleo, 8 poça, 9 bueiro, 10 tijolos, 11 tábuas, 12 pneu, 13 latas, 14 vidro, 15 pegadas/lama */
function pintaMiudo(){const R=rng(44),S=256;return cv(1024,1024,g=>{const cel=(i,f)=>{g.save();g.translate((i%4)*S+S/2,(i>>2)*S+S/2);g.beginPath();g.rect(-S/2+2,-S/2+2,S-4,S-4);g.clip();f();g.restore()};
  for(let i=0;i<4;i++)cel(i,()=>{g.lineCap='round';const n=[90,60,120,46][i],R0=[92,70,104,80][i];for(let k=0;k<n;k++){const a=R()*6.283,o=R()*R0*.32,L=R0*(.4+R()*.6)*(1-k/n*.45),x=Math.cos(a*1.7)*o,y=Math.sin(a*1.7)*o,b=(R()-.5)*L*.7;const d=i===3||R()<.14;
      g.strokeStyle=d?`hsl(${40+R()*12},34%,${26+k/n*24}%)`:`hsl(${64+R()*28},${30+R()*18}%,${12+k/n*22+R()*6}%)`;g.lineWidth=2+R()*4*(1-k/n*.5);const dx=Math.cos(a)*L,dy=Math.sin(a)*L;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx*.5-dy/L*b,y+dy*.5+dx/L*b,x+dx,y+dy);g.stroke()}});
  cel(4,()=>{for(let k=0;k<70;k++){const a=R()*6.283,d=Math.pow(R(),.8)*108;g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(R()*6);const s=5+R()*6;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(2,3,s*1.5,s*.8,0,0,7);g.fill();g.fillStyle=`hsl(${22+R()*32},${40+R()*25}%,${20+R()*22}%)`;g.beginPath();g.moveTo(-s*1.6,0);g.quadraticCurveTo(0,-s*1.3,s*1.6,0);g.quadraticCurveTo(0,s*1.3,-s*1.6,0);g.fill();g.restore()}});
  const pedra=(x,y,s,h=32,sat=6,l=38)=>{const n=6+(R()*3|0),p=[];for(let j=0;j<n;j++){const q=j/n*6.283,r=s*(.72+R()*.4);p.push([x+Math.cos(q)*r,y+Math.sin(q)*r*.85])}const f=(o,c)=>{g.fillStyle=c;g.beginPath();p.forEach((v,j)=>j?g.lineTo(v[0]+o,v[1]+o):g.moveTo(v[0]+o,v[1]+o));g.closePath();g.fill()};f(s*.22,'rgba(0,0,0,.45)');f(0,`hsl(${h},${sat}%,${l}%)`);g.save();g.clip();g.fillStyle='rgba(255,250,240,.2)';g.beginPath();g.ellipse(x-s*.35,y-s*.35,s*.8,s*.6,.6,0,7);g.fill();g.restore()};
  cel(5,()=>{for(let k=0;k<26;k++){const a=R()*6.283,d=Math.pow(R(),.7)*100;pedra(Math.cos(a)*d,Math.sin(a)*d,3+Math.pow(R(),2.4)*22,28+R()*16,4+R()*8,28+R()*22)}});
  cel(6,()=>{for(let k=0;k<13;k++){const a=R()*6.283,d=R()*96,w=12+R()*20,h=w*(1.1+R()*.4);g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(R()*6);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-w/2+2,-h/2+3,w,h);g.fillStyle=`hsl(${36+R()*16},${8+R()*14}%,${50+R()*22}%)`;g.beginPath();g.moveTo(-w/2,-h/2);g.lineTo(w/2,-h/2+R()*4);g.lineTo(w/2-R()*5,h/2);g.lineTo(-w/2+R()*3,h/2-R()*4);g.fill();g.fillStyle='rgba(40,36,30,.5)';for(let j=0;j<5;j++)g.fillRect(-w*.36,-h*.34+j*h*.15,w*(.4+R()*.3),1.4);g.restore()}});
  cel(7,()=>{for(let k=0;k<16;k++){const a=R()*6.283,d=R()*52,r=16+R()*46,x=Math.cos(a)*d,y=Math.sin(a)*d,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(6,5,5,.42)');q.addColorStop(.7,'rgba(6,5,5,.26)');q.addColorStop(1,'rgba(6,5,5,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()}for(let k=0;k<22;k++){const a=R()*6.283,d=60+R()*52;g.fillStyle='rgba(6,5,5,.5)';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,1+R()*4,0,7);g.fill()}});
  cel(8,()=>{const p=[];for(let j=0;j<26;j++){const q=j/26*6.283,r=(74+Math.sin(q*2+1)*20+Math.sin(q*3)*12+R()*5);p.push([Math.cos(q)*r,Math.sin(q)*r*.8])}const f=(k,c)=>{g.fillStyle=c;g.beginPath();const n=p.length;for(let j=0;j<=n;j++){const a=p[j%n],b=p[(j+1)%n],mx=(a[0]+b[0])/2*k,my=(a[1]+b[1])/2*k;j?g.quadraticCurveTo(a[0]*k,a[1]*k,mx,my):g.moveTo(mx,my)}g.fill()};f(1.16,'rgba(20,16,11,.3)');f(1.07,'rgba(16,13,9,.45)');f(1,'rgba(34,41,45,.95)');g.save();g.clip();const q=g.createLinearGradient(-90,-70,80,80);q.addColorStop(0,'rgba(165,185,195,.5)');q.addColorStop(.35,'rgba(90,108,118,.25)');q.addColorStop(.7,'rgba(20,26,30,.2)');q.addColorStop(1,'rgba(120,138,146,.3)');g.fillStyle=q;g.fillRect(-128,-128,256,256);g.strokeStyle='rgba(205,220,226,.2)';g.lineWidth=1.5;for(let j=0;j<5;j++){g.beginPath();g.ellipse(-16,-8,14+j*13,9+j*8,.2,0,7);g.stroke()}g.restore()});
  cel(9,()=>{g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.arc(3,4,112,0,7);g.fill();g.fillStyle='#4c4843';g.beginPath();g.arc(0,0,110,0,7);g.fill();g.fillStyle='#26221f';g.beginPath();g.arc(0,0,97,0,7);g.fill();g.fillStyle='#3d3732';g.beginPath();g.arc(0,0,92,0,7);g.fill();g.save();g.clip();for(let y=-92;y<92;y+=23)for(let x=-92;x<92;x+=23){g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x+3,y+3,17,17);g.fillStyle='#5a5049';g.fillRect(x+2,y+2,15,15)}for(let k=0;k<90;k++){g.fillStyle=`rgba(110,55,25,${R()*.35})`;g.beginPath();g.arc((R()-.5)*180,(R()-.5)*180,R()*14,0,7);g.fill()}g.restore()});
  const cx=(w,h,cor,n)=>{g.fillStyle='rgba(0,0,0,.4)';g.fillRect(-w/2+3,-h/2+4,w,h);g.fillStyle=cor;g.fillRect(-w/2,-h/2,w,h);g.fillStyle='rgba(255,240,220,.17)';g.fillRect(-w/2,-h/2,w,h*.25)};
  cel(10,()=>{for(let k=0;k<30;k++){const a=R()*6.283,d=Math.pow(R(),.7)*98;g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(R()*6);cx(30*(R()<.3?.5:1),14,`hsl(${10+R()*12},${30+R()*18}%,${24+R()*16}%)`);g.restore()}for(let k=0;k<16;k++)pedra((R()-.5)*190,(R()-.5)*190,3+R()*9,24,8,40)});
  cel(11,()=>{for(let k=0;k<7;k++){g.save();g.translate((R()-.5)*60,(R()-.5)*90);g.rotate((R()-.5)*1.1);const w=150+R()*70,h=15+R()*7;cx(w,h,`hsl(${26+R()*8},${22+R()*12}%,${22+R()*13}%)`);g.strokeStyle='rgba(20,12,6,.4)';g.lineWidth=1.2;for(let j=0;j<4;j++){const y=-h/2+h*(j+.6)/4.4;g.beginPath();g.moveTo(-w/2,y);g.quadraticCurveTo(0,y+(R()-.5)*5,w/2,y);g.stroke()}for(const x of [-w*.42,w*.42]){g.fillStyle='#15100c';g.beginPath();g.arc(x,0,2,0,7);g.fill()}g.restore()}});
  cel(12,()=>{g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(6,8,104,0,7);g.fill();const q=g.createRadialGradient(-20,-24,40,0,0,104);q.addColorStop(0,'#2c2c2c');q.addColorStop(.7,'#1a1a1a');q.addColorStop(1,'#0e0e0e');g.fillStyle=q;g.beginPath();g.arc(0,0,103,0,7);g.arc(0,0,52,0,7,true);g.fill();g.strokeStyle='rgba(120,120,120,.28)';g.lineWidth=3;for(let j=0;j<46;j++){const a=j/46*6.283;g.beginPath();g.moveTo(Math.cos(a)*88,Math.sin(a)*88);g.lineTo(Math.cos(a+.06)*102,Math.sin(a+.06)*102);g.stroke()}g.strokeStyle='rgba(150,150,150,.25)';g.beginPath();g.arc(0,0,70,2.6,5);g.stroke();g.fillStyle='rgba(30,22,14,.55)';g.beginPath();g.arc(0,0,51,0,7);g.fill()});
  cel(13,()=>{for(let k=0;k<9;k++){const a=R()*6.283,d=R()*92;g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(R()*6);const c=['#8c2f22','#2f5a7a','#7f8378','#8a6a2a'][R()*4|0];if(R()<.45){g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(2,3,9,0,7);g.fill();g.fillStyle='#8f8f8a';g.beginPath();g.arc(0,0,9,0,7);g.fill();g.fillStyle='#4a4a46';g.beginPath();g.arc(0,0,6,0,7);g.fill()}else{cx(26,13,c);g.fillStyle='#a5a59c';g.fillRect(-13,-6.5,3,13);g.fillRect(10,-6.5,3,13)}g.restore()}});
  cel(14,()=>{for(let k=0;k<75;k++){const a=R()*6.283,d=Math.pow(R(),.8)*104,s=3+R()*8,q=R()*6;g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(q);g.fillStyle=`rgba(${165+R()*60|0},${200+R()*40|0},${205+R()*40|0},${.25+R()*.45})`;g.beginPath();g.moveTo(-s,s*.4);g.lineTo(0,-s);g.lineTo(s*.8,s*.6);g.fill();g.restore()}});
  cel(15,()=>{for(let k=0;k<9;k++){const a=R()*6.283,d=R()*58,r=24+R()*40,x=Math.cos(a)*d,y=Math.sin(a)*d,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(38,29,19,.5)');q.addColorStop(1,'rgba(38,29,19,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill()}});
})}
async function texturas(prog){
  if(TX)return TX;const t={};
  prog('Pintando o chão');await pausa();t.grama=tex(pintaGrama(),1);t.terra=tex(pintaTerra(),1);await pausa();t.brita=tex(pintaBrita(),1);
  prog('Pintando árvores e carros');await pausa();
  t.copas=[];for(let i=0;i<5;i++){t.copas.push(tex(cv(640,640,(g,S)=>pintaCopa(g,S,rng(500+i*7),i===4))));await pausa()}
  t.pinho=tex(cv(512,512,(g,S)=>pintaPinho(g,S,rng(77))));
  t.carro={};for(const [k,w,h] of [['car',256,560],['truck',272,1046],['bus',272,1190]])for(const r of [0,1])t.carro[k+r]=tex(cv(w,h,(g,W,H)=>pintaCarro(g,W,H,rng(900+w+h+r),k,!!r)));
  t.miudo=tex(pintaMiudo());return TX=t;
}

/* =============== materiais com detalhe de perto =============== */
const U={uOrg:{value:null},uAlt:{value:null},uAltR:{value:null},uAltH:{value:null},uMasc:{value:null},uSd:{value:null},uDir:{value:null},uTam:{value:null},tGrama:{value:null},tTerra:{value:null},tBrita:{value:null}};
const COMUM=`
uniform vec2 uOrg;uniform sampler2D uAlt;uniform vec4 uAltR;uniform vec2 uAltH;uniform sampler2D uMasc,uSd,uDir,tGrama,tTerra,tBrita;uniform vec2 uTam;
float h21(vec2 p){p=fract(p*vec2(.1234,.3711));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*57.31);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.9)*.08;}
float vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),q=i+g;vec2 o=vec2(h21(q),h21(q+19.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
float alt(vec2 xz){vec2 u=(xz-uAltR.xy)/uAltR.zw;u.y=1.-u.y;vec4 t=texture2D(uAlt,u);return (t.r*65280.+t.g*255.)/65535.*uAltH.y+uAltH.x;}
float oclusao(vec3 p){float s=0.,n=h21(gl_FragCoord.xy)*6.283;for(int i=0;i<14;i++){float k=float(i),r=.14+k*k*.017,a=n+k*2.4;float h=alt(p.xz+vec2(cos(a),sin(a))*r)-p.y-.06;s+=clamp(h/(r*1.1+.12),0.,1.);}return 1.-min(.62,s/14.*1.05);}
vec3 rep(sampler2D t,vec2 p){vec3 a=texture2D(t,p).rgb,b=texture2D(t,mat2(.8,.6,-.6,.8)*p*.71+.37).rgb;return mix(a,b,smoothstep(.38,.62,vn(p*2.3)));}
vec3 terraC(vec2 p){vec3 t=rep(tTerra,p/6.5);t=mix(vec3(dot(t,vec3(.4,.4,.2))),t,.72);return t*(.8+.5*fb(p*.22));}
vec3 gramaC(vec2 p){vec3 g=rep(tGrama,p/5.6);float v=fb(p*.13+9.);g=mix(vec3(dot(g,vec3(.33))),g,.74);return g*mix(vec3(1.25,1.1,.8),vec3(.92,1.08,.84),v)*(.75+.55*fb(p*.4));}
vec3 britaC(vec2 p){return rep(tBrita,p/4.2);}
vec3 lajeC(vec2 w){float n=fb(w*.5+20.),f=vn(w*46.);vec2 s=w/vec2(4.3,3.7);vec2 id=floor(s),r=fract(s);float ht=h21(id);
  vec3 c=vec3(.165,.16,.148)*(.72+.45*n)*(.86+.24*f)*(.86+.28*ht);vec2 e=min(r,1.-r)*vec2(4.3,3.7);float j=min(e.x,e.y)+.05*(vn(w*3.)-.5);
  float ck=vor(w*.55+n*1.4);c=mix(c,vec3(.025),(1.-smoothstep(.003,.03,ck))*smoothstep(.35,.55,ht+n*.4)*.85);c*=.45+.55*smoothstep(.015,.06,j);
  float mt=(1.-smoothstep(.0,.16,min(j,ck*1.4)))*smoothstep(.46,.62,fb(w*.35+15.));c=mix(c,gramaC(w)*1.15,mt*.95);
  c*=1.-.35*smoothstep(.58,.75,fb(w*.3+70.));return c;}
vec3 asfaltoC(vec2 w,float bd){float n=fb(w*.5+20.),n2=fb(w*2.1+5.),f=vn(w*46.);
   vec3 col=vec3(.098,.097,.098)*(.72+.5*n)*(.82+.36*f);col+=vec3(.05)*step(.93,vn(w*63.));
   vec2 ri=floor(w/6.4),rf=(fract(w/6.4)-.5)*6.4;float rh=h21(ri+2.7);vec2 rt=vec2(.7+2.1*h21(ri+8.1),.5+1.3*h21(ri+4.3)),ro=(vec2(h21(ri+1.3),h21(ri+6.6))-.5)*(6.4-2.*rt);rf-=ro;rf+=(vec2(vn(w*1.7),vn(w*1.7+50.))-.5)*.16;float rd=max(abs(rf.x)-rt.x,abs(rf.y)-rt.y);
   if(rh>.62){col=mix(col,vec3(.056,.055,.057)*(.75+.5*f)*(.8+.4*n),(1.-smoothstep(-.02,.02,rd))*.72);col*=1.-.4*(1.-smoothstep(.02,.07,abs(rd)));}
   vec2 q=w+vec2(fb(w*1.7),fb(w*1.7+31.))*1.1;float ck=vor(q*.42),cm=smoothstep(.4,.62,fb(w*.19+3.));
   float fi=(1.-smoothstep(.004,.026,ck))*smoothstep(.3,.6,cm+.25);float ck2=(1.-smoothstep(.0,.05,vor(q*1.9)))*smoothstep(.62,.75,cm+n*.25);
   col=mix(col,vec3(.012,.011,.01),max(fi,ck2*.8)*.9);
   col=mix(col,gramaC(w)*1.1,(1.-smoothstep(.0,.075,ck))*smoothstep(.6,.72,fb(w*.45+60.))*.85);
   float bu=smoothstep(.765,.79,fb(w*.62+90.)+n2*.06);float ab=smoothstep(.725,.765,fb(w*.62+90.)+n2*.06)-bu;col=mix(col,col*.45,ab);col=mix(col,terraC(w)*.72,bu);
   float po=smoothstep(.95,.0,bd/(.35+1.1*n))*(.4+.6*n2);col=mix(col,terraC(w)*.95,po*.75);return col;}
vec3 pedraC(vec2 w){ // calçamento em leques
   vec2 g=w/vec2(1.5,.75);g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-vec2(.5,0.);vec2 p=c*vec2(1.5,.75);float r=length(p);if(r>.8){r=.8;}
   float an=atan(p.x,p.y+.001),k=floor(r/.125),ar=max(.09,(k+.5)*.125);float sa=an*ar/.13;vec2 id=vec2(floor(sa)+floor(g.x)*17.,k+floor(g.y)*23.);vec2 q=vec2(fract(sa)-.5,fract(r/.125)-.5);
   float ht=h21(id),n=fb(w*.5),e=length(max(abs(q)-.26,0.))/.22;vec3 col=mix(vec3(.23,.21,.185),vec3(.27,.25,.235),h21(id+3.))*(.55+.7*ht)*(.75+.45*n);
   col*=1.14-1.3*dot(q,q);col*=1.-smoothstep(.5,1.05,e)*.8;float mt=smoothstep(.55,1.,e)*smoothstep(.5,.66,fb(w*.8+12.));col=mix(col,gramaC(w)*.95,mt*.8);
   float bu=smoothstep(.7,.74,fb(w*.5+77.));col=mix(col,terraC(w)*.8,bu);col*=1.-.3*smoothstep(.55,.75,fb(w*.25+7.));return col;}
`;
function mat(chave,corpo,o={},frente=''){
  const m=new T.MeshStandardMaterial({roughness:.95,metalness:0,vertexColors:o.vc!==false,...(o.mat||{})});
  m.onBeforeCompile=sh=>{for(const k in U)sh.uniforms[k]=U[k];
    sh.vertexShader=(o.vh||'')+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.v||''));
    sh.fragmentShader=(o.vf||'')+sh.fragmentShader.replace('void main() {',COMUM+frente+'\nvoid main() {').replace('#include <color_fragment>',`#include <color_fragment>
{vec2 w=vFXW.xz-uOrg;vec3 col=diffuseColor.rgb;float ao=1.;${corpo}
diffuseColor.rgb=max(col,vec3(0.))*ao;}`);
    if(o.uv)sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n'+o.uv);
    if(o.plano)sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')};
  m.customProgramCacheKey=()=>'area-'+chave+VER;return m;
}
const CHAO=`
 vec2 um=(vFXW.xz-uAltR.xy)/uAltR.zw;vec4 mk=texture2D(uMasc,um),sd=texture2D(uSd,um);
 float n=fb(w*.55),f=vn(w*7.);
 vec3 gr=gramaC(w),te=terraC(w),br=britaC(w);
 float lg=dot(gr,vec3(.33));
 float d=clamp(mk.g+(n-.5)*1.1,0.,1.);d=smoothstep(.36,.62,d+(f-.5)*.22-lg*.35);
 float b=smoothstep(.45,.7,mk.b+(fb(w*.9+40.)-.5)*1.2+(f-.5)*.2);
 col=mix(gr,te*.92,d);col=mix(col,br*mix(vec3(1.),vec3(.95,.86,.72),n),b*.85);
 if(mk.r>.02){vec2 pl=w/vec2(4.3,3.7),ip=floor(pl),fp=fract(pl);float ha=fb(ip*.17+3.)*1.02+h21(ip+4.4)*.13-.02;float tem=step(ha,mk.r);vec2 bd=(.5-abs(fp-.5))*vec2(4.3,3.7);float me=min(bd.x,bd.y);
   vec2 vz=bd.x<bd.y?vec2(sign(fp.x-.5),0.):vec2(0.,sign(fp.y-.5));vec2 iv=ip+vz;float tv=step(fb(iv*.17+3.)*1.02+h21(iv+4.4)*.13-.02,mk.r);
   float qu=tem>.5?(tv>.5?1.:me-1.1*fb(w*.7+8.)-.16*vn(w*5.)+.3):-1.;float lj=smoothstep(0.,.05,qu);col*=1.-.5*(1.-lj)*smoothstep(-.9,.0,qu)*tem;if(lj>0.)col=mix(col,lajeC(w)*(tv>.5?1.:.8+.2*smoothstep(.0,.25,qu)),lj);
   d*=1.-lj;}
 col=mix(col,vec3(.52,.43,.29)*(.75+.35*n+.12*f),mk.a);
 float es=sd.a+1.5*(fb(w*.42+61.)-.42)+.5*(f-.5);float et=1.-smoothstep(-.55,.25,es);if(et>0.){vec3 t2=mix(te,vec3(dot(te,vec3(.33))),.25)*1.5;t2=mix(t2,br,.35*smoothstep(.5,.7,fb(w*1.3+8.)));col=mix(col,t2,et);}
 float um2=smoothstep(.62,.8,fb(w*.21+70.));col*=1.-.32*um2*max(d,et);
 float bor=min(sd.g,sd.b);col*=.62+.38*smoothstep(-.05,.5,bor);
 col*=1.28;ao=oclusao(vFXW);`;
/* quadras, praças de esporte e hortas pintadas do mapa: ganham gasto, rachadura e mato */
const PISO=`
 float n=fb(w*.5+20.),f=vn(w*46.),v=step(col.r,col.g);col*=(.7+.45*n)*(.8+.3*f);
 float ck=vor(w*.5+n);col*=1.-.7*(1.-smoothstep(.003,.03,ck))*(1.-v);float g=smoothstep(.6,.66,fb(w*.5+44.)+.12*vn(w*4.)-.06);col=mix(col,mix(terraC(w),gramaC(w)*1.2,step(.5,vn(w*.7))),g*.85);
 col=mix(col,gramaC(w)*1.2*(.7+col.g*1.5),v*.55);col*=1.1;ao=oclusao(vFXW);`;
/* tudo que é pavimentado, numa camada só: o desenho vem das distâncias (uSd: asfalto, calçada, pedra, terra) */
const PAV=`
 vec2 um=(vFXW.xz-uAltR.xy)/uAltR.zw;vec4 sd=texture2D(uSd,um);vec2 tc=floor(um*uTam)+.5;vec4 di=texture2D(uDir,tc/uTam);
 float L=di.r+dot((um*uTam-tc)/uTam*uAltR.zw,di.gb);float n=fb(w*.5+20.),n2=fb(w*2.1+5.),f=vn(w*46.);
 if(sd.r<0.){col=asfaltoC(w,-sd.r);col*=.72+.28*smoothstep(0.,.22,-sd.r);}
 else if(sd.g<0.){
   float g=sd.r,lo=-sd.g;vec2 s=vec2(L/1.15,(g-.3)/.9);vec2 id=floor(s),r=fract(s);float ht=h21(id+vec2(di.g*7.,3.));
   col=vec3(.27,.26,.24)*(.78+.34*ht)*(.8+.3*n)*(.9+.2*f);
   vec2 e=min(r,1.-r)*vec2(1.15,.9);float j=min(e.x,e.y);col*=.42+.58*smoothstep(.008,.035,j);col*=1.+.16*(1.-smoothstep(.03,.07,min(r.x*1.15,r.y*.9)));
   float ck=vor(w*1.1+n2);col=mix(col,vec3(.03),(1.-smoothstep(.0,.03,ck))*step(.68,ht)*.8);
   float falta=step(.955,h21(id+vec2(7.,di.b*11.)))*step(.45,fb(w*.12+5.));col=mix(col,terraC(w)*.85,falta*smoothstep(.02,.07,j));
   float mt=(1.-smoothstep(.0,.1,j))*smoothstep(.5,.66,fb(w*.6+15.));col=mix(col,gramaC(w)*1.1,mt*.9);
   if(g<.3){float t=L;float jj=min(fract(t),1.-fract(t));col=vec3(.38,.37,.34)*(.8+.3*h21(vec2(floor(t),floor(di.g*9.))))*(.85+.25*f);col*=.45+.55*smoothstep(.0,.025,jj);col*=g<.05?1.25:1.;col*=g>.265?.5:1.;}
   float su=smoothstep(.7,.0,lo)*n2;col=mix(col,mix(terraC(w),gramaC(w),step(.5,n)),su*.9);
   if(lo<.2*vn(w*2.3)*step(.4,g))discard;
 }else{float p=sd.b+.5*(vn(w*2.1)-.5)+.6*(fb(w*.7+3.)-.45);if(p>0.)discard;col=pedraC(w);col*=.6+.4*smoothstep(0.,.35,-p);}
 col*=1.12;ao=oclusao(vFXW);`;
/* pinturas e marcas por cima do piso: k 0 rua, 1 estrada, 2 avenida, 3 sulcos da terra, 4 faixa de pedestre, 5 vaga, 6 linha de parada */
const LINHA=`
 float x=vUvR.x,L=vUvR.y,W=vRua.x,k=vRua.z;float ac=(x-.5)*W,aa=abs(ac),bd=W*.5-aa;vec2 um=(vFXW.xz-uAltR.xy)/uAltR.zw;vec4 sd=texture2D(uSd,um);
 float s2=texture2D(uDir,um).a;float livre=smoothstep(.6,1.4,s2);float f=vn(w*46.),n=fb(w*.5+20.);
 float gasto=smoothstep(.3,.72,fb(w*1.35+11.)*.75+f*.25);float al=0.;col=vec3(.5,.49,.45)*(.8+.3*f);
 if(k<1.5){float bo=1.-smoothstep(.05,.075,abs(bd-.45));float ds;if(k<.5)ds=(1.-smoothstep(.06,.085,aa))*step(fract(L/6.),.5);else ds=1.-smoothstep(.045,.07,abs(aa-.14));
   if(ds>0.)col=vec3(.6,.42,.09)*(.8+.3*f);al=max(bo*.75,ds)*gasto*.85*livre;}
 else if(k<2.5){float m=aa-2.;float bo=max(1.-smoothstep(.05,.075,abs(bd-.6)),1.-smoothstep(.05,.075,abs(aa-2.55)));float ds=(1.-smoothstep(.06,.085,abs(aa-7.4)))*step(fract(L/7.),.45);al=max(bo*.8,ds)*gasto*.85*livre;
   float fim=min(-m,s2-2.2);if(fim>0.){al=1.;if(fim<.34){float jj=min(fract(L),1.-fract(L));col=vec3(.38,.37,.34)*(.8+.3*h21(vec2(floor(L),2.)))*(.85+.25*f);col*=.45+.55*smoothstep(.0,.025,jj);col*=fim<.05?1.2:1.;col*=fim>.29?.45:1.;}
     else{col=mix(gramaC(w)*1.35,terraC(w)*1.2,smoothstep(.5,.62,fb(w*.8+5.)));col*=.7+.3*smoothstep(.34,.8,fim);}}}
 else if(k<3.5){float su=exp(-pow((aa-.85-.12*(vn(vec2(L*.4,3.))-.5))/.27,2.));col=vec3(.03,.022,.014);al=su*(.3+.3*n);float ma=exp(-ac*ac*3.5)*smoothstep(.45,.62,fb(w*.8+15.));if(ma>al){col=gramaC(w)*1.4;al=ma;}al*=smoothstep(.0,.8,min(sd.r,sd.g));}
 else if(k<4.5){float b=step(fract(ac/.95),.52);al=b*gasto*.92*step(0.,-sd.r);col*=1.08;}
 else if(k<5.5){al=gasto*.8;}
 else{al=gasto*.8*step(.1,ac)*livre;}
 if(al<.01)discard;diffuseColor.a=al;col*=1.12;ao=oclusao(vFXW);`;
/* leito de trilho: brita solta na borda e dormentes */
const TRILHOS=`
 float x=vUvR.x,L=vUvR.y,W=vRua.x;float ac=(x-.5)*W,aa=abs(ac),bd=W*.5-aa;if(bd-1.3*fb(w*1.1)-.25*vn(w*6.)<-.25)discard;float n=fb(w*.5+20.);
 col=britaC(w)*(.8+.5*n);col=mix(col,col*vec3(1.05,.8,.62)*.8,smoothstep(1.4,.6,aa));
 float id=floor(L/.62),t=abs(fract(L/.62)-.5)*.62,tx=.03*(h21(vec2(id,2.))-.5);float dorm=step(aa,1.32+tx)*step(t,.125);
 if(dorm>.5&&h21(vec2(id,9.))>.05){float gv=vn(vec2(ac*2.5+id*7.,L*60.));col=vec3(.15,.105,.07)*(.5+.8*gv)*(.7+.5*h21(vec2(id,4.)));col*=.5+.5*smoothstep(.125,.09,t);if(abs(aa-.75)<.17)col*=.6;}
 else if(aa<1.6)col*=.6+.4*smoothstep(.125,.24,t);
 float mt=smoothstep(.6,.74,fb(w*.8+15.)+smoothstep(1.2,0.,bd)*.12);col=mix(col,gramaC(w)*1.25,mt);col*=1.15;ao=oclusao(vFXW);`;
const AGUA=`
 vec2 um=(vFXW.xz-uAltR.xy)/uAltR.zw;float cs=min(texture2D(uSd,um).g,texture2D(uSd,um).r);float g=clamp(-texture2D(uMasc,um).r,0.,1.);
 vec2 q=w+vec2(fb(w*.3),fb(w*.3+9.))*3.;float n=fb(w*.09);
 float o1=abs(fb(q*vec2(.55,1.5))-.5),o2=abs(fb(q*vec2(1.7,4.1)+9.)-.5);
 col=mix(vec3(.022,.042,.046),vec3(.045,.075,.072),n);col+=vec3(.07,.1,.1)*(1.-smoothstep(.0,.035,o1))*.4*smoothstep(.35,.6,fb(w*.15+3.));col+=vec3(.08,.1,.1)*(1.-smoothstep(.0,.03,o2))*.3;
 col=mix(col,vec3(.09,.085,.045)*(.7+.6*vn(w*9.)),smoothstep(.7,.76,fb(w*.35+22.))*.6);
 col*=1.-.55*smoothstep(4.5,.0,cs-0.);`;
/* caixas: parede, chapa, madeira, contêiner, laje... aK: 0 concreto 1 madeira 2 chapa 3 contêiner 4 laje 5 vidro 6 terra 7 lona */
const CAIXA=`
 vec2 q=vP.xz,hs=vS.xz*.5;float ex=hs.x-abs(q.x),ez=hs.y-abs(q.y),e=min(ex,ez);float k=vS.w;bool cx=vS.x>vS.z;float L=cx?q.x:q.y,A=cx?q.y:q.x,hA=min(hs.x,hs.y);
 float topo=step(.45,vFXN.y);vec2 pp=mix(vec2(L+vP.y*.3,vP.y*2.),q,topo);vec2 sw=w+vS.xz;
 float n=fb(sw*.9),n2=fb(sw*5.),f=vn(sw*42.);
 if(k<.5){col=min(col,vec3(.5,.49,.47));col*=(.74+.34*n)*(.86+.24*f);col=mix(col,col*.5,smoothstep(.58,.8,n2)*.45);if(hA>.5){float ck=vor(sw*.8+n);col*=1.-.65*(1.-smoothstep(0.,.02,ck))*smoothstep(.5,.6,n);}}
 else if(k<1.5){float bw=hA>.5?.2:.13;float id=floor(A/bw),r=fract(A/bw);float h=h21(vec2(id,vS.x*7.));float gv=vn(vec2(L*2.2+id*9.,A*70.))*.6+vn(vec2(L*7.,A*150.))*.4;col*=(.68+.5*h)*(.68+.6*gv);float j=min(r,1.-r)*bw;col*=.3+.7*smoothstep(.0,.014,j);float pt=length(vec2(min(ex,ez)-.07,(r-.5)*bw));if(e<.12)col*=.6+.4*smoothstep(.007,.012,pt);}
 else if(k<3.5){float per=k>2.5?.29:.15;float c=sin(L/per*6.283);if(hA>.35)col*=.82+.24*smoothstep(-.5,.5,c);col*=.8+.3*n;
   float rs=smoothstep(.5,.66,n*.72+n2*.3+(1.-smoothstep(0.,.3,e))*.12);col=mix(col,vec3(.2,.085,.035)*(.5+.9*n2),rs*.8);col*=.88+.2*f;
   if(k>2.5){float mo=smoothstep(.13,.1,e);col=mix(col,col*.72+.01,mo);col*=1.+.35*(smoothstep(.16,.13,e)-mo);if(ex<.2&&ez<.2)col=vec3(.07);float ag=smoothstep(.55,.72,fb(sw*.5+8.));col*=1.-.3*ag;}}
 else if(k<4.5){float pr=step(e,.32);vec3 l=vec3(.17,.166,.158)*(.6+.6*n)*(.85+.25*f);vec2 m=fract(sw/vec2(2.2,9.));float jt=min(m.x,1.-m.x)*2.2;l*=.7+.3*smoothstep(.0,.03,jt);l=mix(l,vec3(.05,.05,.052),smoothstep(.6,.7,fb(sw*.28+4.))*.6);l=mix(l,gramaC(sw)*.8,smoothstep(.62,.74,fb(sw*.6+33.))*.8);l=mix(l,britaC(sw)*.8,smoothstep(.55,.75,n2)*.3);
   col=mix(l,col*.75*(.8+.3*f),pr);col*=e>.32&&e<.6?mix(.45,1.,(e-.32)/.28):1.;col=mix(vec3(dot(col,vec3(.33)))*.9,col,.8);}
 else if(k<5.5){vec2 m=fract(q/vec2(.5,.45));float j=min(min(m.x,1.-m.x),min(m.y,1.-m.y));col=mix(vec3(.3,.33,.36),col*(.8+.4*n),smoothstep(.02,.05,j));}
 else if(k<6.5){col=terraC(sw)*.62*(.8+.4*n);if(e<.09)col=vec3(.16,.11,.07)*(.7+.5*vn(vec2(L*3.,A*60.)));}
 else if(k<7.5){col*=.8+.35*sin(L*2.6+n*7.)*.35+.2*n;col*=.9+.14*f;}
 else{float cr=e-.3*min(hA,.6)*vn(sw*3.1+vS.x*9.)-.08*vn(sw*11.);if(topo>.5&&cr<0.)discard;col*=(.62+.5*n)*(.8+.35*f);float ck=vor(sw*1.6+vS.z*5.);col*=1.-.6*(1.-smoothstep(0.,.04,ck));col=mix(col,terraC(sw),.35*smoothstep(.5,.7,n2));col*=.75+.35*smoothstep(0.,.1,cr);}
 float qn=smoothstep(.05,.012,e)*step(.08,hA)*topo;float lu=(ex<ez?-sign(q.x):-sign(q.y));col*=1.+qn*(lu>0.?.4:-.25);
 col*=mix(.62,1.,topo);ao=oclusao(vFXW+vec3(0.,.02,0.));`;
const TELHA=`
 vec2 nn=normalize(vFXN.xz+vec2(1e-4));float s=dot(w,nn),t=dot(w,vec2(-nn.y,nn.x));float n=fb(w*.7),n2=fb(w*4.),f=vn(w*38.);float g=vS.w;
 if(length(vFXN.xz)<.05){col*=.8+.3*n;}
 else if(g>1.5&&abs(vP.z)<.15){float c=fract(vP.x/.42),h=h21(vec2(floor(vP.x/.42),3.));col*=(.7+.5*h)*(1.25-abs(vP.z)*4.);col*=.5+.5*smoothstep(.0,.14,c);}
 else if(g<.5||g>1.5){float r=s/.36;float id=floor(r),fr=fract(r);float c=t/.24+.5*mod(id,2.);float ic=floor(c),fc=fract(c)-.5;float h=h21(vec2(ic,id));
   col*=(.62+.62*h)*(.75+.35*n);col*=1.18-.7*fc*fc*3.;col*=.45+.55*smoothstep(.0,.2,1.-fr);col*=.9+.2*f;
   col=mix(vec3(dot(col,vec3(.4,.4,.2))),col,.74);float falta=step(.965,h21(vec2(ic,id)+5.5));col=mix(col,vec3(.05,.035,.025),falta);col=mix(col,gramaC(w)*.7,smoothstep(.6,.75,fb(w*.8+44.))*.6);}
 else{float d=sin(t*3.1+n*6.)*.5+sin(s*2.3+n2*4.)*.25;col*=.88+.22*d;col*=.8+.3*n;col=mix(col,col*.5,smoothstep(.6,.78,n2)*.4);float cr=abs(fract(t/1.1)-.5);col*=1.-.25*smoothstep(.47,.5,cr);}
 ao=oclusao(vFXW+vec3(0.,.05,0.));`;
const CIL=`
 float n=fb(w*1.1),n2=fb(w*5.),f=vn(w*40.);float r=length(vP.xz)/max(.01,vS.x);float topo=step(.45,vFXN.y);col*=(.72+.36*n)*(.86+.22*f);
 float rs=smoothstep(.55,.72,n*.7+n2*.35);col=mix(col,vec3(.18,.08,.035)*(.6+.8*n2),rs*.6);if(topo>.5){float an=smoothstep(.8,.84,r)-smoothstep(.93,.97,r);col*=1.+.35*an;col*=r>.74&&r<.8?.55:1.;}

 if(vS.w>.5){float an=atan(vP.x,vP.z)/6.283*8.;float sg=floor(an),fr=abs(fract(an)-.5);col*=mod(sg,2.)<.5?1.12:.8;col*=1.-.4*smoothstep(.44,.5,fr);col*=1.-.25*smoothstep(.9,1.,length(vP.xz)/vS.x);}
 ao=oclusao(vFXW+vec3(0.,.02,0.));`;
let MT=null;
function materiais(){
  if(MT)return MT;
  const iv={vh:'attribute vec4 aS;varying vec4 vS;varying vec3 vP;\n',vf:'varying vec4 vS;varying vec3 vP;\n',v:'vS=aS;vP=position*aS.xyz;'};
  const rv={vh:'attribute vec3 aRua;attribute vec2 aUv;varying vec3 vRua;varying vec2 vUvR;\n',vf:'varying vec3 vRua;varying vec2 vUvR;\n',v:'vRua=aRua;vUvR=aUv;'};
  const px=(t,o)=>new T.MeshStandardMaterial({map:t,roughness:.95,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide,shadowSide:T.DoubleSide,...o});
  return MT={chao:mat('chao',CHAO,{vc:false}),pav:mat('pav',PAV,{plano:1,vc:false,mat:{side:T.DoubleSide}}),linha:mat('linha',LINHA,{plano:1,...rv,vc:false,mat:{side:T.DoubleSide,transparent:true,depthWrite:false}}),trilho:mat('trilho',TRILHOS,{plano:1,...rv,vc:false,mat:{side:T.DoubleSide}}),caixa:mat('caixa',CAIXA,iv),telha:mat('telha',TELHA,iv),cil:mat('cil',CIL,iv),
    trilhoFerro:new T.MeshStandardMaterial({color:0x625a52,roughness:.5,metalness:0,side:T.DoubleSide}),piso:mat('piso',PISO,{vc:false,plano:1,vh:'attribute vec2 aOffset;\n',uv:'vMapUv=vMapUv*.2421875+aOffset+.00390625;',mat:{map:C.scene.children.find(o=>o.name==='pisos')?.material.map||null}}),agua:mat('agua',AGUA,{vc:false,mat:{roughness:.35}}),
    copas:TX.copas.map(t=>px(t,{alphaTest:.35})),pinho:px(TX.pinho,{alphaTest:.35}),
    carro:Object.fromEntries(Object.entries(TX.carro).map(([k,t])=>[k,px(t,{alphaTest:.4,roughness:.55})])),
    miudo:(()=>{const m=px(TX.miudo,{});m.onBeforeCompile=sh=>{sh.vertexShader='attribute float aCel;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vMapUv*.25+vec2(mod(aCel,4.)*.25,.75-floor(aCel/4.)*.25);')};m.customProgramCacheKey=()=>'area-miudo';return m})(),
    altura:new T.ShaderMaterial({uniforms:{h:U.uAltH},vertexShader:'varying float y;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:'uniform vec2 h;varying float y;void main(){float v=floor(clamp((y-h.x)/h.y,0.,1.)*65535.);float a=floor(v/256.);gl_FragColor=vec4(a/255.,(v-a*256.)/255.,0.,1.);}',side:T.DoubleSide})};
}

/* =============== detector de pisos: distância até a borda de cada tipo de piso, com esquinas arredondadas =============== */
const HF=(()=>{const f=new Float32Array(1),u=new Uint32Array(f.buffer);return v=>{f[0]=v;const x=u[0],s=x>>>16&0x8000,e=(x>>>23&255)-112,m=x>>>13&0x3ff;return e<=0?s:e>=31?s|0x7bff:s|e<<10|m}})();
const ASF={rua:1,estrada:1,av:1};
function pisos(X0,Z0,X1,Z1){
  const Q=4,W=Math.ceil((X1-X0)*Q),H=Math.ceil((Z1-Z0)*Q),N=W*H,novo=v=>new Float32Array(N).fill(v),lx=(X1-X0)/W,lz=(Z1-Z0)/H;
  const asf=novo(99),cal=novo(99),ped=novo(99),ter=novo(99),s2=novo(99),bruto=novo(99),dono=new Int32Array(N).fill(-1),L=novo(0),DX=novo(1),DZ=novo(0),laje=[],tiras=[];
  const dirs={asf:[novo(0),novo(0)],cal:[novo(0),novo(0)],ped:[novo(0),novo(0)],ter:[novo(0),novo(0)]};
  const t=new Float32Array(N),tl=new Float32Array(N),tx=new Float32Array(N),tz=new Float32Array(N);
  C.PISOS.forEach((p,ip)=>{
    if(p.disco){const [cx,cz,r]=p.disco;if(cx+r<X0||cx-r>X1||cz+r<Z0||cz-r>Z1)return;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const d=Math.hypot(X0+(i+.5)*lx-cx,Z0+(j+.5)*lz-cz)-r,o=j*W+i;if(d<ped[o])ped[o]=d}return}
    const P=p.pts,w=p.w/2,ext=w+9;let bx0=1e9,bx1=-1e9,bz0=1e9,bz1=-1e9;const seg=[];let ac=0;
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<1e-6)continue;if(Math.max(a.x,b.x)>X0-ext&&Math.min(a.x,b.x)<X1+ext&&Math.max(a.z,b.z)>Z0-ext&&Math.min(a.z,b.z)<Z1+ext)seg.push([a.x,a.z,(b.x-a.x)/l,(b.z-a.z)/l,l,ac,i===1,i===P.length-1]);ac+=l}
    if(!seg.length)return;
    if(p.k==='terra'&&p.w>60){laje.push([Math.min(P[0].x,P[P.length-1].x)-w,Math.min(P[0].z,P[P.length-1].z),Math.max(P[0].x,P[P.length-1].x)+w,Math.max(P[0].z,P[P.length-1].z)]);return}
    tiras.push({...p,ip});
    const g=ASF[p.k]?'asf':p.k==='calcada'?'cal':p.k==='pedra'?'ped':p.k==='terra'?'ter':null;if(!g)return;
    t.fill(99);
    for(const [ax,az,ux,uz,l,s0,ini,fim] of seg){const i0=Math.max(0,Math.floor((Math.min(ax,ax+ux*l)-ext-X0)/lx)),i1=Math.min(W-1,Math.ceil((Math.max(ax,ax+ux*l)+ext-X0)/lx)),j0=Math.max(0,Math.floor((Math.min(az,az+uz*l)-ext-Z0)/lz)),j1=Math.min(H-1,Math.ceil((Math.max(az,az+uz*l)+ext-Z0)/lz));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+(i+.5)*lx-ax,z=Z0+(j+.5)*lz-az,u=x*ux+z*uz,q=u<0?0:u>l?l:u,la=Math.abs(x*uz-z*ux);let d;
        if(ini&&u<0)d=Math.max(la-w,-u);else if(fim&&u>l)d=Math.max(la-w,u-l);else d=Math.hypot(x-ux*q,z-uz*q)-w;
        const o=j*W+i;if(d<t[o]){t[o]=d;tl[o]=s0+u;tx[o]=ux;tz[o]=uz}}}
    const A={asf,cal,ped,ter}[g],[ex,ez]=dirs[g];
    for(let o=0;o<N;o++){const d=t[o];if(d>=99)continue;const b=A[o];
      if(g==='asf'){if(d<bruto[o]){s2[o]=Math.min(s2[o],bruto[o]);bruto[o]=d;dono[o]=ip;L[o]=tl[o];DX[o]=tx[o];DZ[o]=tz[o]}else s2[o]=Math.min(s2[o],d)}
      if(b>=99){A[o]=d;ex[o]=tx[o];ez[o]=tz[o];continue}
      const cr=Math.abs(ex[o]*tz[o]-ez[o]*tx[o]),k=(g==='ped'||g==='ter'?4:7)*cr*(cr>.3?1:0),h=k>0?Math.max(k-Math.abs(b-d),0)/k:0;A[o]=Math.min(b,d)-h*h*k/4;if(d<b){ex[o]=tx[o];ez[o]=tz[o]}}
  });
  const S=new Uint16Array(N*4),D=new Float32Array(N*4);
  for(let o=0;o<N;o++){S[o*4]=HF(asf[o]);S[o*4+1]=HF(cal[o]);S[o*4+2]=HF(ped[o]);S[o*4+3]=HF(ter[o]);D[o*4]=L[o];D[o*4+1]=DX[o];D[o*4+2]=DZ[o];D[o*4+3]=s2[o]}
  const ts=new T.DataTexture(S,W,H,T.RGBAFormat,1016);ts.magFilter=ts.minFilter=T.LinearFilter;ts.needsUpdate=true; // 1016 = meia precisão, 1015 = precisão cheia
  const td=new T.DataTexture(D,W,H,T.RGBAFormat,1015);td.magFilter=td.minFilter=T.NearestFilter;td.needsUpdate=true;
  const em=(x,z)=>{const i=Math.floor((x-X0)/lx),j=Math.floor((z-Z0)/lz);return i<0||j<0||i>=W||j>=H?-1:j*W+i};
  return {ts,td,W,H,tiras,laje,le:(x,z)=>{const o=em(x,z);return o<0?null:{asf:asf[o],cal:cal[o],ped:ped[o],ter:ter[o],s2:s2[o]}}};
}
/* cruzamentos de ruas asfaltadas: onde duas tiras se cortam, e quais braços continuam */
function cruzamentos(tiras,X0,Z0,X1,Z1){
  const A=tiras.filter(t=>ASF[t.k]),R=[];
  const anda=(P,i,f,s,d)=>{let r=d,k=i,a=P[i-1],b=P[i],l=Math.hypot(b.x-a.x,b.z-a.z),p=f*l;for(;;){const falta=s>0?l-p:p;if(r<=falta){const q=(p+s*r)/l;return {x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}}r-=falta;k+=s;if(k<1||k>=P.length)return null;a=P[k-1];b=P[k];l=Math.hypot(b.x-a.x,b.z-a.z);if(l<1e-6)continue;p=s>0?0:l}};
  for(let m=0;m<A.length;m++)for(let n=0;n<A.length;n++){if(m===n)continue;const P=A[m].pts,Q=A[n].pts;
    for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];if(Math.max(a.x,b.x)<X0-20||Math.min(a.x,b.x)>X1+20||Math.max(a.z,b.z)<Z0-20||Math.min(a.z,b.z)>Z1+20)continue;
      for(let j=1;j<Q.length;j++){const c=Q[j-1],d=Q[j];if(Math.abs(c.x-a.x)>6||Math.abs(c.z-a.z)>6)continue;const rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,det=rx*sz-rz*sx;if(Math.abs(det)<.8*Math.hypot(rx,rz)*Math.hypot(sx,sz)*.8)continue;
        const u=((c.x-a.x)*sz-(c.z-a.z)*sx)/det,v=((c.x-a.x)*rz-(c.z-a.z)*rx)/det;const e=.35;if(u<-e||u>1+e||v<-e||v>1+e)continue;const uu=Math.max(0,Math.min(1,u)),x=a.x+rx*uu,z=a.z+rz*uu;
        if(R.some(q=>q.m===m&&Math.hypot(q.x-x,q.z-z)<4))continue;R.push({m,x,z});const D=A[n].w/2+3.4;
        for(const s of [-1,1]){const far=anda(P,i,uu,s,D+9),q=anda(P,i,uu,s,D);if(far&&q)R[R.length-1][s]={...q,w:A[m].w,k:A[m].k,s}}}}}
  return R;
}

/* =============== monta a cena da área =============== */
const perto=(v,q)=>Math.abs(v-q)<.012;
const ehGente=(sx,sy,sz)=>(perto(sx,.55)&&perto(sz,.38))||(perto(sx,.5)&&perto(sz,.34)&&perto(sy,.55))||(perto(sx,.24)&&perto(sz,.24)&&perto(sy,.25));
function tipoCaixa(sx,sy,sz,c){
  if(Math.abs(sx-12.2)<.1&&Math.abs(sz-2.44)<.1)return 3;
  const [r,g,b]=c,mx=Math.max(r,g,b),mn=Math.min(r,g,b),ch=mx-mn,m=Math.min(sx,sz);
  if(perto(sx,13)&&perto(sz,3.2))return 3;
  if(m>4.4&&sy>5.4)return 4;
  if(sy<1.7&&m>.2&&m<3&&mx<.5&&ch<.12&&(perto(r,.27)&&perto(g,.26)||perto(r,.29)&&perto(g,.25)))return 8;
  if(mx<.24&&b>r*1.5&&b>=mx)return 5;
  if(perto(sx,4.5)&&perto(sz,1.1)||(mx<.3&&r>g&&g>b&&ch<.17&&perto(sy,.32)))return 6;
  if(r>g&&g>b&&ch>.07&&g/r>.6&&g/r<.9&&b/r<.72&&mx<.62)return 1;
  if(ch<.09)return m<.14&&mx<.5?2:0;
  return 2;
}
const sst=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
function monta(a){
  const {x0,z0,w,h}=a,PAD=8,X0=x0-PAD,Z0=z0-PAD,X1=x0+w+PAD,Z1=z0+h+PAD,cx=x0+w/2,cz=z0+h/2,cena=new T.Scene(),desc=[];
  const M=MT,R=rng((Math.round(cx)*73856093^Math.round(cz)*19349663)|0);
  const dentro=(x,z,m=0)=>x>X0-m&&x<X1+m&&z>Z0-m&&z<Z1+m;
  let ymin=1e9,ymax=-1e9;
  // chão
  {const nx=Math.ceil((X1-X0)/1.5),nz=Math.ceil((Z1-Z0)/1.5),g=new T.PlaneGeometry(X1-X0,Z1-Z0,nx,nz).rotateX(-Math.PI/2);g.translate((X0+X1)/2,0,(Z0+Z1)/2);
    const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=C.H(p.getX(i),p.getZ(i));p.setY(i,y);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)}g.computeVertexNormals();
    const m=new T.Mesh(g,M.chao);m.receiveShadow=true;cena.add(m);desc.push(g);
    if(ymin<1){const q=new T.PlaneGeometry(X1-X0,Z1-Z0).rotateX(-Math.PI/2);q.translate((X0+X1)/2,0,(Z0+Z1)/2);const o=new T.Mesh(q,M.agua);o.receiveShadow=true;cena.add(o);desc.push(q)}}
  // máscara do chão (2 pontos por metro): grama, terra pisada, brita, areia
  const trilhas=trilhasDe(a),PI=pisos(X0,Z0,X1,Z1);U.uSd.value=PI.ts;U.uDir.value=PI.td;U.uTam.value=new T.Vector2(PI.W,PI.H);desc.push(PI.ts,PI.td);
  // cor do chão da cidade no ponto: diz se ali é verde ou terra
  const im=C.chao.map.image,ci=(()=>{const k=im.width/C.GW,x=Math.max(0,Math.floor((X0+C.GW/2)*k)),y=Math.max(0,Math.floor((Z0+C.GW/2)*k)),w=Math.min(im.width-x,Math.ceil((X1-X0)*k)+2),h=Math.min(im.height-y,Math.ceil((Z1-Z0)*k)+2);const d=im.getContext('2d').getImageData(x,y,w,h).data;
    return (X,Z)=>{const u=Math.max(0,Math.min(w-1.01,(X+C.GW/2)*k-x-.5)),v=Math.max(0,Math.min(h-1.01,(Z+C.GW/2)*k-y-.5)),i=u|0,j=v|0,f=u-i,g=v-j,p=(a,b,c)=>d[(b*w+a)*4+c]/255,m=c=>(p(i,j,c)*(1-f)+p(i+1,j,c)*f)*(1-g)+(p(i,j+1,c)*(1-f)+p(i+1,j+1,c)*f)*g;return m(1)-m(0)}})();
  {const W=Math.ceil((X1-X0)*2),H=Math.ceil((Z1-Z0)*2),D=new Uint8Array(W*H*4);
    const urb={0:.42,1:.42,2:.5,3:.55,4:.1,5:.22,6:.24},laj={1:.6,2:.72,3:.52,5:.24};
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=X0+(i+.5)/2,z=Z0+(j+.5)/2,k=C.cellAt(x,z),id=k<0?-1:C.ids[k],fl=k<0?0:C.flags[k];
      const verde=sst(-.035,.05,ci(x,z));let terra=(id===6||id<0||id===3?.64:.8)-(id===6||id<0?.5:.66)*verde,brita=id<0?.05:(urb[id]??.2)*(1-.5*verde),areia=0,laje=id<0?0:(laj[id]||0)*(1-.55*verde);
      if(fl&8){terra=.2;brita=.05;laje=0}if(fl&64)areia=1;for(const q of PI.laje)if(x>q[0]&&x<q[2]&&z>q[1]&&z<q[3])laje=1.6;
      for(const q of Object.values(C.V9_AREAS))if(x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]){terra=.66;brita=.24;laje*=.3}
      for(const t of trilhas){const dx=t[2]-t[0],dz=t[3]-t[1],u=Math.max(0,Math.min(1,((x-t[0])*dx+(z-t[1])*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(x-t[0]-dx*u,z-t[1]-dz*u);const v=1-Math.max(0,Math.min(1,(d-t[4]*.3)/(t[4]*.5)));terra=Math.max(terra,terra+(1.15-terra)*v);brita+= (.3-brita)*v;laje*=1-v}
      const o=(j*W+i)*4;D[o]=Math.min(255,laje*255);D[o+1]=Math.min(255,terra*255);D[o+2]=brita*255;D[o+3]=areia*255}
    const t=new T.DataTexture(D,W,H,T.RGBAFormat,T.UnsignedByteType);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;U.uMasc.value=t;desc.push(t)}
  // camada do pavimento: malha de 1 m na altura das ruas (sobe na ponte); o desenho recorta o que não é piso
  {const nx=Math.ceil(X1-X0),nz=Math.ceil(Z1-Z0),pos=[],idx=[],y=C.roadY(.04),id=new Int32Array((nx+1)*(nz+1)).fill(-1),P=(i,j)=>{const o=j*(nx+1)+i;if(id[o]<0){id[o]=pos.length/3;const x=X0+(X1-X0)*i/nx,z=Z0+(Z1-Z0)*j/nz;pos.push(x,y(x,z),z)}return id[o]};
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const q=PI.le(X0+(X1-X0)*(i+.5)/nx,Z0+(Z1-Z0)*(j+.5)/nz);if(!q||Math.min(q.asf,q.cal,q.ped)>1.4)continue;const a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1);idx.push(a,c,b,b,c,d)}
    if(idx.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(pos.length).map((_,i)=>i%3===1?1:0),3));const m=new T.Mesh(g,M.pav);m.receiveShadow=true;m.frustumCulled=false;m.name='semAltura';cena.add(m);desc.push(g)}}
  // tiras por cima: pinturas, canteiro da avenida, sulcos, faixas de pedestre, vagas; e o leito dos trilhos
  {const lote=(mt,ord)=>({mt,ord,pos:[],uv:[],at:[],idx:[]}),LI=lote(M.linha,5),TR=lote(M.trilho,4);let nl=0;
    const tira=(o,pts,W,k,y)=>{let L=0,b0=o.pos.length/3;pts.forEach((p,i)=>{if(i)L+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);const A=pts[Math.max(0,i-1)],B=pts[Math.min(pts.length-1,i+1)],dx=B.x-A.x,dz=B.z-A.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*W/2,nz=dx/l*W/2;
      for(const s of [1,-1]){const x=p.x+nx*s,z=p.z+nz*s;o.pos.push(x,y(x,z),z);o.uv.push(s>0?0:1,L);o.at.push(W,0,k)}
      if(i&&(dentro(p.x,p.z,W)||dentro(pts[i-1].x,pts[i-1].z,W))){const q=b0+(i-1)*2;o.idx.push(q,q+2,q+1,q+1,q+2,q+3)}})};
    const ti=PI.tiras,KL={rua:0,estrada:1,av:2,terra:3,zebra:4,baia:5};
    for(const p of ti)if(KL[p.k]!==undefined)tira(LI,p.pts,p.w,KL[p.k],C.roadY(.1+(nl++)*.0007));
    for(const p of ti)if(p.k==='brita')tira(TR,p.pts,p.w,0,(x,z)=>p.y(x,z)+.05);
    // faixas de pedestre e linha de parada nos cruzamentos (as que o mapa já tem ficam como estão)
    const jaTem=ti.filter(p=>p.k==='zebra').map(p=>[(p.pts[0].x+p.pts[p.pts.length-1].x)/2,(p.pts[0].z+p.pts[p.pts.length-1].z)/2]);
    for(const c of cruzamentos(ti,X0,Z0,X1,Z1))for(const s of [-1,1]){const q=c[s];if(!q||q.k==='estrada'||q.w<10||!dentro(q.x,q.z))continue;if(jaTem.some(j=>Math.hypot(j[0]-q.x,j[1]-q.z)<9))continue;const h=Math.abs(Math.round(q.x*3.1)^Math.round(q.z*1.7))%100;if(h>72)continue;
      const nx=-q.dz*q.w*.46,nz=q.dx*q.w*.46,v=(k,o)=>new T.Vector3(q.x+nx*k+q.dx*s*o,0,q.z+nz*k+q.dz*s*o);
      const y=C.roadY(.1+(nl++)*.0007);{let b0=LI.pos.length/3;for(const [k,o] of [[-1,-1.5],[1,-1.5],[-1,1.5],[1,1.5]]){const p=v(k,o);LI.pos.push(p.x,y(p.x,p.z),p.z);LI.uv.push((k+1)/2,o);LI.at.push(q.w*.92,0,4)}LI.idx.push(b0,b0+2,b0+1,b0+1,b0+2,b0+3)}
      if(h<45){const y2=C.roadY(.1+(nl++)*.0007),b0=LI.pos.length/3;for(const [k,o] of [[-1,2.5],[1,2.5],[-1,2.85],[1,2.85]]){const p=v(k,o);LI.pos.push(p.x,y2(p.x,p.z),p.z);LI.uv.push(s>0?1-(k+1)/2:(k+1)/2,o);LI.at.push(q.w*.92,0,6)}LI.idx.push(b0,b0+2,b0+1,b0+1,b0+2,b0+3)}}
    for(const o of [TR,LI])if(o.idx.length){const g=new T.BufferGeometry(),n=new Float32Array(o.pos.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('position',new T.Float32BufferAttribute(o.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('aUv',new T.Float32BufferAttribute(o.uv,2));g.setAttribute('aRua',new T.Float32BufferAttribute(o.at,3));g.setIndex(o.idx);const m=new T.Mesh(g,o.mt);m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=o.ord;m.name='semAltura';cena.add(m);desc.push(g)}}
  // veículos da área: os blocos simples saem e entra o desenho
  const carros=C.vehicleSites.filter(v=>v.type&&dentro(v.x,v.z,6)&&![C.base,C.ana].some(b=>b&&b.ativa&&b.noMuro(v.x,v.z)));
  const noCarro=(x,y,z)=>{for(const v of carros){const dx=x-v.x,dz=z-v.z;if(dx*dx+dz*dz>64)continue;const c=Math.cos(v.a),s=Math.sin(v.a),u=dx*c-dz*s,t=dx*s+dz*c;if(Math.abs(u)<v.wide*.85&&Math.abs(t)<v.long*.56&&y<v.y+3.6)return true}return false};
  const porMat=new Map(),planos=[],caixasP=[];
  const m4=new T.Matrix4(),p3=new T.Vector3(),q4=new T.Quaternion(),s3=new T.Vector3(),eu=new T.Euler(0,0,0,'YXZ');
  const naoP=(k)=>k!=='pines'&&k!=='trees'&&k!=='leaves';
  for(const im of C.instMeshes){if(C.facadeMeshes.includes(im))continue;const k=im.geometry.userData.k;if(!k)continue;
    const bs=im.boundingSphere;if(bs&&(bs.center.x+bs.radius<X0||bs.center.x-bs.radius>X1||bs.center.z+bs.radius<Z0||bs.center.z-bs.radius>Z1))continue;
    const base=im.userData.base,n=im.userData.base.length/3,esc=im.userData.escondidas; // peças trocadas pela Base em detalhe: só contam como parede
    for(let i=0;i<n;i++){const oc=esc&&esc.get(i),A=oc||im.instanceMatrix.array,o=oc?0:i*16,x=A[o+12],z=A[o+14],sx=Math.hypot(A[o],A[o+1],A[o+2]),sz=Math.hypot(A[o+8],A[o+9],A[o+10]);
      const r=naoP(k)?Math.hypot(sx,sz)/2:sx*1.4;if(!dentro(x,z,r))continue;
      const y=A[o+13],sy=Math.hypot(A[o+4],A[o+5],A[o+6]),c=[base[i*3],base[i*3+1],base[i*3+2]];
      if(k==='boxes'&&(ehGente(sx,sy,sz)||ehGente(sx,sy-3,sz)||perto(sx,.55)&&perto(sz,.38)))continue;
      if(noCarro(x,y,z)&&(k==='boxes'||k==='leaves'))continue;
      if(oc&&!naoP(k))continue;
      if(k==='trees'){planos.push({t:sx<1.4?'moita':'copa',x,y:y+sy*.55,z,s:sx*2.35,a:R()*6.283,c});continue}
      if(k==='pines'){planos.push({t:'pinho',x,y:y+sy*.5,z,s:Math.max(3,sx*2.9),a:R()*6.283,c});continue}
      if(k==='leaves'){planos.push({t:sy<sx*.4||sx<1.1?'mato':'moita',x,y:y+.12,z,s:sx*(sx<1.1?2:2.3),a:R()*6.283,c});continue}
      const mk=k==='boxes'||k==='glass'?'caixa':k==='roofs'||k==='hips'?'telha':'cil';
      const kk=mk==='caixa'?(k==='glass'?4:tipoCaixa(sx,sy,sz,c)):mk==='telha'?(Math.min(sx,sz)<6.5||sy<1.3&&sx>12?1:k==='roofs'?2:0):(k==='cones'&&sy<sx*1.1?1:0);
      if(oc){if(k==='boxes'&&A[o+5]/sy>.93)caixasP.push({x,y,z,sx,sy,sz,a:Math.atan2(-A[o+2],A[o])});continue}
      let L=porMat.get(k);if(!L){L={mk,geo:im.geometry,m:[],c:[],s:[]};porMat.set(k,L)}
      for(let q=0;q<16;q++)L.m.push(A[o+q]);L.c.push(...c);L.s.push(sx,sy,sz,kk);
      if(k==='boxes'||k==='glass'||k==='cyls'){const ang=Math.atan2(-A[o+2],A[o]),up=A[o+5]/sy;if(up>.93)caixasP.push({x,y,z,sx:k==='cyls'?sx*2:sx,sy,sz:k==='cyls'?sz*2:sz,a:ang})}
      ymax=Math.max(ymax,y+sy)}}
  for(const L of porMat.values()){const n=L.c.length/3,g=L.geo.clone();g.setAttribute('aS',new T.InstancedBufferAttribute(new Float32Array(L.s),4));const m=new T.InstancedMesh(g,M[L.mk],n);m.instanceMatrix.array.set(L.m);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(L.c),3);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;cena.add(m);desc.push(g,m)}
  // prédios do catálogo, marcos e pisos: mesmas malhas do mapa
  const v=new T.Vector3(),copia=(o,mt)=>{if(!o.geometry||!o.material||o.isSprite||o.isPoints||o.isLine)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(!o.isInstancedMesh){v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);const r=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();if(v.x+r<X0||v.x-r>X1||v.z+r<Z0||v.z-r>Z1)return}
    if(o.isInstancedMesh&&g.userData.k==='folha'){const c=new T.Color();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m4);m4.premultiply(o.matrixWorld);m4.decompose(p3,q4,s3);const r=Math.max(s3.x,s3.z);if(!dentro(p3.x,p3.z,r*2)||r<.15)continue;if(o.instanceColor)c.fromArray(o.instanceColor.array,i*3);else c.copy(o.material.color);planos.push({t:'copa',x:p3.x,y:p3.y+s3.y*.4,z:p3.z,s:r*2.3,a:R()*6.283,c:[c.r,c.g,c.b]})}return}
    let m;if(o.isInstancedMesh){m=new T.InstancedMesh(g,mt||o.material,1);m.count=o.count;m.instanceMatrix=o.instanceMatrix;m.instanceColor=o.instanceColor}else m=new T.Mesh(g,mt||o.material);
    m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);m.matrixWorldNeedsUpdate=true;m.castShadow=true;m.receiveShadow=true;m.renderOrder=o.renderOrder;m.frustumCulled=false;cena.add(m);return m};
  C.scene.children.forEach(o=>{if(o===C.night||C.instMeshes.includes(o))return;
    if(o.name==='v11-torre-praca')return;if(o.name==='v11-base'||o.name==='v11-anarquicos'){const b=o.name==='v11-base'?C.base:C.ana;for(const q of b?b.malhas():[]){const m=copia(q);if(m&&q.userData.lote)m.count=q.userData.lote}return}
    if(o===C.extra||o===C.railObjs||(o.name||'').startsWith('v11-'))o.traverse(q=>{if(q.isMesh&&!C.instMeshes.includes(q))copia(q,o===C.railObjs?M.trilhoFerro:null)});
    else if(o.name==='pisos')copia(o,M.piso);
    else if(o.isMesh&&!o.isInstancedMesh&&o.userData.d!==undefined&&o.geometry.attributes.color&&o.geometry.attributes.uv)copia(o)});
  // o monotrilho fica de fora: de cima ele taparia a rua
  // carros e copas (planos desenhados)
  const PL=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);desc.push(PL);
  const lote=(mt,L,ord,cel,somb)=>{if(!L.length)return;const g=cel?PL.clone():PL,m=new T.InstancedMesh(g,mt,L.length);if(cel){g.setAttribute('aCel',new T.InstancedBufferAttribute(Float32Array.from(L,p=>p.cel),1));desc.push(g)}m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(L.length*3),3);
    L.sort((p,q)=>p.y-q.y).forEach((p,i)=>{if(cel)g.attributes.aCel.array[i]=p.cel;eu.set(p.rx||0,p.a,p.rz||0);m.setMatrixAt(i,m4.compose(p3.set(p.x,p.y,p.z),q4.setFromEuler(eu),s3.set(p.s,1,p.sz||p.s)));m.instanceColor.array.set(p.c,i*3)});
    m.renderOrder=ord;m.castShadow=!!somb;m.receiveShadow=true;m.frustumCulled=false;cena.add(m);desc.push(m)};
  {const g={};for(const c of carros){const k=c.type+(c.wreck?1:0),q=c.type==='car'?1:.3,co=c.wreck?[.42,.3,.22]:c.color.map(v=>v*q+(1-q)*.55);(g[k]=g[k]||[]).push({x:c.x,y:c.y+(c.type==='car'?1.35:2.6),z:c.z,a:c.a,s:c.wide*1.22,sz:c.long*1.02,c:co})}for(const k in g)lote(M.carro[k],g[k],20,0,1)}
  const lum=(c,k)=>{const m=Math.max(.02,(c[0]+c[1]+c[2])/3);return c.map(v=>(v/m*.72+.28)*k)};
  const copas=planos.filter(p=>p.t==='copa'),moitas=planos.filter(p=>p.t==='moita');
  copas.sort((p,q)=>p.y-q.y);
  // cada árvore ganha uma saia mais larga e baixa e a copa por cima (dá volume)
  copas.forEach((p,i)=>{const q=(Math.abs(Math.round(p.x*3)+Math.round(p.z*7))%23===0)?4:i%4;p.v=q;p.c=lum(p.c,q===4?.75:.52)});
  moitas.forEach((p,i)=>{p.v=i%4;p.c=lum(p.c,.42)});
  for(let q=0;q<5;q++){lote(M.copas[q],moitas.filter(p=>p.v===q),22+q*.1,0,1);const L=copas.filter(p=>p.v===q);lote(M.copas[q],L.map(p=>({...p,y:p.y-p.s*.16,s:p.s*1.06,a:p.a+1.3,c:p.c.map(v=>v*.8)})),30+q*.1,0,1);lote(M.copas[q],L.map(p=>({...p,s:p.s*.86})),31+q*.1,0,0)}
  lote(M.pinho,planos.filter(p=>p.t==='pinho').map(p=>({...p,c:lum(p.c,.55)})),32,0,1);
  // miudezas espalhadas: mato, folhas, pedras, lixo, óleo, poças
  const mi=[],naCaixa=(x,z)=>caixasP.some(b=>{if(Math.min(b.sx,b.sz)<.3)return false;const dx=x-b.x,dz=z-b.z,c=Math.cos(b.a),s=Math.sin(b.a);return Math.abs(dx*c-dz*s)<b.sx/2+.25&&Math.abs(dx*s+dz*c)<b.sz/2+.25});
  const bota=(cel,x,z,s,lift,c=[1,1,1])=>{const y=C.roadY(0)(x,z);mi.push({cel,x,y:y+lift+mi.length*.00004,z,s,a:R()*6.283,c})};
  for(const p of planos)if(p.t==='mato'){const v=.8+R()*.5;mi.push({cel:R()*4|0,x:p.x,y:p.y+.5,z:p.z,s:Math.min(2.2,p.s*(.6+R()*.3)),a:p.a,c:[v,v,v]})}
  const area=w*h;
  for(let i=0,n=area*.36;i<n;i++){const x=x0+R()*w,z=z0+R()*h,k=C.cellAt(x,z);if(k<0||C.flags[k]&2)continue;const q0=PI.le(x,z);if(!q0)continue;if(C.H(x,z)<.3&&Math.min(q0.asf,q0.cal)>0)continue; // nada boiando na água
    const d=q0.asf,asf=d<0,calc=!asf&&q0.cal<0,pdr=!asf&&!calc&&q0.ped<0;if(q0.ter<-.8&&R()<.75)continue;if(naCaixa(x,z))continue;const t=R(),v=.7+R()*.55,g=[v,v,v*.95];
    let gasto=false;for(const q of trilhas){const dx=q[2]-q[0],dz=q[3]-q[1],u=Math.max(0,Math.min(1,((x-q[0])*dx+(z-q[1])*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-q[0]-dx*u,z-q[1]-dz*u)<q[4]*.5)gasto=true}
    if(asf){if(d>-1&&t<.3)bota(R()<.5?R()*4|0:4,x,z,.5+R()*.7,.12,g);else if(t<.05)bota(5,x,z,.5+R()*.8,.13);else if(t<.085)bota(4,x,z,.8+R(),.12,g);else if(t<.1)bota(6,x,z,.7+R()*.6,.12);else if(t<.115)bota(7,x,z,1+R()*1.6,.1);else if(t<.12)bota(14,x,z,.7+R()*.8,.12);else if(t<.126)bota(13,x,z,.9,.12);else if(t<.131)bota(8,x,z,1.6+R()*2.2,.105);else if(t<.1325)bota(10,x,z,1+R(),.13)}
    else if(pdr){if(t<.07)bota(R()*4|0,x,z,.3+R()*.5,.12,g);else if(t<.15)bota(4,x,z,.7+R()*.8,.11,g);else if(t<.18)bota(5,x,z,.4+R()*.5,.12);else if(t<.2)bota(6,x,z,.7+R()*.4,.11);else if(t<.206)bota(8,x,z,1.2+R()*1.6,.1)}
    else if(calc){if(t<.16)bota(R()*4|0,x,z,.35+R()*.6,.12,g);else if(t<.26)bota(4,x,z,.7+R()*.8,.1,g);else if(t<.3)bota(5,x,z,.4+R()*.5,.12);else if(t<.32)bota(6,x,z,.7+R()*.4,.1);else if(t<.33)bota(13,x,z,.9,.12)}
    else if(gasto){if(t<.16)bota(5,x,z,.4+R()*.7,.06);else if(t<.2)bota(15,x,z,1.4+R()*1.8,.04);else if(t<.21)bota(8,x,z,1.4+R()*1.4,.05)}
    else if(t<.5)bota(R()*4|0,x,z,.5+Math.pow(R(),2)*1.5,.07,g);else if(t<.6)bota(4,x,z,.8+R()*1.2,.05,g);else if(t<.68)bota(5,x,z,.4+R()*.9,.06);else if(t<.685)bota(13,x,z,.9,.06);else if(t<.69)bota(11,x,z,1.6+R()*.8,.08);else if(t<.694)bota(12,x,z,.72,.1);else if(t<.7)bota(10,x,z,1+R()*.8,.07)}
  // bueiros nas pistas
  for(const r of PI.tiras)if(ASF[r.k])for(let i=9;i<r.pts.length;i+=17){const p=r.pts[i],q=r.pts[i-1],l=Math.hypot(p.x-q.x,p.z-q.z)||1,o=r.w*.24,x=p.x-(p.z-q.z)/l*o,z=p.z+(p.x-q.x)/l*o;if(dentro(x,z)&&!naCaixa(x,z))bota(9,x,z,.85,.13)}
  lote(M.miudo,mi,10,1,0);
  // luz
  const cu=new T.HemisphereLight(0xcdd6e0,0x5a5044,2.05),sol=new T.DirectionalLight(0xffe6c4,2.15),am=C.compact?2048:4096;
  sol.castShadow=true;sol.shadow.mapSize.set(am,am);const ex=Math.max(w,h)/2+34;Object.assign(sol.shadow.camera,{left:-ex,right:ex,top:ex,bottom:-ex,near:10,far:900});sol.shadow.bias=-.0006;sol.shadow.normalBias=.05;sol.shadow.radius=2.2;
  const ym=C.H(cx,cz);sol.position.set(cx-170,ym+330,cz-150);sol.target.position.set(cx,ym,cz);cena.add(cu,sol,sol.target);
  return {cena,desc,sol,ymin:ymin-3,ymax:Math.min(ymax+4,ymin+230),X0,Z0,X1,Z1,caixasP,carros};
}
const trilhasDe=a=>{const L=[];for(const p of C.V9_PORTOES){const nx=Math.sin(p.a),nz=Math.cos(p.a);L.push([p.x-nx*22,p.z-nz*22,p.x+nx*13,p.z+nz*13,p.w*1.15])}return L.filter(t=>Math.min(t[0],t[2])<a.x0+a.w+12&&Math.max(t[0],t[2])>a.x0-12&&Math.min(t[1],t[3])<a.z0+a.h+12&&Math.max(t[1],t[3])>a.z0-12)};

/* =============== desenha em pedaços =============== */
async function gera(a,prog=()=>{}){
  PPQ=a.ppq||(a.w*a.h>6000?60:80);PPM=PPQ/MPQ;
  await texturas(prog);U.tGrama.value=TX.grama;U.tTerra.value=TX.terra;U.tBrita.value=TX.brita;
  U.uOrg.value=new T.Vector2(Math.floor(a.x0/64)*64-64,Math.floor(a.z0/64)*64-64);U.uAltR.value=new T.Vector4();U.uAltH.value=new T.Vector2();
  materiais();prog('Montando a área');await pausa();
  const m=monta(a),out=await desenha(m,a,prog);
  return {canvas:out,W:out.width,H:out.height,...paredes(a,m),luzes:luzes(a)};
}
async function desenha(m,a,prog=()=>{}){
  const r=C.renderer,Cam=C.sun.shadow.camera.constructor,W=Math.round(a.w*PPM),H=Math.round(a.h*PPM);
  U.uAltR.value.set(m.X0,m.Z0,m.X1-m.X0,m.Z1-m.Z0);U.uAltH.value.set(m.ymin,m.ymax-m.ymin);
  const cam=(x0,z0,x1,z1)=>{const c=new Cam(-(x1-x0)/2,(x1-x0)/2,(z1-z0)/2,-(z1-z0)/2,1,m.ymax-m.ymin+30);c.up.set(0,0,-1);c.position.set((x0+x1)/2,m.ymax+15,(z0+z1)/2);c.lookAt((x0+x1)/2,0,(z0+z1)/2);c.updateMatrixWorld();c.updateProjectionMatrix();return c};
  const antes={tm:r.toneMappingExposure,fog:C.FX.fogOn.value,snow:C.FX.snow.value,inf:r.info.autoReset};
  const out=document.createElement('canvas');out.width=W;out.height=H;const g=out.getContext('2d');if(!g)throw new Error('sem memória para a imagem');
  let alvo=null;
  try{
    C.FX.fogOn.value=0;C.FX.snow.value=C.st.clima==='neve'?.85:0;
    // altura de tudo, para o sombreado nos cantos
    const AW=a.altura||(C.compact?1024:2048),AH=Math.round(AW*(m.Z1-m.Z0)/(m.X1-m.X0)),RT=C.sun.shadow.map.constructor;
    alvo=new RT(AW,AH,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    const planos=m.cena.children.filter(o=>o.isMesh&&(o.renderOrder>=10||o.name==='semAltura'));planos.forEach(o=>o.visible=false);
    const sm=r.shadowMap.enabled;m.cena.overrideMaterial=MT.altura;r.shadowMap.needsUpdate=false;r.setRenderTarget(alvo);r.clear();r.render(m.cena,cam(m.X0,m.Z0,m.X1,m.Z1));r.setRenderTarget(null);m.cena.overrideMaterial=null;planos.forEach(o=>o.visible=true);r.shadowMap.enabled=sm;
    U.uAlt.value=alvo.texture;
    const ss=C.compact?1:1.5,Tm=C.compact?800:1000,nx=Math.ceil(W/Tm),ny=Math.ceil(H/Tm);let k=0;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const px=i*Tm,py=j*Tm,w=Math.min(Tm,W-px),h=Math.min(Tm,H-py);prog('Desenhando os detalhes',(k++)/(nx*ny));await pausa();
      C.FX.fogOn.value=0;C.FX.snow.value=C.st.clima==='neve'?.85:0;r.toneMappingExposure=1.08;if(k===1)r.shadowMap.needsUpdate=true;r.setPixelRatio(1);r.setSize(Math.round(w*ss),Math.round(h*ss),false);
      r.render(m.cena,cam(a.x0+px/PPM,a.z0+py/PPM,a.x0+(px+w)/PPM,a.z0+(py+h)/PPM));g.imageSmoothingQuality='high';g.drawImage(r.domElement,0,0,Math.round(w*ss),Math.round(h*ss),px,py,w,h);
      r.setPixelRatio(1);C.resize()}
    prog('Desenhando os detalhes',1);
  }finally{
    r.setRenderTarget(null);r.toneMappingExposure=antes.tm;C.FX.fogOn.value=antes.fog;C.FX.snow.value=antes.snow;C.resize();C.redesenha();
    m.sol.shadow.map?.dispose();alvo?.dispose();m.desc.forEach(o=>o.dispose&&o.dispose());
  }
  return out;
}

/* =============== paredes, portas e luzes da cena =============== */
function corta(a,s){let t0=0,t1=1;const dx=s[2]-s[0],dz=s[3]-s[1];for(const [p,q] of [[-dx,s[0]-a.x0],[dx,a.x0+a.w-s[0]],[-dz,s[1]-a.z0],[dz,a.z0+a.h-s[1]]]){if(!p){if(q<0)return null;continue}const r=q/p;if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r)}if(t0>=t1)return null;return [s[0]+dx*t0,s[1]+dz*t0,s[0]+dx*t1,s[1]+dz*t1]}
function paredes(a,m){
  const seg=[],por=C.V9_PORTOES,noPortao=(x,z)=>por.some(p=>{const dx=x-p.x,dz=z-p.z,c=Math.cos(p.a),s=Math.sin(p.a);return Math.abs(dx*c-dz*s)<p.w/2+.2&&Math.abs(dx*s+dz*c)<2.2});
  const ret=(x,z,sx,sz,an)=>{const c=Math.cos(an),s=Math.sin(an),P=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    if(Math.min(sx,sz)<.8){const l=sx>sz?[P(-sx/2,0),P(sx/2,0)]:[P(0,-sz/2),P(0,sz/2)];seg.push([...l[0],...l[1]])}
    else{const q=[P(-sx/2,-sz/2),P(sx/2,-sz/2),P(sx/2,sz/2),P(-sx/2,sz/2)];for(let i=0;i<4;i++)seg.push([...q[i],...q[(i+1)%4]])}};
  for(const b of m.caixasP){const g=C.H(b.x,b.z);if(b.y>g+.35||b.y+b.sy<g+1.95||Math.max(b.sx,b.sz)<1.3)continue;if(noPortao(b.x,b.z))continue;ret(b.x,b.z,b.sx,b.sz,b.a)}
  for(const c of m.carros)if(c.type!=='car')ret(c.x,c.z,c.wide,c.long,c.a);
  for(const l of C.V12.lista){const d=C.CATM[l[3]];if(!d||l[5]===undefined)continue;const w=d[0]*l[4],p=d[1]*l[4],r=Math.hypot(w,p)/2;if(l[0]+r<a.x0||l[0]-r>a.x0+a.w||l[1]+r<a.z0||l[1]-r>a.z0+a.h)continue;ret(l[0],l[1],w,p,l[5])}
  const px=(s,d)=>{const c=corta(a,s);if(!c||Math.hypot(c[2]-c[0],c[3]-c[1])<.3)return null;const f=(v,o)=>Math.round((v-o)*PPM*10)/10;return {x1:f(c[0],a.x0),y1:f(c[1],a.z0),x2:f(c[2],a.x0),y2:f(c[3],a.z0),d:d?1:0,o:0}};
  const vis=new Set(),L=[];for(const s of seg){const w=px(s,0);if(!w)continue;const k=[w.x1,w.y1,w.x2,w.y2].map(v=>Math.round(v/6)).join();if(vis.has(k))continue;vis.add(k);L.push(w)}
  L.sort((p,q)=>Math.hypot(q.x2-q.x1,q.y2-q.y1)-Math.hypot(p.x2-p.x1,p.y2-p.y1));L.length=Math.min(L.length,500);
  for(const p of por){const c=Math.cos(p.a)*p.w/2,s=Math.sin(p.a)*p.w/2,w=px([p.x-c,p.z+s,p.x+c,p.z-s],1);if(w)L.push(w)}
  return {paredes:L,portas:L.filter(w=>w.d).length};
}
function luzes(a){const L=[];C.night.children.forEach(o=>{if(!o.isSprite)return;const p=o.position;if(p.x<a.x0||p.x>a.x0+a.w||p.z<a.z0||p.z>a.z0+a.h)return;if(p.y>C.H(p.x,p.z)+7)return;const s=o.userData.s||o.scale.x;if(s<4)return;L.push({p,s,c:'#'+o.material.color.getHexString()})});
  L.sort((p,q)=>q.s-p.s);const R=[];for(const l of L){if(R.some(q=>Math.hypot(q._x-l.p.x,q._z-l.p.z)<3))continue;R.push({_x:l.p.x,_z:l.p.z,id:crypto.randomUUID(),x:Math.round((l.p.x-a.x0)*PPM),y:Math.round((l.p.z-a.z0)*PPM),R:Math.max(3,Math.min(9,Math.round(l.s*.55))),c:l.c,a:.9,t:'l',la:60,d:0});if(R.length>=16)break}
  return R.map(({_x,_z,...r})=>r)}

/* =============== tela =============== */
/* Mapas desenhados à parte e guardados no site (tools/cidade/<nome>/). Um item por lugar; partes = andares (cada um vira uma cena). */
const PRONTOS=[{id:'estadio',nome:'Acampamento do Estádio',x0:-2041.5,z0:-289,w:159,h:123,partes:[
  {id:'estadio',rot:'Gramado',nome:'Acampamento do Estádio',pasta:'mapas/estadio/',v:2},
  {id:'estadio-terreo',rot:'Térreo',nome:'Estádio · Térreo',pasta:'mapas/estadio-terreo/',v:2},
  {id:'estadio-1',rot:'1º andar',nome:'Estádio · 1º andar',pasta:'mapas/estadio-1/',v:2},
  {id:'estadio-2',rot:'2º andar',nome:'Estádio · 2º andar',pasta:'mapas/estadio-2/',v:2}]}];
const lugarDe=s=>s.pronto&&PRONTOS.find(p=>p.partes.some(q=>q.id===s.pronto)),cenaDe=q=>(C.DATA.areasMesa||[]).find(s=>s.pronto===q.id);
/* Lugares com andares (etapa 47): os mapas ficam na biblioteca privada da mesa, não no site. O mestre importa o pacote uma vez
   (andares-pacote.js) e o pino abre a escolha de prédio e andar. `predios`: centro de cada prédio no mapa (vazio = um pino só). */
const ANDARES=[{id:'base-sfl2',nome:'Base dos Sobreviventes',x0:-1152,z0:84.5,w:400,h:236,predios:[[-1050,172.5],[-952,172.5],[-854,172.5],[-952,240,'Pátio']]},
  {id:'laboratorio-sfl2',nome:'Laboratório',x0:-302,z0:3322,w:100,h:86,predios:[]},
  {id:'anarquicos-sfl2',nome:'Base dos Anárquicos',x0:1737,z0:-575,w:224,h:507,predios:[[1849,-108,'Pátio'],[1834,-466,'Fábrica 1',30],[1857,-336,'Catedral',52],[1837,-201,'Fábrica 3',30],[1775,-262,'Subsolo']]}];
const noLugar=a=>a&&ANDARES.find(q=>{const x=a.x0+a.w/2,z=a.z0+a.h/2;return x>q.x0&&x<q.x0+q.w&&z>q.z0&&z<q.z0+q.h});
let AND=[],andPredio=0,andSel=null;
async function leAndares(){const ms=C.OR.mesas||[];if(!ms.length)return;const r=await C.OR.db.from('cenas').select('id,nome,mesa_id,andar').in('mesa_id',ms.map(m=>m.id));if(!r.error)AND=(r.data||[]).filter(c=>c.andar&&c.andar.g)}
const PVER='?v=';
const $=(s,r=document)=>r.querySelector(s);let ui,modo=null,tam='m',res=null,area=null,pronto=null,limpoAntes=false,rot=null;
const CSS=`#am-mira,#am-barra,#am-ver{display:none;position:fixed;z-index:40;font-family:Barlow,sans-serif;color:#e9e6df}
body.am-esc #am-mira,body.am-esc #am-barra{display:block}body.am-ver #am-ver{display:block}
body.am-esc #side,body.am-esc #info,body.am-esc #v8quick,body.am-esc #hint,body.am-esc #top,body.am-esc #btnLimpo,body.am-esc .orback,body.am-esc #compass,body.am-esc #mapScale,body.am-esc #labels,body.am-esc .am-pino{display:none!important}
#am-mira{left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;border:2px solid #f2b64a;box-shadow:0 0 0 200vmax rgba(8,9,12,.55)}
#am-mira:before,#am-mira:after{content:"";position:absolute;background:#f2b64a88}#am-mira:before{left:50%;top:calc(50% - 9px);width:1px;height:18px}#am-mira:after{top:50%;left:calc(50% - 9px);height:1px;width:18px}
#am-barra{left:0;right:0;bottom:0;padding:14px 14px calc(14px + env(safe-area-inset-bottom));background:rgba(14,15,18,.94);border-top:1px solid #ffffff22}
#am-barra>div,#am-ver .pe>div{max-width:560px;margin:0 auto}#am-barra p,#am-ver p{margin:0 0 10px;font-size:14px;line-height:1.4}
.am-l{display:flex;gap:8px;flex-wrap:wrap}.am-l .btn{flex:1 1 auto;min-height:44px;font-size:14px}.am-abas{margin-bottom:10px;flex-wrap:nowrap!important}.am-abas .btn{padding-left:6px;padding-right:6px;white-space:nowrap}.am-l .btn.on{background:#f2b64a;border-color:#f2b64a;color:#15120a}
#am-ver{inset:0;background:#0b0c0e;overflow:hidden;touch-action:none}#am-ver .palco{position:absolute;left:0;top:0;transform-origin:0 0;opacity:0;transition:opacity .7s}#am-ver.pronto .palco{opacity:1}#am-ver .palco canvas,#am-ver .palco img{display:block;max-width:none}#am-ver .palco svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#am-ver .pe{position:absolute;left:0;right:0;bottom:0;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:rgba(14,15,18,.94);border-top:1px solid #ffffff22;touch-action:auto}
#am-ver .inp{width:100%;box-sizing:border-box;margin-bottom:8px;font-size:16px}
#am-ver .esp{position:absolute;inset:0 0 25% 0;display:grid;place-content:center;text-align:center;font-size:16px;pointer-events:none}#am-ver .esp i{display:block;width:220px;height:4px;margin:12px auto 0;background:#ffffff22}#am-ver .esp i b{display:block;height:100%;width:0;background:#f2b64a;transition:width .2s}
body.am-ver #am-ver:not(.pronto){background:rgba(8,9,12,.45)}body.am-ver #am-barra,body.am-ver #am-mira{display:none}
#am-ver .am-p{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}#am-ver .am-p .btn{flex:1;min-height:42px;font-size:14px}#am-ver .btn.on{background:#f2b64a;border-color:#f2b64a;color:#15120a}
#am-ver .am-a{display:grid;gap:4px;max-height:min(46vh,420px);overflow:auto;margin-bottom:10px;touch-action:pan-y}#am-ver .am-a .btn{display:flex;gap:10px;align-items:center;text-align:left;min-height:42px;width:100%;font-size:14px}#am-ver .am-a b{flex:none;width:2em;text-align:right}
.am-pino{position:absolute;left:0;top:0;z-index:3;pointer-events:auto;touch-action:manipulation;cursor:pointer;font:700 12px "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#15120a;background:#f2b64a;border:0;padding:5px 9px;border-radius:3px;white-space:nowrap}
.am-pino:after{content:"";position:absolute;inset:-11px -6px}
#labels .am-pino.pronto,#labels .am-pino.andares{background:#15120aee;color:#f2b64a;box-shadow:inset 0 0 0 1.5px #f2b64a}
body.limpo .am-pino,body:not(.master) .am-pino{display:none!important}`;
function tela(){
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  const d=document.createElement('div');d.innerHTML=`<div id="am-mira"></div><div id="am-barra"><div><p>Arraste o mapa e deixe o lugar dentro do quadro.</p><div class="am-l" id="am-tam" style="margin-bottom:8px">${Object.entries(TAM).map(([k,t])=>`<button class="btn" data-t="${k}">${t[2]}<br><small>${Math.round(t[0]/MPQ)} × ${Math.round(t[1]/MPQ)} quadrados</small></button>`).join('')}</div><div class="am-l"><button class="btn" id="am-sai">Cancelar</button><button class="btn acc" id="am-vai">Aproximar aqui</button></div></div></div>
  <div id="am-ver"><div class="palco"></div><div class="esp"><span></span><i><b></b></i></div><div class="pe"><div id="am-pe"></div></div></div>`;
  while(d.firstChild)document.body.appendChild(d.firstChild);
  $('#am-tam').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tam=b.dataset.t;mira(true)}};
  $('#am-sai').onclick=fecha;$('#am-vai').onclick=()=>{const [w,h]=TAM[tam],t=C.controls.target;ver({x0:Math.round(t.x-w/2),z0:Math.round(t.z-h/2),w,h})};
  dedos($('#am-ver'));
}
/* metros por pixel no centro da tela */
const escala=()=>{const t=C.controls.target,d=C.camera.position.y-Math.max(0,C.H(t.x,t.z));return 2*d*Math.tan(C.camera.fov*Math.PI/360)/innerHeight};
function mira(voa){const [w,h]=TAM[tam];document.querySelectorAll('#am-tam .btn').forEach(b=>b.classList.toggle('on',b.dataset.t===tam));
  if(voa){const livre=innerHeight-190,k=Math.max(w/(innerWidth*.86),h/(livre*.7)),t=C.controls.target;C.voa(t.x,t.z,k*innerHeight/(2*Math.tan(C.camera.fov*Math.PI/360))+Math.max(0,C.H(t.x,t.z)))}
}
function escolhe(){
  if(!C.masterNow()){C.toast('Entre no modo mestre para usar');return}
  modo='esc';limpoAntes=C.limpoOn;if(!limpoAntes)C.limpo(true);document.body.classList.add('am-esc');rot=[C.controls.enableRotate,C.controls.minDistance];C.controls.enableRotate=false;C.controls.minDistance=40;
  mira(true);
}
function fecha(){modo=null;document.body.classList.remove('am-esc','am-ver');$('#am-ver').classList.remove('pronto');if(rot){[C.controls.enableRotate,C.controls.minDistance]=rot;rot=null}if(!limpoAntes)C.limpo(false);res=null;pronto=null;lugar=null;$('#am-ver .palco').textContent='';C.redesenha()}
const V={x:0,y:0,z:1};
const poe=()=>{$('#am-ver .palco').style.transform=`translate(${V.x}px,${V.y}px) scale(${V.z})`};
function dedos(el){const P=new Map();let u=null;const pe=e=>e.target.closest('.pe');
  el.addEventListener('pointerdown',e=>{if(pe(e))return;P.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId);u=null});
  const zoom=(k,x,y)=>{const z=Math.max(.05,Math.min(3,V.z*k));V.x=x-(x-V.x)*z/V.z;V.y=y-(y-V.y)*z/V.z;V.z=z;poe()};
  el.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const o=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===1){V.x+=e.clientX-o[0];V.y+=e.clientY-o[1];poe()}else{const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(u){V.x+=m[0]-u[1];V.y+=m[1]-u[2];zoom(d/u[0],m[0],m[1])}u=[d,...m]}});
  for(const t of ['pointerup','pointercancel'])el.addEventListener(t,e=>{P.delete(e.pointerId);u=null});
  el.addEventListener('wheel',e=>{if(pe(e))return;e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false})}
const nomePerto=a=>{const x=a.x0+a.w/2,z=a.z0+a.h/2;let b='',bd=110;for(const l of C.DATA.locais){const [lx,lz]=C.W(l.px,l.py),d=Math.hypot(lx-x,lz-z);if(d<bd){bd=d;b=l.nome}}return b||'Área da cidade'};
const pe=h=>{$('#am-pe').innerHTML=h};
async function ver(a){
  if(modo==='ver')return;modo='ver';area=a;const el=$('#am-ver');el.classList.remove('pronto');document.body.classList.add('am-ver');const tx=$('.esp span',el),br=$('.esp b',el);$('.esp',el).style.display='';pe('');$('.pe',el).style.display='none';
  // a imagem nasce exatamente por cima do quadro
  const k=escala();C.controls.enabled=false;
  try{
    res=await gera(a,(t,p)=>{tx.textContent=t;br.style.width=(p===undefined?8:10+p*90)+'%'});
    const p=$('.palco',el);p.textContent='';p.appendChild(res.canvas);p.insertAdjacentHTML('beforeend',quadros(res.W,res.H,PPQ));
    p.style.transition='none';V.z=a.w/k/res.W;V.x=innerWidth/2-res.W*V.z/2;V.y=innerHeight/2-res.H*V.z/2;poe();void p.offsetWidth;p.style.transition='';el.classList.add('pronto');$('.esp',el).style.display='none';$('.pe',el).style.display='';
    p.style.transition='opacity .7s,transform 1.1s cubic-bezier(.3,.7,.2,1)';const z=Math.max(V.z,Math.max(innerWidth/res.W,(innerHeight-150)/res.H)*.98);V.z=z;V.x=innerWidth/2-res.W*z/2;V.y=(innerHeight-150)/2-res.H*z/2;requestAnimationFrame(()=>{poe();setTimeout(()=>{p.style.transition='opacity .7s'},1150)});
    peCriar();
  }catch(e){console.error(e);C.toast('Não consegui desenhar a área: '+((e&&e.message)||e));C.controls.enabled=true;modo='esc';document.body.classList.remove('am-ver')}
  C.controls.enabled=true;
}
const quadros=(W,H,q)=>`<svg viewBox="0 0 ${W} ${H}"><defs><pattern id="am-g" width="${q}" height="${q}" patternUnits="userSpaceOnUse"><path d="M${q} 0H0V${q}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="${Math.max(1.8,q/50)}"/></pattern></defs><rect width="100%" height="100%" fill="url(#am-g)"/></svg>`;
let lugar=null;
async function verPronto(p,i=0){
  const troca=modo==='ver'&&lugar===p;if(modo==='ver'&&!troca)return;if(!troca)limpoAntes=C.limpoOn;modo='ver';lugar=p;const lg=p,parte=p.partes[i];p={...parte,x0:lg.x0,z0:lg.z0,w:lg.w,h:lg.h};pronto=p;area={x0:p.x0,z0:p.z0,w:p.w,h:p.h};const t=C.controls.target,dx=p.x0+p.w/2-t.x,dz=p.z0+p.h/2-t.z;t.x+=dx;t.z+=dz;C.camera.position.x+=dx;C.camera.position.z+=dz;C.redesenha();
  const el=$('#am-ver');el.classList.remove('pronto');document.body.classList.add('am-ver');$('.esp span',el).textContent='Abrindo o mapa';$('.esp b',el).style.width='30%';$('.esp',el).style.display='';pe('');$('.pe',el).style.display='none';
  try{
    const r=await fetch(p.pasta+'mapa.json'+PVER+p.v);if(!r.ok)throw new Error('sem conexão');const d=await r.json(),im=new Image();im.alt=p.nome;im.src=p.pasta+'previa.webp'+PVER+p.v;await im.decode();if(pronto!==p)return;
    res={...d,pronto:p,portas:d.paredes.filter(w=>w.d).length,luzes:d.luzes.map(l=>({id:crypto.randomUUID(),...l}))};
    const k=$('.palco',el),W=im.naturalWidth,H=im.naturalHeight,alt=innerHeight-150;k.textContent='';k.appendChild(im);k.insertAdjacentHTML('beforeend',quadros(W,H,d.grade*W/d.W));k.style.transition='opacity .7s';
    V.z=Math.max(innerWidth/W,alt/H);V.x=innerWidth/2-W*V.z/2;V.y=alt/2-H*V.z/2;poe();el.classList.add('pronto');$('.esp',el).style.display='none';$('.pe',el).style.display='';pePronto();$('svg',el).style.display='none';
  }catch(e){if(pronto!==p)return;console.error(e);C.toast('Não consegui abrir o mapa pronto: '+((e&&e.message)||e));fecha()}
}
const faltam=p=>p.partes.filter(q=>!cenaDe(q)).length;
/* andares do lugar: botões acima do rodapé; o que já virou cena abre a mesa em vez de criar de novo */
function abas(){if(!lugar||lugar.partes.length<2)return;$('#am-pe').insertAdjacentHTML('afterbegin',`<div class="am-l am-abas" role="group" aria-label="Partes do lugar">${lugar.partes.map((q,i)=>`<button class="btn${pronto&&q.id===pronto.id?' on':''}" data-pt="${i}">${C.esc(q.rot)}${cenaDe(q)?' ✓':''}</button>`).join('')}</div>`);
  $('#am-pe .am-abas').onclick=e=>{const b=e.target.closest('[data-pt]');if(b&&!b.classList.contains('on')&&!enviando)verPronto(lugar,+b.dataset.pt)}}
let enviando=false;
function pePronto(){const s=cenaDe(pronto);if(!s){peCriar();abas();return}
  pe(`<p><b>${C.esc(s.nome)}</b> já está na mesa.</p><div class="am-l"><button class="btn" id="am-fica">Voltar</button><button class="btn" id="am-grade">Grade</button><button class="btn" id="am-novo">Criar de novo</button><button class="btn" id="am-so">Abrir a mesa</button><button class="btn acc" id="am-todos">Mostrar aos jogadores</button></div>`);
  $('#am-fica').onclick=fecha;$('#am-so').onclick=()=>vaiMesa(s,false);$('#am-todos').onclick=()=>vaiMesa(s,true);$('#am-grade').onclick=()=>{const g=$('#am-ver svg');g.style.display=g.style.display==='none'?'':'none'};$('#am-novo').onclick=()=>{peCriar();abas()};abas()}
function peCriar(){const ms=C.OR.mesas||[];
  pe(`<input class="inp" id="am-nome" maxlength="80" aria-label="Nome da cena" value="${C.esc(pronto?pronto.nome:nomePerto(area))}">${ms.length>1?`<select class="inp" id="am-mesa" aria-label="Mesa">${ms.map(m=>`<option value="${m.id}">${C.esc(m.nome)}</option>`).join('')}</select>`:''}<div class="am-l"><button class="btn" id="am-outra">${pronto?'Voltar':'Outra área'}</button><button class="btn" id="am-grade">Grade</button>${!pronto&&noLugar(area)?'<button class="btn" id="am-and">Abrir os andares</button>':''}<button class="btn acc" id="am-cria">${ms.length?'Criar cena na mesa':'Sem mesa nesta campanha'}</button></div>`);
  $('#am-outra').onclick=()=>{if(pronto)return fecha();document.body.classList.remove('am-ver');$('#am-ver').classList.remove('pronto');modo='esc';$('#am-ver .palco').textContent='';res=null;C.redesenha()};
  $('#am-grade').onclick=()=>{const s=$('#am-ver svg');s.style.display=s.style.display==='none'?'':'none'};
  if($('#am-and'))$('#am-and').onclick=()=>{const q=noLugar(area);fecha();andares(q)};
  const b=$('#am-cria');b.disabled=!ms.length;b.onclick=async()=>{b.disabled=true;enviando=true;const an=t=>{b.textContent=t};an('Enviando…');try{const s=await cria(ms.length>1?ms.find(m=>m.id===$('#am-mesa').value):ms[0],$('#am-nome').value.trim().slice(0,80)||'Área da cidade',an);peFeito(s)}catch(e){console.error(e);b.disabled=false;b.textContent='Tentar de novo';C.toast('Não consegui criar a cena: '+((e&&e.message)||e))}finally{enviando=false}};
}
const blobDe=(c,m,q)=>new Promise(r=>c.toBlob(r,m,q));
async function pedacos(R){
  if(R.pronto)return R.imagens.map(q=>({x:q.x,y:q.y,pega:async()=>{const r=await fetch(R.pronto.pasta+q.arq+PVER+R.pronto.v);if(!r.ok)throw new Error('não baixou o mapa');return new Blob([await r.arrayBuffer()],{type:'image/webp'})}}));
  let b=await blobDe(R.canvas,'image/webp',.93);if(!b||b.type!=='image/webp')b=await blobDe(R.canvas,'image/jpeg',.93);if(!b)throw new Error('imagem vazia');return [{x:0,y:0,pega:async()=>b}]}
async function cria(mesa,nome,an=()=>{}){
  if(!mesa)throw new Error('escolha a mesa');const db=C.OR.db,R=res,ps=await pedacos(R),n=ps.length;
  const cena=crypto.randomUUID(),feitos=[],ok=r=>{if(r.error)throw r.error;return r.data};
  try{
    for(let i=0;i<n;i++){if(n>1)an(`Enviando ${i+1} de ${n}…`);const b=await ps[i].pega(),id=crypto.randomUUID(),path=mesa.id+'/'+id+(b.type==='image/webp'?'.webp':'.jpg');
      ok(await db.from('arquivos').insert({id,mesa_id:mesa.id,tipo:'mapa',nome:n>1?`${nome} (${i+1} de ${n})`:nome,path,mime:b.type,tamanho:b.size,criado_por:C.OR.uid}));feitos.push({id,path});
      ok(await db.storage.from('mesa-arquivos').upload(path,b,{contentType:b.type,upsert:false}))}
    const u=ok(await db.from('cenas').select('ordem').eq('mesa_id',mesa.id).order('ordem',{ascending:false}).limit(1));
    ok(await db.from('cenas').insert({id:cena,mesa_id:mesa.id,nome,ordem:((u&&u[0]&&u[0].ordem)??-1)+1,escuro:!!C.st.noite,escuridao:.88,grade_px:R.grade||PPQ,grade_m:MPQ,grade_visivel:true,nevoa:[],nevoa_cor:'#000000',nevoa_opacidade:.6,paredes:R.paredes,interiores:[],luzes:R.luzes}));
    for(let i=0;i<n;i++)ok(await db.from('mapas_cena').insert({id:crypto.randomUUID(),cena_id:cena,arquivo_id:feitos[i].id,x:ps[i].x,y:ps[i].y,escala:1,travado:true,ordem:i}));
  }catch(e){await db.from('cenas').delete().eq('id',cena);for(const f of feitos){await db.storage.from('mesa-arquivos').remove([f.path]);await db.from('arquivos').delete().eq('id',f.id)}throw e}
  const s={id:crypto.randomUUID(),nome,cena,mesa:mesa.id,x0:area.x0,z0:area.z0,w:area.w,h:area.h,...(R.pronto?{pronto:R.pronto.id}:{})};C.DATA.areasMesa=[...(C.DATA.areasMesa||[]).filter(q=>!s.pronto||q.pronto!==s.pronto),s];C.save();(C.OR.cenas=C.OR.cenas||[]).push({id:cena,nome,mesa:mesa.id,mesaNome:mesa.nome});lista();return s;
}
function peFeito(s){pe(`<p><b>${C.esc(s.nome)}</b> está na mesa, com ${res.paredes.length-res.portas} paredes${res.portas?`, ${res.portas} ${res.portas>1?'portas':'porta'}`:''}${res.luzes.length?` e ${res.luzes.length} ${res.luzes.length>1?'luzes':'luz'}`:''}. Os jogadores ainda não veem.</p><div class="am-l"><button class="btn" id="am-fica">Continuar no mapa</button><button class="btn" id="am-so">Abrir a mesa</button><button class="btn acc" id="am-todos">Mostrar aos jogadores</button></div>`);
  $('#am-fica').onclick=fecha;$('#am-so').onclick=()=>vaiMesa(s,false);$('#am-todos').onclick=()=>vaiMesa(s,true);abas()}
async function vaiMesa(s,todos){if(todos){const r=await C.OR.db.rpc('ativar_cena',{p_cena:s.cena});if(r.error){C.toast('Não consegui abrir a cena: '+r.error.message);return}}location.href='mesa.html?mesa='+encodeURIComponent(s.mesa)}
function lista(){const el=$('#areaList'),L=C.DATA.areasMesa||[];if(!el)return;el.innerHTML=ANDARES.map(q=>`<div class="it" data-and="${q.id}"><span style="flex:1">${C.esc(q.nome)}<br><small>Prédios e andares</small></span><button class="btn acc" data-ab="and">Ver</button></div>`).join('')+PRONTOS.filter(faltam).map(p=>`<div class="it" data-pr="${C.esc(p.id)}"><span style="flex:1">${C.esc(p.nome)}<br><small>${p.partes.length>1?`${p.partes.length} mapas prontos`:'Mapa pronto'}</small></span><button class="btn acc" data-ab="pr">Ver</button></div>`).join('')+L.map(s=>`<div class="it" data-ar="${C.esc(s.id)}"><span style="flex:1">${C.esc(s.nome)}</span><button class="btn" data-ab="ir">Abrir</button><button class="btn danger" data-ab="x" aria-label="Tirar da lista">×</button></div>`).join('');chave=''}
let chave='',pin=[];
function pinos(){if(modo==='esc'){const k=escala(),[w,h]=TAM[tam],m=$('#am-mira');m.style.width=w/k+'px';m.style.height=h/k+'px'}const L=C&&C.masterNow()?[...(C.DATA.areasMesa||[]).filter(s=>!lugarDe(s)),...PRONTOS,...ANDARES.flatMap(q=>[{...q,and:q,longe:q.predios.length?700:0},...q.predios.map(([x,z,n,y],i)=>({id:q.id+i,nome:n||'Prédio '+(i+1),and:q,i,x0:x,z0:z,w:0,h:0,perto:700,alto:y||(n?8:34)}))])]:[],k=L.map(s=>s.id+s.nome+(s.partes?s.partes.length-faltam(s):'')).join();
  if(k!==chave){chave=k;pin.forEach(p=>p.el.remove());pin=L.map(s=>{const el=document.createElement('button');el.className='am-pino'+(s.partes&&faltam(s)===s.partes.length?' pronto':'')+(s.and?' andares':'');el.textContent=s.nome;el.onclick=()=>s.and?andares(s.and,s.i):s.partes?verPronto(s):pergunta(s);$('#labels').appendChild(el);return {el,s}})}
  if(!pin.length)return;const v=new T.Vector3(),d=C.camera.position.distanceTo(C.controls.target);
  for(const {el,s} of pin){const x=s.x0+s.w/2,z=s.z0+s.h/2;v.set(x,Math.max(0,C.H(x,z))+(s.alto||6),z).project(C.camera);const on=d<(s.perto||3200)&&d>=(s.longe||0)&&v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1;el.style.display=on?'':'none';if(on)el.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px) translate(-50%,-50%)`}}
function pergunta(s){if(!modo){limpoAntes=C.limpoOn;C.controls.target.x=s.x0+s.w/2;C.controls.target.z=s.z0+s.h/2}document.body.classList.add('am-ver');const el=$('#am-ver');el.classList.remove('pronto');$('.esp',el).style.display='none';$('.pe',el).style.display='';
  pe(`<p><b>${C.esc(s.nome)}</b></p><div class="am-l"><button class="btn" id="am-fica">Voltar</button><button class="btn" id="am-so">Abrir a mesa</button><button class="btn acc" id="am-todos">Mostrar aos jogadores</button></div>`);
  $('#am-fica').onclick=fecha;$('#am-so').onclick=()=>vaiMesa(s,false);$('#am-todos').onclick=()=>vaiMesa(s,true);C.redesenha()}
/* escolha de prédio e andar */
async function andares(q,predio){
  if(predio!=null)andPredio=predio;
  if(!modo){limpoAntes=C.limpoOn;C.controls.target.x=q.x0+q.w/2;C.controls.target.z=q.z0+q.h/2}
  document.body.classList.add('am-ver');const el=$('#am-ver');el.classList.remove('pronto');$('.esp',el).style.display='none';$('.pe',el).style.display='';pe('<p>Abrindo…</p>');
  try{await leAndares()}catch(e){}
  desenhaAndares(q);C.redesenha()}
function desenhaAndares(q){
  const L=AND.filter(c=>c.andar.g===q.id),ms=C.OR.mesas||[];
  if(!L.length){
    pe(`<p><b>${C.esc(q.nome)}</b></p><p>${ms.length?'Os mapas deste lugar ainda não estão na mesa. Escolha o pacote de mapas (.zip): é só uma vez, e eles ficam guardados na biblioteca da campanha.':'Esta campanha ainda não tem mesa.'}</p><div class="am-l"><button class="btn" id="am-fica">Voltar</button>${ms.length?'<button class="btn acc" id="am-pac">Escolher o pacote</button>':''}</div><input type="file" id="am-zip" accept=".zip,application/zip" hidden>`);
    $('#am-fica').onclick=fecha;if($('#am-pac'))$('#am-pac').onclick=()=>$('#am-zip').click();
    $('#am-zip').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const b=$('#am-pac'),v=$('#am-fica');b.disabled=v.disabled=true;
      try{if(!window.PacoteAndares)await new Promise((k,x)=>{const s=document.createElement('script');s.src='andares-pacote.js?v=2';s.onload=k;s.onerror=()=>x(new Error('sem conexão'));document.head.appendChild(s)});
        const P=await PacoteAndares.le(f);if(P.id!==q.id)throw new Error('este pacote é de outro lugar');
        await PacoteAndares.importa(P,{db:C.OR.db,mesa:ms[0].id,uid:C.OR.uid,aviso:t=>{b.textContent=t}});await leAndares();desenhaAndares(q);C.toast(P.andares.length+' mapas prontos. Os jogadores ainda não veem.')}
      catch(x){console.error(x);b.disabled=v.disabled=false;b.textContent='Escolher de novo';C.toast(x.message||String(x))}};
    return}
  const P=[...new Map(L.map(c=>[c.andar.p,c.andar.pn])).entries()].sort((a,b)=>a[0]-b[0]);if(!P.some(p=>p[0]===andPredio))andPredio=P[0][0];
  const A=L.filter(c=>c.andar.p===andPredio).sort((a,b)=>b.andar.n-a.andar.n);if(!A.some(c=>c.id===andSel))andSel=A[A.length-1].id;
  const y=$('.am-a')?$('.am-a').scrollTop:null;
  pe(`<p><b>${C.esc(q.nome)}</b></p>${P.length>1?`<div class="am-p">${P.map(([p,n])=>`<button class="btn ${p===andPredio?'on':''}" data-p="${p}">${C.esc(n)}</button>`).join('')}</div>`:''}<div class="am-a">${A.map(c=>`<button class="btn ${c.id===andSel?'on':''}" data-c="${c.id}"><b>${c.andar.rot?'':c.andar.n===0?'T':c.andar.n<0?'S'+-c.andar.n:c.andar.n+'º'}</b><span>${C.esc((c.andar.t||c.nome).replace(/^(térreo|\d+º andar):\s*/i,''))}</span></button>`).join('')}</div><div class="am-l"><button class="btn" id="am-fica">Voltar</button><button class="btn" id="am-so">Abrir na mesa</button><button class="btn acc" id="am-todos">Mostrar aos jogadores</button></div>`);
  const k=$('.am-a');k.scrollTop=y==null?k.scrollHeight:y;
  document.querySelectorAll('#am-ver [data-p]').forEach(b=>b.onclick=()=>{andPredio=+b.dataset.p;andSel=null;desenhaAndares(q)});
  document.querySelectorAll('#am-ver [data-c]').forEach(b=>b.onclick=()=>{andSel=b.dataset.c;desenhaAndares(q)});
  const vai=t=>{const c=L.find(x=>x.id===andSel);try{localStorage['mesa_cena_'+c.mesa_id]=c.id}catch(e){}vaiMesa({cena:c.id,mesa:c.mesa_id},t)};
  $('#am-fica').onclick=fecha;$('#am-so').onclick=()=>vai(false);$('#am-todos').onclick=()=>vai(true)}
window.CidadeMesa={iniciar(c){C=c;T=c.THREE;tela();$('#btnArea').onclick=()=>{document.getElementById('side').classList.remove('open');escolhe()};lista();
    $('#areaList').addEventListener('click',e=>{const b=e.target.closest('[data-ab]');if(!b)return;if(b.dataset.ab==='and'){document.getElementById('side').classList.remove('open');andares(ANDARES.find(q=>q.id===b.closest('[data-and]').dataset.and));return}if(b.dataset.ab==='pr'){document.getElementById('side').classList.remove('open');verPronto(PRONTOS.find(p=>p.id===b.closest('[data-pr]').dataset.pr));return}const id=b.closest('[data-ar]').dataset.ar,s=C.DATA.areasMesa.find(q=>q.id===id);if(!s)return;if(b.dataset.ab==='x'){C.DATA.areasMesa=C.DATA.areasMesa.filter(q=>q.id!==id);C.save();lista();C.redesenha()}else pergunta(s)});C.redesenha()},
  kit:{U,mat,texturas,materiais,desenha,rng,cv,tex,TX:()=>TX,escala:q=>{PPQ=q;PPM=q/MPQ}},pinos,pisos,gera,escolhe,ver,verPronto,PRONTOS,andares,ANDARES,get res(){return res}};
})();
