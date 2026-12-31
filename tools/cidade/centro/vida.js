/* ---------- muralha, praça, ruas vivas e montagem ---------- */
const PISOP=[];// pátios calçados: [x,z,w,dp,a]
const VERDE=[];// áreas verdes ou de terra para a textura do chão: [x,z,r,cor]
const STAT={casas:0,ruinas:0,tribais:0,modelos:{},unicos:0,quadras:0,ruas:0,becos:0};
function muralha(){
  const wc=[.66,.63,.56],n=184;
  for(let i=0;i<n;i++){const t0=PI+i*PI/n,t1=t0+PI/n,x0=X0+Math.cos(t0)*HR,z0=Z0+Math.sin(t0)*SY/S*HR,x1=X0+Math.cos(t1)*HR,z1=Z0+Math.sin(t1)*SY/S*HR,L=Math.hypot(x1-x0,z1-z0),mx=(x0+x1)/2,mz=(z0+z1)/2,a=-Math.atan2(z1-z0,x1-x0),F=Fr(mx,mz,a);
    F.b(0,0,-14,L+1,26,5,tom(wc,.05));const queb=(i>=139&&i<=141);if(queb){for(let k=0;k<3;k++)F.b(-L/3+k*L/3,0,12,L/3.4,Q(.5,2.5),4.6,tom(wc,.08));continue}
    // o lado de dentro do quadro é +v (a muralha roda de oeste para leste pelo norte)
    for(let u=-L/2+1;u<L/2;u+=2.9)F.b(u,-1.9,12,1.6,1.5,1,tom(wc,.06));
    if(i%8<5){F.b(0,2.7,8.6,L+.3,.3,3,CP.MAD);for(const u of [-L/3,L/3]){F.b(u,4,-1,.3,9.6,.3,CP.MADE);F.b(u,4,8.9,.22,3.3,.22,CP.MADE)}F.b(0,4.1,9,L,.9,.1,tom(CP.MAD,.12));if(!ch(.18))F.b(0,1.7,12.2,L+.3,.2,5.6,tom(pk(TEL.barro),.12),0,-.16)}
    if(i%23===11){F.b(0,2.6,0,3.2,4.4,.3,CP.PRETO);for(let k=-1;k<2;k++)F.b(k*.9,2.8,0,.14,4.2,.14,CP.FER)}}
  for(let i=0;i<=16;i++){const t=PI+i*PI/16,x=X0+Math.cos(t)*HR,z=Z0+Math.sin(t)*SY/S*HR,F=Fr(x,z,-t-PI/2),k=i%5,r=i===5?11:k===2?8.6:7.4,h=i===5?27:Q(17,23),c=[.70,.67,.60];if(k===3){F.b(0,0,-14,r*1.9,h+14,r*1.9,tom(c,.05),.1);F.b(0,0,h,r*2.1,.9,r*2.1,CP.PEDE,.1);F.tel(0,0,h+.9,r*2.2,r*2.2,9,tom(pk(TEL.barro),.1),'q',.1)}
    else if(i===12||i===9){F.c(0,0,-14,r,h*.55+14,tom(c,.05));for(let j=0;j<9;j++){const q=j/9*TAU;F.b(Math.cos(q)*(r-1),Math.sin(q)*(r-1),h*.55-.3,2.8,Q(.6,5),1.6,tom(c,.08),-q+PI/2)}entulho(F,2,8,7,14,[c,CP.PEDE])}
    else{F.c(0,0,-14,r,h+14,tom(c,.05));F.c(0,0,h,r+.6,.9,CP.PEDE);F.k(0,0,h+.9,r+1.3,i===5?14:Q(9,14),tom(pk([...TEL.barro,TEL.ardosia[0]]),.1))}
    for(let y=4;y<h-4;y+=5)for(let j=0;j<5;j++){const q=j/5*TAU+y;F.b(Math.cos(q)*r,Math.sin(q)*r,y,.4,1.7,.4,CP.PRETO,-q)}}
  // muro sul e portão com barbacã
  for(const [a0,a1] of [[-HR,-15],[15,HR]])for(let u=a0;u<a1;u+=9.1){const w=Math.min(9.1,a1-u),x=X0+u+w/2,z=Z0-2,F=Fr(x,z,0);F.b(0,0,-6,w+.1,16,5,tom([.66,.63,.56],.05));for(let k=-1;k<2;k++)F.b(k*3,1.9,10,1.6,1.5,1,[.64,.61,.54])}
  {const F=Fr(X0,Z0-2,0);for(const s of [-1,1]){F.c(s*19,0,-6,7,24,[.70,.67,.60]);F.c(s*19,0,18,7.7,1,CP.PEDE);F.k(s*19,0,19,8.4,11,tom(TEL.barro[0],.05));F.b(s*13.4,0,-6,6,20,7,[.68,.65,.58]);for(let k=0;k<3;k++)F.b(s*19,6.9,3+k*5,.5,2,.5,CP.PRETO)}F.vol(0,0,9,24,8,7.6,CP.PED,8);F.tel(0,0,17,25,8.4,6,tom(TEL.barro[1],.08),'l');for(let i=-4;i<=4;i++)F.b(i*2,3.2,6.6,.3,2.8,.3,CP.PRETO);
    v9barricada(X0,Z0+3,D0,0,24,'madeira',1.6);for(const s of [-1,1]){v9totem(X0+s*8.4,Z0+7,D0,7);FP(F,s*10.5,9,3,8);v9pessoa(X0+s*19,Z0-2,D0,0,TRI);banda(F,s*6,4,10,3,6);for(let k=0;k<4;k++){F.b(s*(12+k*3),7+k*.7,0,.3,4.2,.3,CP.MAD,0,.75,0)}}F.b(0,4.1,12.4,3,3,1.2,CP.OSSO);for(const s of [-1,1])F.b(s*2.6,4.1,14,.6,5,.6,CP.OSSO,0,0,s*-.8)}
  // vigias tribais na muralha leste, sobre o porto
  for(const t of [1.72,1.80,1.86,1.90,1.945,1.975]){const q=PI*t,x=X0+Math.cos(q)*HR,z=Z0+Math.sin(q)*SY/S*HR,F=Fr(x,z,-q-PI/2);F.b(0,0,14.2,7,.35,6,CP.MAD);for(const a of [-1,1])for(const b of [-1,1])F.b(a*3.2,b*2.7,12,.28,6,.28,CP.MADE);F.b(0,-2.9,14.5,7,1.1,.15,CP.MADE);F.b(0,0,18,7.8,.25,6.8,tom(CP.PALHA,.1),0,.12);F.b(-.6,-.6,14.5,.5,1.7,.4,TRI[0]);banda(F,2.4,-3.1,11,2,4);FP(F,2,1,15.6,6)}
}
function praca(){
  const F=Fr(X0,-1599,0);PISOP.push([X0,-1599,140,132,0]);
  U.prefeitura(Fr(X0,-1546,0));LUG.pref=[X0,-1546,24];fmarca(X0,-1546,44,20,0);
  // pelourinho dos Tribais, fonte seca, poço, feira morta e barracas de evacuação
  const V=(u,v,r)=>{const [x,z]=F.P(u,v);return flivre(x,z,r*2,r*2,0,3)};
  F.c(0,-8,-.3,8,.9,CP.PED);F.c(0,-8,.6,7.2,.2,[.26,.30,.24]);F.c(0,-8,.5,1.6,3.4,CP.PED);F.c(0,-8,3.9,3.4,.5,CP.PED);F.c(0,-8,4.4,.7,2.4,CP.PED);F.b(0,-8,6.8,1.2,3.4,1,CP.COBRE);F.b(.8,-8,8.6,2.6,.4,.4,CP.COBRE,0,0,.4);for(let i=0;i<12;i++){const q=i/12*TAU;F.f(Math.cos(q)*7,-8+Math.sin(q)*7,.8,Q(.5,1.1),matoCor(),.7)}
  for(const [u,v] of [[-44,-40],[44,-42],[46,26],[-46,22],[-20,-52],[22,-52]]){v9totem(...F.P(u,v),D0,Q(7,10));FP(F,u+2.6,v,1.2,6)}
  // forca-jaula tribal no meio da feira
  {F.b(-26,-20,0,9,1.6,7,CP.MAD);for(const s of [-1,1])F.b(-26+s*3.8,-20,1.6,.4,6.6,.4,CP.MADE);F.b(-26,-20,8,9,.4,.4,CP.MADE);for(const s of [-1.8,1.8]){F.b(-26+s,-20,4,1.4,2.6,1.4,tom(CP.FER,.1));F.b(-26+s,-20,6.6,.06,1.4,.06,CP.PRETO)}banda(F,-26,-16.4,.1,6,1.5)}
  const cs=[[.62,.18,.14],[.20,.36,.55],[.78,.62,.20],[.22,.45,.28],[.85,.82,.74]];
  for(let r=0;r<3;r++)for(let i=0;i<7;i++){const u=14+i*6+Q(-.6,.6),v=-30+r*11+Q(-.6,.6);if(u>58||ch(.12))continue;const ru=ch(.35);F.b(u,v,0,3,.95,1.5,tom(CP.MAD,.15),Q(-.2,.2),ru?.3:0);for(const a of [-1,1])for(const b of [-1,1])if(!ru||ch(.5))F.b(u+a*1.7,v+b*1.4,0,.1,2.5,.1,CP.MADE);F.b(u,v,ru?.9:2.5,3.9,.1,3.4,tom(cs[(i+r*2)%5],.15),Q(-.1,.1),0,ru?Q(.3,.7):Q(-.1,.1));if(ch(.6))v9caixas(...F.P(u,v+2.4),D0,Q(0,3),3,1)}
  for(let i=0;i<6;i++){const u=-54+i*8.6;F.b(u,24,0,6.4,.14,5.4,[.6,.6,.56]);const [x,z]=F.P(u,24);pushA(roofs,x,H(x,z)+(i%3===1?0:2.2),z,6.4,i%3===1?.9:2,5.4,Q(-.06,.06),tom([.80,.79,.72],.06),D0);if(i%3!==1)for(const a of [-1,1])for(const b of [-1,1])F.b(u+a*3,24+b*2.5,0,.12,2.2,.12,CP.PRETO);F.b(u,26.8,.8,1,1,.05,[.7,.14,.12])}
  bonde(...F.P(52,-4),.12,[.62,.18,.13]);F.b(48,8,0,.2,3,.2,CP.PRETO);F.b(48,8,2.6,4.4,.15,2,CP.COBRE);
  for(let i=0;i<14;i++){const q=i/14*TAU,u=Math.cos(q)*66,v=Math.sin(q)*60;if(!V(u,v,1))continue;F.b(u,v,0,.18,4.2,.18,CP.PRETO);F.b(u,v,4.2,.5,.8,.5,[.62,.56,.34]);F.k(u,v,5,.45,.5,CP.PRETO)}
  // tílias em volta, terraço de café, fila de triagem, sacos de areia e o acampamento dos vigias tribais
  for(let i=0;i<11;i++)for(const s of [-1,1]){const u=-58+i*11.6,v=s>0?44:-60;if(Math.abs(u)<26&&s>0||ch(.12))continue;F.b(u,v,-.1,3,.5,3,CP.PEDE);arvore(...F.P(u,v),Q(5,7.5),ch(.25))}
  for(let i=0;i<9;i++){const u=-60+(i%3)*5.2,v=-8+Math.floor(i/3)*5.4,ca=ch(.3);F.c(u,v,.7,.8,.1,CP.BRANCO);F.c(u,v,0,.08,2.6,CP.PRETO);if(!ca)F.k(u,v,2.3,2.1,.8,tom(cs[i%5],.15));else F.b(u+1.4,v,.2,2.6,.3,2.2,tom(cs[i%5],.15),Q(0,3),0,.5);for(let k=0;k<3;k++){const q=Q(0,TAU);F.b(u+Math.cos(q)*1.3,v+Math.sin(q)*1.3,0,.45,.9,.45,CP.MADE,q,0,ch(.3)?1.3:0)}}
  for(let i=0;i<10;i++)F.b(-52+i*4.4,31,0,4,1.1,.12,[.62,.62,.6],Q(-.06,.06),ch(.25)?.7:0);for(let i=0;i<30;i++)F.b(Q(-56,-4),Q(28,40),.05,Q(.5,.9),Q(.3,.5),.4,tom(pk([[.5,.16,.12],[.16,.24,.4],[.14,.14,.14],[.5,.42,.3]]),.2),Q(0,3));
  for(const [u,v,a] of [[6,-40,.3],[60,-22,1.4],[34,34,0],[-8,34,.1]])for(let k=0;k<4;k++)v9sacos(...F.P(u+Math.cos(a)*k*3,v-Math.sin(a)*k*3),D0,a,3,3);
  {const u=-2,v=-42;for(let i=0;i<5;i++){const q=i/5*TAU+.4,x=u+Math.cos(q)*11,z=v+Math.sin(q)*8;F.k(x,z,0,2.8,4.6,tom(pk(CP.COURO),.12));for(let k=0;k<3;k++)F.b(x+Math.cos(k*2.1)*.4,z+Math.sin(k*2.1)*.4,4,.1,1.4,.1,CP.MADE)}for(let i=0;i<8;i++){const q=i/8*TAU;F.b(u+Math.cos(q)*1.5,v+Math.sin(q)*1.5,0,.8,.5,.6,CP.PEDE,q)}for(let i=0;i<5;i++)F.b(u+Math.cos(i*1.26)*.6,v+Math.sin(i*1.26)*.6,0,.2,2,.2,CP.CAR,-i*1.26,0,.3);FP(F,u,v,1.7,10,1.2);gente(F,u,v,5,8,TRI);for(const s of [-1,1])banda(F,u+s*15,v,1,1.8,4)}
  for(let i=0;i<16;i++){F.b(30+(i%8)*2.6,10+Math.floor(i/8)*4,-.05,1,.4,2.1,[.26,.20,.15]);F.b(30+(i%8)*2.6,8.9+Math.floor(i/8)*4,.2,.12,1,.12,CP.MAD);F.b(30+(i%8)*2.6,8.9+Math.floor(i/8)*4,.8,.6,.12,.12,CP.MAD)}
  gente(F,-20,4,6,7,TRI);for(let i=0;i<16;i++)mato(F,Q(-62,62),Q(-60,30),2,2,.3,.9);v9barricada(...F.P(-66,-36),D0,PI/2,18,'madeira',1.5);
}
/* escolha dos modelos por sub-bairro (pesos) */
const MIX={mercadores:{degraus:5,sino:3,estreita:1.3,largo:2.4,arcada:2.4,torreao:1.6,mansarda:1.6,enxaimel:1.2,casatorre:.6,cortico:.7},
  artesaos:{enxaimel:6,oficina:3,baixa:2.4,estreita:1,cortico:1.4,degraus:.8,casatorre:.7},nobre:{palacete:4,casatorre:2,largo:3,mansarda:2,baixa:1,torreao:1.4},
  mar:{armazem:4,baixa:3,estreita:1.2,cortico:1.4,oficina:1.6,madeira:1.4,enxerto:1.3,degraus:1},queimado:{degraus:1.6,largo:1.6,enxerto:1.4,cortico:1,mansarda:1,arcada:1},
  tribal:{baixa:3,enxaimel:3,degraus:1.6,largo:1.8,casatorre:1.6,armazem:1.3,oficina:1.6,cortico:1},jardins:{madeira:6,palacete:1.4,baixa:2,torreao:.8,largo:1}};
