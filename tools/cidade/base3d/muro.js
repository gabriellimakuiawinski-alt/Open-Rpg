/* ============================================================
   MUROS IMPROVISADOS da Base dos Sobreviventes
   Veste o muro existente: lê a altura e a face de cada peça e prega sucata,
   estacas, vergalhões, arame farpado e guaritas. Tudo sorteado com semente fixa.
   Quadro local de cada lado: a = ao longo do muro, y = altura do chão, f = para fora.
   ============================================================ */
const montarMuro=function({D,hAt,novo,mat,vaos,glowT}){
  let sd=4021;const R=()=>{sd|=0;sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const r=(a,b)=>a+R()*(b-a),pk=a=>a[Math.floor(R()*a.length)],ch=p=>R()<p;
  const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4,UP=new V(0,1,0);
  const FER=[0x7a4630,0x8c5a42,0x6b4a38,0x5c5148],CHAPA=[0x6c8790,0x8d8a7c,0x9a7f4c,0x7d8084,0x5f7566,0x94604a,0x8a9298],MAD=[0x8a6a48,0x745638,0x9b7d58,0x5e4a35],LATA=[0x8f3a30,0x3f6382,0xc9c4b4,0x4f6b52,0xb08b3c,0x35383c],SACO=[0xa3946f,0x96875f,0xaea07c],ACO=0x6a6d70,ESC=0x34373a,CONC=0xb4b1a8,PNEU=0x26272a;

  /* ---------- listas instanciadas ---------- */
  let mudo=false;const L={box:[],ond:[],tab:[],cone:[],cil:[],pneu:[],rolo:[]},cor=new THREE.Color();
  const soma=(k,m,c,v=.1)=>{cor.set(c);const q=1+(R()*2-1)*v;if(!mudo)L[k].push([m,cor.r*q,cor.g*q,cor.b*q])};
  const LADO={s:[0,72,0],n:[0,-72,Math.PI],l:[146,0,Math.PI/2],o:[-146,0,-Math.PI/2]};
  /* quadro num ponto t (coordenada do mapa ao longo do lado) */
  function quadro(l,t,f=0,giro=0){const [bx,bz,g]=LADO[l],x=(l==='s'||l==='n')?t:bx,z=(l==='s'||l==='n')?bz:t,
      p=new V(0,0,f).applyAxisAngle(UP,g),X=x+p.x,Z=z+p.z,base=new M().makeRotationY(g+giro).setPosition(X,hAt(X,Z),Z),e=new THREE.Euler(0,0,0,'YXZ'),q=new Q(),s=new V(),o=new V();
    const F={l,t,x:X,z:Z,base,
      chao(a,ff){const w=o.set(a,0,ff).applyMatrix4(base);return hAt(w.x,w.z)-base.elements[13]},
      /* caixa apoiada pela base; ry gira, rx tomba para fora, rz inclina */
      p(k,a,y,ff,w,h,d,c,ry=0,rx=0,rz=0,v){e.set(rx,ry,rz);soma(k,new M().compose(new V(a,y,ff),q.setFromEuler(e),new V(w,h,d)).premultiply(base),c,v);return F},
      b(...z){return F.p('box',...z)},
      /* viga de um ponto a outro */
      v(A,B,th,c,k='box',th2=th){const i=new V(...A),j=new V(...B),d=j.sub(i),n=d.length();soma(k,new M().compose(i,q.setFromUnitVectors(UP,d.normalize()),new V(th,n,th2)).premultiply(base),c);return F},
      /* estaca com ponta */
      estaca(A,B,th,c){F.v(A,B,th,c);const i=new V(...A),j=new V(...B),d=j.clone().sub(i).normalize();soma('cone',new M().compose(j,q.setFromUnitVectors(UP,d),new V(th*.62,th*2.6,th*.62)).premultiply(base),0xc2a57a);return F},
      mundo(a,y,ff){return new V(a,y,ff).applyMatrix4(base)}};
    return F}

  /* ---------- perfil do muro: topo e face de fora em cada ponto ---------- */
  const PECA={s:[],n:[],l:[],o:[]},SUJAS=new Set();
  for(const o of D.inst){if(o.g!==0)continue;for(let i=0;i<o.m.length;i+=12){const m=o.m,hx=(Math.abs(m[i])+Math.abs(m[i+6]))/2,hz=(Math.abs(m[i+2])+Math.abs(m[i+8]))/2,x=m[i+9],y=m[i+10],z=m[i+11],h=m[i+4],g=hAt(x,z);
    if(Math.abs(x)>138&&Math.abs(x)<149&&Math.abs(z)>64&&Math.abs(z)<75)SUJAS.add([o,i/12]);
    if(h<1.3||y-g>3||y+h-g>6.2)continue;
    for(const l in LADO){const [bx,bz]=LADO[l],hor=l==='s'||l==='n',t=hor?x:z,w=hor?hx:hz,per=hor?(z-bz)*Math.sign(bz):(x-bx)*Math.sign(bx),dp=hor?hz:hx;
      if(Math.abs(per)>1.6||w<.8)continue;PECA[l].push([t-w,t+w,y+h,per+dp]);SUJAS.add([o,i/12]);
      /* nervuras do contêiner na face de fora */
      if(w>5.5&&dp>1){const F=quadro(l,t),y0=y-F.base.elements[13];for(let a=-w+.35;a<w-.2;a+=.46)F.b(a,y0+.06,per+dp+.015,.1,h-.12,.05,0x7c6a5c,0,0,0,.25);F.b(0,y0+h-.12,per+dp+.02,w*2,.1,.07,ESC);
        for(let k=0;k<4;k++)F.p('ond',r(-w+1,w-1),y0+r(0,h*.5),per+dp+.045,r(.5,1.5),r(.5,1.1),.03,pk(FER),0,0,r(-.06,.06))}}}}
  for(const [l,a,b] of vaos){const F=quadro(l,(a+b)/2);PECA[l].push([a,b,F.base.elements[13]+3.4,.3])}
  const perfil=(l,t)=>{let top=-99,f=.2;for(const p of PECA[l])if(t>=p[0]-.1&&t<=p[1]+.1){top=Math.max(top,p[2]);f=Math.max(f,p[3])}const F=LADO[l],x=(l==='s'||l==='n')?t:F[0],z=(l==='s'||l==='n')?F[1]:t,g=hAt(x,z);return {h:top<-50?0:top-g,f}};
  const PORTAO={s:[[0,6.9]],n:[[110,5.9]],l:[[-32,5.9]],o:[[18,4.9]]},SEG={s:146,n:146,l:72,o:72};
  const livre=(l,t,m=0)=>Math.abs(t)<SEG[l]-1.5&&!PORTAO[l].some(([c,w])=>Math.abs(t-c)<w+m);

  /* ---------- peças de sucata ---------- */
  const sacos=(F,a,f,n,fil,y0=null)=>{for(let j=0;j<fil;j++)for(let i=0;i<n-j;i++){const x=a+(i-(n-j-1)/2)*.72+r(-.05,.05);F.b(x,(y0===null?F.chao(x,f):y0)+j*.27,f+r(-.06,.06),.7,.29,.42,pk(SACO),r(-.12,.12),r(-.05,.05),r(-.06,.06))}};
  const pneus=(F,a,f,n)=>{const y=F.chao(a,f);for(let j=0;j<n;j++)F.p('pneu',a+r(-.07,.07),y+.13+j*.25,f+r(-.07,.07),1,1,1,PNEU,r(0,6),r(-.05,.05),0)};
  const chapa=(F,a,f,y,w,h)=>{const c=ch(.45)?pk(FER):pk(CHAPA),t=r(-.07,.07);F.p('ond',a,y,f,w,h,.05,c+0x141210,r(-.02,.02),r(-.02,.03),t,.14);
    if(ch(.5))F.p('ond',a+r(-.3,.3)*w,y+r(.1,.5)*h,f+.05,w*r(.3,.55),h*r(.25,.45),.05,pk(FER),0,0,r(-.2,.2))};
  const tabuas=(F,a,f,y,w,n)=>{for(let i=0;i<n;i++)F.p('tab',a+r(-.2,.2),y+i*r(.34,.46),f+r(0,.05),w*r(.75,1.1),.2,.05,pk(MAD),0,0,r(-.09,.09));for(const s of [-1,1])F.p('tab',a+s*w*.36,y-.25,f+.07,.13,n*.42+.35,.05,pk(MAD),0,0,r(-.05,.05))};
  const palete=(F,a,f,y,rx=0)=>{for(let i=0;i<5;i++)F.p('tab',a-.5+i*.25,y,f+.06,.16,1.15,.03,pk(MAD),0,rx,0);for(const k of [.06,.52,.98])F.p('tab',a,y+k,f,1.2,.1,.09,pk(MAD),0,rx,0)};
  const porta=(F,a,f,y)=>{const c=pk(LATA),t=r(-.35,.35);F.b(a,y,f,1.15,.62,.08,c,0,.04,t);F.b(a-.08+Math.sin(-t)*.62,y+.6,f,.85,.45,.05,ESC,0,.04,t);F.b(a+.35,y+.45,f+.05,.16,.04,.04,0xb8bbbd,0,0,t)};
  const capo=(F,a,f,y)=>{const c=pk(LATA);F.b(a,y,f,1.4,1.05,.07,c,0,r(-.05,.1),r(-.4,.4));F.b(a,y+.3,f+.05,.8,.5,.04,c,0,0,r(-.2,.2))};
  const geladeira=(F,a,f)=>{const y=F.chao(a,f),c=pk([0xd2d0c6,0xc4c8c4,0xb9b39f]);if(ch(.6)){F.b(a,y,f,.75,1.7,.7,c,r(-.3,.3),0,r(-.05,.05));F.b(a,y+1.12,f+.36,.72,.03,.02,ESC);F.b(a+.27,y+1.2,f+.37,.04,.32,.05,0x8d9092)}else{F.b(a,y,f,1.7,.72,.7,c,r(-.15,.15))}};
  const placaTr=(F,a,f,y)=>{const t=r(-.6,.6);if(ch(.5)){F.b(a,y,f,.75,.75,.04,0xc9a13a,0,0,Math.PI/4+t*.2);}else{F.b(a,y,f,1.1,.5,.04,pk([0x2d5c8a,0xa3342c,0x2f7050]),0,0,t*.4);F.b(a,y+.2,f+.03,.8,.09,.02,0xe5e2d8,0,0,t*.4)}};
  /* fileira de estacas fincadas no chão, apontadas para fora */
  const estacas=(F,a0,a1,f)=>{for(let a=a0;a<a1;a+=r(.42,.85)){const y=F.chao(a,f+.3)-.2,k=r(1.5,2.3);F.estaca([a,y,f+.2],[a+r(-.28,.28),y+k*r(.66,.86),f+.2+k*r(.6,.8)],r(.1,.16),pk(MAD))}
    const am=(a0+a1)/2;F.v([a0-.2,F.chao(a0,f+.8)+.42,f+.75],[a1+.2,F.chao(a1,f+.8)+.5,f+.78],.13,pk(MAD))};
  /* ouriço de trilho */
  const ourico=(F,a,f)=>{const y=F.chao(a,f)+.55,c=pk(FER),g=r(0,6),d=.95;for(const [x,h,z] of [[1,.62,.2],[-.6,.62,.85],[-.45,.62,-.95]]){const X=(x*Math.cos(g)-z*Math.sin(g))*d,Z=(x*Math.sin(g)+z*Math.cos(g))*d;F.v([a-X,y-h*.95,f-Z],[a+X,y+h*1.25,f+Z],.15,c)}
    if(ch(.5))F.p('rolo',a,y+.1,f,.8,.8,.8,ACO,r(0,3),0,0)};

  /* ---------- 1) face de fora: um remendo diferente a cada trecho ---------- */
  for(const l in SEG){let t=-SEG[l]+2,ant=-1;
    while(t<SEG[l]-3){const w=r(2.4,4.6),c=t+w/2;t+=w+r(-.3,1);if(!livre(l,c,w/2))continue;
      const P=perfil(l,c),F=quadro(l,c),f=P.f+.05,h=P.h||3;let k=Math.floor(R()*9);if(k===ant)k=(k+1)%9;ant=k;
      const G=F.chao(0,f);
      if(k<=1){const n=2+Math.floor(R()*2);for(let i=0;i<n;i++)chapa(F,-w/2+(i+.5)*w/n+r(-.15,.15),f+i*.035,G+r(-.05,.25),w/n+r(.05,.35),h+r(-.6,.75))}
      else if(k===2){tabuas(F,0,f,G+r(.4,.9),w*.85,4+Math.floor(R()*3));if(ch(.5))placaTr(F,r(-1,1),f+.13,G+1.8)}
      else if(k===3){palete(F,-w*.22,f+.35,G,-.16);palete(F,w*.2,f+.3,G+.02,-.12);if(ch(.6))palete(F,0,f+.08,G+1.25);sacos(F,0,f+.95,4,2)}
      else if(k===4){porta(F,-w*.25,f+.02,G+r(.5,1.2));capo(F,w*.22,f+.02,G+r(.5,1.1));if(ch(.6))porta(F,r(-.3,.3),f+.09,G+r(1.6,1.9));chapa(F,0,f-.02,G+h-1.1,w*.8,r(1,1.6))}
      else if(k===5){for(let i=0;i<3;i++)pneus(F,-w*.3+i*w*.3,f+.55,2+Math.floor(R()*4));chapa(F,r(-.5,.5),f,G+1.2,w*.7,h-r(.6,1.2))}
      else if(k===6){geladeira(F,-w*.28,f+.42);geladeira(F,w*.12,f+.42);tabuas(F,w*.2,f,G+1.7,w*.5,3)}
      else if(k===7){sacos(F,0,f+.35,Math.round(w/.72),4);placaTr(F,r(-1,1),f+.05,G+1.7)}
      else{F.p('ond',0,G+h-1.5,f+.02,w,r(1.6,2.3),.05,pk(CHAPA),0,0,r(-.04,.04));F.v([-w/2,G+.1,f+.08],[w/2,G+h-.2,f+.08],.12,pk(MAD),'tab');F.v([w/2,G+.1,f+.13],[-w/2,G+h-.2,f+.13],.12,pk(MAD),'tab')}
    }}

  /* ---------- 2) espinhos no pé do muro e ouriços ---------- */
  for(const l in SEG){let t=-SEG[l]+3;while(t<SEG[l]-3){const w=r(4,9);if(ch(.62)&&livre(l,t+w/2,w/2+.8)){const P=perfil(l,t+w/2);estacas(quadro(l,t+w/2),-w/2,w/2,Math.max(P.f,.4)+.75)}t+=w+r(.4,3)}
    for(let q=-SEG[l]+8;q<SEG[l]-6;q+=r(11,21))if(livre(l,q,4))ourico(quadro(l,q),0,r(3.6,4.4))}

  /* ---------- 3) topo: arame em rolo, fios esticados, vergalhões e cacos ---------- */
  for(const l in SEG){let t=-SEG[l]+.5,tipo=0;
    while(t<SEG[l]-1){const w=r(5,12),fim=Math.min(SEG[l]-1,t+w);tipo=(tipo+1+Math.floor(R()*3))%4;let ult=null;
      for(let q=t;q<fim;q+=(tipo<2?1.75:tipo===2?r(.24,.42):r(.18,.3))){if(!livre(l,q,.6)){ult=null;continue}const P=perfil(l,q);if(!P.h){ult=null;continue}
        const F=quadro(l,q),h=P.h,fc=P.f>1?P.f-.45:.05;
        if(tipo<2){const s=r(.85,1.2);F.p('rolo',r(-.1,.1),h+.36*s+r(-.08,.06),fc+r(-.1,.12),1.02,s,s,ch(.3)?0x7a5a44:0x83868a,r(-.07,.07),r(0,6),r(-.05,.05));
          if(tipo===1&&ch(.8))F.p('rolo',r(-.2,.2),h+1.02+r(-.1,.1),fc+r(-.05,.2),1,.8,.8,0x83868a,r(-.08,.08),r(0,6),r(-.06,.06));
          if(ch(.4))F.v([0,h-.3,fc-.1],[r(-.1,.1),h+r(.9,1.4),fc+r(.05,.3)],.06,pk(FER))}
        else if(tipo===2){F.v([0,h-.15,fc],[r(-.16,.16),h+r(.45,.95),fc+r(.1,.5)],.035,pk(FER));if(ch(.12))F.b(0,h,fc,.35,.12,.3,CONC)}
        else F.p('cone',0,h-.02,fc+r(-.12,.12),r(.05,.1),r(.16,.34),.03,pk([0x7f9f94,0x93a7a5,0x6d8a5a]),r(0,3),r(-.3,.3),r(-.3,.3))}
      /* fios esticados em mourões tortos por cima de vergalhões e cacos */
      if(tipo>=2){let ant=null;for(let q=t;q<=fim;q+=r(2.2,3.4)){if(!livre(l,q,.4)){ant=null;continue}const P=perfil(l,q);if(!P.h){ant=null;continue}
          const F=quadro(l,q),fc=P.f>1?P.f-.5:.05,h=P.h,ty=h+r(1.15,1.5),tf=fc+r(.4,.75);F.v([0,h-.5,fc],[r(-.1,.1),ty,tf],.09,ch(.5)?pk(MAD):pk(FER));
          const pts=[.35,.68,1].map(k=>F.mundo(0,h-.5+(ty-h+.5)*k,fc+(tf-fc)*k));
          if(ant)pts.forEach((p,i)=>{const A=ant[i],m=A.clone().add(p).multiplyScalar(.5);m.y-=r(.04,.16);for(const [u,v] of [[A,m],[m,p]]){const d=v.clone().sub(u),n=d.length();soma('box',new M().compose(u,new Q().setFromUnitVectors(UP,d.normalize()),new V(.025,n,.025)),0x6f6a64);
              for(let z=.3;z<n;z+=.42)soma('cone',new M().compose(u.clone().addScaledVector(d,z),new Q().setFromEuler(new THREE.Euler(R()*6,0,R()*6)),new V(.022,.17,.022)),0x8a8d90)}});
          ant=pts}}
      t=fim+r(-.2,.5)}}

  /* ---------- 4) lado de dentro: escoras, passarelas e tralha ---------- */
  for(const l in SEG)for(let t=-SEG[l]+5;t<SEG[l]-5;t+=r(4.5,8)){if(!livre(l,t,1.5))continue;const P=perfil(l,t);if(!P.h)continue;const F=quadro(l,t),i=P.f>1?-1.25:-.25,g=F.chao(0,-3);
    if(ch(.62)){F.v([r(-.4,.4),g-.1,i-r(1.6,2.3)],[0,P.h-r(.4,.9),i],.15,pk(MAD));F.v([0,g+.1,i-1],[0,P.h*.45,i],.1,pk(MAD));if(ch(.5))sacos(F,0,i-2,2,1)}
    else if(P.f<1){/* passarela de tábuas sobre tambores */for(const s of [-1.5,1.5]){F.p('cil',s,F.chao(s,i-.8),i-.8,.3,.88,.3,pk(LATA));F.p('cil',s,F.chao(s,i-.8)+.88,i-.8,.3,.88,.3,pk(FER))}for(let k=0;k<3;k++)F.p('tab',r(-.1,.1),F.chao(0,i-.8)+1.78,i-.5-k*.3,4.1,.06,.27,pk(MAD),0,0,r(-.01,.01))}}

  /* ---------- 5) guaritas improvisadas ---------- */
  const luzes=[],gente=(F,a,y,f)=>{mudo=true;const c=pk([0x4b5340,0x5a4a3c,0x3b4450,0x6a4038]);F.b(a,y,f,.5,.85,.34,pk([0x33363c,0x47412f]));F.b(a,y+.8,f,.56,.62,.36,c);F.b(a,y+1.45,f,.25,.27,.25,pk([0xc79a78,0x9a6b4c,0xd9b08e]));F.b(a,y+1.62,f,.29,.14,.29,ESC);F.v([a+.22,y+1.05,f+.05],[a+.1,y+1.2,f+.95],.055,0x2b2622);mudo=false};
  const escada=(F,a,f,h)=>{const g=F.chao(a,f-1);for(const s of [-.24,.24])F.v([a+s,g,f-1],[a+s,h+.7,f],.07,pk(MAD));for(let y=.3;y<h;y+=.38){const k=y/(h+.7);F.v([a-.3,g+y,f-1+k],[a+.3,g+y+r(-.03,.03),f-1+k],.05,pk(MAD))}};
  const farol=(F,a,y,f,uv)=>{F.v([a,y-.6,f-.1],[a,y,f],.05,ACO);F.p('cil',a,y,f,.17,.24,.17,ESC,0,Math.PI/2+.35,0);const p=F.mundo(a,y,f+.35);luzes.push([p,uv?7:5,uv?0x8b5cff:0xffd08a])};
  /* cabine de sucata: parapeito remendado, cantos e telhado torto */
  const cabine=(F,y,w,d,o={})=>{for(let i=0;i<Math.round(d/.3);i++)F.p('tab',r(-.06,.06),y-.08,-d/2+.15+i*.3,w+r(0,.3),.08,.28,pk(MAD));
    const n=Math.round(w/.9);for(let i=0;i<n;i++){const a=-w/2+(i+.5)*w/n;(ch(.6)?F.p('ond',a,y-.15,d/2+.03*(i%2),w/n+.14,r(1.05,1.4),.05,ch(.5)?pk(FER):pk(CHAPA),0,0,r(-.06,.06)):F.p('tab',a,y-.1,d/2,w/n+.05,r(.95,1.25),.06,pk(MAD),0,0,r(-.05,.05)))}
    for(const s of [-1,1]){for(let i=0;i<2;i++)F.p(ch(.5)?'ond':'tab',s*w/2,y-.12,-d/4+i*d/2,.06,r(.95,1.5),d/2+.08,ch(.5)?pk(CHAPA):pk(MAD),0,r(-.05,.05),0);
      for(const q of [-1,1])F.v([s*w/2,y-.3,q*d/2],[s*w/2+r(-.06,.06),y+(q>0?2.45:2.1),q*d/2],.1,pk(MAD))}
    const T=o.lona?pk([0x4d6480,0x5f6b4a,0x8a5a3a]):0;
    if(T){F.b(0,y+2.28,0,w+.9,.05,d+1,T,r(-.05,.05),-.13,r(-.05,.05));F.b(0,y+1.75,d/2+.5,w+.7,.5,.03,T,0,.12,r(-.04,.04))}
    else{const m=3;for(let i=0;i<m;i++)F.p('ond',-w/2+(i+.5)*w/m+r(-.08,.08),y+2.25+i*.04,r(-.1,.2),w/m+.35,.05,d+r(.7,1.2),ch(.55)?pk(FER):pk(CHAPA),r(-.05,.05),-.13+r(-.03,.03),r(-.05,.05));
      pneus({...F,chao:()=>y+2.42},r(-w/4,w/4),0,1);F.b(r(-.8,.8),y+2.4,.6,.38,.2,.2,CONC,r(0,3))}
    sacos(F,0,d/2-.32,Math.max(3,Math.round(w/.75)),2,y);gente(F,r(-.5,.5),y,-.1);farol(F,-w/2+.2,y+1.7,d/2+.25,o.uv);
    if(o.fita!==0)for(let i=0;i<4;i++)F.b(-w/2+.4+i*(w-.8)/3,y+1.98,d/2+.06,.22,r(.25,.5),.02,pk(LATA),0,0,r(-.15,.15))};
  const TIPOS={
    /* andaime de cano com xis de vergalhão */
    andaime(F,h){const w=2.9,d=2.4;for(const s of [-1,1])for(const q of [-1,1]){const y=F.chao(s*w/2,q*d/2);F.v([s*w/2+r(-.08,.08),y-.2,q*d/2],[s*w/2,h,q*d/2],.11,pk([ACO,0x8d8f90,FER[1]]))}
      for(const q of [-1,1]){F.v([-w/2,.2,q*d/2],[w/2,h*.55,q*d/2],.06,pk(FER));F.v([w/2,h*.5,q*d/2],[-w/2,h-.2,q*d/2],.06,pk(FER))}for(const s of [-1,1])F.v([s*w/2,.3,-d/2],[s*w/2,h-.3,d/2],.06,pk(FER));
      if(ch(.7))F.p('ond',0,h*.25,d/2+.08,w,h*.6,.05,pk(FER),0,0,r(-.05,.05));cabine(F,h,w,d,{uv:1});escada(F,.6,-d/2-.1,h)},
    /* postes de luz serrados, amarrados com tábuas */
    postes(F,h){const w=3.2,d=2.6;for(const s of [-1,1])for(const q of [-1,1])F.p('cil',s*w/2,F.chao(s*w/2,q*d/2)-.3,q*d/2,.17,h+r(.4,1.6)+(q<0?1.6:0),.17,pk(MAD),0,r(-.03,.03),r(-.03,.03));
      for(const k of [.3,.62])for(const q of [-1,1])F.v([-w/2-.3,h*k,q*d/2+q*.18],[w/2+.3,h*k+r(-.3,.3),q*d/2+q*.18],.14,pk(MAD),'tab',.06);
      F.v([-w/2,.2,d/2+.25],[w/2,h*.6,d/2+.25],.14,pk(MAD),'tab',.06);palete(F,-.6,d/2+.3,h*.62);cabine(F,h,w,d,{lona:1});escada(F,-.7,-d/2-.1,h)},
    /* contêiner com barraco em cima */
    conteiner(F){const c=pk([0x3f5f6b,0x7a4536,0x7c6a3a]),g=F.chao(0,-.3);F.b(0,g-.2,-.4,6.1,2.8,2.44,c);for(let i=0;i<13;i++)F.b(-2.9+i*.483,g-.1,.85,.09,2.6,.06,c,0,0,0,.2);F.b(0,g+2.55,.86,6.1,.1,.08,ESC);
      F.b(1.6,g+.2,-1.65,1.1,1.9,.05,0x15171a);cabine({...F,p:(k,a,y,f,...z)=>F.p(k,a-1,y,f-.3,...z),b:(a,y,f,...z)=>F.b(a-1,y,f-.3,...z),v:(A,B,...z)=>F.v([A[0]-1,A[1],A[2]-.3],[B[0]-1,B[1],B[2]-.3],...z),mundo:(a,y,f)=>F.mundo(a-1,y,f-.3)},g+2.75,3.4,2.2,{});
      sacos(F,1.9,.5,3,2,g+2.6);F.p('rolo',2,g+3.35,.6,1,.9,.9,0x83868a,0,1,0);escada(F,2.5,-1.75,g+2.6)},
    /* van velha içada em cima de contêiner: a cabine é a guarita */
    van(F){const g=F.chao(0,-.3),c=pk([0xb9b6a8,0x6f8a86,0x9b5a3c]);F.b(0,g-.2,-.5,6.1,2.8,2.44,pk([0x5a6a58,0x6e4a3e]));for(let i=0;i<13;i++)F.b(-2.9+i*.483,g-.1,.75,.09,2.6,.06,0x4e564b);
      const y=g+2.75;for(const s of [-1.35,1.35])for(const q of [-.75,.75])F.p('pneu',s,y+.32,q-.5,.72,1,.72,PNEU,0,Math.PI/2,0);
      F.b(0,y+.35,-.5,4.5,.85,1.75,c,.05);F.b(-.2,y+1.2,-.5,3.9,.75,1.66,c,.05,0,0,.03);F.b(.05,y+1.25,-.5,4.02,.55,1.45,0x14181b,.05);for(const a of [-1.5,-.4,.7])F.b(a,y+1.27,-.5,.85,.5,1.72,0x20282d,.05);F.b(-.2,y+1.93,-.5,4.1,.08,1.75,pk(FER),.05);
      for(let i=0;i<4;i++)F.p(ch(.5)?'ond':'tab',-1.7+i*1.1,y+.25,.44+.03*i,1.15,r(.75,1.05),.05,ch(.6)?pk(FER):pk(MAD),.05,0,r(-.08,.08));
      sacos(F,-.2,-.2,4,1,y+2);gente(F,.6,y+2.02,-.7);farol(F,-1.9,y+2.4,.2,1);F.v([1.5,y+2,-1],[1.5,y+4.2,-1],.05,ACO);F.b(1.5,y+3.5,-1,.03,.6,.9,0x2f8f5f,0,0,.04);F.p('ond',0,y+3.5,-.9,3,.05,1.9,pk(FER),0,-.1,.05);for(const a of [-1.3,1.3])F.v([a,y+2,-1.3],[a,y+3.45,-1.3],.07,pk(MAD));escada(F,2.4,-1.85,g+2.6)}};
  /* [lado, posição, tipo, altura, recuo] */
  const GUARITAS=[['s',-11.2,'andaime',5,-2.2],['s',19.5,'van',0,-2.6],['s',-62,'postes',5.6,-2.2],['s',72,'conteiner',0,-2.6],['s',-103,'conteiner',0,-2.6],
    ['n',-86,'andaime',5.4,-2.2],['n',-32,'van',0,-2.6],['n',42,'postes',5.4,-2.2],['n',97,'conteiner',0,-2.6],
    ['l',-20,'postes',5.2,-2.2],['l',30,'andaime',5.6,-2.2],['o',5,'van',0,-2.6],['o',-36,'andaime',5.2,-2.2],['o',48,'postes',5.8,-2.2]];
  for(const [l,t,k,h,f] of GUARITAS)TIPOS[k](quadro(l,t,f,r(-.05,.05)),h);

  /* ---------- 6) torres dos cantos remendadas ---------- */
  for(const sx of [-1,1])for(const sz of [-1,1]){const F=quadro(sz>0?'s':'n',sx*143,-3),y=9.3;
    for(const g of [0,1,2,3]){const a=g*Math.PI/2,c=Math.cos(a),s=Math.sin(a),P=(u,w)=>[u*c+w*s,-u*s+w*c];
      for(let i=0;i<4;i++){const [x,z]=P(-1.5+i*1,1.98);F.p(ch(.65)?'ond':'tab',x,y-r(.1,.5),z,1.1,r(1,1.6),.05,ch(.6)?pk(FER):pk(CHAPA),a,0,r(-.08,.08))}
      const [x0,z0]=P(-1.45,1.5),[x1,z1]=P(1.45,1.5);F.v([x0,.3+g*.6,z0],[x1,3.6+g*.7,z1],.14,pk(MAD),'tab',.06);F.v([x1,4,z1],[x0,7.6,z0],.14,pk(MAD),'tab',.06);
      const [rx,rz]=P(0,1.75);F.p('rolo',rx,3,rz,1.55,.75,.75,0x83868a,a,r(0,6),0)}
    if(ch(.6))F.b(.3,y-2.6,2.05,1.7,2.4,.03,pk([0x4d6480,0x8a5a3a]),0,0,r(-.04,.04))}

  /* ---------- 7) portões reforçados e placas pintadas à mão ---------- */
  for(const [l,c,w] of [['s',0,12],['n',110,10],['l',-32,10],['o',18,8]]){const F=quadro(l,c);
    for(const s of [-1,1]){F.p('ond',s*w*.26,1.1,.35,w*.3,r(1.3,1.9),.05,pk(FER),l==='s'?s*.25:0,0,r(-.05,.05));F.p('tab',s*w*.25,.75,.45,w*.42,.22,.07,pk(MAD),0,0,s*r(.03,.12));F.p('tab',s*w*.25,2.55,.45,w*.4,.22,.07,pk(MAD),0,0,-s*r(.02,.1));
      pneus(F,s*(w/2+.45),.95,4);sacos(F,s*(w/2+1.9),1.5,3,3);
      F.v([s*(w/2+.4),4.2,0],[s*(w/2+.4),5.6,.1],.09,pk(FER))}
    for(let a=-w/2;a<w/2;a+=1.8)F.p('rolo',a+.9,5.1+r(-.08,.08),r(-.1,.1),1,.9,.9,0x83868a,0,r(0,6),r(-.04,.04));
    for(let a=-w/2+.4;a<w/2;a+=r(.5,.9))F.estaca([a,4.5,.25],[a+r(-.1,.1),5+r(0,.3),1+r(0,.25)],.09,pk(MAD))}
  const PL=[['PARE · SEIS','#e6dfca','#a3271f'],['MÃOS À VISTA','#30332f','#e8dfc6'],['NÃO ENCOSTE NO ARAME','#c39a35','#221d18'],['SOBREVIVENTES','#2c5c45','#ece6d4']];
  const cv=document.createElement('canvas');cv.width=512;cv.height=512;const g=cv.getContext('2d');PL.forEach(([t,b,c],i)=>{const y=i*128;g.fillStyle=b;g.fillRect(0,y,512,128);for(let k=0;k<3;k++){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,y+32+k*32,512,2)}
    let s=74;do{s-=2;g.font=`700 ${s}px "Marker Felt","Arial Black","Roboto Condensed",sans-serif`}while(g.measureText(t).width>470);g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.save();g.translate(256,y+64);g.rotate((R()-.5)*.05);g.fillText(t,0,0);g.restore();
    for(let k=0;k<5;k++){g.fillStyle=c;g.globalAlpha=.7;g.fillRect(60+R()*390,y+84,3,10+R()*28);g.globalAlpha=1}for(let k=0;k<90;k++){g.fillStyle=`rgba(${R()<.5?'70,45,25':'20,20,18'},${R()*.3})`;g.fillRect(R()*512,y+R()*128,2+R()*12,2+R()*6)}});
  const pt=new THREE.CanvasTexture(cv);pt.colorSpace=THREE.SRGBColorSpace;pt.anisotropy=8;const pm=new THREE.MeshStandardMaterial({map:pt,roughness:.95,side:THREE.DoubleSide});
  for(const [l,t,i,y,w] of [['s',-8.9,0,2.1,3],['s',9.6,1,2,2.9],['s',-44,2,1.7,3.4],['s',48,3,1.8,3.6],['n',103.2,0,2,2.6],['n',10,2,1.7,3.4],['l',-39.6,1,2,2.8],['l',10,2,1.8,3.4],['o',10.8,0,2,2.8],['o',36,3,1.8,3.4]]){const P=perfil(l,t),F=quadro(l,t),q=new THREE.PlaneGeometry(1,1);
    for(let k=0;k<4;k++)q.attributes.uv.setY(k,1-(i+1-q.attributes.uv.getY(k))/4);const m=new THREE.Mesh(q,pm);m.matrixAutoUpdate=false;const f=P.f+.42,z=r(-.07,.07);m.matrix.copy(new M().compose(new V(0,y,f),new Q().setFromEuler(new THREE.Euler(0,0,z)),new V(w,w/4,1)).premultiply(F.base));m.receiveShadow=true;novo.add(m);
    F.b(0,y-w/8-.05,f-.05,w+.1,w/4+.1,.05,pk(MAD),0,0,z);for(const s of [-1,1])F.v([s*w*.38,F.chao(s*w*.38,f)-.2,f-.12],[s*w*.38,y+w/8,f-.12],.09,pk(MAD))}

  /* ---------- texturas de sucata ---------- */
  const tex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  /* envelhece as peças originais do muro (guarda a cor antiga para o botão Original) */
  const velhas=[...SUJAS].map(([o,i])=>{const c=o.im.instanceColor.array,a=[c[i*3],c[i*3+1],c[i*3+2]],m=(a[0]+a[1]+a[2])/3,k=r(.42,.62),q=r(.1,.35),n=[.3,.17,.1];return [o,i,a,a.map((v,j)=>(v*.75+m*.25)*k*(1-q)+n[j]*q)]});
  const idade=on=>{for(const [o,i,a,b] of velhas){o.im.instanceColor.array.set(on?b:a,i*3);o.im.instanceColor.needsUpdate=true}};idade(true);
  const tOnd=tex(256,256,(x,w,h)=>{for(let i=0;i<w;i++){const v=205+Math.sin(i/w*Math.PI*2*11)*46;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(i,0,1,h)}
    for(let k=0;k<55;k++){const a=R()*w,b=R()*h*.6-20,q=x.createLinearGradient(0,b,0,b+30+R()*110);q.addColorStop(0,`rgba(125,72,42,${.1+R()*.28})`);q.addColorStop(1,'rgba(120,60,30,0)');x.fillStyle=q;x.fillRect(a,b,1+R()*5,140)}
    for(let k=0;k<26;k++){x.fillStyle=`rgba(92,50,30,${.12+R()*.25})`;x.beginPath();x.ellipse(R()*w,R()<.5?R()*28:h-R()*34,5+R()*22,4+R()*12,0,0,7);x.fill()}for(let k=0;k<12;k++){x.fillStyle='#2a2320';x.beginPath();x.arc(12+R()*232,k%2?10:246,2.4,0,7);x.fill()}});
  const tTab=tex(256,64,(x,w,h)=>{x.fillStyle='#e2dccf';x.fillRect(0,0,w,h);for(let k=0;k<60;k++){x.fillStyle=`rgba(${R()<.6?'60,42,26':'255,245,225'},${.08+R()*.22})`;x.fillRect(R()*w-40,R()*h,60+R()*200,1+R()*2)}for(let k=0;k<4;k++){x.fillStyle='rgba(50,32,18,.6)';x.beginPath();x.ellipse(R()*w,R()*h,7,3.5,0,0,7);x.fill()}x.fillStyle='#2a2522';for(const a of [8,247])for(const b of [14,50])x.fillRect(a,b,3,3)});

  /* ---------- geometrias (com a mesma cor de vértice das peças do mapa) ---------- */
  const branca=(q,lo=.8)=>{const n=q.attributes.position,c=new Float32Array(n.count*3);q.computeBoundingBox();const a=q.boundingBox.min.y,b=q.boundingBox.max.y;for(let i=0;i<n.count;i++)c.fill(lo+(1-lo)*(n.getY(i)-a)/(b-a||1),i*3,i*3+3);q.setAttribute('color',new THREE.BufferAttribute(c,3));return q};
  const cubo=()=>branca(new THREE.BoxGeometry(1,1,1).translate(0,.5,0));
  /* rolo de arame farpado: hélice de 2 m com farpas */
  const rolo=(()=>{const p=[],voltas=5,seg=voltas*9,ra=.42,at=i=>{const k=i/seg,a=k*voltas*Math.PI*2,q=ra*(1+.08*Math.sin(i*2.3));return new V(k*2-1,Math.sin(a)*q,Math.cos(a)*q)};const T=.017,tri=(a,b,c)=>p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    for(let i=0;i<seg;i++){const A=at(i),B=at(i+1),d=B.clone().sub(A).normalize(),n=new V(1,0,0).cross(d).normalize(),m=d.clone().cross(n),an=[0,2.09,4.19].map(w=>n.clone().multiplyScalar(Math.cos(w)*T).addScaledVector(m,Math.sin(w)*T));
      for(let j=0;j<3;j++){const u=an[j],v=an[(j+1)%3],a=A.clone().add(u),b=A.clone().add(v),c=B.clone().add(v),e=B.clone().add(u);tri(a,b,c);tri(a,c,e)}
      if(i%2){const s=.085;tri(A.clone().addScaledVector(n,s),A.clone().addScaledVector(d,T),A.clone().addScaledVector(n,-s));tri(A.clone().addScaledVector(m,s),A.clone().addScaledVector(d,-T),A.clone().addScaledVector(m,-s))}}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.computeVertexNormals();return branca(q,1)})();
  const roloL=(()=>{const p=[],n=30,at=i=>{const a=i/n*5*Math.PI*2;return new V(i/n*2-1,Math.sin(a)*.42,Math.cos(a)*.42)};for(let i=0;i<n;i++){const A=at(i),B=at(i+1),w=.028;p.push(A.x-w,A.y,A.z,A.x+w,A.y,A.z,B.x+w,B.y,B.z,A.x-w,A.y,A.z,B.x+w,B.y,B.z,B.x-w,B.y,B.z)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.computeVertexNormals();return branca(q,1)})();
  const base={vertexColors:true,roughness:.93,metalness:.02},G={box:[cubo(),mat],ond:[cubo(),new THREE.MeshStandardMaterial({...base,map:tOnd,roughness:.75,metalness:.15})],tab:[cubo(),new THREE.MeshStandardMaterial({...base,map:tTab})],
    cone:[branca(new THREE.ConeGeometry(1,1,5).translate(0,.5,0)),mat],cil:[branca(new THREE.CylinderGeometry(1,1,1,10).translate(0,.5,0)),mat,branca(new THREE.CylinderGeometry(1,1,1,6).translate(0,.5,0))],pneu:[branca(new THREE.TorusGeometry(.33,.14,6,12).rotateX(Math.PI/2)),mat,branca(new THREE.TorusGeometry(.33,.14,3,7).rotateX(Math.PI/2))],rolo:[rolo,new THREE.MeshStandardMaterial({...base,side:THREE.DoubleSide,roughness:.5,metalness:.35}),roloL]};
  let pecas=0;for(const k in L){Lotes.cria(G[k],L[k],novo,{sombra:k!=='rolo',nome:'muro-'+k});pecas+=L[k].length}
  const noite=new THREE.Group();novo.add(noite);for(const [p,s,c] of luzes){const q=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));q.position.copy(p);q.scale.set(s,s,1);noite.add(q)}
  const {rolo:_r,...kit}=G;
  return {luzes,kit,idade,noite,pecas,guaritas:GUARITAS.length,listas:Object.fromEntries(Object.entries(L).map(([k,a])=>[k,a.length]))};
};
