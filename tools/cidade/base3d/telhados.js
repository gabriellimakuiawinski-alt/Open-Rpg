/* ============================================================
   TELHADOS E PLANTAÇÕES da Base dos Sobreviventes
   P1 = fazenda no telhado · P2 = água e energia · P3 = rádio e treino dos Corredores.
   No pátio: roças, canteiros, estufas, galinheiro e compostagem.
   Recebe as ferramentas do predios.js (mesmas listas instanciadas).
   ============================================================ */
const montarTelhados=function(X){
  const {B,quadro,R,r,pk,ch,gente,vaso,varal,saco,sag,escada,telaMat,hAt,novo,bulbos,fumaca,PAL,G}=X,{FER,CHAPA,MAD,MADN,TINTA,PANO,SACO,LONA,ACO,ESC,CONC,TIJ}=PAL;
  const V=THREE.Vector3,M=THREE.Matrix4,cor=new THREE.Color();

  /* ---------- plantas: folhas de verdade em vez de cubos ---------- */
  function planta(partes,ralo){const p=[],c=[];let nf=0;const tri=(a,b,d,k0,k1,k2)=>{for(const [v,k] of [[a,k0],[b,k1],[d,k2]]){p.push(v.x,v.y,v.z);c.push(...k)}};
    const col=(h,q)=>{cor.set(h);return [cor.r*q,cor.g*q,cor.b*q]};
    const folha=(o,ang,len,larg,ini,cai,h,n=3)=>{if(ralo){if(nf++%2)return;n=n>2?2:1;larg*=1.5}const d=new V(Math.cos(ang),0,Math.sin(ang)),s=new V(-d.z,0,d.x);let q=o.clone(),t=ini,ant=null;for(let i=0;i<=n;i++){const u=i/n,w=larg*Math.sin(Math.PI*Math.min(.98,.18+u*.82))/2,a=q.clone().addScaledVector(s,w),b=q.clone().addScaledVector(s,-w),k=col(h,.55+.5*u);if(ant){tri(ant[0],a,b,ant[2],k,k);tri(ant[0],b,ant[1],ant[2],k,ant[2])}ant=[a,b,k];q=q.clone().addScaledVector(d,Math.cos(t)*len/n).add(new V(0,Math.sin(t)*len/n,0));t-=cai/n}};
    const talo=(o,h,w,cr)=>{for(let k=0;k<3;k++){const a=k*2.09,b=a+2.09,A=new V(o.x+Math.cos(a)*w,o.y,o.z+Math.sin(a)*w),C=new V(o.x+Math.cos(b)*w,o.y,o.z+Math.sin(b)*w),U=A.clone(),W=C.clone();U.y+=h;W.y+=h;const x=col(cr,.7),y=col(cr,1);tri(A,U,W,x,y,y);tri(A,W,C,x,y,x)}};
    partes({folha,talo,tri,col,V});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g}
  const O=(y=0,x=0,z=0)=>new V(x,y,z),pm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide});
  {const f=({folha})=>{for(let i=0;i<8;i++)folha(O(),i*2.4,.36,.26,1.25-(i%2)*.35,1.3,0x7d9f5c);for(let i=0;i<4;i++)folha(O(.04),i*1.57+.4,.24,.2,1.5,.7,0xa8c07a)};G.couve=[planta(f),pm,planta(f,1)]}
  {const f=({folha})=>{for(let i=0;i<9;i++)folha(O(0,Math.cos(i)*.04,Math.sin(i)*.04),i*2.4,.42+.1*(i%3),.05,1.45-.2*(i%3),.9,0x6f9a48,2)};G.tufo=[planta(f),pm,planta(f,1)]}
  {const f=({folha})=>{for(let i=0;i<9;i++){const a=i*2.4,q=.12+.055*i;folha(O(.05+.05*(i%3),Math.cos(a)*q,Math.sin(a)*q),a+.5,.28,.29,.7,1.1,0x5f8a40,2)}};G.rama=[planta(f),pm,planta(f,1)]}
  {const f=({folha,talo})=>{talo(O(),1.75,.025,0x86a050);for(let i=0;i<8;i++)folha(O(.25+i*.18),i*2.6,.75,.09,1.1,2.1,0x6f9440);for(let i=0;i<4;i++)folha(O(1.72),i*1.57,.26,.03,1.2,.8,0xd8bd72,2);folha(O(.95,.03),.4,.26,.11,1.3,.1,0xd9c05a,2)};G.milho=[planta(f),pm,planta(f,1)]}
  {const f=({folha,talo,tri,col})=>{talo(O(),1.6,.024,0x7c9648);for(let i=0;i<5;i++)folha(O(.3+i*.24),i*2.4,.38,.24,.6,1.2,0x6a9040);const c=O(1.62,0,.06);for(let i=0;i<13;i++){const a=i/13*6.283,b=a+.42,m=a+.21,P=(t,q,z=0)=>new V(c.x+Math.cos(t)*q,c.y+Math.sin(t)*q,c.z+z);tri(P(a,.1),P(m,.27,.03),P(b,.1),col(0xd99a20,1),col(0xf2c540,1),col(0xd99a20,1));tri(c.clone().add(new V(0,0,.04)),P(a,.12,.02),P(b,.12,.02),col(0x4a3018,1),col(0x5e3f20,1),col(0x5e3f20,1))}};G.girassol=[planta(f),pm,planta(f,1)]}
  G.filme=[G.box[0],new THREE.MeshStandardMaterial({color:0xe4eeee,transparent:true,opacity:.26,roughness:.35,depthWrite:false,side:THREE.DoubleSide})];
  {const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#d8d2c8';x.fillRect(0,0,256,256);for(let k=0;k<2600;k++){const q=R()<.5?30:250;x.fillStyle=`rgba(${q},${q*.85},${q*.7},${R()*.22})`;x.beginPath();x.arc(R()*256,R()*256,R()*3.4,0,7);x.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;G.terra=[G.box[0],new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:3,vertexColors:true,roughness:1})]}
  const TERRA=[0x6a4c34,0x5e432e,0x735439],V1=0xffffff;
  const P=(F,k,a,y,f,s,c=V1,sy=s)=>F.p(k,a,y,f,s,sy,s,c,r(0,6.28),r(-.06,.06),r(-.06,.06),.16);
  const tomate=(F,a,y,f)=>{F.v([a,y,f],[a+r(-.04,.04),y+1.25,f],.035,pk(MADN));for(let i=0;i<4;i++)P(F,'rama',a+r(-.05,.05),y+.12+i*.25,f+r(-.05,.05),r(.5,.68)*(1-i*.1),0xe8f2d8);for(let i=0;i<5;i++)F.p('ico',a+r(-.18,.18),y+r(.25,1),f+r(-.18,.18),.05,.05,.05,ch(.75)?0xc23a26:0xc9a43a)};
  /* preenche um retângulo com uma cultura */
  function plantar(F,k,a,y,f,w,d,yy=()=>0){const e={couve:.46,alface:.36,roxa:.42,tufo:.24,cenoura:.22,tomate:.62,milho:.42,girassol:.5,abobora:.8,batata:.5,feijao:.4}[k],na=Math.max(1,Math.floor(w/e)),nf=Math.max(1,Math.floor(d/(k==='milho'?.72:e)));
    for(let i=0;i<na;i++)for(let j=0;j<nf;j++){if(ch(.06))continue;const x=a+(i+.5-na/2)*w/na+r(-.05,.05),z=f+(j+.5-nf/2)*d/nf+r(-.05,.05),q=y+yy(x,z);
      if(k==='couve')P(F,'couve',x,q,z,r(.9,1.35),0xe6f0e0);else if(k==='alface')P(F,'couve',x,q,z,r(.65,.9),0xf6ffd0);else if(k==='roxa')P(F,'couve',x,q,z,r(.75,1.1),0xc99ac0);else if(k==='tufo')P(F,'tufo',x,q,z,r(.8,1.2));else if(k==='cenoura'){P(F,'tufo',x,q,z,r(.6,.85),0xdff2c8);if(ch(.2))F.p('cone',x,q+.05,z,.03,.05,.03,0xd9782c)}
      else if(k==='tomate')tomate(F,x,q,z);else if(k==='milho')P(F,'milho',x,q,z,r(.95,1.15),V1,r(.8,1.2));else if(k==='girassol')F.p('girassol',x,q,z,r(.9,1.2),r(.85,1.2),r(.9,1.2),V1,r(-.5,.5));
      else if(k==='abobora'){P(F,'rama',x,q,z,r(1.2,1.7),0xe0ecc8);if(ch(.5))F.p('ico',x+r(-.3,.3),q+.13,z+r(-.3,.3),.2,.15,.2,pk([0xd07a28,0xc9862f,0x8a9a4a]))}else if(k==='batata')P(F,'rama',x,q,z,r(.85,1.15),0xd2e6b8);
      else if(k==='feijao'){F.v([x,q,z],[x+r(-.05,.05),q+1.9,z],.03,pk(MADN));for(let n=0;n<6;n++)P(F,'rama',x,q+.1+n*.3,z,r(.36,.52),0xd8eec0)}}}
  const ROT=['couve','alface','cenoura','tomate','roxa','tufo','batata'];
  /* canteiro com moldura de tábuas e terra fofa */
  function canteiro(F,a,y,f,w,d,k,h=.42){for(const s of [-1,1]){F.p('tab',a,y,f+s*d/2,w+.12,h,.07,pk(MAD),0,0,r(-.008,.008));F.p('tab',a+s*w/2,y,f,.07,h,d,pk(MAD))}F.p('terra',a,y,f,w,h-.06,d,pk(TERRA));const n=Math.round(d/.55);if(n>1)for(let i=0;i<n;i++)F.p('terra',a,y+h-.1,f+(i+.5-n/2)*d/n,w-.15,.11,.3,pk(TERRA));plantar(F,k,a,y+h-.02,f,w-.3,d-.15);if(ch(.5)){F.v([a-w/2+.2,y+h-.1,f+d/2-.2],[a-w/2+.2,y+h+.35,f+d/2-.2],.03,pk(MADN));F.b(a-w/2+.2,y+h+.25,f+d/2-.2,.3,.2,.02,pk(TINTA))}}
  /* estufa em arco com plástico */
  function estufa(F,a,y,f,w,d,h,k1='tomate',k2='couve'){const n=6,arc=i=>{const t=Math.PI*i/n;return [Math.cos(t)*w/2,Math.sin(t)*h]},m=Math.round(d/1.4);
    for(let j=0;j<=m;j++){const z=f-d/2+j*d/m;for(let i=0;i<n;i++){const [x0,y0]=arc(i),[x1,y1]=arc(i+1);F.v([a+x0,y+y0,z],[a+x1,y+y1,z],.06,j%2?0xd5d8d6:pk(MADN))}}for(let i=1;i<n;i+=2){const [x,q]=arc(i);F.v([a+x,y+q,f-d/2],[a+x,y+q,f+d/2],.05,0xd5d8d6)}
    for(let i=0;i<n;i++){const [x0,y0]=arc(i),[x1,y1]=arc(i+1),L=Math.hypot(x1-x0,y1-y0);for(let j=0;j<m;j++){if(ch(.07))continue;F.p('filme',a+(x0+x1)/2,y+(y0+y1)/2,f-d/2+(j+.5)*d/m,L,.015,d/m,0xffffff,0,0,Math.atan2(y1-y0,x1-x0))}}
    F.p('filme',a,y,f-d/2,w*.86,h*.72,.02,V1);for(const s of [-1,1])F.p('filme',a+s*w*.3,y,f+d/2,w*.27,h*.72,.02,V1);F.v([a-.5,y,f+d/2],[a-.5,y+1.9,f+d/2],.07,pk(MAD));F.v([a+.5,y,f+d/2],[a+.5,y+1.9,f+d/2],.07,pk(MAD));F.b(a+.75,y+.05,f+d/2+.35,.9,1.8,.04,pk(MADN),1);
    canteiro(F,a-w*.27,y,f,w*.32,d-.6,k1,.3);canteiro(F,a+w*.27,y,f,w*.32,d-.6,k2,.3);bulbos.push(F.w(a,y+h*.85,f))}
  const tambor=(F,a,y,f,c=pk([0x3a6090,0x4f6b52,0x8f3a30,0x37506e]))=>{F.p('cil',a,y,f,.3,.9,.3,c);for(const q of [.28,.6])F.p('cil',a,y+q,f,.315,.035,.315,c,0,0,0,.05,.75);if(ch(.6))F.p('cil',a,y+.86,f,.26,.045,.26,0x4e7f92)};
  const galinha=(F,a,y,f)=>{const g=r(0,6.28),s=Math.sin(g),k=Math.cos(g),c=pk([0xe6e0d2,0x9a5c34,0x6e4228,0x2e2926,0xc9a066]),b=ch(.4);F.p('ico',a,y+.24,f,.13,.13,.18,c,g);F.p('ico',a-s*.17,y+.32,f-k*.17,.05,.11,.08,c,g);const q=b?.1:.4;F.p('ico',a+s*.19,y+q,f+k*.19,.06,.08,.06,c,g);F.b(a+s*.19,y+q+.05,f+k*.19,.02,.05,.07,0xb8322a,g);for(const w of [-.05,.05])F.v([a+k*w,y,f-s*w],[a+k*w,y+.16,f-s*w],.015,0xc9902c)};
  const caixote=(F,a,y,f,cheio)=>{const g=r(-.5,.5);for(const s of [-1,1]){F.p('tab',a+Math.cos(g)*0-Math.sin(g)*-s*.2,y,f+Math.cos(g)*s*.2,.6,.26,.03,pk(MADN),g)}F.b(a,y,f,.56,.06,.38,pk(MAD),g);for(const s of [-1,1])F.b(a+Math.cos(g)*s*.29,y,f-Math.sin(g)*s*.29,.03,.26,.4,pk(MADN),g);if(cheio)for(let i=0;i<9;i++)F.p('ico',a+r(-.2,.2),y+.24+r(0,.07),f+r(-.12,.12),.08,.08,.08,cheio,r(0,3))};
  const espant=(F,a,y,f)=>{F.v([a,y,f],[a,y+2,f],.07,pk(MAD));F.v([a-.75,y+1.4,f],[a+.75,y+1.5,f],.06,pk(MAD));F.b(a,y+.75,f,.6,.8,.16,pk(PANO),0,0,.05);for(const s of [-1,1])F.b(a+s*.5,y+1.2,f,.42,.28,.1,pk(PANO),0,0,s*.1);F.p('ico',a,y+1.85,f,.17,.2,.17,0xc9b48a);F.p('cone',a,y+1.95,f,.32,.3,.32,0xa8854c)};
  const regador=(F,a,y,f)=>{F.p('cil',a,y,f,.13,.26,.13,0x5d8199);F.v([a+.1,y+.08,f],[a+.36,y+.32,f],.04,0x5d8199)};
  const cadeira=(F,a,y,f,g)=>{const c=pk(PANO),s=Math.sin(g),k=Math.cos(g);F.b(a,y+.38,f,.46,.05,.46,c,g);F.b(a-s*.22,y+.4,f-k*.22,.46,.5,.05,c,g,-.15);for(const u of [-.18,.18])for(const w of [-.18,.18])F.v([a+k*u+s*w,y,f-s*u+k*w],[a+k*u+s*w,y+.4,f-s*u+k*w],.03,ACO)};
  const painelSol=(F,a,y,f,g=0,c=0x1d2c48)=>{const s=Math.sin(g),k=Math.cos(g);F.p('box',a,y+.62,f,1.65,.05,1.05,c,g,.5,0);F.p('box',a,y+.6,f,1.72,.045,1.12,0xb9bec2,g,.5,0);for(const u of [-.7,.7]){F.v([a+k*u+s*.35,y,f-s*u+k*.35],[a+k*u+s*.35,y+.45,f-s*u+k*.35],.04,pk(MADN));F.v([a+k*u-s*.4,y,f-s*u-k*.4],[a+k*u-s*.4,y+.88,f-s*u-k*.4],.04,pk(MADN))}};

  /* ============================================================
     PISO, BEIRADA E COISAS COMUNS DOS TRÊS TELHADOS
     ============================================================ */
  const T=B.map(b=>quadro(new M().makeTranslation(b.u,b.y+b.H+.6,b.z)));
  const piso=(extra)=>{const c=document.createElement('canvas');c.width=2048;c.height=464;const x=c.getContext('2d'),E=2048/66;x.fillStyle='#8f8b82';x.fillRect(0,0,2048,464);for(let k=0;k<9000;k++){const q=R()<.5?20:235;x.fillStyle=`rgba(${q},${q},${q},${R()*.1})`;x.fillRect(R()*2048,R()*464,1+R()*4,1+R()*3)}
    for(let a=0;a<2048;a+=E*2){x.fillStyle='rgba(38,36,32,.45)';x.fillRect(a,0,2.4,464);x.fillStyle='rgba(255,255,255,.07)';x.fillRect(a+3,0,E*2-3,464*(R()<.4?1:0))}for(let k=0;k<26;k++){const a=R()*2048,b=R()*464;x.save();x.translate(a,b);x.rotate((R()-.5)*.25);x.fillStyle=pk(['rgba(46,44,42,.75)','rgba(70,67,62,.7)','rgba(150,146,136,.6)','rgba(104,82,66,.5)']);x.fillRect(0,0,30+R()*120,20+R()*70);x.restore()}
    for(let k=0;k<34;k++){const a=R()*2048,b=R()<.6?(R()<.5?R()*50:464-R()*50):R()*464,s=14+R()*60,g=x.createRadialGradient(a,b,1,a,b,s);const q=R()<.65?'78,92,50':'40,38,34';g.addColorStop(0,`rgba(${q},.5)`);g.addColorStop(1,`rgba(${q},0)`);x.fillStyle=g;x.fillRect(a-s,b-s,s*2,s*2)}if(extra)extra(x,E);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshStandardMaterial({map:t,roughness:.95})};
  const letra=(x,E,t,a,f,w,c)=>{x.save();x.translate((a+33)*E,(f+7.5)*E);let s=230;do{s-=4;x.font=`700 ${s}px "Marker Felt","Arial Black","Roboto Condensed",sans-serif`}while(x.measureText(t).width>w*E);x.fillStyle=c;x.globalAlpha=.86;x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,0);x.restore()};
  const EX=[null,(x,E)=>{x.fillStyle='rgba(38,60,72,.35)';for(const [a,b] of [[-11,3],[2,-4],[17,4.5]]){x.beginPath();x.ellipse((a+33)*E,(b+7.5)*E,60+R()*40,24+R()*20,R(),0,7);x.fill()}},(x,E)=>{letra(x,E,'ESTAMOS VIVOS',-3,-4.2,27,'#e9e2cd');x.strokeStyle='rgba(222,176,60,.8)';x.lineWidth=5;x.setLineDash([26,16]);x.strokeRect((-20+33)*E,(1.2)*E+7.5*E,33*E,5.2*E);x.setLineDash([])}];
  T.forEach((F,i)=>{const b=B[i],m=new THREE.Mesh(new THREE.PlaneGeometry(66,14.9).rotateX(-Math.PI/2),piso(EX[i]));m.position.set(b.u,b.y+b.H+.625,b.z);m.receiveShadow=true;novo.add(m);
    /* guarda-corpo remendado sobre a beirada */
    for(const s of [-1,1]){F.b(0,0,s*7.45,66.2,.38,.22,CONC,0,0,0,.05,.85);for(let a=-32.8;a<=32.8;a+=2.05){if(Math.abs(a)>28&&ch(.3))continue;F.v([a,.3,s*7.45],[a+r(-.05,.05),1.15,s*7.45],.05,ch(.6)?ACO:pk(FER));const t=R();if(a<32&&t<.13)F.p('ond',a+1,.38,s*7.45,1.95,r(.6,.85),.03,ch(.5)?pk(FER):pk(CHAPA),0,0,r(-.03,.03));else if(a<32&&t<.2)F.b(a+1,.4,s*7.45,1.9,.7,.02,pk(LONA));if(a<32&&t>.2&&t<.42)for(let k=0;k<3;k++)vaso(F,a+.3+k*.6,.38,s*7.42,1)}F.v([-33,1.13,s*7.45],[33,1.15,s*7.45],.05,ACO);F.v([-33,.75,s*7.45],[33,.75,s*7.45],.035,pk(FER))}
    for(const s of [-1,1]){F.b(s*32.95,0,0,.22,.38,14.9,CONC,0,0,0,.05,.85);for(let f=-7;f<=7;f+=2)F.v([s*32.95,.3,f],[s*32.95,1.15,f],.05,ACO);F.v([s*32.95,1.13,-7.4],[s*32.95,1.13,7.4],.05,ACO)}
    /* casa da escada: porta, telhadinho e calha */
    F.b(13.2,-.6,-3,2.6,2.75,2.6,CONC,0,0,0,.04,.9);F.p('ond',13.2,2.2,-2.9,3.2,.05,3.3,pk(FER),0,.07,0);F.b(13.2,0,-1.68,1.05,1.95,.06,0x4a5a60);F.b(13.6,.95,-1.63,.05,.2,.05,0xc7c9c9);F.p('cil',14.75,0,-1.8,.06,2.1,.06,0x76766f);bulbos.push(F.w(13.2,2.05,-1.5));if(i===0)F.b(13.2,2.3,-3,1.7,.02,1.5,0x1d2c48);
    /* dutos de ventilação de tijolo e canos */
    for(const [a,f] of [[-20,6.1],[-9.5,-6.3],[1.8,6.1],[25.5,5.9],[-29,-6.2]]){if(i===0&&f>0&&a>20)continue;F.b(a,0,f,1.1,.95,.75,pk(TIJ));for(const q of [.3,.62])F.b(a,q,f,1.13,.025,.78,0x6f665a);F.b(a,.95,f,1.3,.1,.95,CONC);if(ch(.6)){F.p('cil',a+.2,1.05,f,.11,r(.7,1.4),.11,0x4a4642);const h=1.9;F.p('cone',a+.2,h+.2,f,.2,.16,.2,0x4a4642);if(ch(.55))fumaca.push(F.w(a+.2,h+.5,f))}}
    F.v([-31,.12,-6.75],[31,.12,-6.75],.09,pk(FER));for(let a=-30;a<31;a+=5)F.b(a,0,-6.75,.2,.1,.3,CONC);
    /* postos de vigia dos cantos */
    for(const [a,f] of [[-30.5,4],[30.5,-4]]){const s=Math.sign(f);saco(F,a,1.6,0,1,1);saco(F,a-.1,0,f+s*1.7,4,3);for(const u of [-1.1,1.1])for(const w of [-1.1,1.1])F.v([a+u,1,f+w],[a+u*1.05,3.3+(w<0?.35:0),f+w*1.05],.08,pk(MAD));for(let k=0;k<3;k++)F.p('ond',a-1+k,3.45+k*.03,f,1.15,.04,3.1,ch(.6)?pk(FER):pk(CHAPA),0,.15,0);F.v([a+.3,1.75,f+s*.8],[a+.3,2.6,f+s*.95],.05,ESC);F.p('cil',a+.3,2.6,f+s*.8,.09,.6,.09,ESC,0,s*1.45);F.b(a-1.6,0,f,.55,.45,.8,pk(MADN));F.b(a-1.7,.45,f,.22,.3,.22,pk(TINTA))}
  });

  /* ============================================================
     TELHADO 1: FAZENDA
     ============================================================ */
  {const F=T[0];
    [[-26,'couve'],[-15,'tomate'],[-4,'alface'],[7,'cenoura'],[18,'roxa']].forEach(([a,k],i)=>{canteiro(F,a,0,-3,8,1.75,k,.56);canteiro(F,a,0,-1,8,1.75,ROT[(i*2+3)%7],.56);
      /* mangueira de gotejo */for(const f of [-3,-1]){F.v([a-4.1,.62,f],[a+4,.62,f],.028,0x1d1f21)}F.v([a-4.25,.05,-4],[a-4.25,.05,.1],.05,0x3a6090)});
    F.v([-31,.06,.35],[24,.06,.35],.06,0x3a6090);
    estufa(F,12,0,3.6,4.4,5.6,2.5,'tomate','alface');
    /* fileira da frente: banheiras, tambores cortados, pneus e caixas */
    for(const [a,k] of [[-26.5,'alface'],[-22.8,'cenoura']]){F.b(a,.1,5.4,1.7,.5,.75,0xe0ddd2);F.b(a,.52,5.4,1.5,.09,.58,TERRA[0]);plantar(F,k,a,.6,5.4,1.4,.5)}
    for(let i=0;i<4;i++){const a=-17.5+i*1.1;F.p('cil',a,0,5.9,.42,.5,.42,pk(TINTA));F.p('cil',a,.42,5.9,.38,.1,.38,TERRA[1]);tomate(F,a,.5,5.9)}
    for(let i=0;i<4;i++){const a=-12.4+i*1.15,n=1+i%3;for(let k=0;k<n;k++)F.p('pneu',a,.13+k*.25,5.9,1.05,1,1.05,pk([0x26272a,0x8f5a4a,0xc0b89c,0x5d8199]),r(0,3));P(F,i%2?'couve':'rama',a,.1+n*.25,5.9,1.15,0xeaf4d8)}
    /* parreiral: feijão subindo na treliça */
    for(let a=-7;a<=.2;a+=1.8){F.v([a,0,3.2],[a,2.3,3.2],.09,pk(MAD));F.v([a,0,5.6],[a,2.3,5.6],.09,pk(MAD));F.v([a,2.3,3],[a,2.3,5.8],.07,pk(MAD))}for(const f of [3.2,4,4.8,5.6])F.v([-7.2,2.35,f],[.4,2.35,f],.05,pk(MADN));plantar(F,'feijao',-3.4,0,3.2,7.2,.3);plantar(F,'feijao',-3.4,0,5.6,7.2,.3);for(let i=0;i<34;i++)P(F,'rama',r(-7.2,.4),2.36+r(0,.12),r(3,5.8),r(.7,1.05),0xdcf0c4);F.b(-3.4,.42,4.4,2.6,.06,.8,pk(MADN));for(const u of [-1,1])F.b(-3.4+u,0,4.4,.08,.42,.7,pk(MAD));cadeira(F,-5.6,0,4.4,1.57);cadeira(F,-1.2,0,4.4,-1.57);gente(F,-3.8,0,3.7,0,{c:0x7a4038});
    /* girassóis na beira norte, colmeias, composto, galinheiro */
    plantar(F,'girassol',-14,.38,-6.1,9,.8);F.p('terra',-14,0,-6.1,9.2,.4,.8,TERRA[1]);plantar(F,'girassol',4,.38,-6.1,8,.8);F.p('terra',4,0,-6.1,8.2,.4,.8,TERRA[0]);
    for(let i=0;i<3;i++){const a=-31.6,f=-3.8+i*1.3,c=pk([0xd8d0b8,0x9ab0b4,0xc9a85a]);F.b(a,.3,f,.62,.36,.62,c);F.b(a,.68,f,.6,.28,.6,c);F.b(a,.96,f,.72,.07,.72,0x8d9094);F.b(a,0,f,.7,.3,.7,pk(MAD));F.b(a+.32,.36,f,.02,.05,.3,ESC)}
    for(let i=0;i<2;i++){const a=23.6+i*1.7;for(const s of [-1,1]){for(let k=0;k<3;k++){F.p('tab',a,.06+k*.3,-6+s*.7,1.5,.22,.05,pk(MAD));F.p('tab',a+s*.75,.06+k*.3,-6,.05,.22,1.4,pk(MAD))}}F.p('cone',a,.05,-6,.85,r(.7,1),.8,pk([0x4a3a28,0x5a4a30]));for(let k=0;k<6;k++)P(F,'rama',a+r(-.4,.4),.5,-6+r(-.4,.4),.5,0xb8b080)}
    {const a=26.4,f=3.6;F.b(a+1.4,.5,f,1.9,1.35,1.7,pk(MADN));F.p('ond',a+1.4,1.95,f,2.4,.05,2.3,pk(FER),0,0,.16);F.b(a+.44,.65,f+.35,.03,.6,.5,ESC);F.p('tab',a+.05,.3,f+.35,.95,.04,.35,pk(MAD),0,0,.6);for(const u of [.6,2.2])for(const w of [-.7,.7])F.v([a+u,0,f+w],[a+u,.55,f+w],.09,pk(MAD));
      for(let k=0;k<=6;k++){F.v([a-3.6+k*.6,0,f+1.9],[a-3.6+k*.6,1.3,f+1.9],.045,pk(MADN));F.v([a-3.6+k*.6,0,f-1.7],[a-3.6+k*.6,1.3,f-1.7],.045,pk(MADN))}for(const s of [1.9,-1.7])for(const q of [.25,.6,.95,1.28])F.v([a-3.6,q,f+s],[a,q,f+s],.018,0xa6a9aa);for(let k=0;k<8;k++)galinha(F,a-3.3+R()*3,.01,f-1.3+R()*2.8);F.b(a-1.5,0,f+1.2,.9,.12,.22,0x8d9094)}
    /* água da chuva, sacos de terra, ferramentas e gente trabalhando */
    for(let i=0;i<6;i++)tambor(F,-31.6+(i%2)*.7,0,-.1+Math.floor(i/2)*.7);F.v([-31.4,1.3,-6.6],[-31.4,1,-.2],.08,0xc9c8c0);for(let i=0;i<9;i++)F.b(22.6+(i%3)*.2,Math.floor(i/3)*.2,-1.6+(i%3)*.75,.85,.22,.55,pk([0x5a4632,0xd8d4c4,0x4f6b52]),r(-.1,.1));
    for(const [a,f] of [[-20.4,1.2],[-9.3,1.5],[2,1.6]]){regador(F,a,0,f);caixote(F,a+.9,0,f+.4,pk([0xc23a26,0xd9782c,0x7a9446]));caixote(F,a+1.7,0,f+.1,pk([0xc23a26,0xc9a43a,0x8a5a8a]))}
    for(const [a,f,g,c] of [[-24,.55,3.1,.75],[-13,.5,3.2,.6],[-6.5,-4.4,.1,.7],[8.5,.55,3,.8],[19.5,.6,2.9,.2],[24,3.4,1.6,.3],[-28,3,.7,0]])gente(F,a,0,f,g,{curva:c});espant(F,1.6,0,-4.6);
    for(let i=0;i<4;i++)F.v([21.9+i*.14,0,.9],[22+i*.14,1.6,1.25],.035,pk(MADN));escada(F,21.2,0,2.2,-4.2,-3.1);varal(F,-30,-23,2,2.4);for(const a of [-30,-23])F.v([a,0,2.4],[a,2.05,2.4],.07,pk(MAD));painelSol(F,29.6,0,.6);painelSol(F,31.4,0,.6)}

  /* ============================================================
     TELHADO 2: ÁGUA E ENERGIA
     ============================================================ */
  const giros=[];
  {const F=T[1];
    [-24,-15,-6,3].forEach((a,i)=>{for(const q of [.35,1.25,2.2,2.95])F.p('cil',a,q,0,2.24,.07,2.24,pk(FER));for(let k=0;k<3;k++){const t=r(0,3.1);F.p('ond',a+Math.cos(t)*2.22,r(.4,1.8),Math.sin(t)*2.22,r(.6,1.1),r(.6,1),.04,pk(FER),Math.PI/2-t)}escada(F,a+1.2,0,3.1,2.9,2.2);F.p('cil',a-.6,3.5,.4,.45,.12,.45,ESC);F.v([a+.6,3.5,-.5],[a+.6,4.3,-.5],.05,ACO);F.b(a+.6,4,-.5,.03,.3,.5,0xa3312a);
      F.p('cil',a+1.9,.25,1.3,.1,.5,.1,FER[0],0,.8);F.p('pneu',a+2.1,.75,1.55,.35,.35,.35,0xa3312a,0,1.2);if(i<3){F.v([a+2.2,.45,-.5],[a+6.8,.45,-.5],.16,i%2?0x3a6090:pk(FER));F.b(a+4.5,0,-.5,.3,.42,.35,CONC);F.p('pneu',a+4.5,.75,-.5,.4,.4,.4,0xa3312a)}
      F.b(a,1.2,2.24,.75,.95,.03,0xe6e1d4);F.p('cone',a,1.32,2.27,.2,.6,.03,0x3f6f9a)});
    F.v([5.2,.45,-.5],[6.4,.45,-.5],.16,0x3a6090);F.v([6.4,.45,-.5],[6.4,.45,-7.3],.13,0x3a6090);
    /* funis de lona para água da chuva */
    for(const [a,f] of [[-19.5,-4.6],[-10.5,-4.5],[-1.5,-4.6]]){for(const u of [-1.5,1.5])for(const w of [-1.1,1.1])F.v([a+u,0,f+w],[a+u*1.05,2.3,f+w*1.05],.08,pk(MAD));const c=pk(LONA);for(const s of [-1,1]){F.b(a+s*.8,1.95,f,1.75,.03,2.3,c,0,0,s*.42);F.b(a,1.92,f+s*.58,3,.03,1.25,c,0,-s*.42,0)}F.p('cil',a,.85,f,.05,.8,.05,0x3a6090);tambor(F,a,0,f);tambor(F,a+.7,0,f+.2)}
    /* painéis: os antigos ganham pés; mais uma leva de painéis reaproveitados */
    for(let i=0;i<6;i++){const a=8+i*3.6;for(const u of [-1.2,1.2]){F.v([a+u,0,.4],[a+u,.75,.4],.06,ACO);F.v([a+u,0,1.7],[a+u,1.15,1.7],.06,ACO)}sag(F,[a+1.3,.6,.4],[a+2.4,.6,.4],.025,ESC,.25,4)}
    for(let i=0;i<7;i++)painelSol(F,8.2+i*1.95+r(-.1,.1),0,4.6+r(-.1,.1),r(-.08,.08),pk([0x1d2c48,0x232f3f,0x182440]));for(let i=0;i<4;i++)painelSol(F,17.5+i*1.95,0,-5,r(-.08,.08));
    /* casinha das baterias */F.b(24,0,-2.2,2.6,1.7,1.5,pk(MADN));F.p('ond',24,1.72,-2.1,3.1,.05,2.1,pk(FER),0,.1,0);for(let i=0;i<5;i++)for(let j=0;j<2;j++)F.b(23+i*.48,.25+j*.6,-1.4,.4,.36,.22,pk([0x26272a,0x35506e,0x7a2f28]));for(let i=0;i<4;i++)sag(F,[23.2+i*.4,1.1,-1.4],[12+i*3,.7,.5],.025,pk([ESC,0xa3312a,0x2f5c44]),.5,5);F.b(25.8,.9,-1.42,.45,.6,.1,0x8d9094);bulbos.push(F.w(24,1.5,-1.2));
    /* cata-ventos feitos de tambor cortado e de pás de tábua */
    for(const [a,f,t] of [[29,2.6,'savonius'],[-29.5,-4.4,'pas'],[6.8,-5.8,'savonius']]){const H=t==='pas'?5.2:3.2;F.v([a,0,f],[a,H,f],.12,ACO);for(const [u,w] of [[1.3,0],[-.7,1.1],[-.7,-1.1]])F.v([a+u,0,f+w],[a,H*.62,f],.045,pk(FER));giros.push([F.w(a,H,f),t]);F.b(a,H-.35,f,.32,.3,.32,ESC);sag(F,[a,H*.4,f],[24,1.3,-1.5],.025,ESC,.8,8)}
    /* cantinho de descanso: sofá, tambor de fogo, mesa e lâmpadas */
    {const a=-8.5,f=5.2;F.b(a,0,f+.6,2.3,.42,.85,0x7a4038);F.b(a,.4,f+1,2.3,.55,.2,0x7a4038);for(const s of [-1,1])F.b(a+s*1.15,.1,f+.6,.2,.55,.85,0x6a362f);F.b(a,0,f-.75,1,.35,.6,pk(MAD));cadeira(F,a-2,0,f-.5,1.3);cadeira(F,a+2,0,f-.4,-1.4);F.b(a,.38,f-.75,.12,.18,.12,0xb08b3c);gente(F,a-.5,-.25,f+.5,Math.PI);gente(F,a+2.6,0,f-1.2,-1);F.b(a,-.01,f,5.4,.03,3.2,0x7a4a44);for(const [u,w] of [[-3,-1.6],[3,-1.6]])F.v([a+u,0,f+w],[a+u,2.5,f+w],.07,pk(MAD));sag(F,[a-3,2.5,f-1.6],[a+3,2.5,f-1.6],.025,ESC,.3,8);for(let i=1;i<8;i++)bulbos.push(F.w(a-3+i*.75,2.2,f-1.6))}
    for(const f of [3.6,5])varal(F,-22.5,-14.5,2,f);for(const a of [-22.5,-14.5]){F.v([a,0,3.4],[a,2.05,3.4],.08,pk(MAD));F.v([a,0,5.2],[a,2.05,5.2],.08,pk(MAD));F.v([a,2,3.2],[a,2,5.4],.06,pk(MAD))}gente(F,-18,0,4.3,0);gente(F,1.6,0,2.9,-1.2,{obra:1,curva:.4});gente(F,15,0,3.3,.2,{obra:1,curva:.5});for(let i=0;i<4;i++)canteiro(F,-3.2+i*2.2,0,6.4,1.9,.8,pk(ROT),.4)}
  const moinhos=giros.map(([p,t],i)=>{const g=new THREE.Group();g.position.copy(p);const m=(q,c)=>{const o=new THREE.Mesh(q,new THREE.MeshStandardMaterial({color:c,roughness:.7,side:THREE.DoubleSide}));o.castShadow=true;g.add(o);return o};
    if(t==='savonius'){for(const s of [0,1]){const o=m(new THREE.CylinderGeometry(.34,.34,1.5,10,1,true,s*Math.PI,Math.PI),s?0x8f3a30:0x3a6090);o.position.set(0,.75,s?-.26:.26)}for(const y of [0,1.5])m(new THREE.CylinderGeometry(.62,.62,.04,14),0x7d8186).position.y=y}
    else{const e=new THREE.Group();g.add(e);for(let k=0;k<5;k++){const o=new THREE.Mesh(new THREE.BoxGeometry(.26,1.5,.04).translate(0,.85,0),new THREE.MeshStandardMaterial({color:[0xc29a66,0x8d9094,0x9b7d58][k%3]}));o.rotation.set(0,.35,0);const h=new THREE.Group();h.rotation.z=k*1.2566;h.add(o);o.castShadow=true;e.add(h)}e.position.z=.35;const c=new THREE.Mesh(new THREE.BoxGeometry(.05,.6,.9).translate(0,0,-1),new THREE.MeshStandardMaterial({color:0xa3312a}));g.add(c);g.rotation.y=.6;g.userData.e=e}
    novo.add(g);return [g,t,i]});

  /* ============================================================
     TELHADO 3: RÁDIO E TREINO DOS CORREDORES NOTURNOS
     ============================================================ */
  {const F=T[2];
    /* torre de rádio: travessas, xis, estais e cabos */
    for(let k=0;k<4;k++){const w=1.3-k*.23,y=k*4,w2=w-.12;for(const s of [-1,1]){F.v([18-w,y+.1,s*w],[18+w2,y+3.9,s*w2],.06,pk(FER));F.v([18+w,y+.1,s*w],[18-w2,y+3.9,s*w2],.06,pk(FER));F.v([18+s*w,y+.1,-w],[18+s*w2,y+3.9,w2],.06,pk(FER))}for(const s of [-1,1]){F.v([18-w,y+3.95,s*w],[18+w,y+3.95,s*w],.07,ACO);F.v([18+s*w,y+3.95,-w],[18+s*w,y+3.95,w],.07,ACO)}}
    for(const [a,f] of [[8,-6.8],[8,6.8],[28,6.8],[28.5,-6.9]]){F.v([18,14.5,0],[a,.1,f],.03,ESC);F.v([18,8,0],[a,.1,f],.03,ESC);F.b(a,0,f,.5,.3,.5,CONC)}
    for(const [y,g] of [[6,.4],[9.5,2.6],[12.5,-1]]){F.p('cil',18+Math.sin(g)*1.1,y,Math.cos(g)*1.1,.55,.1,.55,0xd2d0c8,g,1.3);F.p('cil',18+Math.sin(g)*1.2,y,Math.cos(g)*1.2,.06,.4,.06,ESC,g,1.4)}for(let i=0;i<4;i++)F.v([18,15+i*.55,0],[18+(i%2?.9:-.9),15+i*.55,0],.035,ACO);F.v([18,16,0],[18,19,0],.05,ACO);escada(F,18,0,15.4,1.9,.75);
    /* sala do rádio */
    F.b(-24,0,0,4.1,2.3,3.1,0x7a7d74);for(let i=0;i<8;i++)F.b(-25.85+i*.53,.05,1.56,.07,2.2,.05,0x6a6d64);F.b(-25,0,1.6,.95,1.95,.05,0x4a5a60);F.b(-23.1,1,1.58,1.5,.85,.04,0x1c2830);luzJan(F,-23.1,1.05,1.61,1.4,.75);F.p('ond',-24,2.35,.1,5,.05,4,pk(FER),0,.06,0);for(let i=0;i<3;i++){F.v([-25.6+i*1.3,2.4,-.6],[-25.6+i*1.3,4.6+i*.7,-.6],.05,ACO);for(let k=0;k<4;k++)F.v([-26+i*1.3+k*.05,3.4+i*.6+k*.28,-.6],[-25.2+i*1.3-k*.05,3.4+i*.6+k*.28,-.6],.03,ACO)}for(let i=0;i<4;i++)sag(F,[-22,2.4,-.3+i*.2],[16.8,.5+i*2.5,-.3+i*.2],.03,pk([ESC,0x35506e,0x7a2f28]),1.4,14);
    F.b(-21.2,0,2.4,1.7,.75,.8,pk(MADN));F.b(-21.6,.75,2.4,.6,.35,.4,0x4f5b4a);F.b(-20.8,.75,2.4,.4,.28,.35,ESC);F.v([-21.8,1.1,2.4],[-21.8,2.1,2.4],.02,ACO);gente(F,-21.2,0,3.3,Math.PI,{curva:-.2});for(const u of [-1.6,1.6])F.v([-21.2+u,0,3.9],[-21.2+u,2.6,3.9],.07,pk(MAD));F.b(-21.2,2.5,2.9,3.8,.04,2.6,LONA[2],0,-.1,0);
    for(const a of [-10,-2]){for(let k=0;k<3;k++)F.v([a,0+.1,2],[a+Math.cos(k*2.1)*.8,0,2+Math.sin(k*2.1)*.8],.05,ACO);F.v([a,1.4,2],[a+.3,2,2.5],.04,ACO);sag(F,[a,.3,1.8],[-22,.4,.8],.025,ESC,.05,4)}F.p('cil',-6,.4,1.6,.8,.12,.8,0xc8c6bf,.4,.9);F.v([-6,0,1.6],[-6,.5,1.6],.08,ACO);
    /* pista de treino: vigas, muretas, pneus, cordas e colchões */
    const y0=0;for(let i=0;i<4;i++){const h=.6+i*.45;F.p(ch(.5)?'ond':'tab',-17+i*2.1,y0,5,.16,h,1.7,ch(.5)?pk(CHAPA):pk(MAD));F.b(-17+i*2.1,h,5,.26,.07,1.8,pk(MADN))}F.p('tab',-6.4,1.7,5.2,5,.12,.3,pk(MADN),0,0,.03);for(const a of [-8.7,-4.1]){F.v([a,0,4.8],[a,1.7,5.2],.1,pk(MAD));F.v([a,0,5.6],[a,1.7,5.2],.1,pk(MAD))}
    for(let i=0;i<8;i++)F.p('pneu',-2.4+Math.floor(i/2)*.95,.13,4.7+(i%2)*.95,1.05,1,1.05,0x26272a);for(const a of [3,7]){F.v([a,0,5],[a,3.4,5],.16,pk(MAD))}F.v([2.8,3.4,5],[7.2,3.4,5],.14,pk(MAD));for(let i=0;i<4;i++)F.v([3.6+i*.95,3.4,5],[3.6+i*.95+r(-.15,.15),.5,5+r(-.1,.1)],.045,0xc0ad82);F.b(5,0,5,3.8,.24,1.8,0xb9b4a2);F.b(5,.24,5,3.6,.1,1.6,0x5d6f8a);
    for(const [a,h] of [[9.6,1.1],[11.6,1.9]]){F.b(a,0,5,1.3,h,1.5,pk(MADN));for(const q of [.1,h-.12])F.b(a,q,5.76,1.35,.1,.04,pk(MAD))}
    for(const [a,y,f,g,o] of [[-12.5,1.6,5,1.57,{curva:.5}],[-5.6,1.86,5.2,1.57,{}],[4.6,1,5,0,{}],[11.6,1.9,5,.4,{curva:.3}],[8.2,0,3.2,2.6,{}],[7.2,0,3.4,2,{}],[-14.8,0,3.2,.5,{}]])gente(F,a,y,f,g,{...o,c:pk([0x2f3a4a,0x3a3548,0x263238])});
    /* bonecos de alvo, armário, bandeira e luz UV */
    for(let i=0;i<3;i++){const a=22.5+i*1.7;F.v([a,0,5],[a,1.1,5],.08,pk(MAD));F.b(a,.8,5,.55,.75,.22,pk(SACO));F.p('ico',a,1.75,5,.17,.19,.17,pk(SACO));F.b(a,1.05,5.13,.24,.24,.02,0xa3312a);F.v([a-.5,1.35,5],[a+.5,1.35,5],.06,pk(MAD))}F.p('ond',24.2,0,5.9,5.4,1.9,.05,pk(FER));
    F.v([-32,0,-6.6],[-32,5.6,-6.6],.09,ACO);F.b(-31,4.1,-6.6,1.9,1.2,.03,0x2f3a5c,0,0,.05);F.b(-31,4.45,-6.58,.9,.5,.03,0xd8d2ea);for(let i=0;i<5;i++)F.b(26+(i%3)*.75,Math.floor(i/3)*.6,-1.2,.7,.58,.6,pk(MADN),r(-.1,.1));
    /* saída da tirolesa dos Corredores até a torre leste do muro */
    for(const u of [-.8,.8])for(const w of [-.8,.8])F.v([31+u,0,3+w],[31+u,1.6,3+w],.1,pk(MAD));for(let k=0;k<5;k++)F.p('tab',30.2+k*.4,1.6,3,.36,.06,1.9,pk(MADN));F.v([31,1.6,3.6],[31,4.2,3.6],.14,pk(MAD));escada(F,30.4,0,1.6,1.4,1.95);const p=F.w(31,4.1,3.6),q=new V(143,hAt(143,69)+11.4,69),Q0=quadro(new M());sag(Q0,p.toArray(),q.toArray(),.05,ESC,1.2,14);const c=p.clone().lerp(q,.38);c.y-=1.2*4*.38*.62;Q0.v([c.x,c.y-.7,c.z],[c.x,c.y,c.z],.03,0xc0ad82);gente(Q0,c.x,c.y-2.35,c.z,.9,{c:0x2f3a4a})}
  function luzJan(F,a,y,f,w,h){X.luz.push([F.w(a,y+h/2,f),F,w,h,'uv'])}

  /* ============================================================
     PÁTIO: ROÇAS, CANTEIROS, ESTUFAS E GALINHEIRO
     ============================================================ */
  const g=(x,z)=>hAt(x,z),F=quadro(new M());
  const leira=(x0,x1,z,w,k,o={})=>{/* fileira na direção x, acompanhando o terreno */const n=Math.max(1,Math.round((x1-x0)/1.6));for(let i=0;i<n;i++){const a=x0+(i+.5)*(x1-x0)/n,L=(x1-x0)/n,s=Math.atan2(g(a+L/2,z)-g(a-L/2,z),L);F.p('terra',a,g(a,z)-.14,z,L*1.02,.34,w,pk(TERRA),0,0,s)}plantar(F,k,(x0+x1)/2,.17,z,x1-x0-.3,o.d??.3,(x,zz)=>g(x,zz))};
  const chaoT=(x0,x1,z0,z1,c)=>{for(let x=x0;x<x1;x+=2)for(let z=z0;z<z1;z+=2){const w=Math.min(2,x1-x),d=Math.min(2,z1-z),X0=x+w/2,Z0=z+d/2,rz=Math.atan2(g(X0+1,Z0)-g(X0-1,Z0),2),rx=-Math.atan2(g(X0,Z0+1)-g(X0,Z0-1),2);F.p('terra',X0,g(X0,Z0)-.1,Z0,w*1.03,.16,d*1.03,c,0,rx,rz,.1)}};
  const cerca=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/2);let a=null;for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n,y=g(x,z);F.v([x,y-.2,z],[x+r(-.06,.06),y+1.05,z+r(-.06,.06)],.09,pk(MAD));if(a)for(const h of [.4,.85])F.v([a[0],a[1]+h+r(-.04,.04),a[2]],[x,y+h,z],.055,pk(ch(.5)?MAD:MADN));a=[x,y,z]}};
  const ROCAS=[[-134,-123.5,9,31,['milho'],.78],[-134,-123.5,35.5,57,['batata','abobora'],1.15],[-115,-104.5,19.5,31.5,['couve','roxa','alface'],.85],[-115,-104.5,35.5,56.5,['milho','feijao','girassol','tomate'],.95],[-96,-84,8,32,['cenoura','tufo','alface','couve'],.8],[-96,-86,37,44,['tomate'],1.05]];
  for(const [x0,x1,z0,z1,ks,e] of ROCAS){chaoT(x0-.4,x1+.4,z0-.4,z1+.4,0x6f5138);const n=Math.floor((z1-z0)/e),bl=Math.ceil(n/ks.length/2);for(let i=0;i<n;i++)leira(x0,x1,z0+(i+.5)*(z1-z0)/n,e*.55,ks[Math.floor(i/Math.max(2,bl))%ks.length],{d:.2})}
  cerca(-135.3,7.6,-135.3,58.2);cerca(-135.3,58.2,-104,58.2);cerca(-122,33.3,-116.5,33.3);cerca(-83,7,-83,33);cerca(-83,7,-97,7);
  /* caminhos de terra batida e tábuas */
  chaoT(-122.8,-120.8,2,59,0x8a735a);chaoT(-103,-100.8,2,59,0x8a735a);chaoT(-120.8,-103,32.6,34.4,0x8a735a);chaoT(-100.8,-40,33,34.8,0x8a735a);for(let x=-121.5;x>-140;x-=1.1)F.p('tab',x,g(x,3)+.02,3,.9,.05,1.3,pk(MAD),r(-.05,.05));
  /* canteiros antigos do pátio: moldura e planta de verdade */
  let nC=0;X.canteiros.forEach(([x,y,z,a])=>{const q=quadro(new M().makeRotationY(a).setPosition(x,y,z));for(const s of [-1,1]){q.p('tab',0,-.12,s*.56,4.62,.5,.06,pk(MAD),0,0,r(-.01,.01));q.p('tab',s*2.27,-.12,0,.06,.5,1.14,pk(MAD))}q.p('terra',0,.24,0,4.44,.13,1.06,pk(TERRA));plantar(q,ROT[nC++%7],0,.36,0,4.2,.9)});
  /* estufas grandes */
  for(const x of [-128,-108]){const y=g(x,64);const E=quadro(new M().makeRotationY(Math.PI/2).setPosition(x,y-.05,64));estufa(E,0,0,0,4.4,9,2.8,'tomate',pk(['alface','roxa']))}
  /* espantalhos, irrigação e reservatório baixo */
  espant(F,-128.5,g(-128.5,46),46);espant(F,-110,g(-110,46),46.4);espant(F,-90,g(-90,20),20);
  {const y=g(-140,24);for(const s of [-1,1])for(const w of [-1,1])F.v([-140+s*.9,y,24+w*.9],[-140+s*.8,y+3.2,24+w*.8],.13,pk(MAD));F.p('tab',-140,y+3.2,24,2.2,.1,2.2,pk(MADN));F.p('cil',-140,y+3.3,24,1,1.5,1,0x4e7f92);for(const q of [.3,1])F.p('cil',-140,y+3.3+q,24,1.03,.06,1.03,pk(FER));F.v([-140,y+3.3,25],[-140,y,25],.07,0x3a6090);F.v([-140,y+.1,25],[-122.3,g(-122.3,25)+.12,25],.07,0x3a6090);F.v([-122.4,g(-122.4,8)+.12,8],[-122.4,g(-122.4,58)+.12,58],.07,0x3a6090);for(let z=11;z<56;z+=5.5)F.v([-122.4,g(-122.4,z)+.12,z],[-134,g(-134,z)+.14,z],.035,0x1d1f21)}
  /* galinheiro do pátio */
  {const x=-92,z=52,y=g(x,z);cerca(-98,47.5,-86,47.5);cerca(-86,47.5,-86,57);cerca(-86,57,-98,57);cerca(-98,57,-98,47.5);chaoT(-97.6,-86.4,47.8,56.8,0x8a7352);const E=quadro(new M().makeTranslation(x-3,y,z+2.6));E.b(0,.55,0,3.4,1.7,2,0x9a6a50);for(let i=0;i<7;i++)E.p('tab',-1.45+i*.48,.55,1.03,.44,1.7,.05,pk(MAD));E.p('ond',0,2.3,-.1,4.1,.05,3,pk(FER),0,.14,0);for(const u of [-1.5,1.5])for(const w of [-.9,.9])E.v([u,-.1,w],[u,.6,w],.12,pk(MAD));E.b(.6,.75,1.07,.6,.7,.03,ESC);E.p('tab',.6,.05,1.8,.5,.05,1.6,pk(MADN),0,.42,0);for(let i=0;i<17;i++){const a=r(-97,-87),b=r(48.3,54);galinha(F,a,g(a,b)+.05,b)}F.b(-88.4,g(-88.4,50)+.05,50,1.6,.18,.3,ACO);F.p('cil',-90.5,g(-90.5,49.4)+.05,49.4,.35,.2,.35,0x5d8199);gente(F,-91,y+.05,50.6,2.4,{curva:.35})}
  /* composteira, lenha, carrinhos, caixotes da colheita e banca */
  for(let i=0;i<3;i++){const x=-98.4+i*2.1,z=3,y=g(x,z);for(const s of [-1,1])for(let k=0;k<3;k++){F.p('tab',x,y+k*.32,z+s*.85,1.9,.24,.06,pk(MAD));F.p('tab',x+s*.95,y+k*.32,z,.06,.24,1.7,pk(MAD))}F.p('cone',x,y,z,1.05,r(.8,1.25),1,pk([0x4a3a28,0x5a4a30,0x6a5a34]))}
  {const x=-99.6,z=30,y=g(x,z);F.b(x,y+.8,z,1.1,.07,4.2,pk(MADN));for(const s of [-1.9,1.9])F.b(x,y,z+s,.9,.8,.1,pk(MAD));for(let i=0;i<4;i++)caixote(F,x,y+.87,z-1.5+i,pk([0xc23a26,0xd9782c,0x7a9446,0xd9c05a]));for(let i=0;i<7;i++)caixote(F,x+r(.9,1.7),y+Math.floor(i/4)*.28,z-1.6+(i%4)*.95,pk([0xc23a26,0xd9782c,0x7a9446,0xd9c05a,0x8a5a8a]));for(const s of [-2.2,2.2])F.v([x-.4,y,z+s],[x-.4,y+2.3,z+s],.08,pk(MAD));F.b(x+.1,y+2.3,z,2.2,.04,5,LONA[3],0,0,-.12);gente(F,x-1,y,z-.6,1.57);gente(F,x+1.9,y,z+2.4,-2)}
  for(const [x,z] of [[-121.6,16],[-102,44],[-101.6,12]]){const y=g(x,z);F.b(x,y+.35,z,.75,.32,.6,pk([0x4f7a52,0x8f3a30,0x5d8199]),.4);F.p('pneu',x+.55,y+.22,z-.2,.55,.6,.55,0x26272a,0,0,1.57);for(const s of [-.22,.22])F.v([x-.3,y+.45,z+s],[x-1.1,y+.62,z+s+.2],.04,pk(MADN));P(F,'couve',x,y+.6,z,.9)}
  /* lavradores */
  for(const [x,z,a,c] of [[-129,33,0,.2],[-122,40,-1.4,.7],[-126,45.6,2,.8],[-112,33.8,3,.5],[-109,25.4,.4,.8],[-103,50,-1.4,.6],[-92,33.4,3.1,.7],[-88,16.3,1,.8],[-97.4,19,1.5,.3],[-122,22,-1.5,.2],[-93,40.5,.3,.6]]){const y=g(x,z);gente(F,x,y+.05,z,a,{curva:c});if(ch(.6)){const s=Math.sin(a),k=Math.cos(a);F.v([x+s*.45,y+.95,z+k*.45],[x+s*1.1,y+.05,z+k*1.1],.035,pk(MADN));F.b(x+s*1.1,y+.03,z+k*1.1,.25,.04,.16,ACO,a)}else regador(F,x+.5,y+.05,z)}
  /* placa */
  {const x=-101.9,z=5.2,y=g(x,z);for(const s of [-1.2,1.2])F.v([x+s,y-.2,z],[x+s,y+2.1,z],.1,pk(MAD));F.b(x,y+1.25,z,2.9,.8,.06,pk(MADN));const c=document.createElement('canvas');c.width=512;c.height=140;const q=c.getContext('2d');q.fillStyle='#4b6a3c';q.fillRect(0,0,512,140);q.fillStyle='#efe6d0';q.textAlign='center';q.font='700 50px "Marker Felt","Arial Black",sans-serif';q.fillText('HORTA DE TODOS',256,64,480);q.font='700 30px "Marker Felt","Arial Black",sans-serif';q.fillText('plantou, regou, comeu',256,112,460);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(2.75,.72),new THREE.MeshStandardMaterial({map:t,roughness:.95,side:THREE.DoubleSide}));m.position.set(x,y+1.65,z+.05);novo.add(m)}

  return {anima(t){for(const [o,k,i] of moinhos)if(k==='pas')o.userData.e.rotation.z=t*2.1;else o.rotation.y=t*(1.7+i*.4)}};
};