const RUIP={mercadores:.10,artesaos:.12,nobre:.12,mar:.15,queimado:.66,tribal:.14,jardins:.14},FOLGA={mercadores:.05,artesaos:.12,nobre:.34,mar:.2,queimado:.22,tribal:.2,jardins:.62},RPESO={mercadores:{desabada:3,escorada:3,mata:1,queimada:1},queimado:{queimada:6,desabada:2,mata:1},outros:{desabada:2,mata:3,escorada:1,queimada:1}};
const sorteia=m=>{let s=0;for(const k in m)s+=m[k];let r=rng0()*s;for(const k in m){r-=m[k];if(r<=0)return k}return Object.keys(m)[0]};
let ult=[];
function casaEm(em,t,gM,dM,q,recuo){ // sorteia um modelo que caiba no trecho e o encosta na calçada; devolve a largura usada
  for(let n=0;n<8;n++){
    const ru=rng0()<RUIP[q];let k=ru?sorteia(RPESO[q]||RPESO.outros):n<7||gM>9?sorteia(MIX[q]):'estreita';if(!ru&&ult.includes(k)&&n<5)continue;
    const T=ru?RUI[k]:TIP[k],w=Q(T.w[0],T.w[1]),dp=Q(T.dp[0],T.dp[1]);if(w>gM||dp>dM+(n>4?4:0))continue;
    const A=em(t),B=em(t+w),C=em(t+w/2),dx=B[0]-A[0],dz=B[1]-A[1],dl=Math.hypot(dx,dz)||1,nx=-dz/dl*recuo.s,nz=dx/dl*recuo.s,a=Math.atan2(-nx,-nz);
    const cx=C[0]+nx*(recuo.d+dp/2+.2),cz=C[1]+nz*(recuo.d+dp/2+.2);if(!flivre(cx,cz,w+.1,dp,a,255))continue;if(elip(cx,cz)>.978||cz>Z0-13)continue;
    fmarca(cx,cz,w,dp,a);const F=Fr(cx,cz,a);F.loja=!ru&&(q==='mercadores'?.75:q==='artesaos'||q==='mar'?.3:0);
    if(ru){T.f(F,w,dp,q);STAT.ruinas++}else{const R=T.f(F,w,dp,q);STAT.casas++;STAT.modelos[k]=(STAT.modelos[k]||0)+1;ult.push(k);if(ult.length>2)ult.shift();
      if(R[2]!=='z'&&R[1]>2.5&&R[2]!=='q'){const n=q==='mercadores'?(ch(.45)?1:0):q==='tribal'?1:(rng0()*2.6|0);gastaTelhado(F,R[6]||0,R[3]||0,R[0],R[4]||w,R[5]||dp,R[1],R[2],n)}
      if(q==='tribal'&&ch(.42)){tribaliza(F,w,dp,R);STAT.tribais++}
      TETOS.push([cx,cz,R[0],F.y,w,dp,a]);if(ch(.035)&&(q==='mercadores'||q==='artesaos'))FUMO.push([cx,F.y+R[0]+R[1]+2,cz,.6])}
    return w}
  return 0}
const TETOS=[];
function quarteirao(b){
  const {p,q}=b,s=areaDe(p)>0?1:-1,pts=[];p.forEach((a,i)=>{const n=p[(i+1)%p.length];pts.push({l:reamostra([a.x,a.z],[n.x,n.z],2),w:a.w})});b.pts=pts.flatMap(e=>e.l);
  const nat=b.lug.length?b.lug[0]:null,L=nat?LUG[nat]:null,semCasa=nat&&['tribo','castelo','aviao','carvalho','cratera','ninho','provas','cemiterio','estufa'].includes(nat);
  // becos: do meio de um lado comprido até o pátio
  const [cx,cz]=onda(...b.c);b.becos=[];
  if(!nat&&b.A>4200){const lados=pts.map((e,i)=>[i,e.l.length]).sort((a,c)=>c[1]-a[1]).slice(0,b.A>8500?2:1);
    for(const [i] of lados){const l=pts[i].l,m=l[Math.floor(l.length*Q(.38,.62))];const bx=[];for(let k=0;k<=1;k+=.04)bx.push([m[0]+(cx-m[0])*k+Math.sin(k*5)*1.6*k*(1-k)*4,m[1]+(cz-m[1])*k]);for(const [x,z] of bx)fdisco(x,z,2.4,8);b.becos.push(bx);STAT.becos++}
    fdisco(cx,cz,Math.min(9,Math.sqrt(b.A)*.09),8)}
  const folga=FOLGA[q],dM=Math.min(26,Math.sqrt(b.A)*.34);
  const lado=(l,w,inv,pf,qf,dm)=>{ // anda pela calçada encaixando casas
    const ac=[0];for(let i=1;i<l.length;i++)ac.push(ac[i-1]+Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]));const T=ac[ac.length-1],em=t=>{let i=1;while(i<ac.length-1&&ac[i]<t)i++;const f=(t-ac[i-1])/(ac[i]-ac[i-1]||1);return [l[i-1][0]+(l[i][0]-l[i-1][0])*f,l[i-1][1]+(l[i][1]-l[i-1][1])*f]};
    let t=w/2+.8;while(t<T-w/2-5){
      if(rng0()<pf){t+=Q(4,14);continue}
      const us=casaEm(em,t,T-t-w/2,dm,qf,{s:s*inv,d:w/2+1.3});t+=us?us+(qf==='mercadores'?.3:Q(.4,1.6)):2.2}};
  pts.forEach((e,i)=>{let pf=folga;if(L){const m=e.l[e.l.length>>1],d=Math.hypot(m[0]-L[0],m[1]-L[1]);if(semCasa){if(d<L[2]+9)pf=.8;else pf=Math.max(folga,.25)}else if(d<L[2]+16)pf=.9;}
    lado(e.l,e.w,1,pf,q,dM);
    // casas encostadas na muralha, do outro lado da rua de ronda
    if(e.w===7){const m=e.l[e.l.length>>1];const el=elip(m[0],m[1]);if(el>.93&&el<.97||m[1]>Z0-42)lado(e.l,e.w,-1,q==='jardins'||q==='nobre'?.75:.5,q==='tribal'?'tribal':q==='queimado'?'queimado':'artesaos',m[1]>Z0-42?14:17)}});
  // miolo: hortas, anexos, árvores, poços, varais e barracos
  const xs=b.pts.map(v=>v[0]),zs=b.pts.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),poli=b.pts.map(v=>({x:v[0],z:v[1]})),n=b.A/78;
  if(!semCasa)VERDE.push([cx,cz,Math.sqrt(b.A)*.4,q==='queimado'?1:q==='mercadores'?2:0]);
  for(let i=0;i<n;i++){const x=Q(x0,x1),z=Q(z0,z1);if(!naPoli(x,z,poli)||!vazio(x,z,1.5))continue;const r=rng0(),a=Math.atan2(cx-x,cz-z),F=Fr(x,z,a);
    if(r<.09&&flivre(x,z,8,7,a)){const w=Q(5,7.5),dp=Q(4.6,6),c=pk([CP.MAD,CP.TIJ,CP.PED,...PAL.artesaos]);F.b(0,0,-3,w,5.8,dp,tom(c,.1));F.tel(0,0,2.8,w+.6,dp+.6,2.4,corT(q),'l');F.b(0,dp/2+.05,0,1.2,2.1,.12,CP.MADE);fmarca(x,z,w,dp,a)}
    else if(r<.16&&flivre(x,z,7,6,a)){if(q==='queimado')entulho(F,0,0,3.4,8);else{for(let k=0;k<3;k++){F.b(0,-2+k*2,-.1,5.4,.4,1.2,[.25,.18,.12]);for(let j=0;j<6;j++)F.f(-2.3+j*.95,-2+k*2,.4,Q(.3,.6),tom([.32,.44,.2],.3),1)}cerca(F,-3.4,3.4,3.4,3.4,1,CP.MAD,1.7,.3)}fmarca(x,z,6,6,a)}
    else if(r<.168){F.c(0,0,-.3,1.2,1.2,CP.PEDE);for(const s of [-1,1])F.b(s*1.1,0,.8,.16,2,.16,CP.MADE);F.tel(0,0,2.7,3,2.4,1,CP.MADE,'l');fmarca(x,z,3,3,a)}
    else if(r<.20){v9varal(x,z,D0,Q(0,3),Q(4,7));fmarca(x,z,4,2,a)}
    else if(r<.25){v9caixas(x,z,D0,a,5,1.6);if(ch(.4))F.b(2,1,0,.9,1,1.8,CP.MAD);fmarca(x,z,3,3,a)}
    else if(r<.30&&q!=='mercadores'){F.b(0,0,.5,1.8,.25,3.4,CP.MAD,0,0,.1);for(const s of [-1,1])F.cx(s*1.05+(s>0?.15:0),.4,.75,.75,.16,CP.MADE);fmarca(x,z,3,4,a)}
    else if(r<.335&&flivre(x,z,5,5,a)){const t=rng0();if(t<.4){for(let k=0;k<3;k++)for(let j=0;j<4-k;j++)F.cx(1.3,-1.4+j*.8+k*.4,.35+k*.65,.36,2.6,tom(CP.MADC,.15))}else if(t<.7){F.b(0,0,.7,2.6,.12,1.3,CP.MAD);for(const s of [-1,1]){F.b(0,s*1.2,.4,2.6,.1,.5,CP.MAD);F.b(s,0,0,.12,.7,1.2,CP.MADE)}}else{F.b(0,0,0,1.5,2.3,1.5,tom(CP.MAD,.12));F.tel(0,0,2.3,2,2,.8,CP.MADE);F.b(0,.78,.1,.7,1.8,.06,CP.MADE)}fmarca(x,z,4,4,a)}
    else if(r<.64){const h=q==='nobre'||q==='jardins'||q==='mar'?Q(6,11):Q(4.5,8);arvore(x,z,h,ch(q==='queimado'?.6:.12));fmarca(x,z,2.5,2.5,0)}
    else mato(F,0,0,2.6,3,.4,1.4)}
}
/* ruas: arcos entre casas, lampiões, barricadas, carroças, varais atravessados, patrulhas e hordas */
function ruasVivas(){
  const pal={tribal:0};let nh=0;
  for(const r of PLANO.ruas){const P=r.pts;let prox=Q(8,22);let ac=0;
    for(let i=1;i<P.length-1;i++){ac+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);if(ac<prox)continue;ac=0;prox=Q(11,24);
      const [x,z]=P[i],dx=P[i+1][0]-P[i-1][0],dz=P[i+1][1]-P[i-1][1],a=-Math.atan2(dz,dx),F=Fr(x,z,a),q=subDe(x,z),w=r.w,t=rng0(),lz=sg();
      const casaA=!flivre(...F.P(0,w/2+4),1,1,0,2),casaB=!flivre(...F.P(0,-w/2-4),1,1,0,2);
      if(t<.16){F.b(0,lz*(w/2+.5),0,.16,4,.16,CP.PRETO);F.b(0,lz*(w/2),4,.5,.75,.5,[.60,.54,.32]);F.k(0,lz*(w/2),4.75,.42,.45,CP.PRETO)}
      else if(t<.24&&w<8&&casaA&&casaB&&(q==='mercadores'||q==='artesaos')){ // arcobotantes sobre a viela
        for(let k=0;k<(ch(.4)?3:1);k++){for(let j=-3;j<=3;j++){const v=j/3.2*(w/2+1);F.b(k*5,v,4.7+1.3*Math.cos(j/3.3*PI/2),1.2,1,(w+2)/6.4+.35,tom(CP.PED,.08),0,-Math.sign(j)*Math.abs(j)*.17,0)}F.b(k*5,0,6.6,1.1,.5,w+2,tom(TEL.barro[0],.1))}}
      else if(t<.33&&casaA&&casaB){const y=Q(5,7.5);F.b(0,0,y,.04,.04,w+3,CP.PRETO);for(let v=-w/2;v<w/2+.5;v+=Q(.8,1.3))F.b(0,v,y-.8,.05,Q(.5,.9),.7,tom(pk(q==='tribal'?[CP.OCRE,CP.OSSO,...CP.COURO]:[[.7,.3,.24],[.3,.42,.6],[.82,.8,.72],[.38,.5,.34],[.8,.62,.26]]),.18))}
      else if(t<.42){entulho(F,Q(-2,2),lz*w*.32,2.6,8);if(ch(.4))mato(F,0,lz*w*.4,1.6,3,.4,1)}
      else if(t<.50){const s=lz*(w/2-1.1);F.b(0,s,.55,3.2,.2,1.7,CP.MAD,Q(-.3,.3));for(const k of [-1,1])for(const m of [-1,1])F.cz(k*1,s+m*.95-(m<0?.14:0),.62,.62,.14,CP.MADE);F.b(-2.4,s,.7,2,.1,.1,CP.MADE);if(ch(.6))for(let k=0;k<4;k++)F.b(Q(-1.2,1.2),s+Q(-.5,.5),.75,.7,.55,.6,tom(CP.PALHA,.2))}
      else if(t<.565&&r.w>=5.2){v9barricada(x,z,D0,a+PI/2,w-1,q==='tribal'?'madeira':ch(.5)?'madeira':'evac',1.2);if(q==='tribal'){v9totem(...F.P(1.6,w/2-1),D0,Q(4,6));if(ch(.6)){FP(F,2,-w/2+1,1.4,5);gente(F,3,0,2,2,TRI)}}}
      else if(t<.62)for(let k=0;k<3;k++)F.c(Q(-1.4,1.4),lz*(w/2-.3)+Q(-.4,.4),0,.42,1,tom(pk([CP.MAD,CP.FER]),.15));
      else if(t<.66&&q!=='tribal'&&nh<34){nh++;const n=2+(rng0()*7|0);for(let k=0;k<n;k++)v9pessoa(...F.P(Q(-7,7),Q(-w*.4,w*.4)),D0,Q(0,6),V9C.HORDA,Q(-.25,.25))}
      else if(t<.70&&q==='tribal')gente(F,0,0,3,2+(rng0()*3|0),TRI);
      else if(t<.76){F.b(0,lz*(w/2-.6),.4,2,.1,.5,CP.MAD);F.b(0,lz*(w/2-.6),0,.12,.4,.4,CP.PRETO)}
      else if(t<.80&&w>7)CARROS.push([...F.P(0,lz*w*.24),a+PI/2+Q(-.4,.4),'car']);
      else if(t<.88)mato(F,0,lz*w*.46,2.4,4,.4,1.3);
    }}
  // trilhos do bonde e bondes parados na rua do portão e na rua oeste
  for(const nome of ['portao','oeste','leste']){const r=PLANO.ruas.find(q=>q.nome===nome);for(let i=1;i<r.pts.length;i++){const [x0,z0]=r.pts[i-1],[x1,z1]=r.pts[i],L=Math.hypot(x1-x0,z1-z0),a=-Math.atan2(z1-z0,x1-x0),F=Fr((x0+x1)/2,(z0+z1)/2,a);for(const s of [-.75,.75])F.b(0,s,.46,L+.1,.09,.12,[.40,.38,.36])}
    for(const f of nome==='portao'?[.34,.72]:nome==='oeste'?[.3,.62]:[.34]){const i=Math.floor(r.pts.length*f),[x,z]=r.pts[i],[x2,z2]=r.pts[i+2];bonde(x,z,Math.atan2(x2-x,z2-z)+Q(-.06,.06),pk([[.62,.18,.13],[.80,.70,.44],[.20,.36,.30]]),ch(.4)?.06:0)}}
  // torre do relógio: porta interna por cima da rua do portão
  {const F=Fr(X0,-1440,0);for(const s of [-1,1])F.vol(s*9.6,0,0,7,17,9,CP.PED,8);F.vol(0,0,7,14,10,9,CP.PED,8);for(const s of [-1,1])for(let j=0;j<4;j++)F.b(s*(5.4-j*.9),0,5+j*.55,1.8,2.2,9,CP.PED);F.vol(0,0,17,11,12,9,[.84,.74,.52],7);F.b(0,0,29,12.4,.8,10.4,CP.BRANCO);F.tel(0,0,29.8,12.4,10.4,9,CP.COBRE,'q');F.b(0,0,38,1.8,5,1.8,CP.COBRE);F.k(0,0,43,1.5,5,CP.COBRE);for(const s of [-1,1]){F.tel(s*9.6,0,17,7.6,9.6,6,tom(TEL.barro[0],.1));F.cz(0,s>0?4.5:-4.8,23.4,3.2,.3,[.14,.20,.32]);F.cz(0,s>0?4.8:-4.9,23.4,2.6,.12,[.84,.76,.50]);F.b(0,s*5.05,23.4,.25,2.2,.1,CP.PRETO,0,0,.6);F.b(0,s*5.05,23.4,.25,1.6,.1,CP.PRETO,0,0,-1.5);banda(F,s*9.6,4.7,8,2.4,6)}fmarca(X0,-1440,28,10,0)}
}
/* pontes de tábua e cordas entre telhados vizinhos */
function telhadosLigados(){let n=0;for(let i=0;i<TETOS.length&&n<46;i++){if(!ch(.09))continue;const a=TETOS[i];let b=null;for(let k=0;k<TETOS.length;k++){const t=TETOS[k],d=Math.hypot(t[0]-a[0],t[1]-a[1]);if(k!==i&&d>17&&d<27&&Math.abs(t[2]+t[3]-a[2]-a[3])<4){b=t;break}}if(!b)continue;n++;
    const y0=a[2]+a[3]+.6,y1=b[2]+b[3]+.6,L=Math.hypot(b[0]-a[0],b[1]-a[1]),g=-Math.atan2(b[1]-a[1],b[0]-a[0]),y=(y0+y1)/2;pushA(boxes,(a[0]+b[0])/2,y,(a[1]+b[1])/2,L,.18,1.3,g,tom(CP.MADC,.12),D0,0,Math.atan2(y1-y0,L));for(const s of [-1,1]){const [px,pz]=toW((a[0]+b[0])/2,(a[1]+b[1])/2,g,0,s*.7);pushA(boxes,px,y+1,pz,L,.06,.06,g,CP.MADE,D0,0,Math.atan2(y1-y0,L))}}
  return n}
const CARROS=[];
/* ---------- montagem ---------- */
const ANG={igreja:.15,museu:-.1,mosteiro:-.05,castelo:.06,hospital:.12,estufa:.2,biblioteca:-.08,cervejaria:.1,aviao:.42,observatorio:-.7,kino:PI,museumar:-.06,banhos:.05,bondes:0,escola:.03,corredores:-.04,irmas:PI,catedral:0,torta:.4,mercado:.05,teatro:0};
let EST=[];// construções do centro, para as fachadas
const MODO={fantasma:true,relevo:false};
function comigo(fn){ // roda com os sorteios próprios, sem gastar os do resto da cidade
  const v=V9.rr,c=captureStructures;V14R=rng0;V9.rr=rng0;MODO.fantasma=false;try{return fn()}finally{V14R=null;V9.rr=v;captureStructures=c;MODO.fantasma=true}}
const limpa=[];
function gera(){
  MODO.relevo=true;const antes=structures.length,ns=structures.splice(0,antes),nc=lifeCars.length;
  comigo(()=>{captureStructures=true;planeja();
    muralha();praca();
    for(const id in LUG){if(!U[id])continue;const [x,z]=LUG[id];U[id](Fr(x,z,ANG[id]??0,id==='cratera'?H(x+45,z):undefined));STAT.unicos++}
    for(const b of PLANO.quadras)quarteirao(b);
    ruasVivas();STAT.pontes=telhadosLigados();STAT.quadras=PLANO.quadras.length;STAT.ruas=PLANO.ruas.length;
    PISOP.push([LUG.mercado[0],LUG.mercado[1],70,54,ANG.mercado],[LUG.museu[0],LUG.museu[1]+14,60,30,ANG.museu],[LUG.catedral[0],LUG.catedral[1],44,44,0],[LUG.teatro[0],LUG.teatro[1]+26,44,14,0],[LUG.castelo[0]+16,LUG.castelo[1]-4,70,56,ANG.castelo],[LUG.biblioteca[0],LUG.biblioteca[1]+32,60,16,ANG.biblioteca],[LUG.museumar[0],LUG.museumar[1]+28,58,16,ANG.museumar]);
  });
  CARROS.push(...lifeCars.splice(nc)); // os carros das barricadas do centro entram depois, com o sorteio do centro
  EST=structures.splice(0,structures.length);for(const s of ns)structures.push(s);STAT.fachadas=EST.length;
  // tira o que o gerador antigo tinha posto dentro da muralha e não passa pelas listas
  const nasc=night.children.filter(o=>dentro(o.position.x,o.position.z));for(const o of nasc){night.remove(o);const i=fires.indexOf(o);if(i>=0)fires.splice(i,1)}
  for(let i=signList.length-1;i>=0;i--)if(dentro(signList[i].x,signList[i].z))signList.splice(i,1);
  const max=compact?46:96;LUZES.sort((a,b)=>b[3]-a[3]);for(const [x,y,z,s,c] of LUZES.slice(0,max)){const g=glow(x,y,z,s,c,1);fires.push(g);v8Fx.fogos.push([x,z])}
  v8Fx.corvos.push([LUG.ninho[0],LUG.ninho[1]],[LUG.tribo[0]-18,LUG.tribo[1]+44],[LUG.carvalho[0],LUG.carvalho[1]],[LUG.aviao[0],LUG.aviao[1]]);
  window.__v14={...STAT,luzes:LUZES.length,fumo:FUMO.length};
}
function malhas(){
  if(DOMOS.length){const g=kGeo(gradGeo(new THREE.SphereGeometry(1,18,9,0,TAU,0,PI/2),.6),'cyls');makeSpatialInst(DOMOS,g,{roughness:.6})}
  // fumaça das fogueiras e chaminés: um objeto só
  if(FUMO.length){const n=9,g=new THREE.BufferGeometry(),p=new Float32Array(FUMO.length*n*3),c=new Float32Array(FUMO.length*n*3);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
    fumaca=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex,size:15,transparent:true,opacity:.34,depthWrite:false,vertexColors:true,sizeAttenuation:true}));fumaca.frustumCulled=false;fumaca.name='v14-fumaca';scene.add(fumaca);move(0)}
}
let fumaca=null,fT=0;
function move(t){const p=fumaca.geometry.attributes.position.array,c=fumaca.geometry.attributes.color.array;let i=0;FUMO.forEach(([x,y,z,k],f)=>{for(let j=0;j<9;j++){const u=((t*.05*(1/(.6+k*.4))+j/9+f*.37)%1),h=u*(16+k*18),v=.62-u*.22;p[i]=x+u*u*(12+k*9)+Math.sin(f+j*2.1+t*.4)*u*3;p[i+1]=y+h;p[i+2]=z-u*u*6+Math.cos(f*2+j)*u*3;c[i]=v*(1-u)*1.1;c[i+1]=v*(1-u)*1.07;c[i+2]=v*(1-u);i+=3}});fumaca.geometry.attributes.position.needsUpdate=true;fumaca.geometry.attributes.color.needsUpdate=true}
function frame(now){if(!fumaca)return;const d0=DATA.distritos[0],vis=!(pview()&&!d0.descoberto);if(fumaca.visible!==vis){fumaca.visible=vis;needsFrame=true}
  if(!vis||now-fT<110||document.hidden)return;const t=controls.target;if(!dentro(t.x,t.z)||camera.position.distanceTo(t)>900)return;fT=now;fumaca.material.opacity=.34*(1-dn*.8);move(now/1000);needsFrame=true}
/* pisos: ruas de pedra na largura certa, becos de terra e pátios calçados em faixas */
function pisos(S,TL){
  for(const [pts,w] of ruas3())S.pedra.add(pts,w,TL.pedra,roadY(.05));
  for(const b of PLANO.quadras)for(const bx of b.becos||[])S.terra.add(bx.map(p=>new THREE.Vector3(p[0],0,p[1])),3.2,TL.terra,roadY(.03));
  const pat=new Strip(),n0=PISOS.length;for(const [x,z,w,dp,a] of PISOP){const n=Math.ceil(w/6);for(let i=0;i<n;i++){const u=-w/2+(i+.5)*w/n,pts=[];for(let v=-dp/2;v<=dp/2+.1;v+=dp/Math.ceil(dp/5))pts.push(new THREE.Vector3(...(([X,Z])=>[X,0,Z])(toW(x,z,a,u,v))));pat.add(pts,w/n+.05,TL.calcada,roadY(.02))}}
  pat.mesh(roadMat(ROADTEX.calcada),2.4);for(let i=n0;i<PISOS.length;i++)PISOS[i].k='pedra'; // na área em detalhe, pátio é pedra
}
/* cor do chão dentro da muralha */
const COCHAO=[[.23,.28,.15],[.20,.18,.16],[.33,.31,.24]];
function chao(x,z){if(!dentro(x,z)||elip(x,z)>.99)return null;
  const T=LUG.tribo,dt=Math.hypot(x-T[0],z-T[1]),r=vnoise(x*.05,z*.05);if(dt<T[2])return dt<30||r>.45?[.31,.25,.17]:[.25,.27,.15];
  for(const id of ['estufa','cemiterio','carvalho','castelo','mosteiro','observatorio','igreja']){const L=LUG[id];if(Math.hypot(x-L[0],z-L[1])<L[2])return r>.62?[.30,.29,.19]:[.21,.28,.14]}
  for(const id of ['ninho','aviao','cratera']){const L=LUG[id];if(Math.hypot(x-L[0],z-L[1])<L[2])return r>.5?[.19,.16,.14]:[.24,.21,.17]}
  let m=9,c=null;for(const v of VERDE){const d=Math.hypot(x-v[0],z-v[1])/v[2];if(d<m){m=d;c=v[3]}}if(c!==null&&m<1.25&&m+r*.5<1.35)return COCHAO[c];return [.33,.30,.26]}
/* depois das fachadas da cidade: as do centro, com sorteio próprio */
async function detalha(){
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i;if(ids[k]!==0)continue;const x=cx_(i),z=cz_(j);if(!dentro(x,z))continue;const f=FG[fk(x,z)]||0;flags[k]=f&1?1:0;occ[k]=f&2?1:0}
  for(let i=signList.length-1;i>=0;i--)if(dentro(signList[i].x,signList[i].z))signList.splice(i,1); // letreiros do gerador antigo
  roofIndex.clear();for(const [ky,o] of MEUST){if(!roofIndex.has(ky))roofIndex.set(ky,[]);roofIndex.get(ky).push(o)}MEUST.length=0;
  V14DR=rng0;
  try{comigo(()=>{});MODO.fantasma=false;V14R=rng0;
    for(let i=0;i<EST.length;i++)detailBuilding(EST[i]);
    for(const [x,z,a,t] of CARROS){const k=cellAt(x,z);if(k<0)continue;const o=occ[k];occ[k]=0;vehicle(x,z,a,t,ch(.6),D0,true);occ[k]=o};
  }finally{V14DR=null;V14R=null;MODO.fantasma=true}
  EST.length=0;await yieldToBrowser();
}
/* ---------- fachadas novas: enxaimel, reboco ornado e pedra quase cega ---------- */
function fachada(style){
  const cv=document.createElement('canvas');cv.width=cv.height=1024;const g=cv.getContext('2d'),q=mulberry32(700+style),D=(a,b)=>a+(b-a)*q();g.fillStyle=['#efe9db','#efe8da','#e6e1d4'][style-6];g.fillRect(0,0,1024,1024);
  for(let i=0;i<12000;i++){g.fillStyle=q()<.5?'rgba(0,0,0,.06)':'rgba(230,215,180,.08)';g.fillRect(D(0,1024),D(0,1024),D(1,4),D(2,8))}
  const viga=(x0,y0,x1,y1,w=11)=>{g.strokeStyle='#3a281b';g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.strokeStyle='rgba(120,90,60,.35)';g.lineWidth=2;g.beginPath();g.moveTo(x0+2,y0+1);g.lineTo(x1+2,y1+1);g.stroke()};
  const pedra=(x,y,w,h,f=.24)=>{for(let yy=0;yy<h;yy+=15){let xx=-D(0,22);while(xx<w){const l=D(20,40);g.fillStyle=`rgba(${D(50,110)|0},${D(48,100)|0},${D(42,86)|0},${D(.08,f)})`;g.fillRect(Math.max(x,x+xx+1),y+yy+1,Math.min(l-2,w-xx),13);xx+=l}}};
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const x=c*128,y=r*128,ru=q()<.28;
    if(style===6){if(q()<.5)pedra(x,y,128,128,.10);const t=q();if(t<.62){g.fillStyle='#2f2118';g.fillRect(x+34,y+30,60,64);g.fillStyle=ru?'#12181a':'#566d72';g.fillRect(x+39,y+35,50,54);g.fillStyle='#3a281b';g.fillRect(x+62,y+33,5,58);g.fillRect(x+37,y+60,54,4);if(q()<.4){g.fillStyle=['#5b7a5a','#7a4636','#4b6274'][q()*3|0];g.fillRect(x+16,y+30,17,64);g.fillRect(x+95,y+30,17,64)}}else if(t<.84){viga(x+8,y+8,x+120,y+120);viga(x+120,y+8,x+8,y+120)}else viga(x+8,y+120,x+120,y+8);
      viga(x,y+4,x+128,y+4,13);viga(x+3,y,x+3,y+128,13);viga(x,y+100,x+128,y+100,8)}
    else if(style===7){g.fillStyle='rgba(255,252,240,.75)';g.fillRect(x,y,128,7);g.fillStyle='rgba(60,50,40,.35)';g.fillRect(x,y+7,128,3);if(c%2===0){g.fillStyle='rgba(255,252,240,.45)';g.fillRect(x-5,y,10,128)}
      g.fillStyle='#f4efe2';g.beginPath();g.moveTo(x+28,y+112);g.lineTo(x+28,y+46);g.arc(x+64,y+46,36,Math.PI,0);g.lineTo(x+100,y+112);g.fill();g.fillStyle='#3a3530';g.beginPath();g.moveTo(x+36,y+106);g.lineTo(x+36,y+47);g.arc(x+64,y+47,28,Math.PI,0);g.lineTo(x+92,y+106);g.fill();g.fillStyle=ru?'#10181b':'#4c646d';g.beginPath();g.moveTo(x+40,y+102);g.lineTo(x+40,y+48);g.arc(x+64,y+48,24,Math.PI,0);g.lineTo(x+88,y+102);g.fill();g.fillStyle='#d8d0bd';g.fillRect(x+62,y+24,4,80);g.fillRect(x+38,y+62,52,4);if(q()<.35&&!ru){g.fillStyle=['#4f6b56','#7a4a3a','#506a80','#8a7a4c'][q()*4|0];for(const X of [12,93]){g.fillRect(x+X,y+40,22,66);g.fillStyle='rgba(0,0,0,.18)';for(let k=0;k<9;k++)g.fillRect(x+X+2,y+44+k*7,18,2);g.fillStyle='#5b6b56'}}
      if(ru&&q()<.6){g.fillStyle='#7a6040';for(let k=0;k<3;k++){g.save();g.translate(x+64,y+50+k*20);g.rotate(D(-.2,.2));g.fillRect(-34,-5,68,10);g.restore()}}g.fillStyle='#cfc6b0';g.fillRect(x+24,y+108,80,6)}
    else{pedra(x,y,128,128,.26);const t=q();if(t<.16){g.fillStyle='#17191a';g.fillRect(x+57,y+30,14,62);g.fillStyle='rgba(255,250,235,.4)';g.fillRect(x+51,y+24,26,6)}else if(t<.22){g.fillStyle='#17191a';g.beginPath();g.moveTo(x+46,y+98);g.lineTo(x+46,y+52);g.quadraticCurveTo(x+50,y+34,x+64,y+24);g.quadraticCurveTo(x+78,y+34,x+82,y+52);g.lineTo(x+82,y+98);g.fill();g.fillStyle='rgba(230,222,200,.5)';g.fillRect(x+62,y+28,4,70)}}
    if(q()<.55){g.strokeStyle='rgba(14,18,14,.42)';g.lineWidth=D(1,3);const X=x+D(6,120);g.beginPath();g.moveTo(X,y);g.lineTo(X+D(-9,9),y+44);g.lineTo(X+D(-9,9),y+92);g.stroke()}if(q()<.26&&style!==8){const X=x+D(0,80),Y=y+D(60,96);g.fillStyle='#8d5a45';g.fillRect(X,Y,D(18,44),D(14,28));g.fillStyle='rgba(0,0,0,.2)';for(let k=0;k<4;k++)g.fillRect(X,Y+k*7,40,1.5)}if(q()<.3){g.fillStyle='rgba(44,56,28,.3)';g.fillRect(x+D(0,50),y+D(70,100),D(20,70),D(20,40))}}
  for(let i=0;i<90;i++){g.fillStyle='rgba(20,22,18,.10)';g.fillRect(D(0,1024),D(0,1024),D(2,14),D(30,170))}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
