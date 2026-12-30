/* GERADO por tools/cidade/base3d/montar.py: não edite aqui. Base dos Sobreviventes em detalhe no mapa da cidade. */
window.CidadeBase={iniciar(C){'use strict';const THREE=C.THREE,PASTA='base3d/',VER='?v=1';
/* ============================================================
   LOTES: divide cada lista de peças em blocos vizinhos.
   - bloco fora da câmera não é desenhado;
   - bloco distante usa a versão simples da peça (3º item do par geometria/material);
   - em cada bloco as peças ficam da maior para a menor, e as que ficariam
     menores que um limite na tela são cortadas (count do InstancedMesh).
   ============================================================ */
const Lotes=(()=>{
  const todos=[],E=new Float32Array(3);let limite=1.6,longe=26,sombraMin=0;
  const cor=new THREE.Color(),v=new THREE.Vector3(),esf=new THREE.Sphere(),pv=new THREE.Matrix4(),fr=new THREE.Frustum();
  /* lista: [matriz, r, g, b]; irr = variação do corte (plantas somem aos poucos) */
  function cria([geo,mat,simples],lista,pai,o={}){const tri=g=>(g.index?g.index.count:g.attributes.position.count)/3,MAXN=Math.max(40,Math.min(420,Math.round(9000/tri(geo))));
    if(!geo.boundingBox)geo.computeBoundingBox();if(!geo.boundingSphere)geo.computeBoundingSphere();
    const s=geo.boundingBox.getSize(new THREE.Vector3()),raio=geo.boundingSphere,irr=o.irr||0;
    const it=lista.map((q,i)=>{const e=q[0].elements;E[0]=s.x*Math.hypot(e[0],e[1],e[2]);E[1]=s.y*Math.hypot(e[4],e[5],e[6]);E[2]=s.z*Math.hypot(e[8],e[9],e[10]);const a=[E[0],E[1],E[2]].sort((x,y)=>y-x);
      return {q,x:e[12],z:e[14],y:e[13],m:Math.sqrt(a[0]*Math.max(a[1],.01))*(irr?1-irr+2*irr*((i*.618034)%1):1)}});
    const divide=a=>{if(a.length<=MAXN)return [a];let r=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const k of a){r=[Math.min(r[0],k.x),Math.max(r[1],k.x),Math.min(r[2],k.z),Math.max(r[3],k.z),Math.min(r[4],k.y),Math.max(r[5],k.y)]}
      const d=[r[1]-r[0],r[3]-r[2],(r[5]-r[4])*.8],e=d[0]>=d[1]&&d[0]>=d[2]?'x':d[1]>=d[2]?'z':'y';if(Math.max(...d)<16)return [a];a.sort((p,q)=>p[e]-q[e]);const h=a.length>>1;return [...divide(a.slice(0,h)),...divide(a.slice(h))]};
    for(const a of divide(it)){a.sort((p,q)=>q.m-p.m);const n=a.length,im=new THREE.InstancedMesh(geo,mat,n),m=new Float32Array(n),caixa=new THREE.Box3();
      a.forEach((k,i)=>{im.setMatrixAt(i,k.q[0]);cor.setRGB(k.q[1],k.q[2],k.q[3]);im.setColorAt(i,cor);m[i]=k.m;esf.copy(raio).applyMatrix4(k.q[0]);v.setScalar(esf.radius);caixa.expandByPoint(esf.center.clone().add(v));caixa.expandByPoint(esf.center.clone().sub(v))});
      im.boundingBox=caixa;im.boundingSphere=caixa.getBoundingSphere(new THREE.Sphere());im.matrixAutoUpdate=false;im.userData.lote=n;im.castShadow=o.sombra!==false;im.receiveShadow=o.recebe!==false;im.renderOrder=o.ordem||0;im.name=o.nome||'';pai.add(im);let lg=null;if(simples){lg=new THREE.InstancedMesh(simples,mat,1);lg.instanceMatrix=im.instanceMatrix;lg.instanceColor=im.instanceColor;lg.boundingSphere=im.boundingSphere;lg.boundingBox=caixa;lg.matrixAutoUpdate=false;lg.castShadow=false;lg.receiveShadow=im.receiveShadow;lg.renderOrder=im.renderOrder;lg.name=im.name;lg.visible=false;pai.add(lg)}todos.push({im,lg,m,n,caixa})}
  }
  const quantos=(m,l)=>{let a=0,b=m.length;while(a<b){const c=(a+b)>>1;if(m[c]>=l)a=c+1;else b=c}return a};
  return {cria,todos,set longe(x){longe=x},get limite(){return limite},set limite(x){limite=x},set sombraMin(x){sombraMin=x},
    /* antes de desenhar: px = tamanho em pixels de 1 m a 1 m de distância */
    ajusta(cam,altura,org){const px=altura/(2*Math.tan(cam.fov*Math.PI/360));pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);pv.multiply(org.matrixWorld);fr.setFromProjectionMatrix(pv);v.copy(cam.position).sub(org.position);
      for(const L of todos){if(!fr.intersectsBox(L.caixa)){L.im.visible=false;if(L.lg)L.lg.visible=false;continue}const d=Math.max(1,L.caixa.distanceToPoint(v)),n=quantos(L.m,limite*d/px),s=L.lg&&L.m[0]*px/d<longe;L.im.count=n;L.im.visible=n>0&&!s;if(L.lg){L.lg.count=n;L.lg.visible=n>0&&s}}},
    /* no quadro que refaz as sombras, entra tudo (as sombras ficam guardadas) */
    sombra(){for(const L of todos){L.im.count=quantos(L.m,sombraMin);L.im.visible=L.im.count>0;if(L.lg)L.lg.visible=false}}};
})();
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
/* ============================================================
   LUZES da Base: comum (quente/fria), UV e fogo
   Cada lâmpada entra num mapa de luz visto de cima, em 3 camadas (chão, pontes, telhados).
   Todos os materiais leem esse mapa: dezenas de luzes pelo custo de uma leitura de textura.
   ============================================================ */
const montarLuzes=function({THREE,scene,novo,lista,predios,W2,D2,origem}){
  const COR={q:[1,.63,.3],f:[.78,.9,1],uv:[.36,.12,1],v:[.35,1,.5],r:[1,.16,.12]},NX=1000,NZ=590,dados=new Uint8Array(NX*NZ*3*4);
  const c=document.createElement('canvas');c.width=NX;c.height=NZ;const x=c.getContext('2d',{willReadFrequently:true}),t=document.createElement('canvas');t.width=NX;t.height=NZ;const y=t.getContext('2d');
  const E=NX/(2*W2),PX=p=>(p.x+W2)*E,PZ=p=>(p.z+D2)*NZ/(2*D2),camada=p=>p.y<10?0:p.y<26?1:2;
  const pinta=(ctx,l,cor)=>{const a=PX(l.p),b=PZ(l.p),r=l.r*E,g=ctx.createRadialGradient(a,b,0,a,b,r),k=l.i;for(const [s,v] of [[0,1],[.12,.86],[.3,.5],[.55,.19],[.8,.05],[1,0]])g.addColorStop(s,`rgb(${cor.map(q=>Math.round(Math.min(1,q*k*v)*255)).join()})`);
    if(l.i<=0)return;const X=Math.max(0,Math.floor(a-r)),Y=Math.max(0,Math.floor(b-r)),w=Math.min(NX-X,Math.ceil(r*2)+2),h=Math.min(NZ-Y,Math.ceil(r*2)+2);if(w<=0||h<=0)return;y.save();y.beginPath();y.rect(X,Y,w,h);y.clip();y.fillStyle=g;y.fillRect(X,Y,w,h);
    /* sombra dos três prédios no chão */
    if(l.p.y<10)for(const q of predios){const x0=(q.u-33+W2)*E,x1=(q.u+33+W2)*E,z0=(q.v-7.5+D2)*E,z1=(q.v+7.5+D2)*E;if((a>x0&&a<x1&&b>z0&&b<z1)||a+r<x0||a-r>x1||b+r<z0||b-r>z1)continue;y.fillStyle='#000';const C=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];for(let i=0;i<4;i++){const A=C[i],B=C[(i+1)%4],F=v=>[v[0]+(v[0]-a)*40,v[1]+(v[1]-b)*40];y.beginPath();y.moveTo(...A);y.lineTo(...B);y.lineTo(...F(B));y.lineTo(...F(A));y.fill()}}
    y.restore();ctx.globalCompositeOperation='lighter';ctx.drawImage(t,X,Y,w,h,X,Y,w,h)};
  for(let L=0;L<3;L++)for(const fogo of [0,1]){x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,NX,NZ);for(const l of lista)if(camada(l.p)===L&&(l.t==='fogo')===!!fogo)pinta(x,l,fogo?[1,1,1]:COR[l.t]);
    const d=x.getImageData(0,0,NX,NZ).data,o=L*NX*NZ*4;for(let i=0;i<NX*NZ;i++){if(fogo)dados[o+i*4+3]=d[i*4];else{dados[o+i*4]=d[i*4];dados[o+i*4+1]=d[i*4+1];dados[o+i*4+2]=d[i*4+2]}}}
  const tex=new THREE.DataTexture(dados,NX,NZ*3,THREE.RGBAFormat);tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
  const U={uLuzT:{value:tex},uLuz:{value:0},uFogo:{value:1},uArea:{value:new THREE.Vector2(W2,D2)},uOrig:{value:origem}};
  const FR=`#include <emissivemap_fragment>
  if(uLuz>0.){vec3 nW=normalize((vec4(normal,0.)*viewMatrix).xyz);vec2 q=(vLW.xz+nW.xz*1.7+uArea)/(2.*uArea);float h=vLW.y,cam=h<12.?0.:h<26.?1.:2.,mx=smoothstep(4.5,12.,h);
    float w=cam<.5?1.-mx:cam<1.5?1.-smoothstep(23.,26.,h):smoothstep(26.,28.,h)*(1.-smoothstep(33.,41.,h));
    if(w>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 L=texture2D(uLuzT,vec2(q.x,(clamp(q.y,.002,.998)+cam)/3.));if(cam<.5&&mx>0.){L=L*w+texture2D(uLuzT,vec2(q.x,(clamp(q.y,.002,.998)+1.)/3.))*mx;w=1.;}vec3 luz=(L.rgb*L.rgb*.55+L.rgb*.6)*2.6+vec3(1.,.42,.13)*L.a*uFogo*1.9;luz=luz/(1.+max(luz.r,max(luz.g,luz.b))*.3);w*=uLuz;
      totalEmissiveRadiance+=diffuseColor.rgb*luz*w*(.62+.38*max(nW.y,0.));
      /* tinta clara e tecido fluorescem na luz UV */float uv=clamp((L.b-max(L.r,L.g)*1.15)*1.7,0.,1.),cl=smoothstep(.34,.8,min(diffuseColor.r+.12,min(diffuseColor.g,diffuseColor.b)+.08));totalEmissiveRadiance+=vec3(.2,.3,1.)*cl*uv*w*.5;}}`;
  /* corte do andar aberto: some o que está acima dele e o miolo antigo (só compila quando se entra num andar) */
  Object.assign(U,{uCx:{value:new THREE.Vector4()},uCy:{value:new THREE.Vector2()}});
  const CORTE_V='#ifdef ANDAR\nuniform vec4 uCx;uniform vec2 uCy;\n#endif\n',CORTE_F='#ifdef ANDAR\n{vec2 a=abs(vLW.xz-uCx.xy);if(a.x<uCx.z&&a.y<uCx.w&&vLW.y>uCy.y)discard;if(a.x<32.76&&a.y<7.24&&vLW.y>uCy.x)discard;}\n#endif\n';
  const feito=new Set();
  function ilumina(m){if(!m||!m.isMeshStandardMaterial||feito.has(m))return;feito.add(m);const ant=m.__obc||(()=>{}),kant=m.customProgramCacheKey,ch=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?kant.call(m):m.__obc?String(ant):'';
    m.onBeforeCompile=function(s,r){ant.call(this,s,r);Object.assign(s.uniforms,U);s.vertexShader='uniform vec3 uOrig;varying vec3 vLW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 lw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlw=instanceMatrix*lw;\n#endif\nvLW=(modelMatrix*lw).xyz-uOrig;}');
      s.fragmentShader='uniform sampler2D uLuzT;uniform float uLuz,uFogo;uniform vec2 uArea;varying vec3 vLW;\n'+CORTE_V+s.fragmentShader.replace('#include <clipping_planes_fragment>',CORTE_F+'#include <clipping_planes_fragment>').replace('#include <emissivemap_fragment>',FR)};
    m.customProgramCacheKey=()=>ch+'|luz2|fx7';m.needsUpdate=true}
  scene.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(ilumina)});

  /* halos: um só desenho para todas as lâmpadas */
  const noite=new THREE.Group();novo.add(noite);
  const n=lista.length,P=new Float32Array(n*3),K=new Float32Array(n*3),S=new Float32Array(n*2);const HC={q:[1,.62,.26],f:[.75,.88,1],uv:[.42,.16,1],fogo:[1,.42,.1],v:[.3,1,.5],r:[1,.15,.1]};
  lista.forEach((l,i)=>{P.set([l.p.x,l.p.y,l.p.z],i*3);K.set(HC[l.t].map(v=>v*(l.hb??1)),i*3);S.set([l.h??1.6,l.t==='fogo'?1:0],i*2)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('cor',new THREE.BufferAttribute(K,3));g.setAttribute('tam',new THREE.BufferAttribute(S,2));
  const hm=new THREE.ShaderMaterial({uniforms:{esc:{value:600},teto:{value:420},uLuz:U.uLuz,t:{value:0},corte:{value:1e6},cx:U.uCx},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec3 cor;attribute vec2 tam;uniform float esc,t,teto,corte;uniform vec4 cx;varying vec3 vC;void main(){vC=cor;vec4 m=modelViewMatrix*vec4(position,1.);float f=1.+tam.y*(.13*sin(t*11.+position.x)+.09*sin(t*23.+position.z*3.));gl_PointSize=min(teto,tam.x*f*esc/max(1.,-m.z));m.z+=.35;if(position.y>corte&&abs(position.x-cx.x)<cx.z&&abs(position.z-cx.y)<cx.w)gl_PointSize=0.;gl_Position=projectionMatrix*m;if(gl_PointSize==0.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader:'uniform float uLuz;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,3.)*.62+pow(max(0.,1.-d*4.2),2.)*1.5;gl_FragColor=vec4((vC+vec3(pow(max(0.,1.-d*5.),2.)))*a*uLuz,1.);}'});
  const hp=new THREE.Points(g,hm);hp.frustumCulled=false;hp.renderOrder=8;noite.add(hp);

  return {U,hm,CORTE_V,CORTE_F,cortar(v){for(const m of feito){m.defines=m.defines||{};if(v)m.defines.ANDAR=1;else delete m.defines.ANDAR;m.needsUpdate=true}},noite,intensidade(v){U.uLuz.value=v;noite.visible=v>0},anima(t,h,parado){hm.uniforms.t.value=parado?0:t;hm.uniforms.esc.value=h;U.uFogo.value=parado?1:1+.1*Math.sin(t*9.3)+.08*Math.sin(t*17.1+1)+.05*Math.sin(t*31)}}
};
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
/* ============================================================
   PÁTIO da Base dos Sobreviventes: ruas, praça, feira, acampamentos, garagem,
   oficina, moradias, escola, banho e pátio norte. Sem pessoas.
   ============================================================ */
const montarPatio=function(X){
  const {quadro,R,r,pk,ch,vaso,varal,saco,sag,escada,hAt,novo,fumaca,solda,LUZ,PAL,G,chamas}=X,{FER,CHAPA,MAD,MADN,TINTA,PANO,SACO,LONA,ACO,ESC,CONC,TIJ}=PAL;
  const V=THREE.Vector3,M=THREE.Matrix4,g=hAt,cor=new THREE.Color(),VERN=[0x8f3a30,0x5d7484,0xcfcabb,0x6d7a5c,0xb59550,0x3b4149,0x8a8f90,0x54707a,0xa56a44],MIL=0x5e6647;

  /* ---------- geometrias próprias ---------- */
  const pinta=(q,lo=.72)=>{const n=q.attributes.position,c=new Float32Array(n.count*3);q.computeBoundingBox();const a=q.boundingBox.min.y,b=q.boundingBox.max.y;for(let i=0;i<n.count;i++)c.fill(lo+(1-lo)*(n.getY(i)-a)/(b-a||1),i*3,i*3+3);q.setAttribute('color',new THREE.BufferAttribute(c,3));return q};
  const solido=(v,f)=>{const p=[];for(const q of f)for(let i=1;i<q.length-1;i++)for(const k of [q[0],q[i],q[i+1]])p.push(...v[k]);const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const u=[];for(let i=0;i<p.length;i+=3)u.push(p[i]+.5+p[i+2]*.3,p[i+1]);b.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));b.computeVertexNormals();return pinta(b)};
  G.cab=[solido([[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.42,1,-.3],[.42,1,-.3],[.42,1,.24],[-.42,1,.24]],[[3,2,6,7],[1,0,4,5],[0,3,7,4],[2,1,5,6],[7,6,5,4],[0,1,2,3]]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.25,side:THREE.DoubleSide})];
  const pano=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#e6e3da';x.fillRect(0,0,256,256);for(let i=0;i<256;i+=4){x.fillStyle=`rgba(0,0,0,${R()*.07})`;x.fillRect(i,0,2,256);x.fillRect(0,i,256,1)}for(let k=0;k<26;k++){const a=R()*256,b=R()*256,s=12+R()*50,h=x.createRadialGradient(a,b,1,a,b,s);h.addColorStop(0,`rgba(74,60,40,${.08+R()*.2})`);h.addColorStop(1,'rgba(74,60,40,0)');x.fillStyle=h;x.fillRect(a-s,b-s,s*2,s*2)}x.strokeStyle='rgba(40,34,26,.4)';x.setLineDash([5,4]);for(const q of [64,192]){x.beginPath();x.moveTo(q,0);x.lineTo(q,256);x.stroke()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.95,side:THREE.DoubleSide})})();
  G.tenda=[solido([[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[0,1,-.5],[0,1,.5]],[[0,3,5,4],[2,1,4,5],[1,0,4],[3,2,5]]),pano];
  G.domo=[pinta(new THREE.SphereGeometry(1,12,6,0,6.2832,0,Math.PI/2)),pano];G.pano=[G.box[0],pano];
  G.lq=[G.box[0],new THREE.MeshStandardMaterial({color:0xfff0d2,emissive:0xffa64a,emissiveIntensity:0,roughness:.4})];G.lf=[G.box[0],new THREE.MeshStandardMaterial({color:0xf2f7ff,emissive:0xcfe4ff,emissiveIntensity:0,roughness:.4})];G.luv=[G.box[0],new THREE.MeshStandardMaterial({color:0xcbbdf0,emissive:0x7436ff,emissiveIntensity:0,roughness:.3})];G.brasa=[G.box[0],new THREE.MeshStandardMaterial({color:0x2a1a12,emissive:0xff4a10,emissiveIntensity:1.4,roughness:1})];
  G.aro=[pinta(new THREE.TorusGeometry(.32,.028,5,16).rotateX(Math.PI/2),.9),G.box[1]];

  /* ---------- apoio ---------- */
  /* quadro apoiado no terreno (acompanha a inclinação) */
  const lugar=(x,z,a=0,dy=0,reto=false)=>{const n=reto?new V(0,1,0):new V(g(x-1.5,z)-g(x+1.5,z),3,g(x,z-1.5)-g(x,z+1.5)).normalize(),xa=new V(Math.cos(a),0,-Math.sin(a));xa.addScaledVector(n,-xa.dot(n)).normalize();const za=xa.clone().cross(n);return quadro(new M().makeBasis(xa,n,za).setPosition(x,g(x,z)+dy,z))};
  const F0=quadro(new M());
  const luz=(F,a,y,f,t='q',raio=9,i=.75,h=1.5,hb=1)=>LUZ.push({p:F.w(a,y,f),t,r:raio,i,h,hb});
  const chao=(x0,x1,z0,z1,c,q=2.5,k='terra')=>{const nx=Math.max(1,Math.round((x1-x0)/q)),nz=Math.max(1,Math.round((z1-z0)/q)),w=(x1-x0)/nx,d=(z1-z0)/nz;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*w,z=z0+(j+.5)*d;F0.p(k,x,g(x,z)-.1,z,w*1.03,.16,d*1.03,c,0,-Math.atan2(g(x,z+1)-g(x,z-1),2),Math.atan2(g(x+1,z)-g(x-1,z),2),.07)}};
  /* rua de terra com sulcos de pneu, poças e pedras na beirada */
  function rua(x0,z0,x1,z1,w){const L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L,a=-Math.atan2(uz,ux),n=Math.round(L/2.5);for(let i=0;i<n;i++){const t=(i+.5)*L/n,x=x0+ux*t,z=z0+uz*t,F=lugar(x,z,a);F.p('terra',0,-.1,0,L/n*1.04,.16,w,0x86715a,0,0,0,.05);for(const s of [-.95,.95])F.p('terra',0,.045,s+r(-.08,.08),L/n*1.03,.03,.5,0x5f4e3c,0,0,0,.08);if(ch(.1))F.b(r(-1,1),.055,r(-w/3,w/3),r(1,2.2),.012,r(.6,1.3),0x3a4044,r(0,3));
      for(const s of [-1,1])for(let k=0;k<2;k++)if(ch(.6))F.p('ico',r(-1.2,1.2),.05,s*(w/2+r(-.1,.15)),r(.1,.24),r(.08,.16),r(.1,.24),pk([0x9a958a,0x857f74,0xaaa59a]),r(0,3));if(ch(.3))F.p('tufo',r(-1,1),.02,(ch(.5)?1:-1)*(w/2+.3),.9,.8,.9,0xb8c49a)}}
  const tambor=(F,a,y,f,c=pk([0x3a6090,0x4f6b52,0x8f3a30,0x37506e,0x8a6a3a]))=>{F.p('cil',a,y,f,.3,.9,.3,c);for(const q of [.28,.6])F.p('cil',a,y+q,f,.315,.035,.315,c,0,0,0,.05,.75)};
  const caixa=(F,a,y,f,s,c=pk([...MADN,...MAD]),ry=r(-.2,.2))=>{F.p('tab',a,y,f,s,s*.8,s,c,ry);F.b(a,y+s*.8,f,s*1.04,.04,s*1.04,pk(MAD),ry)};
  const pilha=(F,a,f,n,e=1.6)=>{for(let i=0;i<n;i++)caixa(F,a+r(-e,e),i>n*.65&&ch(.7)?.72:0,f+r(-e*.6,e*.6),r(.6,.95))};
  const cadeira=(F,a,y,f,q)=>{const c=pk(PANO),s=Math.sin(q),k=Math.cos(q);F.p('pano',a,y+.38,f,.46,.05,.46,c,q);F.p('pano',a-s*.22,y+.4,f-k*.22,.46,.5,.04,c,q,-.15);for(const u of [-.18,.18])for(const w of [-.18,.18])F.v([a+k*u+s*w,y,f-s*u+k*w],[a+k*u+s*w,y+.4,f-s*u+k*w],.03,ACO)};
  const mesa=(F,a,f,w,d,c=pk(MADN),h=.76)=>{F.p('tab',a,h-.06,f,w,.06,d,c);for(const s of [-1,1])for(const q of [-1,1])F.b(a+s*(w/2-.08),0,f+q*(d/2-.08),.07,h-.06,.07,pk(MAD))};
  const banco=(F,a,f,w,ry=0)=>{F.p('tab',a,.42,f,w,.06,.32,pk(MADN),ry);const k=Math.cos(ry),s=Math.sin(ry);for(const q of [-.4,.4])F.b(a+k*q*w,0,f-s*q*w,.1,.42,.28,pk(MAD),ry)};
  const galao=(F,a,y,f)=>{F.b(a,y,f,.36,.42,.18,pk([0xa3312a,0x4f6b52,0x3a6090]),r(-.4,.4));F.b(a,y+.42,f,.2,.05,.06,ESC)};
  const bicicleta=(F,a,f,q=0)=>{const k=Math.cos(q),s=Math.sin(q),c=pk(VERN),P=(u,y,w=0)=>[a+k*u+s*w,y,f-s*u+k*w];for(const u of [-.52,.52])F.p('aro',P(u,.33)[0],.33,P(u,.33)[2],1,1,1,0x26272a,q,Math.PI/2,0);F.v(P(-.52,.33),P(-.2,.8),.03,c);F.v(P(-.2,.8),P(.42,.78),.03,c);F.v(P(-.1,.33),P(.42,.75),.03,c);F.v(P(-.1,.33),P(-.2,.88),.03,c);F.v(P(.42,.95),P(.52,.33),.03,c);F.v(P(.4,.98,-.26),P(.4,.98,.26),.03,ESC);F.b(...P(-.2,.88),.24,.06,.12,ESC,q)};
  const fogueira=(F,a,f,s=1,pan=false)=>{for(let i=0;i<11;i++){const t=i/11*6.283;F.p('ico',a+Math.cos(t)*.62*s,.06,f+Math.sin(t)*.62*s,.17*s,.14*s,.15*s,pk([0x7d786e,0x928c80,0x6a655c]),r(0,3))}for(let i=0;i<5;i++){const t=i*1.256;F.v([a+Math.cos(t)*.5*s,.05,f+Math.sin(t)*.5*s],[a-Math.cos(t)*.08,.42*s,f-Math.sin(t)*.08],.1*s,0x3a2a20)}F.p('brasa',a,.03,f,.6*s,.08,.6*s,0xffffff,.6);chamas.push([F.w(a,.35*s,f),s]);luz(F,a,.8*s,f,'fogo',11+4*s,.95,3.4*s,.8);if(ch(.55))fumaca.push(F.w(a,1.5*s,f));if(pan){for(const q of [0,2.1,4.2])F.v([a+Math.cos(q)*.75,0,f+Math.sin(q)*.75],[a,1.75,f],.045,pk(MAD));F.v([a,1.7,f],[a,.95,f],.02,ESC);F.p('cil',a,.68,f,.24,.27,.24,ESC)}};
  const tronco=(F,a,f,q,l=1.9)=>{const k=Math.cos(q),s=Math.sin(q);F.v([a-k*l/2,.22,f+s*l/2],[a+k*l/2,.22,f-s*l/2],.38,pk(MAD),'cil2',.38)};G.cil2=[pinta(new THREE.CylinderGeometry(.5,.5,1,8).translate(0,.5,0),.9),G.box[1]];
  const lampiao=(F,a,y,f,t='q')=>{F.b(a,y,f,.15,.05,.15,ESC);F.p('lq',a,y+.05,f,.11,.15,.11,0xffffff);F.b(a,y+.2,f,.15,.04,.15,ESC);luz(F,a,y+.15,f,t,5,.55,1.1)};

  /* postes de luz: madeira com prato de lata, poste de rua velho e refletor */
  const cones=[];
  function poste(x,z,a=0,tipo=0,t='q'){const F=lugar(x,z,a,0,true),h=5.2;
    if(tipo===0){F.v([0,-.3,0],[r(-.06,.06),h+.7,0],.2,pk(MAD));F.v([0,h-.7,0],[1,h+.05,0],.07,pk(MADN));F.v([0,h+.1,0],[1.35,h+.1,0],.09,pk(MADN));F.p('cone',1.25,h-.28,0,.44,.32,.44,ch(.5)?0x4f6b52:0x7d8186);F.p('lq',1.25,h-.34,0,.2,.09,.2,0xffffff);F.b(0,1.6,.13,.3,.42,.14,0x8d9094);F.v([0,2,.12],[0,h,.12],.03,ESC);luz(F,1.25,h-.5,0,t,14,.95,2.4);cones.push([F.w(1.25,h-.35,0),t,h-.4,3]);}
    else if(tipo===1){F.p('cil',0,-.2,0,.09,h+1.1,.09,0x75797a);F.p('cil',0,-.1,0,.17,.7,.17,0x5b5f60);F.v([0,h+.8,0],[1.5,h+1,0],.07,0x75797a);F.b(1.6,h+.88,0,.75,.14,.3,0x8d9294);F.p('lf',1.6,h+.84,0,.6,.05,.22,0xffffff);if(ch(.6))F.p('ond',0,2.2,.13,.7,.5,.03,pk(FER));luz(F,1.6,h+.6,0,'f',16,.85,2.4);cones.push([F.w(1.6,h+.8,0),'f',h+.6,3.8])}
    else{for(const q of [0,2.09,4.19])F.v([Math.cos(q)*.7,0,Math.sin(q)*.7],[0,1.6,0],.05,ACO);F.v([0,.8,0],[0,3.4,0],.06,ACO);for(const s of [-.32,.32]){F.b(s,3.3,.05,.48,.34,.14,0xb59550,0,.45,0);F.p('lf',s,3.33,.14,.4,.27,.03,0xffffff,0,.45,0)}luz(F,0,3.3,2.2,'f',12,.95,2.2)}}
  /* luminária UV: calha com dois tubos roxos */
  const calha=(F,a,y,f,w,ry=0,raio=9,i=.9)=>{const k=Math.cos(ry),s=Math.sin(ry);F.b(a,y+.1,f,w+.14,.07,.34,0x55595c,ry);for(const q of [-.09,.09])F.p('luv',a+s*q,y+.02,f+k*q,w,.06,.06,0xffffff,ry);for(const q of [-1,1])F.b(a+k*q*(w/2+.03),y,f-s*q*(w/2+.03),.06,.12,.32,ESC,ry);const n=Math.max(1,Math.round(w/1.2));for(let j=0;j<n;j++){const u=(j+.5-n/2)*w/n;LUZ.push({p:F.w(a+k*u,y,f-s*u),t:'uv',r:j===Math.floor(n/2)?raio:.1,i:j===Math.floor(n/2)?i:0,h:1.7,hb:.75})}};
  /* varal de lâmpadas */
  const festao=(A,Z,n,q=.9)=>{sag(F0,A,Z,.03,0x26241f,q,Math.max(6,n));for(let i=1;i<n;i++){const t=i/n,p=[0,1,2].map(j=>A[j]+(Z[j]-A[j])*t);p[1]-=q*4*t*(1-t)+.1;F0.p('lq',p[0],p[1]-.08,p[2],.1,.13,.1,0xffffff);LUZ.push({p:new V(...p),t:'q',r:i%2?6.5:.1,i:i%2?.5:0,h:.95})}};

  /* ---------- placas (um só atlas) ---------- */
  const PLA=[];const placa=(F,a,y,f,w,t,fu='#e6dfca',te='#33291e',o={})=>{PLA.push([F,a,y,f,w,t,fu,te,o.rz??r(-.04,.04),o.ry??0]);F.p('tab',a,y-w*.0625*1.12,f-.04,w*1.05,w*.14,.05,pk(MAD),o.ry??0,0,0);if(o.pe){for(const s of [-1,1])F.v([a+s*w*.36,-.1,f-.06],[a+s*w*.36,y+.1,f-.06],.08,pk(MAD))}};

  /* ============================================================
     VEÍCULOS
     ============================================================ */
  const roda=(F,a,f,s=1,y=.34)=>{F.p('pneu',a,y*s,f,.72*s,1.25*s,.72*s,0x232427,0,0,Math.PI/2);F.p('cil',a-.1*Math.sign(a),y*s,f,.17*s,.2*s,.17*s,0x9a9d9e,0,0,Math.PI/2*-Math.sign(a))};
  /* frente do carro aponta para +f */
  function carro(x,z,a,o={}){const F=lugar(x,z,a),c=o.c??pk(VERN),van=o.t==='van',pic=o.t==='pickup',L=van?4.9:pic?5.1:4.2,W=van?1.95:1.8,y=.38+(o.alto||0),ch2=o.sucata;
    for(const s of [-1,1])for(const [i,q] of [[0,L*.31],[1,-L*.31]]){if(ch2&&ch(.5)){F.b(s*(W/2-.2),0,q,.4,.3,.35,pk(TIJ))}else roda(F,s*(W/2-.08),q,1+(o.alto||0)*.6)}
    F.b(0,y,0,W,.42,L,c);F.b(0,y-.12,0,W-.3,.14,L-.4,ESC);for(const s of [-1,1])for(const q of [L*.31,-L*.31])F.b(s*(W/2-.02),y-.05,q,.1,.42,.86,0x17181a);
    for(const s of [-1,1]){F.b(0,y+.02,s*(L/2+.03),W*.98,.2,.14,s>0?0x6f7376:0x595c5e);for(const q of [-1,1]){if(s>0)F.p('lf',q*W*.36,y+.24,L/2+.01,.34,.15,.04,0xffffff);else F.b(q*W*.38,y+.24,-L/2-.01,.24,.13,.04,0xa3271f)}F.b(s*(W/2+.02),y+.27,0,.02,.03,L*.4,ESC);F.b(s*(W/2+.13),y+.52,L*.16,.18,.13,.1,c)}F.b(0,y+.22,L/2+.02,W*.42,.13,.03,ESC);
    if(van){F.p('cab',0,y+.42,-.1,W,1.05,L*1.0,0x1c2227);F.b(0,y+.42,-L*.19,W-.02,1.02,L*.6,c);F.b(0,y+1.44,-L*.1,W*.9,.07,L*.78,c);for(const s of [-1,1]){F.b(s*W/2,y+.78,-L*.02,.03,.42,.8,0x20282d);F.b(s*(W/2+.01),y+.45,-L*.2,.02,.9,.03,ESC)}F.b(0,y+.42,L*.4,W*.94,.14,L*.18,c)}
    else if(pic){F.p('cab',0,y+.42,.35,W*.96,.72,1.75,0x1c2227);F.b(0,y+1.12,.3,W*.76,.05,.95,c);F.b(0,y+.42,L*.36,W*.94,.13,L*.25,c);F.b(0,y+.42,-L*.29,W,.05,L*.4,ESC);for(const s of [-1,1])F.b(s*(W/2-.04),y+.42,-L*.29,.08,.42,L*.4,c);F.b(0,y+.42,-L/2+.05,W,.42,.08,c);if(!o.vazio){pilhaCarga(F,0,y+.47,-L*.29)}}
    else{F.p('cab',0,y+.42,-.25,W*.96,.62,2.5,0x1c2227);F.b(0,y+1.03,-.32,W*.79,.05,1.33,c);if(!o.capo)F.b(0,y+.42,L*.34,W*.93,.07,L*.29,c);else{F.b(0,y+.44,L*.2,W*.93,.05,1.15,c,0,-1,0);F.b(0,y+.42,L*.34,.8,.22,.7,0x55585a);F.b(.2,y+.62,L*.33,.35,.12,.3,0xb59550)}F.b(0,y+.42,-L*.41,W*.93,.07,L*.17,c)}
    const T=y+(van?1.52:pic?1.17:1.08);
    if(o.blind){/* blindagem de sucata: grades, chapas, quebra-mato */for(const s of [-1,1]){F.p('ond',s*(W/2+.05),y+.02,-.1,.04,.5,L*.6,pk(FER),0,0,s*.04);for(let i=0;i<5;i++)F.v([s*(W/2+.02),y+.45,-.9+i*.4],[s*W*.43,T,-.85+i*.36],.035,pk(FER))}for(let i=0;i<5;i++)F.v([-.6+i*.3,y+.47,L*.22],[-.5+i*.25,T,L*.1],.03,pk(FER));for(const s of [-1,1]){F.v([s*.6,y-.1,L/2+.25],[s*.55,y+.75,L/2+.2],.08,ACO);F.v([s*.6,y-.05,L/2+.25],[s*.4,y-.15,L/2-.3],.07,ACO)}for(const h of [0,.35,.7])F.v([-.75,y+h,L/2+.25],[.75,y+h,L/2+.25],.07,ACO);for(let i=0;i<5;i++)F.p('cone',-.6+i*.3,y+.05,L/2+.27,.05,.42,.05,pk(FER),0,1.45,0);for(const s of [-.45,0,.45]){F.b(s,T+.05,.35,.28,.16,.1,ESC);F.p('luv',s,T+.08,.41,.22,.1,.03,0xffffff)}}
    if(o.teto){for(const s of [-1,1])F.v([s*W*.36,T+.06,-1],[s*W*.36,T+.06,.5],.04,ESC);for(let i=0;i<4;i++)F.p(ch(.5)?'pano':'box',r(-.4,.4),T+.08+(i>2?.25:0),-.9+i*.38,r(.5,.8),r(.2,.35),r(.35,.5),pk([...PANO,...MADN]),r(-.2,.2));if(ch(.5))F.p('pneu',.3,T+.2,-1.05,.9,1,.9,0x232427)}
    if(ch2){for(let i=0;i<4;i++)F.b(r(-W/2,W/2),y+r(.1,.42),r(-L/2,L/2),r(.3,.9),.03,r(.3,.7),pk(FER));for(let i=0;i<4;i++)F.p('rama',r(-1,1),.02,r(-2,2),1.6,1.3,1.6,0xc6d2a4)}return F}
  function pilhaCarga(F,a,y,f){for(let i=0;i<5;i++)F.b(a+r(-.5,.5),y+(i>3?.35:0),f+r(-.6,.6),r(.35,.6),r(.3,.45),r(.35,.6),pk([...MADN,...SACO,...PANO]),r(-.3,.3))}
  /* caminhão com lona ou baú */
  function caminhao(x,z,a,o={}){const F=lugar(x,z,a),c=o.c??pk(VERN);for(const s of [-1,1])for(const q of [2.6,-1.3,-2.5])roda(F,s*1.05,q,1.45);F.b(0,.75,-.2,2,.25,7.4,ESC);F.b(0,.85,2.9,2.25,1,1.9,c);F.p('cab',0,1.85,2.75,2.2,.95,2,0x1c2227);F.b(0,2.78,2.65,1.8,.06,1.1,c);F.b(0,.6,3.95,2.3,.35,.2,0x6f7376);for(const s of [-1,1]){F.p('lf',s*.85,1.05,3.87,.34,.24,.05,0xffffff);F.v([s*1.15,1.8,3.5],[s*1.35,2.3,3.7],.04,ESC);F.b(s*1.36,2,3.7,.06,.5,.3,ESC)}for(let i=0;i<4;i++)F.b(0,1.05+i*.15,3.87,1.1,.05,.04,ESC);
    F.p('tab',0,1.02,-1.3,2.35,.1,4.7,pk(MADN));if(o.bau){F.b(0,1.1,-1.3,2.35,2.1,4.7,o.bau);for(let i=0;i<9;i++)for(const s of [-1,1])F.b(s*1.19,1.12,-3.4+i*.53,.04,2.05,.07,o.bau,0,0,0,.05,.8);F.p('ond',1.22,1.3,-1.6,.04,1.2,1.5,pk(FER))}else{for(const s of [-1,1])for(let i=0;i<2;i++)F.p('tab',s*1.15,1.12+i*.32,-1.3,.06,.27,4.7,pk(MAD));const l=o.lona??MIL;for(let i=0;i<5;i++){const q=-3.5+i*1.1;F.v([-1.12,1.1,q],[-1.05,2.6,q],.05,ACO);F.v([1.12,1.1,q],[1.05,2.6,q],.05,ACO);F.v([-1.05,2.6,q],[0,2.95,q],.05,ACO);F.v([1.05,2.6,q],[0,2.95,q],.05,ACO)}for(const s of [-1,1]){F.p('pano',s*.56,2.78,-1.3,1.2,.04,4.6,l,0,0,-s*.32);F.p('pano',s*1.13,1.75,-1.7,.04,.9,3.8,l)}}return F}
  function moto(x,z,a){const F=lugar(x,z,a),c=pk(VERN);for(const q of [-.65,.68]){F.p('pneu',0,.33,q,.75,.6,.75,0x232427,0,0,Math.PI/2);F.p('cil',.05,.33,q,.09,.1,.09,ACO,0,0,Math.PI/2)}F.b(0,.42,0,.28,.32,.5,0x55585a);F.b(0,.78,.18,.26,.22,.45,c);F.b(0,.78,-.35,.27,.1,.65,ESC);F.v([0,.33,.68],[0,1,.45],.06,ACO);F.v([-.34,1.03,.42],[.34,1.03,.42],.035,ESC);F.v([0,.33,-.65],[0,.55,0],.06,ACO);F.p('lf',0,.85,.6,.16,.16,.08,0xffffff);F.v([.12,.32,-.7],[.12,.32,.1],.08,0x9a9d9e);F.b(0,.62,-.75,.4,.3,.3,pk(PANO))}
  /* ônibus: moradia, biblioteca ou expedição */
  function onibus(x,z,a,c,c2,o={}){const F=lugar(x,z,a),L=10.5;for(const s of [-1,1])for(const q of [3.2,-3])roda(F,s*1.1,q,1.4);F.b(0,.55,0,2.45,1.05,L,c);F.b(0,1.6,0,2.46,.16,L,c2);F.b(0,1.76,0,2.36,.85,L-.2,0x1b2126);F.b(0,2.6,0,2.45,.4,L,c2);F.b(0,3,0,2.2,.08,L-.6,c2);for(const s of [-1,1]){for(let i=0;i<=8;i++)F.b(s*1.2,1.74,-L/2+.15+i*(L-.3)/8,.07,.88,.13,c2);for(let i=0;i<8;i++)if(ch(.45))F.p('pano',s*1.19,1.8,-L/2+.8+i*(L-.3)/8,.03,.75,1,pk(PANO));else if(ch(.45))F.p('lq',s*1.175,1.8,-L/2+.8+i*(L-.3)/8,.02,.72,1,0xffffff);F.p('lf',s*.9,.85,L/2+.02,.34,.24,.05,0xffffff)}F.b(0,1.85,L/2-.02,2.1,.8,.06,0x20282d);F.b(0,.5,L/2+.05,2.4,.28,.12,ESC);F.b(1.24,.6,3.9,.04,1.95,.95,ESC);
    luz(F,2.4,2.2,0,'q',7,.5,.1);if(o.toldo){F.p('pano',2.35,2.55,-1,2.4,.04,5.6,o.toldo,0,0,-.12);for(const q of [-3.7,1.7])F.v([3.5,0,q],[3.5,2.42,q],.06,pk(MAD));F.p('tab',2.3,.02,-1,2.3,.08,5.2,pk(MADN));cadeira(F,2.6,.1,-2.4,1.4);cadeira(F,2.6,.1,-1.2,1.7);mesa(F,2.5,.4,.9,.7);vaso(F,2,.1,1.3,3);vaso(F,1.6,.1,-3.4,3);F.p('lq',3.3,2.2,-1,.12,.16,.12,0xffffff);luz(F,3.3,2.2,-1,'q',7,.7,1.3)}if(o.teto){for(let i=0;i<5;i++)F.b(r(-.6,.6),3.08,-4+i*1.7,r(.7,1.2),r(.3,.5),r(.7,1.1),pk([...MADN,...PANO]),r(-.2,.2));F.b(0,3.1,3.6,1.6,.05,1,0x1d2c48,0,.25,0)}return F}
  /* trailer */
  function trailer(x,z,a,c){const F=lugar(x,z,a);for(const s of [-1,1])roda(F,s*1,0,1);F.b(0,.45,0,2.2,1.9,4.6,0xd6d1c2);F.b(0,.95,0,2.22,.3,4.62,c);F.b(0,2.35,0,2,.14,4.2,0xc4c0b2);for(const q of [-1.4,1.3]){F.b(1.11,1.35,q,.03,.65,1,0x20282d);F.p(ch(.6)?'lq':'pano',1.12,1.38,q,.02,.58,.9,0xffffff);F.p('ond',1.45,2.05,q,.75,.03,1.2,pk(FER),0,0,-.35)}F.b(1.12,.5,-.05,.03,1.65,.7,0x8a8576);F.b(1.35,.15,-.05,.5,.2,.7,pk(MADN));F.v([0,.45,2.3],[0,.35,3.3],.1,ESC);F.b(0,0,3.3,.3,.35,.3,CONC);F.p('cil',.6,2.45,-1.4,.07,.7,.07,0x4a4642);luz(F,1.8,1.7,0,'q',6,.6,.8);
    F.p('pano',2.35,2.2,.2,2.3,.04,3.6,pk(LONA),0,0,-.1);for(const q of [-1.5,1.9])F.v([3.4,0,q],[3.4,2.08,q],.05,ACO);cadeira(F,2.4,0,-.9,1.4);cadeira(F,2.5,0,1.5,1.9);mesa(F,2.6,.3,.7,.6);lampiao(F,2.6,.76,.3);vaso(F,1.6,0,-2,3);galao(F,1.7,0,2.2);return F}
  /* casa de contêiner */
  function casaC(x,z,a,c,dois){const F=lugar(x,z,a,0,true);const um=(y,cc)=>{F.b(0,y-.3,0,6.1,2.9,2.44,cc);for(let i=0;i<13;i++)for(const s of [-1,1])F.b(-2.9+i*.483,y,s*1.24,.1,2.5,.05,cc,0,0,0,.05,.82);F.b(-1.7,y+.05,1.27,.95,2.05,.06,pk([0x7a5a3e,0x5f7f86,0xd3cdbd]));F.b(1,y+.95,1.27,1.8,1.05,.05,0x20282d);F.p(ch(.7)?'lq':'pano',1,y+1,1.3,1.65,.92,.02,0xffffff);for(const q of [.1,1,1.9])F.b(q,y+.92,1.32,.06,1.1,.04,0xd8d4c8);F.p('ond',-.2,y+2.35,1.9,5,.04,1.5,pk(FER),0,.14,0)};um(.3,c);F.b(0,-.4,0,6.2,.6,2.5,CONC);F.p('tab',-.3,.12,2.1,5.2,.1,1.7,pk(MADN));for(const q of [-2.4,2])F.v([q,0,2.7],[q,2.55,2.6],.08,pk(MAD));vaso(F,2,.22,1.6,3);cadeira(F,-.4,.22,2.2,.2);F.p('lq',-1.05,2.2,1.4,.14,.16,.1,0xffffff);luz(F,-1,2.2,1.8,'q',7,.8,1.4);if(dois){um(3,dois);F.p('tab',-.3,2.98,1.8,6,.08,1.2,pk(MADN));for(let i=0;i<7;i++)F.v([-3.1+i*.95,3,2.4],[-3.1+i*.95,4,2.4],.05,pk(MADN));F.v([-3.1,4,2.4],[2.6,4,2.4],.06,pk(MADN));escada(F,2.9,.2,3,3.1,2.3);luz(F,-1,4.8,1.8,'q',6,.6,1.3);F.p('lq',-1.05,4.9,1.4,.14,.16,.1,0xffffff)}F.p('cil',2.4,dois?5.9:3.2,-.6,.09,.9,.09,0x4a4642);fumaca.push(F.w(2.4,(dois?6.8:4.1),-.6));return F}

  /* ============================================================
     TENDAS E ACAMPAMENTOS
     ============================================================ */
  function barraca(x,z,a,t,o={}){const F=lugar(x,z,a),c=o.c??pk([...LONA,MIL,0xa56a44,0x6f6a8a,0x8d8a7c]);
    if(t==='canadense'){const w=2.4,d=3.1,h=1.75;F.p('tenda',0,0,0,w,h,d,c);F.p('tenda',0,.02,d/2+.01,w*.42,h*.7,.03,0x17181a);F.p('pano',.42,.05,d/2+.22,.5,1.1,.03,c,.9,0,-.3);for(const s of [-1,1]){F.v([0,h,s*d/2],[0,.05,s*(d/2+1.3)],.02,0xc0ad82);F.v([s*w/2,.12,1],[s*(w/2+.7),0,1.2],.02,0xc0ad82);F.v([s*w/2,.12,-1],[s*(w/2+.7),0,-1.2],.02,0xc0ad82)}F.p('pano',0,.0,d/2+.75,1.3,.03,.9,pk(PANO),r(-.1,.1));if(ch(.5))F.p('pano',.3,h*.45,-.4,.7,.02,.7,pk(PANO),0,0,-.97)}
    else if(t==='iglu'){const s=r(1.35,1.75);F.p('domo',0,0,0,s,s*.86,s,c);for(let k=0;k<2;k++){let p=null;for(let i=0;i<=8;i++){const u=Math.PI*i/8,q=k?.78:-.78,A=[Math.cos(u)*s*1.01*Math.cos(q),Math.sin(u)*s*.88,Math.cos(u)*s*1.01*Math.sin(q)];if(p)F.v(p,A,.035,0xc9ccca);p=A}}F.p('domo',0,.02,s*.66,.5,.95,.4,0x17181a);F.p('pano',0,0,s+.45,1.2,.03,.8,pk(PANO))}
    else if(t==='militar'){const w=4.6,d=6,h=1.7;F.p('pano',-w/2,0,0,.05,h,d,c);F.p('pano',w/2,0,0,.05,h,d,c);F.p('pano',0,0,-d/2,w,h,.05,c);for(const s of [-1,1])F.p('pano',s*w*.34,0,d/2,w*.32,h,.05,c);F.p('tenda',0,h,0,w+.5,1.15,d+.4,c);for(const s of [-1,1])for(const q of [-1.6,0,1.6]){F.b(s*(w/2+.03),.75,q,.03,.55,.8,0x23282b);F.p('lq',s*(w/2+.045),.8,q,.01,.45,.7,0xffffff);F.v([s*w/2,h,q],[s*(w/2+1.3),0,q],.025,0xc0ad82)}for(let i=0;i<3;i++){F.b(-1.4,.0,-2+i*1.7,.85,.4,1.5,pk(MAD));F.p('pano',-1.4,.4,-2+i*1.7,.8,.12,1.45,pk(PANO))}luz(F,0,1.9,0,'q',7,.8,.1);luz(F,0,2,d/2+.5,'q',6,.6,1.3);F.p('lq',0,1.95,d/2+.1,.13,.16,.13,0xffffff);if(o.cruz)for(const s of [-1,1]){const q=s*(w/4+.1);F.b(q,h+.62,0,1.1,.03,1.1,0xe6e1d4,0,0,-s*.42);F.b(q,h+.645,0,.3,.03,.9,0xa3312a,0,0,-s*.42);F.b(q,h+.645,0,.9,.03,.3,0xa3312a,0,0,-s*.42)}}
    else{/* lona esticada entre dois paus */const w=3,h=1.9;for(const s of [-1,1])F.v([s*w/2,0,0],[s*w/2,h,0],.07,pk(MAD));F.v([-w/2-.2,h,0],[w/2+.2,h,0],.04,0xc0ad82);F.p('pano',0,h*.52,-.75,w,.04,2.4,c,0,-.93,0);F.p('pano',0,h*.78,.55,w,.04,1.35,c,0,.72,0);F.p('pano',0,.02,-.2,w*.85,.12,1.7,pk(PANO));F.p('pano',-.8,.14,-.5,.5,.14,.3,0xd8d2c4);F.b(1,.02,.6,.5,.35,.35,pk(MADN))}
    /* tralha em volta */
    const s=ch(.5)?1:-1;if(ch(.6))cadeira(F,s*r(1.6,2.1),0,2.1,r(-.4,.4)+Math.PI*(ch(.5)?0:1));if(ch(.5))F.b(-s*1.8,0,1.6,.6,.38,.4,pk([0x3a6090,0xa3312a,0xd6d1c2]),r(-.4,.4));if(ch(.5)){F.p('pano',s*1.5,0,1.2,.42,.55,.28,pk(PANO),r(0,3),-.15);F.p('pano',s*1.5,.5,1.2,.44,.14,.3,pk(PANO),r(0,3))}if(ch(.45))galao(F,-s*1.6,0,.9);if(ch(.5)&&t!=='militar'){for(const q of [-.1,.1])F.b(q+.45,0,2,.1,.12,.27,0x4a3a2a,r(-.3,.3))}if(o.luz)lampiao(F,-s*1.4,0,1.9);return F}
  /* bigorna de acampamento: fogueira no meio, barracas em roda */
  function acampamento(cx,cz,n,raio,ti,o={}){const F=lugar(cx,cz);fogueira(F,0,0,1.15,true);for(let i=0;i<4;i++){const t=i*1.57+.5;tronco(F,Math.cos(t)*2.1,Math.sin(t)*2.1,Math.PI/2-t)}for(let i=0;i<n;i++){const t=(i+.5)/n*6.283+(o.g||0),x=cx+Math.cos(t)*raio*r(.95,1.08),z=cz+Math.sin(t)*raio*(o.az||1)*r(.95,1.05);if(o.pula&&o.pula(x,z))continue;barraca(x,z,Math.atan2(cx-x,cz-z)+r(-.15,.15),pk(ti),{luz:i%2===0})}for(let i=0;i<5;i++){const t=r(0,6.28);F.p('cil2',Math.cos(t)*3,0,Math.sin(t)*3,.4,r(.3,.45),.4,pk(MAD))}pilhaLenha(F,2.8,-2.4,1.6,3)}
  function pilhaLenha(F,a,f,w,n){for(let j=0;j<n;j++)for(let i=0;i<w/.2;i++)F.v([a-w/2+i*.2+(j%2)*.1,.1+j*.18,f-.45],[a-w/2+i*.2+(j%2)*.1,.1+j*.18,f+.45],.19,pk(MAD),'cil2',.19);for(const s of [-1,1])F.v([a+s*(w/2+.12),0,f],[a+s*(w/2+.12),n*.2+.3,f],.07,pk(MADN))}
  /* cobertura grande de postes e telhas remendadas */
  function galpao(F,w,d,h,o={}){const nx=Math.round(w/4),nz=Math.round(d/4);for(let i=0;i<=nx;i++)for(const s of [-1,1]){const a=-w/2+i*w/nx;F.v([a,-.3,s*d/2],[a,h,s*d/2],.17,pk(MAD));F.v([a,h,s*d/2],[a,h+1.5,0],.12,pk(MAD));F.v([a,h-.05,s*d/2],[a,h-.05,0],.1,pk(MAD));F.v([a,h-.9,s*d/2],[a+.6*(i<nx?1:-1),h,s*d/2],.08,pk(MADN))}F.v([-w/2-.4,h+1.5,0],[w/2+.4,h+1.5,0],.14,pk(MAD));for(const s of [-1,1])F.v([-w/2-.3,h,s*d/2],[w/2+.3,h,s*d/2],.13,pk(MAD));
    const n=Math.round(w/1.15),i2=Math.atan2(1.5,d/2),C=Math.hypot(1.5,d/2)+.5;for(let i=0;i<n;i++)for(const s of [-1,1]){const a=-w/2+(i+.5)*w/n;if(ch(o.lona??.12))F.p('pano',a,h+.72,s*d/4,w/n+.1,.04,C,pk(LONA),0,s*i2,0);else F.p('ond',a,h+.72+r(0,.05),s*d/4*1.02,w/n+.14,.04,C*r(.94,1.03),ch(.45)?pk(FER):pk(CHAPA),r(-.012,.012),s*i2,0)}}

  /* ============================================================
     RUAS E CALÇAMENTO
     ============================================================ */
  rua(0,71,0,-13.5,7);rua(-137,-11,138,-11,5);rua(136.5,-13,136.5,50,5);rua(134,-32,146,-32,6);rua(136.5,-46,136.5,-13,5);rua(3.5,46.5,134,46.5,5);rua(-137,-49.5,138,-49.5,5);rua(110,-71,110,-47,6.5);rua(-140.6,-49.5,-140.6,21,4.4);rua(-146,18,-138.6,18,5);
  chao(-46,-3.6,-6.5,19.5,0x9a8a72,3);chao(-40,-16,20.5,37.5,0x8d7a62,3);chao(5,27,34,63.5,0x907c64,3);chao(84,133.5,-7.5,24,0x6d665c,3);chao(58,133.5,26,43.8,0x77695a,3);chao(80,133.5,49.2,66,0x6f665a,3);chao(29.5,52,24.6,43.6,0x6a6e6c,3,'box');chao(-60,-22,-66,-53,0x6d665c,3);chao(28,80,-66,-53,0x6d6154,3);
  /* caminhos de tábua até as portas e entre zonas */
  const tabuas=(x0,z0,x1,z1,w=1.3)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.42),a=-Math.atan2(z1-z0,x1-x0);for(let i=0;i<n;i++){if(ch(.04))continue;const t=(i+.5)/n,F=lugar(x0+(x1-x0)*t,z0+(z1-z0)*t,a);F.p('tab',0,.03,r(-.06,.06),.36,.06,w*r(.93,1.07),pk(ch(.5)?MAD:MADN),r(-.04,.04))}};
  for(const u of [-98,0,98])tabuas(u,-17.5,u,-13.6,3);for(const u of [-120.5,-75.5,-22.5,22.5,75.5,120.5])tabuas(u,-19,u,-13.6,1.5);
  tabuas(-46,46,-4,46);tabuas(-62,20,-62,37);tabuas(14,14,14,20);tabuas(48,-8.4,48,22);tabuas(56,49,56,53);tabuas(76,20,84,20);

  /* postes */
  [[-4.6,50,0,0],[4.6,38,3.14,0],[-4.6,24,0,1],[4.6,10,3.14,0],[-4.6,-4,0,0],[-126,-7.6,1.57,0],[-106,-7.6,1.57,1],[-84,-7.6,1.57,0],[-64,-7.6,1.57,0],[24,-7.6,1.57,1],[44,-7.6,1.57,0],[66,-7.6,1.57,0],[88,-14.2,-1.57,1],[110,-14.2,-1.57,0],[130,-7.6,1.57,1],[133.2,8,0,0],[133.2,24,0,1],[20,49.8,1.57,0],[40,49.8,1.57,1],[60,43.4,-1.57,0],[80,49.8,1.57,0],[100,43.4,-1.57,1],[122,49.8,1.57,0],[133.2,-24,0,0],
   [-128,-46.2,1.57,0],[-104,-52.8,-1.57,0],[-82,-46.2,1.57,1],[-62,-52.8,-1.57,0],[-40,-46.2,1.57,0],[-18,-52.8,-1.57,0],[4,-46.2,1.57,1],[26,-52.8,-1.57,0],[48,-46.2,1.57,0],[72,-52.8,-1.57,0],[96,-46.2,1.57,1],[116,-58,3.14,0],[-137.8,-30,3.14,0],[-137.8,4,3.14,1],[-122.2,34.8,0,0],[-103.8,20,0,0],[-82,36,0,0],[-100.4,57,0,0]].forEach(([x,z,a,t])=>poste(x,z,a,t));

  /* ============================================================
     PRAÇA: fogueira grande, palco e cinema de lençol
     ============================================================ */
  {const F=lugar(-24,7);fogueira(F,0,0,2.1);for(const q of [2.9,4.6]){const n=q<3?6:9;for(let i=0;i<n;i++){const t=(i+.5)/n*6.283;if(ch(.12))continue;if(ch(.6))tronco(F,Math.cos(t)*q,Math.sin(t)*q,Math.PI/2-t,q<3?2:2.4);else cadeira(F,Math.cos(t)*q,0,Math.sin(t)*q,Math.atan2(-Math.cos(t),-Math.sin(t)))}}F.p('cil2',3.3,0,-3.3,.7,.45,.7,pk(MAD));F.b(3.3,.45,-3.3,.9,.3,.28,0x8a5a34,.4);F.v([2.9,.62,-3.1],[2,.72,-2.7],.09,0x5e3c22);
    /* palco de paletes com luzes coloridas e caixas de som */
    const P=lugar(-42.5,6,Math.PI/2,0,true);for(let i=0;i<4;i++)for(let j=0;j<3;j++){P.p('tab',-3.4+i*2.27,.55,-1.7+j*1.7,2.2,.1,1.62,pk(MADN));for(const s of [-.9,.9])P.b(-3.4+i*2.27+s,-.4,-1.7+j*1.7,.12,.95,1.5,pk(MAD))}for(const s of [-1,1]){P.v([s*4.4,-.3,-2.3],[s*4.4,4.6,-2.3],.16,pk(MAD));P.v([s*4.4,-.3,2.3],[s*4.4,4.2,2.3],.14,pk(MAD));P.b(s*3.8,.65,1.5,.9,1.5,.7,ESC);for(const y of [.35,1])P.p('cil',s*3.8,.65+y,1.86,.26,.04,.26,0x55585a,0,Math.PI/2,0)}
    P.p('pano',0,1.1,-2.25,7.8,3.3,.04,0xe8e6dd);P.v([-4.5,4.45,-2.3],[4.5,4.45,-2.3],.09,pk(MAD));P.p('pano',0,4.4,0,9.4,.05,5.2,LONA[0],0,.08,0);for(let i=0;i<7;i++){P.p('pano',-4+i*1.33,3.85,2.4,.6,.5,.02,pk(PANO),0,0,r(-.1,.1))}for(let i=0;i<5;i++){P.b(-3.4+i*1.7,4,2.3,.24,.26,.3,ESC,0,.5,0);P.p(i%2?'lq':'luv',-3.4+i*1.7,3.98,2.46,.18,.18,.04,0xffffff,0,.5,0);LUZ.push({p:P.w(-3.4+i*1.7,3.9,1.6),t:i%2?'q':'uv',r:7,i:.75,h:1.5})}
    P.b(-1.6,.65,-.6,.5,1,.35,0x5a3a26);P.p('cil',1.4,.65,-.9,.34,.5,.34,0x8f3a30);P.p('cil',2.1,.65,-.7,.24,.38,.24,0x8f3a30);P.v([1.9,.65,-1.4],[1.9,1.6,-1.4],.03,ACO);P.p('cil',1.9,1.55,-1.4,.26,.02,.26,0xb59550,0,.2,0);P.v([0,.65,1.2],[0,1.95,1.2],.03,ESC);P.b(0,1.9,1.25,.08,.08,.18,ESC);placa(P,0,.42,2.42,4.6,'PRAÇA DA FOGUEIRA','#3a4b57','#efe2bd',{rz:0});
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){const q=lugar(-36.5+i*1.5,.5+j*2.5+(i%2)*.4);ch(.5)?cadeira(q,0,0,0,-1.57):banco(q,0,0,1.5,1.57)}
    /* lanternas de papel e varais de luz cruzando a praça */
    const pt=[[-44,17],[-8,17.6],[-6.5,-5],[-30,-5.4]];pt.forEach(([x,z])=>{const q=lugar(x,z,0,0,true);q.v([0,-.3,0],[0,5,0],.15,pk(MAD))});const H=(x,z,h=4.9)=>[x,g(x,z)+h,z];festao(H(...pt[0]),H(...pt[1]),22,1.3);festao(H(...pt[1]),H(...pt[2]),14,1);festao(H(...pt[2]),H(...pt[3]),14,1);festao(H(...pt[0]),H(...pt[2]),24,1.5);festao(H(...pt[3]),H(...pt[1]),18,1.4)}

  /* ============================================================
     COZINHA COMUNITÁRIA
     ============================================================ */
  {const F=lugar(-28,29,0,0,true);galpao(F,21,13,3.4,{lona:.18});for(let i=0;i<4;i++){const f=-3.8+i*2.55;for(const a of [-4.6,3.4]){mesa(F,a,f,6.6,.9);banco(F,a,f-.75,6.4);banco(F,a,f+.75,6.4);for(let k=0;k<7;k++){const u=a-2.8+k*.95,s=ch(.5)?.22:-.22;F.p('cil',u,.76,f+s,.13,.025,.13,pk([0xe0dccf,0x5d8199,0xb59550]));if(ch(.5))F.p('cil',u+.22,.76,f+s,.04,.11,.04,pk(TINTA));if(ch(.25))F.p('cil',u,.76,f,.15,.1,.15,pk(MADN))}if(ch(.8))lampiao(F,a+r(-1,1),.76,f)}}
    /* fogão de tijolo, panelões, forno e balcão */
    for(let i=0;i<4;i++){const f=-4+i*1.5;F.b(9,-.1,f,1.1,.85,1.4,pk(TIJ));F.p('brasa',8.43,.1,f,.05,.35,.6,0xffffff);F.p('cil',9,.75,f,.42,.5,.42,pk([0x6f7376,0x4a4e52,0x8d9094]));F.p('cil',9,1.24,f,.44,.03,.44,0x8d9094);if(i%2)F.p('cil',9.4,.75,f+.6,.08,3.6,.08,0x4a4642)}luz(F,8,.7,-1.8,'fogo',8,.8,2);fumaca.push(F.w(9.4,5.6,-1.9),F.w(9.4,5.6,1.1));F.p('domo',9,0,3.8,1.05,1.15,1.05,0xa5694a);F.b(8.1,.3,3.8,.3,.5,.6,0x17120f);F.p('brasa',8.2,.32,3.8,.2,.1,.4,0xffffff);luz(F,7.6,.6,3.8,'fogo',5,.6,1.3);
    mesa(F,-9.4,-1,1,7.6,pk(MAD),.95);for(let i=0;i<9;i++)F.p('cil',-9.4+r(-.25,.25),.95,-4.4+i*.85,r(.1,.2),r(.15,.35),r(.1,.2),pk([...TINTA,0xc9c4b4]));for(const [a,k] of [[-9.6,0xc23a26],[-9.2,0x7a9446],[-9.5,0xd9782c]]){const f=r(2.8,5);for(let i=0;i<10;i++)F.p('ico',a+r(-.2,.2),1.02+r(0,.08),f+r(-.2,.2),.09,.09,.09,k)}F.b(-9.4,.95,3.9,.9,.12,2.2,pk(MADN));for(let j=0;j<3;j++){F.p('tab',-10.3,.6+j*.65,0,.35,.05,9,pk(MAD));for(let i=0;i<14;i++)if(ch(.75))F.p('cil',-10.3,.65+j*.65,-4.2+i*.63,r(.07,.14),r(.18,.4),r(.07,.14),pk([...TINTA,...CHAPA,0xc9c4b4]))}
    for(let i=0;i<3;i++)for(const a of [-6.5,0,6.5]){const f=-3.5+i*3.5;F.v([a,3.3,f],[a,2.85,f],.02,ESC);F.p('cone',a,2.6,f,.3,.24,.3,pk([0x4f6b52,0x8f3a30,0x3f6382]));F.p('lq',a,2.55,f,.14,.08,.14,0xffffff);luz(F,a,2.5,f,'q',7.5,.62,1.3)}for(let i=0;i<5;i++)tambor(F,-8.4+i*.68,0,-6.9);placa(F,0,3.35,6.75,6.4,'COZINHA DE TODOS','#8f3a30','#efe2bd',{rz:0});F.b(6.4,.6,7.3,1.5,1.1,.06,0x23302a);PLA.push([F,6.4,1.38,7.35,1.35,'HOJE: SOPA','#23302a','#e8e6da',0,0],[F,6.4,1.1,7.35,1.35,'PÃO DE MILHO','#23302a','#e8d9a0',0,0]);for(const s of [-.6,.6])F.v([6.4+s,0,7.25],[6.4+s,1.75,7.25],.07,pk(MADN))}

  /* ============================================================
     ENTRADA: túnel de luz UV, recepção e triagem
     ============================================================ */
  for(let i=0;i<5;i++){const z=56.5+i*2.6,F=lugar(0,z,0,0,true);for(const s of [-1,1]){F.v([s*4,-.3,0],[s*4,3.8,0],.13,ch(.5)?ACO:pk(FER));F.v([s*4,3.8,0],[s*2.2,5,0],.11,ACO);F.p('luv',s*3.88,.6,0,.07,2.9,.07,0xffffff);F.b(s*4.02,.5,0,.1,3.1,.22,0x55595c);LUZ.push({p:F.w(s*3.7,1.2,0),t:'uv',r:.1,i:0,h:1.4,hb:.55},{p:F.w(s*3.7,2.6,0),t:'uv',r:6,i:.4,h:1.5,hb:.55});if(i<4&&ch(.7))F.p('filme',s*4.02,.3,1.3,.02,3.3,2.5,0xd8c8ff)}F.v([-2.2,5,0],[2.2,5,0],.11,ACO);calha(F,0,4.8,0,3.4,0,8,.5)}
  {const F=lugar(0,53.8,0,0,true);placa(F,0,5.55,0,5.4,'PASSE PELA LUZ','#2c2350','#d9c8ff',{rz:0})}
  {barraca(15,25.5,-1.57,'militar',{c:0xd2cfc2});const F=lugar(8.7,25.5,-1.57);F.p('pano',0,2.5,0,6,.05,3.4,LONA[1],0,.07,0);for(const s of [-1,1])for(const q of [-1.5,1.5])F.v([s*2.8,0,q],[s*2.8,2.5,q],.08,pk(MAD));mesa(F,0,-.6,3.6,.8);F.b(-1,.76,-.6,.4,.05,.3,0xe6e1d4);F.b(-.3,.76,-.5,.3,.12,.22,0x8f3a30);F.b(.9,.76,-.6,.5,.35,.35,0x4f5b4a);cadeira(F,-.8,0,-1.3,0);cadeira(F,.8,0,-1.3,0);for(let i=0;i<3;i++)banco(F,-1.8+i*1.8,1.1,1.5);lampiao(F,1.5,.76,-.5);placa(F,0,2.75,1.75,4.2,'RECEPÇÃO','#e6dfca','#8f2f26',{rz:0});luz(F,0,2.3,0,'f',8,.8,.1);F.p('lf',0,2.4,0,1.2,.05,.12,0xffffff);
    for(let i=0;i<3;i++){const q=lugar(7,16.5+i*1.1);tambor(q,0,0,0,0x3a6090);q.b(.0,.95,0,.4,.08,.3,0xe6e1d4)}const s=lugar(22,33,0);for(let i=0;i<14;i++)s.p('pano',r(-1.6,1.6),r(0,.5),r(-.8,.8),r(.4,.7),r(.3,.45),r(.3,.5),pk(PANO),r(0,3));placa(s,0,1.4,-1.1,2.8,'PEGUE UM CASACO','#4a5a72','#efe6d0',{pe:1})}

  /* ============================================================
     FEIRA
     ============================================================ */
  {const T=['TROCA','PILHAS','SEMENTES','FERRAMENTAS','ROUPAS','LIVROS','PEÇAS','CHÁ E PÃO','RÁDIOS','REMENDOS'];let n=0;for(const [x,a] of [[9.5,Math.PI/2],[22.5,-Math.PI/2]])for(let i=0;i<5;i++){const z=39+i*5.1+r(-.2,.2),F=lugar(x,z,a+r(-.05,.05)),c=pk([0x9c5348,0x5d7f96,0xa98a4c,0x657e5c,0x86648a]);const w=3.7;for(const s of [-1,1]){F.v([s*w/2,0,1],[s*w/2,2.35,1],.09,pk(MAD));F.v([s*w/2,0,-1.2],[s*w/2,2.75,-1.2],.09,pk(MAD))}for(let k=0;k<6;k++)F.p('pano',-w/2+(k+.5)*w/6,2.52,.1,w/6+.01,.04,2.95,k%2?c:0xd8d2c0,0,.17,0);for(let k=0;k<9;k++)F.p('pano',-w/2+(k+.5)*w/9,2.02,1.52,w/9-.02,.28,.02,k%2?c:0xd8d2c0);
      F.p('tab',0,.72,.75,w-.2,.07,1.05,pk(MADN));F.p('pano',0,.05,1.25,w-.25,.7,.03,c);for(let k=0;k<20;k++){const u=r(-w/2+.3,w/2-.3),v=r(.4,1.1);if(n===2||n===7)F.p('ico',u,.84,v,.09,.09,.09,pk([0xc23a26,0xd9782c,0x7a9446,0xd9c05a]));else if(n===4)F.p('pano',u,.79,v,.32,r(.05,.14),.26,pk(PANO),r(-.3,.3));else if(n===5)F.b(u,.79,v,.17,r(.04,.16),.24,pk(TINTA),r(-.5,.5));else F.b(u,.79,v,r(.1,.3),r(.06,.25),r(.1,.26),pk([...TINTA,...CHAPA,ESC,...MADN]),r(0,3))}
      for(let k=0;k<4;k++)caixa(F,-1.4+k*.9,0,-.7,r(.5,.7));if(n===4)for(let k=0;k<6;k++)F.p('pano',-1.4+k*.55,1.35,-1.15,.42,.8,.04,pk(PANO));else if(ch(.6)){F.p('tab',0,1.5,-1.15,w-.4,.05,.3,pk(MAD));for(let k=0;k<7;k++)F.b(-1.4+k*.45,1.55,-1.15,r(.12,.28),r(.15,.35),.2,pk([...TINTA,...CHAPA]))}cadeira(F,.4,0,-1.9,0);F.p('lq',0,2.12,.4,.13,.16,.13,0xffffff);luz(F,0,2.1,.5,'q',6.5,.8,1.5);placa(F,0,2.42,1.6,2.1,T[n],'#e6dfca','#33291e');n++}
    for(const z of [38,48,58])festao([9.5,g(9.5,z)+3.4,z],[22.5,g(22.5,z)+3.4,z],12,.6);for(const x of [9.5,22.5])for(const z of [38,48,58])F0.v([x,g(x,z)-.2,z],[x,g(x,z)+3.5,z],.11,pk(MAD));const F=lugar(16,49);for(let i=0;i<3;i++){F.p('cil',-1.6+i*1.7,0,r(-3,3),.42,.95,.42,pk(TINTA))}for(let i=0;i<4;i++)pilha(lugar(16+r(-2,2),40+i*6),0,0,3,.8);const p=lugar(5.6,64.2,1.57);placa(p,0,2.3,0,3.4,'FEIRA','#a98a4c','#2a2017',{pe:1})}

  /* ============================================================
     ENFERMARIA DE CAMPO, ESCOLA E QUADRA
     ============================================================ */
  {barraca(12,3,0,'militar',{c:0xdad8ce,cruz:1});barraca(19.5,3,0,'militar',{c:0xdad8ce,cruz:1});const F=lugar(15.7,9.8);for(let i=0;i<3;i++){F.p('pano',-3+i*2.6,.5,1.6,.75,.06,1.95,0xe2ded2);for(const s of [-.35,.35])for(const q of [.75,2.45])F.v([-3+i*2.6+s,0,q],[-3+i*2.6+s,.52,q],.04,ACO);F.v([-2.5+i*2.6,0,.7],[-2.5+i*2.6,1.8,.7],.03,ACO);F.b(-2.5+i*2.6,1.5,.75,.14,.22,.05,0xd6e4e6)}F.p('pano',-.3,2.35,1.5,8.4,.05,3,0xd2cfc2,0,.06,0);for(const a of [-4.4,3.8])for(const q of [.2,2.9])F.v([a,0,q],[a,2.4,q],.08,pk(MADN));placa(F,-.3,2.72,3.05,4.2,'ENFERMARIA','#e8e4d8','#a3312a',{rz:0});F.p('lf',-.3,2.24,1.5,1.6,.05,.14,0xffffff);luz(F,-.3,2.2,1.6,'f',9,.95,1.6);mesa(F,4.8,1.5,1.2,.7);for(let i=0;i<7;i++)F.b(4.4+i*.13,.76,1.5+r(-.2,.2),.09,r(.1,.22),.09,pk([0xd6e4e6,0xa3312a,0xb59550,0x5d8199]))}
  {const F=lugar(37,4);F.p('pano',0,2.9,0,11,.05,8.2,LONA[2],0,.05,.02);for(const s of [-1,1])for(const q of [-1,1])F.v([s*5.3,-.2,q*3.9],[s*5.3,2.95,q*3.9],.13,pk(MAD));F.b(0,.75,-3.7,4.2,1.6,.08,0x26382f);F.p('tab',0,.68,-3.65,4.5,.09,.2,pk(MADN));PLA.push([F,0,1.95,-3.64,3.6,'LUZ = VIDA','#26382f','#e8efe0',0,0],[F,0,1.45,-3.64,3.6,'2 + 2 = 4   A E I O U','#26382f','#e8e0a8',0,0]);for(let i=0;i<4;i++)for(let j=0;j<3;j++){const a=-3.6+i*2.4,f=-1.3+j*1.75;mesa(F,a,f,1.05,.55,pk(MADN),.66);banco(F,a,f+.6,.95);if(ch(.7))F.b(a+r(-.3,.3),.66,f,.24,.04,.18,pk(TINTA),r(-.4,.4))}for(let i=0;i<9;i++)F.p('pano',-4+i,2.55,3.95,.5,.4,.02,pk(PANO));F.p('lq',-2,2.55,0,.16,.16,.16,0xffffff);F.p('lq',2,2.55,0,.16,.16,.16,0xffffff);luz(F,-2,2.5,0,'q',8,.8,1.5);luz(F,2,2.5,0,'q',8,.8,1.5);const b=onibus(36,14.6,Math.PI/2,0xb98f3a,0xd8cba0,{toldo:LONA[1]});placa(b,1.32,1.05,-.5,4,'BIBLIOTECA','#e8dfc4','#31506b',{ry:Math.PI/2,rz:0})}
  {const F=lugar(40.7,34);const lin=(a,f,w,d,c=0xd8d4c4)=>{const x=40.7+a,z=34+f,q=lugar(x,z);q.b(0,.065,0,w,.012,d,c)};for(const s of [-1,1]){for(let i=0;i<7;i++)lin(-9+i*3,s*8.2,3.05,.12);for(let i=0;i<6;i++)lin(s*10.4,-6.9+i*2.76,.12,2.8);lin(s*8,0,.12,6);lin(s*9.2,3,2.4,.12);lin(s*9.2,-3,2.4,.12)}for(let i=0;i<6;i++)lin(0,-6.9+i*2.76,.12,2.8);for(let i=0;i<20;i++){const t=i/20*6.283,q=lugar(40.7+Math.cos(t)*2.2,34+Math.sin(t)*2.2,-t+1.57);q.b(0,.066,0,.72,.012,.12,0xd8d4c4)}
    for(const s of [-1,1]){const q=lugar(40.7+s*10.5,34,s*1.57,0,true);for(const u of [-1.6,1.6]){q.v([u,0,0],[u,2.1,0],.09,0xd8d4c8);q.v([u,2.1,0],[u,0,.9],.05,ACO)}q.v([-1.6,2.1,0],[1.6,2.1,0],.09,0xd8d4c8);for(let i=0;i<9;i++)q.v([-1.6+i*.4,2.1,0],[-1.6+i*.4,0,.9],.014,0xc9c8c0);for(let i=0;i<5;i++)q.v([-1.6,2.1-i*.42,i*.18],[1.6,2.1-i*.42,i*.18],.014,0xc9c8c0);q.v([0,0,.7],[0,3.3,.7],.12,pk(MAD));q.p('tab',0,2.7,.55,1.5,1,.05,pk(MADN));q.p('pneu',0,2.8,.2,.68,.3,.68,0xc05a2a)}F.p('ico',1.3,.18,.8,.13,.13,.13,0xe6e1d4);for(let i=0;i<3;i++)banco(lugar(35+i*5.5,24.9),0,0,3.6);poste(30.2,25.2,-.7,2);poste(51.2,42.6,2.4,2)}

  /* ============================================================
     PARQUINHO
     ============================================================ */
  {const F=lugar(-15,45.3);for(let i=0;i<22;i++){const t=i/22*6.283;F.p('pneu',Math.cos(t)*7,.05,Math.sin(t)*5,1,.9,1,pk([0x8f3a30,0x3f6382,0xb59550,0x4f7a52]))}F.p('terra',0,-.08,0,12.4,.18,8.6,0xc2a878);for(const s of [-1,1]){F.v([-5+s*2,0,-1],[-5+s*1.8,2.7,0],.1,0x3f6382);F.v([-5+s*2,0,1],[-5+s*1.8,2.7,0],.1,0x3f6382)}F.v([-7,2.7,0],[-3,2.7,0],.1,0x8f3a30);for(const a of [-5.9,-4.3]){for(const q of [-.22,.22])F.v([a+q,2.7,0],[a+q,.6,.15],.018,ACO);a<-5?F.p('pneu',a,.5,.15,.8,.9,.8,ESC):F.p('tab',a,.55,.15,.55,.05,.25,pk(MADN))}
    F.v([.2,0,-1.6],[.2,1.8,-1.6],.09,pk(MAD));F.v([1.4,0,-1.6],[1.4,1.8,-1.6],.09,pk(MAD));F.p('tab',.8,1.75,-1.9,1.3,.07,1.1,pk(MADN));F.b(.8,.95,.1,.7,.05,3.3,0xb59550,0,.47,0);for(const s of [-.36,.36])F.b(.8+s,1,.1,.05,.2,3.3,0x8f3a30,0,.47,0);escada(F,.8,0,1.7,-3,-2.4);F.p('tab',4.6,.55,-1.8,3.3,.08,.3,0x4f7a52,0,0,.22);F.p('cil',4.6,0,-1.8,.2,.5,.2,ACO);
    F.p('cil',4.6,.25,1.8,1.15,.09,1.15,0x8f3a30);F.p('cil',4.6,0,1.8,.1,.95,.1,ACO);for(let i=0;i<4;i++){const t=i*1.57;F.v([4.6,.95,1.8],[4.6+Math.cos(t)*1.05,.95,1.8+Math.sin(t)*1.05],.05,0xb59550);F.v([4.6+Math.cos(t)*1.05,.3,1.8+Math.sin(t)*1.05],[4.6+Math.cos(t)*1.05,.95,1.8+Math.sin(t)*1.05],.05,0xb59550)}carro(-24.5,45.5,.6,{c:0x86648a,sucata:1});for(let i=0;i<7;i++)F.p('ico',r(-5,5),.12,r(-3,3.5),.12,.12,.12,pk([0xc23a26,0x3a6090,0xd9c05a]));festao([-22,g(-22,40.5)+3.2,40.5],[-8,g(-8,40.5)+3.2,40.5],12,.6);for(const x of [-22,-8])F0.v([x,g(x,40.5)-.2,40.5],[x,g(x,40.5)+3.3,40.5],.11,pk(MAD))}

  /* ============================================================
     ACAMPAMENTOS
     ============================================================ */
  const T1=['canadense','iglu','lona','canadense','iglu'];
  acampamento(-69,53,8,7.6,T1,{az:.95});acampamento(-50.5,54.5,7,7,T1,{g:.4});acampamento(-35,58,5,5.4,T1,{g:.2});acampamento(-70,12,6,6.6,T1,{g:.5});acampamento(40,58.6,6,6.2,T1,{az:.9,g:.3});acampamento(57,59.8,5,5.2,T1,{az:.95});
  {for(const [x0,z0,x1,z1] of [[-60,44,-60,64],[-62,3,-50,9],[48,53,48,65]]){for(const [x,z] of [[x0,z0],[x1,z1]])F0.v([x,g(x,z)-.2,z],[x,g(x,z)+2.6,z],.1,pk(MAD));const n=Math.hypot(x1-x0,z1-z0),F=quadro(new M().makeRotationY(-Math.atan2(z1-z0,x1-x0)).setPosition(x0,(g(x0,z0)+g(x1,z1))/2,z0));varal(F,.2,n-.2,2.2,0)}festao([-76,g(-76,44)+3.8,44],[-44,g(-44,47)+3.8,47],22,1.2);for(const [x,z] of [[-76,44],[-44,47]])F0.v([x,g(x,z)-.2,z],[x,g(x,z)+3.9,z],.12,pk(MAD));placa(lugar(-60,38.6),0,1.7,0,3.4,'ACAMPAMENTO OESTE','#657e5c','#efe6d0',{pe:1});placa(lugar(47,50.8),0,1.7,0,3.4,'RECÉM-CHEGADOS','#5d7f96','#efe6d0',{pe:1})}

  /* ============================================================
     MORADIAS: contêineres, trailers e ônibus
     ============================================================ */
  casaC(54,12,Math.PI/2,0x8a5344,0x5f7c84);casaC(71.5,17,Math.PI,0x7c6a44);casaC(79.5,4,-Math.PI/2,0x5d7058,0x8a8576);trailer(66,-2.2,-1.57,0x8f3a30);trailer(54.5,-1.6,-1.57,0x3f6382);onibus(65,10.5,Math.PI/2,0x5d7f96,0xd6d1c2,{toldo:LONA[3],teto:1});
  {const F=lugar(71.5,6);fogueira(F,0,0,.9);for(const t of [.5,2.4,4.2])cadeira(F,Math.cos(t)*1.8,0,Math.sin(t)*1.8,Math.atan2(-Math.cos(t),-Math.sin(t)));for(let i=0;i<3;i++)bicicleta(lugar(59+i*.8,4),0,0,1.4);festao([57.5,g(57.5,20)+3.6,20],[77,g(77,9)+3.6,9],16,.9);for(const [x,z] of [[57.5,20],[77,9]])F0.v([x,g(x,z)-.2,z],[x,g(x,z)+3.7,z],.12,pk(MAD));for(const [x,z] of [[50,18],[82,12],[60,20.5]]){const q=lugar(x,z);for(let k=0;k<3;k++)vaso(q,k*.8,0,0,3)}}

  /* ============================================================
     OFICINA AO AR LIVRE
     ============================================================ */
  {const F=lugar(101,7,0,0,true);galpao(F,20,13,4.3,{lona:.08});for(let i=0;i<11;i++)F.p('ond',-9.2+i*1.85,0,-6.6,1.9,r(3,3.7),.05,ch(.5)?pk(FER):pk(CHAPA),0,0,r(-.02,.02));mesa(F,-3,-5.6,9,1,pk(MAD),.9);for(let i=0;i<24;i++)F.b(-7.2+i*.36,.9,-5.6+r(-.35,.35),r(.08,.35),r(.05,.28),r(.08,.3),pk([...TINTA,...CHAPA,ESC,ACO]),r(0,3));F.p('tab',-3,1.6,-6.45,9,1.3,.05,pk(MADN));for(let i=0;i<26;i++)F.b(-7.2+i*.34,1.75+r(0,.6),-6.4,r(.04,.1),r(.2,.5),.03,ch(.6)?ACO:pk(TINTA),0,0,r(-.2,.2));
    for(let j=0;j<4;j++)for(let i=0;i<7;i++)F.p('pneu',6.2+(i%4)*.8,.13+j*.27,-5.6+Math.floor(i/4)*.8,1.05,1,1.05,0x232427,r(0,3));for(let i=0;i<4;i++)tambor(F,9.2,0,-3.4+i*.7);F.b(8.6,0,1.2,.7,1.05,1.5,0x8f3a30);for(let i=0;i<4;i++)F.b(8.24,.12+i*.24,1.2,.02,.03,1.3,0xd0d0cc);
    /* guincho com motor pendurado */for(const s of [-1,1]){F.v([-7.5+s*1.4,0,2],[-7.5,3.1,2],.11,0xb59550)}F.v([-7.5,3.05,.6],[-7.5,3.05,3.4],.14,0xb59550);for(const q of [.6,3.4])for(const s of [-1,1])F.v([-7.5+s*1.2,0,q],[-7.5,3.05,q],.09,0xb59550);F.v([-7.5,3,2],[-7.5,1.7,2],.03,ESC);F.b(-7.5,1.1,2,.6,.6,.8,0x5f6365);F.b(-7.5,1.7,2,.3,.12,.5,0x8f3a30);for(const a of [-6,0,6])for(const f of [-3,3]){F.p('lf',a,4.1,f,1.8,.06,.16,0xffffff);F.b(a,4.16,f,1.9,.06,.26,0x8d9094);luz(F,a,4,f,'f',9.5,.8,1.9)}solda.push(F.w(1.3,1.1,3.4));placa(F,0,4.5,6.9,6,'OFICINA','#c79a34','#241f19',{rz:0});
    const m=(a,f,q,o)=>carro(101+a,7+f,q,o);m(-3.2,.6,.05,{capo:1,c:0x5d7484,alto:.35});m(.9,.4,3.1,{capo:1,c:0x8f3a30});m(4.7,.8,0,{t:'pickup',c:0x6d7a5c,blind:1,vazio:1});for(const [x,z,a,o] of [[88,15,.5,{sucata:1}],[88.5,20.5,1.9,{sucata:1}],[86.8,8,.1,{t:'van',c:0x8a8f90}],[117,2,.2,{capo:1}],[121,2.4,-.1,{t:'van',c:0xb59550,blind:1,teto:1}],[117.4,14,3.3,{sucata:1}]])carro(x,z,a,o);for(let i=0;i<4;i++)moto(125.5+i*1.3,1.5,.25);caminhao(128,14,.05,{c:0x54707a,bau:0x8a8576});
    const s=lugar(95,19.5);for(let i=0;i<34;i++)s.b(r(-3,3),r(0,.7),r(-1.6,1.6),r(.3,1.3),r(.1,.5),r(.3,.9),pk([...FER,...CHAPA,ESC,...TINTA]),r(0,3),r(-.5,.5),r(-.5,.5))}

  /* ============================================================
     GARAGEM DAS EXPEDIÇÕES E COMBUSTÍVEL
     ============================================================ */
  {const E=[{t:'pickup',blind:1,teto:0},{t:'van',blind:1,teto:1},{blind:1,teto:1},{t:'pickup',blind:1},{t:'van',teto:1},{blind:1,alto:.15},{t:'pickup',c:MIL,blind:1}];E.forEach((o,i)=>{const x=62.5+i*4.4;carro(x,36,Math.PI+r(-.04,.04),{...o});for(const s of [-2.2,2.2])for(let k=0;k<3;k++){const q=lugar(x+s,33.6+k*1.9);q.b(0,.065,0,.12,.012,1.7,0xd8d4c4)}});caminhao(97,35.6,Math.PI,{c:0x5e6647});caminhao(103,35.6,Math.PI,{c:0x8f3a30,lona:0x5d7f96});const b=onibus(110,36,Math.PI,0x5a6350,0x7d8468,{teto:1});for(const s of [-1,1])for(let i=0;i<7;i++)b.p('ond',s*1.27,.75,-4+i*1.35,.04,r(1.4,2),1.3,pk(FER),0,0,r(-.03,.03));for(let i=0;i<7;i++)b.p('cone',-1+i*.33,.55,5.3,.06,.6,.06,pk(FER),0,1.45,0);for(let i=0;i<4;i++)moto(116.5+i*1.2,38.5,Math.PI);
    /* painel do mapa e equipamento */const F=lugar(76,28.4);F.p('pano',0,2.6,0,9,.05,3.6,MIL,0,.06,0);for(const s of [-1,1])for(const q of [-1.6,1.6])F.v([s*4.3,0,q],[s*4.3,2.6,q],.09,pk(MAD));F.b(-1.8,.85,-1.5,3,1.4,.06,0xcfc6a8);for(let i=0;i<6;i++){F.b(-3.1+r(0,2.6),1+r(0,1.1),-1.46,r(.2,.9),.03,.01,pk([0xa3312a,0x3a6090,ESC]),0,0,r(-.8,.8));F.b(-3+r(0,2.5),1+r(0,1.1),-1.45,.09,.09,.02,0xa3312a)}mesa(F,-1.6,.2,2.8,1.3);F.b(-1.6,.76,.2,1.9,.02,1,0xd8cfb0,.1);lampiao(F,-.5,.78,.5);for(let j=0;j<2;j++){F.p('tab',2.6,.5+j*.75,-1.3,2.8,.05,.5,pk(MADN));for(let i=0;i<6;i++)F.p('pano',1.5+i*.45,.55+j*.75,-1.3,.34,.45,.3,pk([MIL,...PANO]),r(-.2,.2))}for(let i=0;i<4;i++)galao(F,1.6+i*.45,0,.5);luz(F,0,2.4,0,'q',9,.85,1.4);F.p('lq',0,2.4,0,.16,.16,.16,0xffffff);placa(F,0,2.9,1.85,5,'EXPEDIÇÕES','#5e6647','#efe2bd',{rz:0});
    /* bomba e tambores de combustível com proteção */const Q=lugar(127,34);for(let i=0;i<4;i++)for(let j=0;j<3;j++)tambor(Q,-1.6+i*.75,0,-2+j*.75,pk([0xa3312a,0xb59550]));for(let i=0;i<3;i++)for(let j=0;j<2;j++)tambor(Q,-1.2+i*.75,.92,-1.8+j*.75,pk([0xa3312a,0xb59550]));Q.p('cil',2.6,.7,.4,.85,3.2,.85,0xcfcabb,0,Math.PI/2);for(const q of [.8,3.2])Q.b(2.6,0,q,1.5,.75,.2,CONC);Q.b(-1.8,0,2.4,.7,1.6,.5,0xa3312a);Q.b(-1.8,1.05,2.66,.5,.35,.03,0xe6e1d4);sag(Q,[-1.45,1.2,2.4],[-.4,.2,2.9],.05,ESC,.3,5);saco(Q,0,0,-3.4,8,3);saco(Q,-3.4,0,4.4,4,2);placa(Q,-1.8,1.95,2.45,2.2,'COMBUSTÍVEL','#c79a34','#241f19');placa(Q,2.6,2.4,4,2.4,'NÃO FUME','#a3312a','#efe6d0',{pe:1});poste(122.6,29,.4,2)}

  /* ============================================================
     DEPÓSITO E BANHO
     ============================================================ */
  {const C=[[88,53.2,0,0x5f7c84],[88,55.8,0,0x8a5344],[88,54.5,2.6,0x7c6a44],[101.5,63.6,0,0x5d7058],[101.5,61,0,0x8a8576],[101.5,62.4,2.6,0x8a5344],[88,64.2,0,0x7c6a44]];for(const [x,z,y,c] of C){const F=lugar(x,z,0,0,true);F.b(0,y-(y?0:.3),0,12.1,y?2.6:2.9,2.42,c);for(let i=0;i<25;i++)for(const s of [-1,1])F.b(-5.8+i*.483,y+.05,s*1.23,.1,2.45,.05,c,0,0,0,.05,.82);for(const s of [-1,1])F.b(s*6.06,y,0,.06,2.6,2.44,ESC);for(let k=0;k<3;k++)F.p('ond',r(-5,5),y+r(.2,1.3),1.27,r(.6,1.4),r(.6,1.2),.03,pk(FER))}
    const F=lugar(120,60,0,0,true);F.b(0,-.3,0,14,4.1,9,0x8b8678);for(let i=0;i<15;i++){F.p('ond',-6.5+i*.93,0,4.53,.95,3.8,.05,ch(.4)?pk(FER):pk(CHAPA));F.p('ond',-6.5+i*.93,0,-4.53,.95,3.8,.05,ch(.4)?pk(FER):pk(CHAPA))}for(let i=0;i<10;i++)for(const s of [-1,1])F.p('ond',s*7.03,0,-4+i*.93,.05,3.8,.95,ch(.4)?pk(FER):pk(CHAPA));for(let i=0;i<13;i++)for(const s of [-1,1])F.p('ond',-6.9+i*1.15,4.45,s*2.35,1.25,.05,5,ch(.5)?pk(FER):pk(CHAPA),0,s*.26,0);F.b(-7.1,0,0,.08,3.2,3.6,0x15171a);F.p('lq',-7.15,3.35,0,.1,.16,1.2,0xffffff);luz(F,-8,3.3,0,'q',10,.95,1.9);placa(F,-7.2,3.9,0,3.4,'DEPÓSITO','#5e6647','#efe2bd',{ry:-Math.PI/2,rz:0});
    pilha(lugar(109.5,57),0,0,9,2);pilha(lugar(96,58),0,0,7,1.8);for(let j=0;j<3;j++)for(let i=0;i<6;i++)F0.b(110+r(-.1,.1)+(i%3)*.9,g(110,63.5)+j*.24,63+Math.floor(i/3)*.7,.85,.25,.62,pk(SACO),r(-.06,.06));
    /* empilhadeira */const e=lugar(108,52,1.2);for(const s of [-1,1])for(const q of [-.6,.6])roda(e,s*.5,q,.75);e.b(0,.35,-.1,.95,.6,1.6,0xc98f2c);e.b(0,.95,-.7,.85,.5,.5,0xc98f2c);for(const s of [-.4,.4]){e.v([s,.9,-.5],[s,1.95,-.4],.05,ESC);e.v([s,.9,.6],[s,1.95,.3],.05,ESC);e.v([s*.8,.1,.85],[s*.8,2.3,.85],.08,ESC);e.b(s*.7,.2,1.4,.12,.05,1.1,ACO)}e.b(0,1.95,-.05,.95,.05,.95,ESC);caixa(e,0,.26,1.45,.9);carro(82.5,60,.1,{t:'pickup'});
    /* banho e lavanderia */const L=lugar(73,60);for(let i=0;i<4;i++){const a=-3.6+i*1.5;for(const s of [-.72,.72])L.p('ond',a+s,0,0,.04,2,1.4,pk(CHAPA));L.p('ond',a,0,-.7,1.45,2,.04,pk(CHAPA));L.p('pano',a+r(-.1,.1),.25,.7,1.25,1.7,.03,pk(PANO));L.p('cil',a,2.05,-.2,.06,.18,.06,ACO)}for(const a of [-4.2,-1.4,1.4])for(const q of [-.8,.8])L.v([a,0,q],[a,2.6,q],.12,pk(MAD));L.p('tab',-1.4,2.6,0,6.4,.09,1.9,pk(MADN));for(let i=0;i<4;i++)L.p('cil',-3.6+i*1.45,2.69,0,.5,1.05,.5,pk([0x3a6090,0x37506e,0x4e7f92]));for(let i=0;i<3;i++){L.b(-3.6+i*1.5,.35,3.4,1.1,.45,.6,0xb9b5a6);L.b(-3.6+i*1.5,.74,3.4,.95,.03,.45,0x6fa0b0);for(const s of [-.45,.45])L.b(-3.6+i*1.5+s,0,3.4,.1,.36,.5,CONC)}varal(L,1.6,5.6,2.1,-1);varal(L,1.6,5.6,2.1,1);for(const a of [1.6,5.6]){L.v([a,0,-1.2],[a,2.2,-1.2],.08,pk(MAD));L.v([a,0,1.2],[a,2.2,1.2],.08,pk(MAD));L.v([a,2.1,-1.3],[a,2.1,1.3],.06,pk(MAD))}placa(L,-1.4,2.25,1.05,2.8,'BANHO','#5d7f96','#efe6d0',{rz:0});L.p('lq',-1.4,2.4,1,.13,.16,.13,0xffffff);luz(L,-1.4,2.3,1.6,'q',8,.85,1.4);for(let i=0;i<3;i++){const q=lugar(66.5,54.4+i*2);q.p('tab',0,0,0,1.2,2.1,1.2,pk(MAD));q.p('ond',0,2.12,.05,1.5,.04,1.6,pk(FER),0,.1,0);q.b(.61,.1,0,.03,1.8,.8,pk(MADN));q.p('cil',.63,1.55,0,.08,.02,.08,ESC,0,0,1.57)}}

  /* ============================================================
     PÁTIO NORTE: serraria, água, gerador, memorial, ferro-velho e tiro ao alvo
     ============================================================ */
  {const F=lugar(-122,-60.5,0,0,true);galpao(F,11,8,3.2);F.b(-1,0,0,3.4,.85,1.1,0x6f7376);F.p('cil',-1,.85,-.05,.48,.03,.48,0xc9cccb,0,1.57);F.v([-3.6,.95,.2],[2.4,.95,.2],.42,pk(MAD),'cil2',.42);for(let j=0;j<4;j++)for(let i=0;i<8-j;i++)F.v([7.2,.25+j*.42,-3.4+i*.5+j*.25],[12.2,.25+j*.42,-3.4+i*.5+j*.25],.46,pk(MAD),'cil2',.46);for(let j=0;j<6;j++)for(let i=0;i<5;i++)F.p('tab',3.4+r(-.05,.05),.08+j*.12,-2.6+i*.36,3.2,.1,.3,pk(MADN));F.p('cone',-3.8,0,2,1.3,.8,1.2,0xc9a870);pilhaLenha(F,-1,3.4,4.4,6);F.p('lq',0,3,0,.16,.16,.16,0xffffff);luz(F,0,2.9,0,'q',9,.85,1.5);placa(F,0,3.4,4.3,3.6,'SERRARIA','#e6dfca','#33291e',{rz:0})}
  {const F=lugar(-97,-60,0,0,true);for(const s of [-1,1])for(const q of [-1,1]){F.v([s*2.4,-.3,q*2.4],[s*1.8,6,q*1.8],.2,pk(FER));F.v([s*2.4,.3,q*2.4],[-s*2,5.8,q*1.9],.07,ACO);F.v([s*2.4,.3,q*2.4],[s*1.9,5.8,-q*2],.07,ACO)}F.p('tab',0,6,0,4.6,.16,4.6,pk(MADN));F.p('cil',0,6.15,0,2.1,3,2.1,0x54707a);for(const q of [.3,1.4,2.5])F.p('cil',0,6.15+q,0,2.14,.07,2.14,pk(FER));F.p('cone',0,9.15,0,2.35,.9,2.35,pk(FER));escada(F,2.3,0,6,3.4,2.3);F.v([0,6,0],[0,.2,0],.16,0x3a6090);for(let i=0;i<3;i++){F.v([-3.4+i*1,0,3.4],[-3.4+i*1,.9,3.4],.07,ACO);F.p('pneu',-3.4+i*1,.95,3.4,.2,.3,.2,0xa3312a);F.b(-3.4+i,0,3.8,.4,.35,.35,pk(TINTA))}placa(F,0,7.4,2.14,2.6,'ÁGUA','#e6e1d4','#3a6090',{rz:0})}
  {const F=lugar(-41,-60,0,0,true);F.b(0,-.2,0,6.5,2.8,4,0x8a8576);F.p('ond',0,2.75,0,7.4,.05,5,pk(FER),0,.08,0);F.b(-1.4,0,2.03,1.2,2,.05,0x4a5a60);for(let i=0;i<6;i++)F.b(1.6,.6+i*.24,2.03,1.7,.1,.05,ESC);for(const a of [1,2.2]){F.p('cil',a,2.7,-.6,.13,1.6,.13,0x4a4642);fumaca.push(F.w(a,4.5,-.6))}for(let i=0;i<8;i++)tambor(F,-5+(i%4)*.7,0,-.6+Math.floor(i/4)*.7,pk([0xa3312a,0xb59550]));for(let i=0;i<4;i++){const q=[-12,8,18,30][i];sag(F,[0,2.9,1],[q,5.6,6.6],.035,ESC,.8,8)}for(const s of [-1,1]){F.b(4.6+s*.7,0,.6,1.1,1.5,1,0x6f7a5c);F.p('lq',4.6+s*.7,1.15,1.11,.4,.12,.02,0xffffff)}luz(F,-1.4,2.4,2.8,'q',9,.9,1.7);F.p('lq',-1.4,2.3,2.1,.2,.16,.12,0xffffff);placa(F,1.6,2.25,2.06,2.6,'PERIGO: ENERGIA','#c79a34','#241f19',{rz:0})}
  /* memorial com velas */
  {const F=lugar(0,-61,0,0,true);F.p('terra',0,-.12,0,15,.2,8.4,0x5f6b48);for(let i=0;i<11;i++){const a=-6+(i%6)*2.4+(i>5?1.2:0),f=i>5?1.7:-1.2;ch(.5)?(F.b(a,0,f,.75,r(.7,1),.16,pk([0xaaa69a,0x96928a]),r(-.08,.08),0,r(-.05,.05))):(F.v([a,0,f],[a,1.15,f],.09,pk(MAD)),F.v([a-.32,.78,f],[a+.32,.78,f],.08,pk(MAD)));for(let k=0;k<2;k++)F.p('ico',a+r(-.35,.35),.12,f+.35,.1,.1,.1,pk([0xc9a43a,0xb5483c,0xd8cfe0,0x8a5f8c]));for(let k=0;k<2;k++){const u=a+r(-.4,.4);F.p('cil',u,.08,f+.55,.035,.14,.035,0xe6e1d0);LUZ.push({p:F.w(u,.3,f+.55),t:'fogo',r:k?.1:3.6,i:k?0:.6,h:.55})}}F.v([0,0,-3.2],[0,3.4,-3.2],.28,pk(MAD));for(let i=0;i<16;i++)F.p('pano',r(-.4,.4),.8+i*.15,-3.05+r(0,.1),.1,r(.4,.8),.02,pk(PANO),0,0,r(-.4,.4));placa(F,0,3.1,-3,4,'NINGUÉM FICA NO ESCURO','#33302a','#e8dfc6',{rz:0});for(const s of [-1,1])banco(F,s*5,3.7,2.4)}
  /* ferro-velho */
  {for(const [x,z,a,o] of [[33,-57,.4,{sucata:1}],[38,-61.5,2,{sucata:1}],[44,-57.5,1.2,{sucata:1,t:'van'}],[62,-60,.2,{sucata:1}],[67.5,-57,-.5,{sucata:1,t:'pickup',vazio:1}],[74,-61,1,{sucata:1}],[91,-60,0,{c:0x54707a}],[95,-60.2,.05,{t:'van'}],[99,-60,3.1,{}]])carro(x,z,a,o);const F=lugar(53,-60);for(let i=0;i<90;i++){const t=r(0,6.28),q=Math.sqrt(R())*4;F.b(Math.cos(t)*q,Math.max(0,2-q*.5)*r(.4,1),Math.sin(t)*q*.8,r(.4,1.8),r(.1,.8),r(.4,1.4),pk([...FER,...CHAPA,ESC,...TINTA]),r(0,3),r(-.6,.6),r(-.6,.6))}for(let i=0;i<14;i++)F.p('pneu',6+r(-1,1),.13+Math.floor(i/4)*.26,r(-1.5,1.5),1.05,1,1.05,0x232427);
    /* pórtico com corrente */for(const s of [-1,1]){F.v([s*5,-.2,-3.8],[s*5,5.2,0],.15,pk(FER));F.v([s*5,-.2,3.8],[s*5,5.2,0],.15,pk(FER))}F.v([-5.3,5.2,0],[5.3,5.2,0],.2,pk(FER));F.v([1,5.1,0],[1,3.4,0],.05,ESC);F.b(1,2.8,0,1.5,.6,2.6,0x8f3a30,.3,0,.08);placa(lugar(29.5,-54.6),0,1.6,0,2.6,'FERRO-VELHO','#8a5344','#efe2bd',{pe:1})}
  /* tiro ao alvo */
  {const F=lugar(127,-59,Math.PI/2,0,true);for(let i=0;i<4;i++){const a=-5+i*3.2;F.v([a,0,-7.6],[a,1,-7.6],.08,pk(MAD));F.p('cil',a,1.35,-7.6,.55,.05,.55,0xe6e1d4,0,1.57);F.p('cil',a,1.35,-7.56,.36,.05,.36,0xa3312a,0,1.57);F.p('cil',a,1.35,-7.52,.16,.05,.16,0xe6e1d4,0,1.57)}saco(F,-.2,0,-8.8,17,5);mesa(F,-.4,5,8,.8,pk(MAD),.95);for(let i=0;i<7;i++)F.b(-3.6+i*1.1,.95,5,.3,.2,.2,MIL,r(-.3,.3));F.p('ond',-.4,2.6,5.2,9,.05,3,pk(FER),0,-.08,0);for(const s of [-4.4,3.6])for(const q of [4,6.4])F.v([s,0,q],[s,2.65,q],.1,pk(MAD));F.p('lf',-.4,2.45,4.6,1.4,.05,.12,0xffffff);luz(F,-.4,2.4,4.6,'f',9,.8,1.5);luz(F,-.4,3,-6.4,'f',7,.8,.1)}

  /* ============================================================
     MIUDEZAS PELO PÁTIO INTEIRO
     ============================================================ */
  for(let i=0;i<9;i++){const z=-6+i*7.4;for(const s of [-1,1])if(ch(.5)){const F=lugar(s*4.7,z);const t=R();t<.3?saco(F,0,0,0,3,2):t<.55?vaso(F,0,0,0,4):t<.75?tambor(F,0,0,0):banco(F,0,0,1.8,1.57)}}
  for(const [x,z,a] of [[-58,-3,1.2],[8,-6.6,0],[29,20.4,.4],[82,-4.5,2.8],[84.5,25,1.5],[-12,19.6,.2]]){const F=lugar(x,z);const n=2+Math.floor(R()*3);for(let i=0;i<n;i++)bicicleta(F,0,i*.55,a);F.v([-.8,.0,-.4],[-.8,.8,-.4],.05,ACO);F.v([.8,0,-.4],[.8,.8,-.4],.05,ACO);F.v([-.8,.8,-.4],[.8,.8,-.4],.05,ACO)}
  for(const [x,z,a,o] of [[-120,-14.8,1.57,{sucata:0,teto:1}],[-46.5,-7.3,1.62,{t:'van',c:0x9a5b46,teto:1}],[28,-14.4,1.55,{}],[56,-14.5,-1.6,{t:'pickup'}],[-70,-46.5,1.57,{}],[70,-46.4,1.6,{t:'van'}],[-22,64,1.57,{t:'pickup'}]])carro(x,z,a,o);
  for(let i=0;i<170;i++){const x=r(-134,132),z=ch(.75)?r(-7,65):r(-66,-54);if(Math.abs(x)<5||(x<-83&&z>0))continue;const F=lugar(x,z);F.p('tufo',0,.0,0,r(.8,1.5),r(.6,1.2),r(.8,1.5),pk([0xc2cda0,0xa8b888,0xd6cf9a]),r(0,3));if(ch(.25))F.p('ico',r(-.6,.6),.05,r(-.6,.6),r(.1,.3),r(.08,.2),r(.1,.3),0x8d887c)}
  for(let i=0;i<14;i++)tambor(lugar(-140.2+(i%2)*.7+2,-9+Math.floor(i/2)*.7-38),0,0,0,pk([0x3a6090,0x37506e]));

  /* ============================================================
     LUZ UV: perímetro, portões e tinta que brilha
     ============================================================ */
  const LADO={s:[0,72,0],n:[0,-72,Math.PI],l:[146,0,Math.PI/2],o:[-146,0,-Math.PI/2]};
  const noMuro=(l,t,f=0)=>{const [bx,bz,q]=LADO[l],x=(l==='s'||l==='n')?t:bx,z=(l==='s'||l==='n')?bz:t,p=new V(0,0,f).applyAxisAngle(new V(0,1,0),q);return quadro(new M().makeRotationY(q).setPosition(x+p.x,g(x,z),z+p.z))};
  for(const [l,ts] of [['s',[-132,-118,-90,-76,-48,-34,34,48,60,86,102,118,132]],['n',[-132,-108,-72,-52,-14,8,26,62,80,126]],['l',[-58,-6,14,46,60]],['o',[-58,-18,30,60]]])for(const t of ts){const F=noMuro(l,t,-1.1);F.v([0,-.3,0],[0,5.6,0],.12,ch(.5)?ACO:pk(MAD));F.v([0,5.5,0],[0,5.75,1.9],.08,ACO);F.v([0,4.6,0],[0,5.6,1.1],.05,ACO);calha(F,0,5.5,2,1.5,0,11,.95);F.b(0,1.4,-.12,.34,.45,.16,0x8d9094);F.v([0,1.8,-.1],[0,5.5,-.08],.03,ESC)}
  for(const [l,t,w] of [['s',0,12],['n',110,10],['l',-32,10],['o',18,8]]){const F=noMuro(l,t,.45);calha(F,-w*.26,4.55,.2,w*.42,0,9,1);calha(F,w*.26,4.55,.2,w*.42,0,9,1);X.cortinas.push([F,w,4.4]);for(const s of [-1,1]){F.p('luv',s*(w/2+.45),.9,.3,.08,2.9,.08,0xffffff);LUZ.push({p:F.w(s*(w/2+.45),1.6,.4),t:'uv',r:6,i:.7,h:2.2,hb:.7},{p:F.w(s*(w/2+.45),3,.4),t:'uv',r:.1,i:0,h:2.2,hb:.7})}}
  for(const x of X.uvAntigas){const F=quadro(new M().makeTranslation(x.x,x.y,x.z));for(const q of [-.12,.12])F.p('luv',0,-.02,q,.95,.07,.07,0xffffff);LUZ.push({p:x.clone(),t:'uv',r:9,i:.8,h:2.4,hb:.7})}

  /* ---------- atlas das placas ---------- */
  {const n=PLA.length,co=2,li=Math.ceil(n/co),c=document.createElement('canvas');c.width=1024;c.height=li*64;const x=c.getContext('2d');const p=[],nn=[],uv=[],ix=[];PLA.forEach(([F,a,y,f,w,t,fu,te,rz,ry],i)=>{const X0=(i%co)*512,Y0=Math.floor(i/co)*64;x.fillStyle=fu;x.fillRect(X0,Y0,512,64);let s=50;do{s-=2;x.font=`700 ${s}px "Marker Felt","Arial Black","Roboto Condensed",sans-serif`}while(x.measureText(t).width>470);x.fillStyle=te;x.textAlign='center';x.textBaseline='middle';x.fillText(t,X0+256,Y0+34);for(let k=0;k<60;k++){x.fillStyle=`rgba(${R()<.5?'70,45,25':'25,25,22'},${R()*.22})`;x.fillRect(X0+R()*500,Y0+R()*60,2+R()*12,1+R()*3)}
      const m=new M().makeRotationFromEuler(new THREE.Euler(0,ry,rz,'YXZ')).setPosition(a+Math.sin(ry)*.012,y,f+Math.cos(ry)*.012).premultiply(F.base),h=w/8,o=p.length/3,N=new V(0,0,1).transformDirection(m);for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=new V(u*w/2,v*h/2,0).applyMatrix4(m);p.push(q.x,q.y,q.z);nn.push(N.x,N.y,N.z);uv.push((X0+(u+1)*256)/1024,1-(Y0+(1-v)*32)/c.height)}ix.push(o,o+1,o+2,o,o+2,o+3)});
    const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));b.setIndex(ix);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(b,new THREE.MeshStandardMaterial({map:t,roughness:.9,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=true;novo.add(m)}

  /* ---------- feixes, cortinas UV e pichações fluorescentes (só com as luzes acesas) ---------- */
  const noite=new THREE.Group();novo.add(noite);const ad={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide};
  {const q=new THREE.CylinderGeometry(.12,1,1,18,1,true).translate(0,-.5,0),n=q.attributes.position,c=new Float32Array(n.count*3);for(let i=0;i<n.count;i++)c.fill(n.getY(i)>-.5?1:0,i*3,i*3+3);q.setAttribute('color',new THREE.BufferAttribute(c,3));const im=new THREE.InstancedMesh(q,new THREE.MeshBasicMaterial({...ad,vertexColors:true,opacity:.16}),cones.length);cones.forEach(([p,t,h,s],i)=>{im.setMatrixAt(i,new M().makeScale(s,h,s).setPosition(p));im.setColorAt(i,cor.set(t==='f'?0xbcd6ff:0xffb060))});im.frustumCulled=false;im.renderOrder=6;noite.add(im)}
  const cort=[];{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');for(let i=0;i<256;i+=2){const h=x.createLinearGradient(0,0,0,128),a=.25+.5*Math.abs(Math.sin(i*.13)*Math.sin(i*.047+1))+R()*.12;h.addColorStop(0,`rgba(150,95,255,${a})`);h.addColorStop(.5,`rgba(105,50,255,${a*.45})`);h.addColorStop(1,'rgba(70,20,220,0)');x.fillStyle=h;x.fillRect(i,0,2,128)}const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;for(const [F,w,h] of X.cortinas)for(const f of [.15,.55]){const tt=t.clone();tt.needsUpdate=true;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h).translate(0,h/2,f),new THREE.MeshBasicMaterial({...ad,map:tt,opacity:.6}));m.matrixAutoUpdate=false;m.matrix.copy(F.base);m.renderOrder=7;noite.add(m);cort.push(tt)}}
  {/* tinta UV */const D=[['#39ff9c','LUZ = VIDA'],['#ff4fd0','→  ENTRE'],['#58d8ff','VOCÊ ESTÁ SEGURO'],['#e8ff52','← PORTÃO SUL'],['#ff8a3c','FIQUE NA LUZ'],['#39ff9c','SOL']];const c=document.createElement('canvas');c.width=1024;c.height=1024;const x=c.getContext('2d');D.forEach(([k,t],i)=>{const y=i*128;x.save();x.shadowColor=k;x.shadowBlur=26;x.strokeStyle=x.fillStyle=k;x.lineWidth=9;if(t==='SOL'){}else{x.font='700 84px "Marker Felt","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';let s=84;while(x.measureText(t).width>900){s-=4;x.font=`700 ${s}px "Marker Felt","Arial Black",sans-serif`}x.fillText(t,512,y+66)}x.restore()});
    x.save();x.translate(0,768);for(const [k,cx] of [['#39ff9c',128],['#ff4fd0',384],['#58d8ff',640],['#e8ff52',896]]){x.shadowColor=k;x.shadowBlur=22;x.strokeStyle=x.fillStyle=k;x.lineWidth=9;x.lineCap='round';if(cx===128){x.beginPath();x.arc(cx,128,38,0,7);x.stroke();for(let i=0;i<10;i++){const a=i*.628;x.beginPath();x.moveTo(cx+Math.cos(a)*56,128+Math.sin(a)*56);x.lineTo(cx+Math.cos(a)*88,128+Math.sin(a)*88);x.stroke()}}else if(cx===384){x.beginPath();x.ellipse(cx,140,30,36,0,0,7);x.fill();for(let i=0;i<5;i++){const a=-2.5+i*.47;x.beginPath();x.moveTo(cx+Math.cos(a)*36,140+Math.sin(a)*40);x.lineTo(cx+Math.cos(a)*78,140+Math.sin(a)*86);x.lineWidth=17;x.stroke()}}else if(cx===640){x.beginPath();x.moveTo(cx-80,128);x.quadraticCurveTo(cx,40,cx+80,128);x.quadraticCurveTo(cx,216,cx-80,128);x.stroke();x.beginPath();x.arc(cx,128,24,0,7);x.fill()}else{x.beginPath();x.moveTo(cx-70,170);x.lineTo(cx,80);x.lineTo(cx+70,170);x.moveTo(cx-70,215);x.lineTo(cx,125);x.lineTo(cx+70,215);x.stroke()}}x.restore();
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const p=[],uv=[],ix=[];const poe=(F,a,y,f,w,h,u0,v0,u1,v1,ch2)=>{const o=p.length/3;for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){const q=ch2?F.w(a+(i-.5)*w,y,f-(j-.5)*h):F.w(a+(i-.5)*w,y+(j-.5)*h,f);p.push(q.x,q.y,q.z);uv.push(u0+(u1-u0)*i,1-(v1+(v0-v1)*j))}ix.push(o,o+1,o+2,o,o+2,o+3)};const lin=(F,k,a,y,f,w)=>poe(F,a,y,f,w,w/8,0,k/8,1,(k+1)/8),sim=(F,k,a,y,f,w,ch2)=>poe(F,a,y,f,w,w,k/4,.75,(k+1)/4,1,ch2);
    const B=X.B;lin(B[1].F.S,0,-14.5,5.2,.32,7);lin(B[0].F.S,2,-10,5.3,.32,7.5);lin(B[2].F.S,4,-19,5,.32,6.5);sim(B[0].F.O,0,0,3.4,.2,4.6);sim(B[2].F.L,2,0,12.6,.2,3.4);sim(B[1].F.O,1,-3,6,.2,3.6);sim(B[1].F.L,2,3,6,.2,3.8);sim(B[0].F.L,3,-3.5,6,.2,3.4);sim(B[2].F.O,1,3,5.4,.2,3.6);for(let i=0;i<7;i++)sim(lugar(0,50-i*8.5),3,0,.09,0,2.6,true);sim(lugar(-24,-4.2),0,0,.1,0,4,true);for(const [l,q,k,s] of [['s',-24,0,1],['s',30,4,1],['n',-40,2,1],['n',50,0,1],['l',4,4,1],['o',-30,2,1]])lin(noMuro(l,q,1.75),k,0,2.2,0,5.4);sim(noMuro('s',-9.5,1.1),1,0,1.5,0,1.7);
    const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));b.setIndex(ix);const m=new THREE.Mesh(b,new THREE.MeshBasicMaterial({...ad,map:t,opacity:.95,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.renderOrder=5;noite.add(m)}

  return {noite,acende(v){G.lq[1].emissiveIntensity=v*2.4;G.lf[1].emissiveIntensity=v*2.1;G.luv[1].emissiveIntensity=v*2.8;noite.visible=v>0},anima(t){cort.forEach((q,i)=>{q.offset.x=(i%2?1:-1)*t*.018})}};
};
/* ============================================================
   INTERIORES dos andares da Base. Modelado e iluminado no Blender (Cycles):
   in/ANDAR.bin traz a malha com a luz já calculada em cada vértice (dia e noite);
   in/ANDAR_dia/noite.webp é a luz no chão. Só baixa quando se entra no andar.
   ============================================================ */
const montarInterior=function({andares,origem,W,DP,novo}){
  const S=1.5,CORTE=1.905,V=THREE.Vector3,todos=new THREE.Group();todos.name='interior';novo.add(todos);
  const wx=x=>-W/2+x*S,wz=y=>-DP/2+y*S,dia={value:1},forca={value:1};
  /* brilho: [reflexo, metal] por material */
  const BR={cromo:[.9,1],metal:[.35,.7],ceramica:[.5,0],vidro_cor:[.5,0],vidro:[.6,0],agua:[.6,0],oleo:[.8,0],azulejo:[.16,0],liso:[.1,0],lata:[.13,.1],couro:[.08,0],madeira:[.09,0],tabuas:[.1,0],tabuas_gastas:[.05,0],folha:[.08,0]},IMG={cromo:'metal',ceramica:'liso'},SEM=['emite','emite_uv','emite_fraco','abajur','vidro','vidro_cor','agua','oleo'];
  const vs=`attribute vec4 tinta,ld,ln;uniform vec4 uvE;varying vec2 vU,vP;varying vec3 vT,vD,vN,vNo,vW;
    void main(){vU=uv*uvE.zw+uvE.xy;vec3 p=position*36.;vP=vec2((p.x+33.)/66.,(p.z+7.5)/15.);vT=pow(tinta.rgb,vec3(2.2));vD=ld.rgb*ld.rgb*4.;vN=ln.rgb*ln.rgb*4.;vNo=normal;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const fs=`uniform sampler2D tx,ldT,lnT;uniform float dia,forca,refl,met,alfa,emi;varying vec2 vU,vP;varying vec3 vT,vD,vN,vNo,vW;
    void main(){vec3 c=vT;
    #ifdef TEX
      c*=texture2D(tx,vU).rgb;
    #endif
    #ifdef PISO
      vec3 a=texture2D(ldT,vP).rgb,b=texture2D(lnT,vP).rgb;vec3 l=mix(b*b,a*a,dia)*4.;
    #else
      vec3 l=mix(vN,vD,dia);
    #endif
      vec3 n=normalize(vNo),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float f=pow(1.-max(dot(n,v),0.),4.),e=.12+.75*smoothstep(-.2,.9,r.y)+1.1*pow(max(dot(r,normalize(vec3(.25,.9,.3))),0.),26.);
      vec3 s=l*e*refl*(met>.5?c*1.6:vec3(.35+.65*f));vec3 o=c*l*(1.-met*.6)+s;
      if(emi>0.)o=mix(o,c*emi*mix(1.25,1.,dia),emi>.95?1.:.6);
      gl_FragColor=vec4(o*forca,alfa+(alfa<1.?f*.4:0.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const pedidos={},texs={},ld=new THREE.TextureLoader(),tex=f=>new Promise((k,e)=>ld.load(f,t=>{t.colorSpace=THREE.NoColorSpace;k(t)},undefined,e));
  const imgT=m=>texs[m]||(texs[m]=tex(PASTA+'i_'+m+'.webp'+VER).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}));
  async function baixa(id,grupo,aviso){
    const r=await fetch(PASTA+'in/'+id+'.bin'+VER);if(!r.ok)throw 0;let b=await r.arrayBuffer();aviso&&aviso('montando os quartos…');
    const q=new Uint8Array(b,0,2);if(q[0]===0x1f&&q[1]===0x8b)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const h=new DataView(b).getUint32(0,true),cab=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,h))),mt={},B=new Uint8Array(b);let z=4+h;
    /* malha gravada como diferença entre vizinhos, um byte de cada vez (tools/cidade/base3d/empacota.py) */
    const le=(T,n,w)=>{const k=T.BYTES_PER_ELEMENT,s=new T(n*w),N=n*w;for(let j=0;j<w;j++){let v=0;for(let i=0;i<n;i++){const p=z+j*n+i;let q=B[p];if(k>1)q|=B[p+N]<<8;if(k>2)q=(q|B[p+2*N]<<16|B[p+3*N]<<24)>>>0;v+=(q>>>1)^-(q&1);s[i*w+j]=v}}z+=N*k;return s};
    const [a,n]=await Promise.all([`${PASTA}in/${id}_dia.webp${VER}`,`${PASTA}in/${id}_noite.webp${VER}`].map(tex));for(const t of [a,n]){t.flipY=true;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.flipY=false;t.needsUpdate=true}
    const imgs={};await Promise.all([...new Set(cab.map(c=>c.m.replace('piso:','')).filter(m=>!SEM.includes(m)).map(m=>IMG[m]||m))].map(async m=>{imgs[m]=await imgT(m)}));
    const tris=[];for(const c of cab){const piso=c.m.startsWith('piso:'),m=c.m.replace('piso:',''),im=imgs[IMG[m]||m],[re,me]=BR[m]||[.03,0],g=new THREE.BufferGeometry(),N=c.n,A=(T,k)=>new THREE.BufferAttribute(le(T,N,k),k,true);
      g.setAttribute('position',A(Int16Array,4));g.setAttribute('normal',A(Int8Array,4));g.setAttribute('uv',A(Uint16Array,2));g.setAttribute('tinta',A(Uint8Array,4));g.setAttribute('ld',A(Uint8Array,4));g.setAttribute('ln',A(Uint8Array,4));g.setIndex(new THREE.BufferAttribute((q=>c.g?q:new Uint16Array(q))(le(Uint32Array,c.i,1)),1));
      g.boundingBox=new THREE.Box3(new V(c.c[0],c.c[1],c.c[2]),new V(c.c[3],c.c[4],c.c[5]));g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
      const vid=m==='vidro',emi={emite:2.2,emite_uv:2.6,emite_fraco:.8,abajur:.9,tela:1.4}[m]||0,def={};if(im)def.TEX=1;if(piso)def.PISO=1;
      const M=new THREE.ShaderMaterial({defines:def,uniforms:{tx:{value:im||null},ldT:{value:a},lnT:{value:n},dia,forca,refl:{value:re},met:{value:me},alfa:{value:vid?.16:m==='vidro_cor'?.86:1},emi:{value:emi},uvE:{value:new THREE.Vector4(...c.uv)}},vertexShader:vs,fragmentShader:fs,side:THREE.DoubleSide,transparent:vid||m==='vidro_cor',depthWrite:!vid});
      const o=new THREE.Mesh(g,M);o.renderOrder=vid?4:m==='vidro_cor'?3:0;o.matrixAutoUpdate=false;grupo.add(o);tris.push(c.i/3)}
    grupo.updateMatrixWorld(true);return tris.reduce((x,y)=>x+y,0)}
  /* andar = {id, b: prédio (0 a 2), fl, titulo, salas:[[id, nome, dono, x, y, w, h]]} */
  const lista=andares.map(a=>{const O=origem(a.b,a.fl),grupo=new THREE.Group();grupo.position.copy(O);grupo.visible=false;todos.add(grupo);
    return {...a,O,grupo,salas:a.salas.map(([id,nome,dono,x,y,w,h])=>({id,nome,dono,p:new V(O.x+wx(x+w/2),O.y,O.z+wz(y+h/2)),w:w*S,d:h*S,sul:y>5}))}});
  return {CORTE,lista,luz(n){dia.value=n===1?0:n===2?.45:1;forca.value=n===1?1.9:.88},
    carrega(a,aviso){return pedidos[a.id]||(pedidos[a.id]=baixa(a.id,a.grupo,aviso).catch(e=>{delete pedidos[a.id];throw e}))},
    /* só um andar na memória de vídeo por vez */
    solta(a){a.grupo.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const k of ['ldT','lnT'])o.material.uniforms[k].value.dispose();o.material.dispose()}});a.grupo.clear();delete pedidos[a.id]}};
};
/* ============================================================
   PRÉDIOS da Base dos Sobreviventes: por fora e por dentro
   Troca a caixa com fachada pintada por prédios em módulos de 3 m (painel, janela,
   laje, paredes internas), com explosões esculpidas, consertos, andaimes e 4 pontes.
   A cobertura original não é tocada. Quadro local: a = ao longo, y = altura, f = para fora.
   ============================================================ */
const montarPredios=function({D,hAt,novo,kit,glowT,LUZ,uvAntigas,andares}){
  let sd=9177;const R=()=>{sd|=0;sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const r=(a,b)=>a+R()*(b-a),pk=a=>a[Math.floor(R()*a.length)],ch=p=>R()<p;
  const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4,UP=new V(0,1,0);
  const FER=[0x9a5e42,0xa86e50,0x7e5846,0x6e625a],CHAPA=[0x7c97a0,0x9d998c,0xaa8f5c,0x8d9094,0x6f8576,0xa4705a],MAD=[0x8a6a48,0x745638,0x9b7d58,0x5e4a35],MADN=[0xc29a66,0xb58d5a,0xcfab78],TINTA=[0x8f3a30,0x3f6382,0xc9c4b4,0x4f6b52,0xb08b3c],PANO=[0xb5483c,0x4a7ba0,0xd8cfb8,0x7a9a62,0xc99a45,0x8a5f8c,0xe2ddd0,0x4d5f78],SACO=[0xa3946f,0x96875f,0xaea07c],LONA=[0x4b7090,0x5d8199,0x62785f,0xad7e50],ACO=0x7d8186,ESC=0x2f3235,CONC=0xa9a59b,TIJ=[0xa4553c,0x964a34,0xb2644a,0x8a4532],BLOCO=[0xb7b3a8,0xa8a499,0xc4c0b5];
  const FL=3.05,TER=4.2,BAY=3;

  /* ---------- listas ---------- */
  let mudo=false;const L={},cor=new THREE.Color();
  const poe=(k,m,c,v=.08,esc=1)=>{cor.set(c);const q=(1+(R()*2-1)*v)*esc;if(!mudo)(L[k]||(L[k]=[])).push([m,cor.r*q,cor.g*q,cor.b*q])};
  const e=new THREE.Euler(0,0,0,'YXZ'),qq=new Q();
  const quadro=base=>{const F={base,
    p(k,a,y,f,w,h,d,c,ry=0,rx=0,rz=0,v,s){e.set(rx,ry,rz);poe(k,new M().compose(new V(a,y,f),qq.setFromEuler(e),new V(w,h,d)).premultiply(base),c,v,s);return F},
    b(...z){return F.p('box',...z)},
    v(A,B,th,c,k='box',t2=th){const i=new V(...A),d=new V(...B).sub(i),n=d.length();poe(k,new M().compose(i,qq.setFromUnitVectors(UP,d.normalize()),new V(th,n,t2)).premultiply(base),c);return F},
    w(a,y,f){return new V(a,y,f).applyMatrix4(base)}};return F};

  /* ---------- prédios, faces e explosões ---------- */
  const B=D.B.map((b,i)=>({...b,i,z:b.v,H:b.h,O:new V(b.u,b.y,b.v)}));
  B[0].cor=0xcdc6b4;B[0].ac=0x9c6a5f;B[1].cor=0xc9c0a6;B[1].ac=0x6d8296;B[2].cor=0xb9bfc0;B[2].ac=0x788c78;
  const W=66,DP=15,yAnd=k=>k===0?0:TER+(k-1)*FL,hAnd=k=>k===0?TER:FL;
  const FACE={S:[0,0,DP/2,W],N:[Math.PI,0,-DP/2,W],L:[Math.PI/2,W/2,0,DP],O:[-Math.PI/2,-W/2,0,DP]};
  /* [prédio, face, a, y, raio, conserto] — só andares altos, no máximo 3 por prédio, longe do topo */
  const EXP=[[0,'S',13.5,17.4,4.5,'tijolo'],[0,'N',15,19.4,4,'balancim'],[1,'S',-18.5,20.4,4.9,'andaime'],[1,'S',19.5,14.8,3.5,'remendo'],[1,'N',-7,20.6,4.4,'aberto'],[2,'S',-9.5,18,5,'madeira'],[2,'L',.6,17.4,3.1,'chapas']];
  for(const b of B){b.F={};for(const k in FACE){const [g,x,z]=FACE[k];const F=quadro(new M().makeRotationY(g).setPosition(b.u+x,b.y,b.z+z));F.k=k;F.L=FACE[k][3];b.F[k]=F}
    b.I=quadro(new M().makeTranslation(b.u,b.y,b.z));
    b.X=EXP.filter(q=>q[0]===b.i).map(([,f,a,y,rr,t])=>({f,a,y,r:rr,t,c:b.F[f].w(a,y,-.9)}));
    for(const F of [b.I,...Object.values(b.F)]){const inv=F.base.clone().invert();F.X=b.X.map(x=>({c:x.c.clone().applyMatrix4(inv),r:x.r,kx:F.k||x.f!=='L'?1:1.5,kz:F.k?(F.k===x.f?1.5:1):x.f==='L'?1:1.5}))}}
  const ruido=(x,y,z)=>{const s=Math.sin(x*12.99+y*78.23+z*37.7)*43758.5;return s-Math.floor(s)};
  const perto=(F,a,y,f)=>{let m=9;for(const x of F.X)m=Math.min(m,Math.hypot((a-x.c.x)*x.kx,y-x.c.y,(f-x.c.z)*x.kz)/x.r);return m};   // 1 = borda do buraco
  const fulig=q=>q>2.1?1:.34+.66*Math.pow(Math.max(0,(q-.95)/1.15),.8);
  /* caixa que se parte em pedaços onde a explosão passou */
  function bloco(F,a0,a1,y0,y1,f0,f1,c,k='box',s=1){
    const da=a1-a0,dy=y1-y0,df=f1-f0,ca=(a0+a1)/2,cy=(y0+y1)/2,cf=(f0+f1)/2;let toca=false;
    for(const x of F.X){const dx=Math.max(a0-x.c.x,0,x.c.x-a1),ey=Math.max(y0-x.c.y,0,x.c.y-y1),ez=Math.max(f0-x.c.z,0,x.c.z-f1);if(Math.hypot(dx*x.kx,ey,ez*x.kz)<x.r*1.12){toca=true;break}}
    if(!toca){F.p(k,ca,y0,cf,da,dy,df,c,0,0,0,.03,s*fulig(perto(F,ca,cy,cf)));return}
    const m=Math.max(da,dy,df);
    if(m<=.62){const n=perto(F,ca,cy,cf);if(n<.84+.3*ruido(ca,cy,cf))return;const t=n<1.15?.1:0;F.b(ca,y0,cf,da*1.02,dy*1.02,df,c,r(-t,t),r(-t,t),r(-t,t),.1,s*fulig(n));return}
    const cut=(u0,u1)=>(u0+u1)/2;
    if(m===da){const h=cut(a0,a1);bloco(F,a0,h,y0,y1,f0,f1,c,'box',s);bloco(F,h,a1,y0,y1,f0,f1,c,'box',s)}
    else if(m===dy){const h=cut(y0,y1);bloco(F,a0,a1,y0,h,f0,f1,c,'box',s);bloco(F,a0,a1,h,y1,f0,f1,c,'box',s)}
    else{const h=cut(f0,f1);bloco(F,a0,a1,y0,y1,f0,h,c,'box',s);bloco(F,a0,a1,y0,y1,h,f1,c,'box',s)}}

  /* ---------- gente, plantas e tralhas ---------- */
  const luz=[],bulbos=[],fumaca=[],solda=[];
  /* sem pessoas: sorteia igual, mas não desenha (mantém o resto no lugar) */
  const gente=(F,a,y,f,g=0,o={})=>{mudo=true;const c=o.c??pk([0x4b5340,0x5a4a3c,0x3b4450,0x7a4038,0x8a7a4a,0x5b6f7a]),s=Math.sin(g),k=Math.cos(g);F.b(a,y,f,.42,.82,.3,pk([0x33363c,0x47412f,0x3a4658]),g);F.b(a,y+.8,f,.5,.6,.32,c,g,o.curva||0);F.b(a+s*(o.curva||0)*.5,y+1.42,f+k*(o.curva||0)*.5,.24,.26,.24,pk([0xc79a78,0x9a6b4c,0xd9b08e,0x7a5238]),g);
    F.b(a+s*(o.curva||0)*.5,y+1.6,f+k*(o.curva||0)*.5,.29,.13,.29,o.obra?0xd9a72c:pk([0x2a2420,0x5a3f2a,0x8a6a45,0x1e1c1c]),g);if(o.obra)F.v([a+k*.3,y+1.3,f-s*.3],[a+s*.55+k*.2,y+1.05,f+k*.55-s*.2],.1,c);mudo=false};
  const vaso=(F,a,y,f,n=2)=>{F.b(a,y,f,.2+n*.22,.2,.24,pk([0x9a5a3c,0x7a5a40,0x4f6b52,0xb0a890]));for(let i=0;i<n+1;i++)F.p('ico',a+(i-n/2)*.24,y+.32+r(0,.12),f+r(-.05,.05),r(.13,.22),r(.14,.3),r(.13,.2),pk([0x5c7c3c,0x4d6d38,0x7a9446,0x6a8a50]),r(0,3))};
  const varal=(F,a0,a1,y,f)=>{F.v([a0,y,f],[a1,y,f],.02,ESC);for(let a=a0+.25;a<a1-.2;a+=r(.38,.62)){const h=r(.4,.8);F.b(a,y-h,f,r(.28,.46),h,.025,pk(PANO),r(-.12,.12),r(-.08,.08),r(-.04,.04))}};
  const saco=(F,a,y,f,n,m)=>{for(let j=0;j<m;j++)for(let i=0;i<n-j;i++)F.b(a+(i-(n-j-1)/2)*.68,y+j*.25,f+r(-.05,.05),.66,.27,.4,pk(SACO),r(-.1,.1),0,r(-.05,.05))};
  const sag=(F,A,Z,th,c,q=.6,n=6)=>{let p=A;for(let i=1;i<=n;i++){const t=i/n,z=[0,1,2].map(j=>A[j]+(Z[j]-A[j])*t);z[1]-=q*4*t*(1-t);F.v(p,z,th,c);p=z}};
  const escada=(F,a,y0,y1,f0,f1)=>{for(const s of [-.22,.22])F.v([a+s,y0,f0],[a+s,y1+.6,f1],.06,pk(MADN));for(let y=.3;y<y1-y0;y+=.36){const t=y/(y1-y0+.6);F.b(a,y0+y,f0+(f1-f0)*t,.46,.05,.05,pk(MADN))}};

  /* ---------- janelas ---------- */
  const JAN={jan:[1.7,1.5,.88],porta:[1.9,2.3,.04]};
  function janela(F,a,y,tp,est,esc,s=1,o={}){const [w,h0,p0]=JAN[tp],h=h0*esc,p=y+p0*esc;
    if(est!=='vazio'||ch(.5))F.p(tp==='jan'?'cx_jan':'cx_porta',a,p,-.13,1,esc,1,o.cx??pk([0xd8d4c8,0xc9c2b0,0x8a6a4c,0xb7bdb9,0x6f8f8a]),0,0,0,.08,s);
    if(est==='vidro'||est==='cortina')F.p('vidro',a,p,-.15,w,h,1,0xffffff);
    if(est==='cortina'){const c=pk(PANO),t=R();if(t<.35)F.b(a,p,-.3,w,h,.03,c);else if(t<.75){F.b(a-w*.33,p,-.3,w*.32,h,.05,c);F.b(a+w*.33,p,-.3,w*.32,h,.05,c)}else F.b(a,p+h*.45,-.3,w,h*.55,.03,c)}
    if(est==='caco')F.p('caco',a,p,-.15,w*(ch(.5)?1:-1),h,1,0xffffff);
    if(est==='tabua'){const n=3+Math.floor(R()*2);for(let i=0;i<n;i++)F.p('tab',a+r(-.06,.06),p+(i+.12)*h/n,.03+r(0,.03),w*r(1,1.2),.24,.04,pk(ch(.5)?MAD:MADN),0,0,r(-.09,.09))}
    if(est==='plast'){F.b(a,p-.04,-.04,w+.12,h+.08,.02,pk([0xc9d6d8,0xb9cdd4,0xd6d6cc]),0,0,0,.05,.9);F.v([a-w/2,p,-.02],[a+w/2,p+h,-.02],.05,0x9aa3a0);F.v([a+w/2,p,-.02],[a-w/2,p+h,-.02],.05,0x9aa3a0)}
    if(est==='lata')F.p('ond',a,p-.1,.03,w+.2,h+r(.05,.3),.04,ch(.5)?pk(FER):pk(CHAPA),0,0,r(-.05,.05));
    if(o.luz)luz.push([F.w(a,p+h/2,-.34),F,w,h,o.luz])}
  const sorteio=(k,b)=>{const t=R(),q=k;                       // de baixo para cima: recuperado → destruído
    const P=q<.45?[['vidro',.36],['cortina',.4],['plast',.08],['tabua',.07],['lata',.04],['caco',.05]]:q<.75?[['vidro',.24],['cortina',.24],['plast',.16],['tabua',.14],['caco',.14],['lata',.05],['vazio',.03]]:[['vidro',.14],['cortina',.08],['plast',.2],['tabua',.17],['caco',.25],['vazio',.12],['lata',.04]];
    let s=0;for(const [n,p] of P){s+=p;if(t<s)return n}return 'vidro'};

  /* ---------- varandas ---------- */
  function varanda(F,b,a,y,q){const s=fulig(perto(F,a,y+1,.5));if(q<1.12){if(ch(.5)){F.b(a+.6,y-.5,.3,1.3,.14,1,CONC,0,.35,-.4,.1,.6);for(let i=0;i<4;i++)F.v([a+r(-.4,1),y-.1,.2],[a+r(-.6,1.2),y-r(.4,.9),r(.6,1.2)],.03,pk(FER))}return}
    F.b(a,y-.14,.58,2.75,.16,1.2,CONC,0,0,0,.06,s);const t=R();
    if(t<.34)F.p('grade',a,y+.02,1.12,1,1,1,pk([0x5f7a80,0x7d8186,0x8c5a42]),0,0,0,.1,s);
    else if(t<.56)F.b(a,y+.02,1.13,2.7,.95,.08,b.ac,0,0,0,.12,s*.85);
    else if(t<.76){for(let i=0;i<3;i++)F.p(ch(.55)?'ond':'tab',a-.9+i*.9,y,1.14+.02*i,.98,r(.85,1.15),.04,ch(.5)?pk(CHAPA):pk(MAD),0,0,r(-.05,.05))}
    else{/* varanda fechada com janelas reaproveitadas */F.b(a,y+.02,1.12,2.7,.9,.07,pk([...CHAPA,...MADN]));for(const u of [-.68,.68]){F.p('cx_jan',a+u,y+.95,1.12,.76,1.05,1,pk([0xd8d4c8,0x8a6a4c,0x6f8f8a]));F.p('vidro',a+u,y+.95,1.12,1.28,1.55,1,0xffffff)}for(const u of [-1.33,1.33])F.b(a+u,y,.58,.05,2.5,1.1,pk(CHAPA));F.p('ond',a,y+2.52,.62,3,.05,1.4,pk(FER),0,.1,0);return}
    if(t<.56)for(const u of [-1.33,1.33])F.b(a+u,y+.02,.58,.06,.95,1.1,t<.34?0x6f7a7c:b.ac,0,0,0,.1,s*.85);
    if(q>1.6){if(ch(.55))varal(F,a-1.2,a+1.2,y+2.1,1);if(ch(.5))vaso(F,a+r(-1,1),y+.95,1.13,2);if(ch(.3))vaso(F,a+r(-1,1),y+.02,.75,1);if(ch(.17))gente(F,a+r(-.7,.7),y+.02,.62,r(-.5,.5));if(ch(.16))F.b(a+.5,y+.35,1.3,1.4,.85,.04,0x1d2c48,0,.45,0);if(ch(.14))F.p('cil',a-1,y,.6,.28,.8,.28,pk(TINTA))}}

  /* ============================================================
     CORPO DOS PRÉDIOS
     ============================================================ */
  const ESC_BAY=[3,10,11,18],VAR_S=[1,6,8,13,15,20],VAR_N=[1,5,8,13,16,20];
  const PONTES=[[0,1,4,'conteiner'],[0,1,7,'corda'],[1,2,5,'onibus'],[1,2,8,'treliça']];
  const temPonte=(b,k,fl)=>PONTES.some(([i,j,f])=>f===fl&&((k==='L'&&i===b.i)||(k==='O'&&j===b.i)));
  for(const b of B){
    for(const k in b.F){const F=b.F[k],n=Math.round(F.L/BAY),longo=F.L===W;
      for(let fl=0;fl<b.n;fl++){const y=yAnd(fl),h=hAnd(fl),es=h/FL,kq=fl/(b.n-1);
        for(let i=0;i<n;i++){const a=-F.L/2+(i+.5)*BAY,cb=longo&&k==='N'?n-1-i:i,esca=longo&&ESC_BAY.includes(cb);
          let tp='jan';const pon=!longo&&temPonte(b,k,fl)&&(k==='L'?i===1:i===3);
          if(longo){if((k==='S'?VAR_S:VAR_N).includes(i)&&fl>0)tp='porta';if(fl===0&&k==='S'&&(i===10||i===11||i===3||i===18))tp='vao'}
          else if(pon)tp='porta';else if((b.i===0&&k==='O')||(b.i===2&&k==='L'&&fl<4)||i===0||i===4||(i!==2&&ch(.6)))tp='cego';
          const q=perto(F,a,y+h/2,0),per=(()=>{for(const x of F.X){const dx=Math.max(0,Math.abs(a-x.c.x)-1.5),dy=Math.max(0,Math.abs(y+h/2-x.c.y)-h/2);if(Math.hypot(dx,dy,x.c.z*x.kz)<x.r*1.14)return true}return false})();
          let c=esca?b.ac:b.cor;if(!esca&&fl>0&&ch(.035))c=pk([0xb9a684,0x9fae9c,0xc0a08c]);const s=fulig(q)*(1-.1*(1-Math.abs(kq*2-1))*R())*(fl===0?.9:1);
          const [ow,oh0,op0]=tp==='vao'?[2.4,2.35,0]:JAN[tp]||[0,0,0],oh=oh0*(tp==='vao'?1:es),op=op0*(tp==='vao'?1:es);
          if(per||tp==='vao'){                                    // módulo recortado
            if(tp==='cego')bloco(F,a-1.5,a+1.5,y,y+h,-.25,0,c);else{
              if(op>.1)bloco(F,a-ow/2,a+ow/2,y,y+op,-.25,0,c);bloco(F,a-ow/2,a+ow/2,y+op+oh,y+h,-.25,0,c);bloco(F,a-1.5,a-ow/2,y,y+h,-.25,0,c);bloco(F,a+ow/2,a+1.5,y,y+h,-.25,0,c)}
            if(tp!=='cego'&&tp!=='vao'&&q>1.32)janela(F,a,y,tp,pk(['caco','vazio','caco','tabua']),es,s)}
          else{const t=R(),vv=q<1.8?(t<.5?pk([2,4,5]):1):kq<.4?(t<.36?0:t<.7?1:t<.77?pk([2,4,5]):3):(t<.22?0:t<.66?1:t<.86?pk([2,4,5]):3);
            F.p(tp+vv,a,y,0,1,es,1,c,0,0,0,.045,s);
            if(tp!=='cego'){let est=pon?'vazio':sorteio(kq,b);if(q<1.75)est=pk(['caco','vazio','tabua','plast','caco']);if(fl===0)est=pk(['tabua','lata','lata','vidro','tabua']);if(b.i===2&&fl>5&&est==='cortina'&&ch(.6))est='lata';
              const acesa=(est==='vidro'||est==='cortina'||est==='plast')&&ch(kq<.45?.5:kq<.75?.3:.1)?(b.i===2&&fl>5?'uv':ch(.8)?'q':'f'):0;janela(F,a,y,tp,est,es,s,{luz:acesa});
              if(fl===0){for(let u=-.7;u<=.7;u+=.28)F.v([a+u,y+op-.05,.06],[a+u,y+op+oh+.05,.06],.035,pk(FER))}
              if(longo&&tp==='jan'&&fl>0&&q>1.7){const z=R();if(z<.06){F.b(a+.2,y+.42,.28,.8,.52,.45,0xc9c7bd,0,0,0,.1,.9);F.b(a+.2,y+.5,.515,.5,.36,.02,ESC);if(ch(.6))F.v([a+.2,y+.42,.3],[a+.2+r(-.2,.2),y-1.6,.1],.03,0x55524c)}
                else if(z<.14)vaso(F,a+r(-.3,.3),y+op,.14,2);else if(z<.2)varal(F,a-1.1,a+1.1,y+op-.08,.55);
                else if(z<.225){F.p('cil',a+.9,y+1.7,.35,.36,.05,.36,0xc8c6bf,0,1.1,.3);F.v([a+.9,y+1.5,0],[a+.9,y+1.7,.35],.04,ESC)}
                else if(z<.25&&est!=='tabua'&&est!=='lata')gente(F,a+.1,y+op-.75,-.42,0);
                else if(z<.262){/* fogão a lenha com chaminé na janela */F.v([a+.5,y+op+.95,-.2],[a+.5,y+op+.95,.38],.16,0x55514c,'box');F.p('cil',a+.5,y+op+.9,.42,.085,1.7,.085,0x4a4642);F.p('cone',a+.5,y+op+2.6,.42,.17,.14,.17,0x4a4642);fumaca.push(F.w(a+.5,y+op+2.8,.42));F.b(a,y+op+1.4,.02,1.7,.12,.12,0x3a352f,0,0,0,.05,.5)}
                else if(z<.3&&kq<.7){F.b(a,y+.15,.5,1.5,.95,.04,0x1d2c48,0,.4,0);F.v([a-.6,y+.1,0],[a-.6,y+.5,.6],.04,ACO);F.v([a+.6,y+.1,0],[a+.6,y+.5,.6],.04,ACO)}}}}
          if(tp==='porta'&&longo)varanda(F,b,a,y,q)}
        /* friso entre andares */
        if(fl>0)bloco(F,-F.L/2-.06,F.L/2+.06,y-.09,y+.09,-.02,.09,0x9d998e)}
      /* cantoneiras, canos de chuva e fios */
      if(longo){for(const s of [-1,1]){F.b(s*(W/2-.1),0,.02,.55,b.H,.12,b.ac,0,0,0,.05,.8)}
        for(const a of [-24,-6,6,24]){let y=.2;while(y<b.H-.6){const h=Math.min(r(4,9),b.H-.3-y);if(perto(F,a,y+h/2,0)>1.75||h<2)F.p('cil',a+r(-.03,.03),y,.12,.075,h-.06,.075,ch(.7)?0x76766f:pk(FER));for(let z=y+.6;z<y+h;z+=2.4)if(perto(F,a,z,0)>1.3)F.b(a,z,.08,.24,.05,.16,0x55524c);y+=h}}
        for(let i=0;i<9;i++){const a=r(-31,18),y=yAnd(1+Math.floor(R()*(b.n-2)))+r(.1,.6),d=r(5,13);if(perto(F,a+d/2,y,0)>1.6)sag(F,[a,y,.14],[a+d,y+pk([-FL,0,0,FL*.3]),.14],.028,0x26241f,r(.2,.7),5)}}}
    /* lajes, corredor e paredes internas */
    const I=b.I,INT=[0xb8ae98,0x9fae9c,0xb5a08c,0xa3aab0];
    for(let fl=0;fl<b.n;fl++){const y=yAnd(fl),h=hAnd(fl);
      if(fl>0)bloco(I,-W/2+.25,W/2-.25,y-.26,y,-DP/2+.25,DP/2-.25,0x8d887c,'box',.75);
      for(const z of [-1.1,1.1])bloco(I,-W/2+.25,W/2-.25,y,y+h-.26,z-.07,z+.07,pk(INT),'box',.5);
      for(let i=1;i<22;i++)for(const s of [-1,1]){if(ch(i%2?.45:.05))continue;const x=-W/2+i*BAY;bloco(I,x-.07,x+.07,y,y+h-.26,s>0?1.17:-DP/2+.25,s>0?DP/2-.25:-1.17,pk(INT),'box',.55)}}
    /* embasamento e calçada em volta */
    I.b(0,-2.2,0,W+.5,2.45,DP+.5,0x7f7b72);
    for(const s of [-1,1])for(let i=0;i<11;i++){const x=-W/2+3+i*6;I.b(x,hAt(b.u+x,b.z+s*8.8)-b.y-.25,s*8.7,5.94,.34,2.2,0x99958a,0,0,r(-.008,.008))}}

  /* ---------- entradas ---------- */
  const PL=[['1 · ESIMENE MAJA','#8d463b','#efe6d0'],['2 · TEINE MAJA','#3f628a','#efe6d0'],['3 · KOLMAS MAJA','#4b7555','#efe6d0'],['ALOJAMENTOS','#e4dcc6','#40362a'],['OFICINAS','#c79a34','#241f19'],['RECONSTRUIR É RESISTIR','#e8e1cf','#8f2f26'],['CUIDADO: OBRA','#d2a02f','#1f1c18'],['MATERIAL DE OBRA AQUI','#e6dfcb','#31506b']];
  const cv=document.createElement('canvas');cv.width=1024;cv.height=1024;const g=cv.getContext('2d');PL.forEach(([t,f,c],i)=>{const y=i*128;g.fillStyle=f;g.fillRect(0,y,1024,128);let s=92;do{s-=2;g.font=`700 ${s}px "Marker Felt","Arial Black","Roboto Condensed",sans-serif`}while(g.measureText(t).width>950);g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(t,512,y+66);
    for(let k=0;k<200;k++){g.fillStyle=`rgba(${R()<.5?'70,45,25':'25,25,22'},${R()*.22})`;g.fillRect(R()*1024,y+R()*128,2+R()*26,1+R()*5)}for(let k=0;k<10;k++){g.fillStyle='rgba(95,55,30,.25)';g.fillRect(R()*1024,y,3,30+R()*98)}});
  const pt=new THREE.CanvasTexture(cv);pt.colorSpace=THREE.SRGBColorSpace;pt.anisotropy=8;const pm=new THREE.MeshStandardMaterial({map:pt,roughness:.95,side:THREE.DoubleSide});
  const tela=(F,mat,a,y,f,w,h,rz=0,uv)=>{const q=new THREE.PlaneGeometry(1,1);if(uv!==undefined)for(let k=0;k<4;k++)q.attributes.uv.setY(k,1-(uv+1-q.attributes.uv.getY(k))/8);const m=new THREE.Mesh(q,mat);m.matrixAutoUpdate=false;m.matrix.copy(new M().compose(new V(a,y,f),new Q().setFromEuler(new THREE.Euler(0,0,rz)),new V(w,h,1)).premultiply(F.base));m.receiveShadow=true;novo.add(m);return m};
  function entrada(b,a,grande){const F=b.F.S,w=grande?6.6:2.8,d=grande?4.2:2.1,g0=hAt(b.u+a,b.z+DP/2+d)-b.y;
    F.b(a,3.25,d/2,w+.6,.28,d+.3,0x8d897e);F.b(a,3.5,d/2,w+.7,.06,d+.4,0x55524c);for(const s of [-1,1]){F.b(a+s*(w/2-.1),g0-.3,d-.25,.35,3.6-g0,.35,b.ac,0,0,0,.05,.8);F.b(a+s*w/2,g0-.3,d*.35,.18,3.6-g0,d*.7,0xa9a598)}
    for(let i=0;i<3;i++)F.b(a,g0-.5+i*.02,d+.2-i*.35,w-.6,.5+Math.max(.06,(.12-g0)/3)*(i+1)-.05,.5,0xa39f94);
    for(const u of grande?[-1.5,1.5]:[0]){for(const s of [-1,1]){const ab=s>0&&u>=0?.9:0;F.b(a+u+s*(.6-(ab?.25:0)),.05,-.1+(ab?.45:0),1.12,2.25,.07,0x4a5a60,ab*s);F.b(a+u+s*.6,.95,-.04,.95,.16,.05,pk(FER));F.b(a+u+s*.18,1.05,0,.05,.4,.08,0xb7b9ba)}F.p('ond',a+u,1.55,.02,1.3,.65,.04,pk(FER),0,0,r(-.05,.05))}
    saco(F,a-w/2-1.1,g0,d-.2,3,3);if(grande)saco(F,a+w/2+1.1,g0,d-.2,3,3);bulbos.push(F.w(a,3.05,d*.6));F.p('cil',a,3.02,d*.6,.1,.2,.1,0xe8d9a8);if(grande){gente(F,a-1.4,g0+.1,d+1.2,.4);gente(F,a+1.7,g0+.1,d+1.9,-2.4);vaso(F,a-w/2+.5,g0+.1,d+.35,3);vaso(F,a+w/2-.6,g0+.1,d+.35,3);tela(F,pm,a,4.78,d+.22,5.4,.78,0,b.i);F.b(a,4.35,d+.16,5.6,.86,.06,pk(MAD));for(const s of [-1,1])F.v([a+s*2.3,3.5,d+.1],[a+s*2.3,5.2,d+.1],.08,pk(MAD))}}
  for(const b of B){entrada(b,0,true);entrada(b,-22.5,false);entrada(b,22.5,false)}
  tela(B[0].F.S,pm,-10,3.55,.12,4.6,.62,.01,3);tela(B[2].F.S,pm,10.5,3.55,.12,4.6,.62,-.01,4);
  /* cruz da enfermaria (prédio 2) e portas de enrolar das oficinas (prédio 3) */
  {const F=B[1].F.S;F.b(-9,4.5,.12,2.6,2.6,.05,0xe6e1d4);F.b(-9,4.8,.16,.65,2,.05,0xa3312a);F.b(-9,5.475,.16,2,.65,.05,0xa3312a);F.v([5,hAt(B[1].u+5,-18)-B[1].y,4.55],[5,3.4,4.55],.1,pk(MAD))}
  {const F=B[2].F.S;for(const a of [-13.5,-10.5,7.5,13.5]){const ab=a===-10.5||a===13.5;F.b(a,0,.04,2.8,3.1,.06,ESC);if(!ab)F.p('ond',a,.05,.1,2.6,2.95,.05,pk(CHAPA));else{F.p('ond',a,2.2,.1,2.6,.8,.05,pk(CHAPA));F.b(a,0,.09,2.4,2.2,.03,0x14161a);gente(F,a-.6,.05,1.3,2.8);F.p('cil',a+1.9,.05,.8,.3,.9,.3,pk(TINTA));for(let i=0;i<3;i++)F.p('pneu',a-1.9,.2+i*.25,.9,1,1,1,0x26272a,r(0,3));F.b(a+.4,.05,2.2,1.6,.75,.7,pk(MAD))}}}

  /* ============================================================
     EXPLOSÕES: quartos à mostra, ferragem, fuligem e entulho
     ============================================================ */
  const tFul=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),d=x.createImageData(256,256);for(let j=0;j<256;j++)for(let i=0;i<256;i++){const u=(i-128)/128,v=(j-150)/128,up=v<0?.62:1.35,q=Math.hypot(u*1.25,v*up),n=.75+.5*ruido(Math.round(i/7),Math.round(j/22),1)*.6+.2*ruido(i>>1,j>>1,2);let a=Math.max(0,1-Math.max(0,q-.34)/.52)*n;a*=.22+.78*Math.min(1,Math.max(0,q-.16)*5);const o=(j*256+i)*4;d.data[o]=16;d.data[o+1]=13;d.data[o+2]=11;d.data[o+3]=Math.max(0,Math.min(1,a))*205}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
  const fm=new THREE.MeshStandardMaterial({map:tFul,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const entulho=(F,a,y,f,s,n,c=[0x8d887c,0x9b968a,0x77736a,...TIJ])=>{F.p('cone',a,y-.1,f,s,s*.42,s*.8,0x7b776c);for(let i=0;i<n;i++){const t=r(0,6.28),q=Math.sqrt(R())*s*1.35,h=Math.max(0,s*.36*(1-q/s));F.b(a+Math.cos(t)*q,y+h*.8,f+Math.sin(t)*q*.8,r(.25,.95),r(.15,.5),r(.25,.75),pk(c),r(0,3),r(-.4,.4),r(-.4,.4))}for(let i=0;i<n/5;i++)F.v([a+r(-s,s)*.6,y,f+r(-s,s)*.5],[a+r(-s,s),y+r(.6,1.4),f+r(-s,s)*.8],.035,pk(FER))};
  for(const b of B)for(const x of b.X){const F=b.F[x.f],cy=x.y+x.r*.55,hh=Math.min(x.r*4.6,(b.H-.35-cy)*2+x.r*1.2);
    tela(F,fm,x.a,Math.min(cy,b.H-.3-hh/2),.1,x.r*4.1,hh).renderOrder=2;
    /* ferragem saindo das lajes e da borda */
    for(let i=0;i<46;i++){const t=r(0,6.28),q=x.r*r(.86,1.02),a=x.a+Math.cos(t)*q,y=x.y+Math.sin(t)*q,l=r(.35,1.1);F.v([a,y,-.12],[a-Math.cos(t)*l*r(.2,1),y-Math.sin(t)*l*r(0,.8)-r(0,.3),r(-.2,.7)],.028,pk(FER))}
    for(let k=1;k<b.n;k++){const y=yAnd(k)-.13;if(Math.abs(y-x.y)<x.r*.85){const m=Math.sqrt(x.r*x.r-(y-x.y)**2);for(let i=0;i<13;i++){const a=x.a+r(-m,m)*.95,d=-Math.sqrt(Math.max(.2,m*m-(a-x.a)**2))*.85-.9;F.v([a,y,d-.3],[a+r(-.15,.15),y-r(0,.35),d+r(.4,1.3)],.03,pk(FER))}
        /* móveis que sobraram perto da borda */
        for(const s of [-1,1]){const a=x.a+s*(m+r(.2,.9)),f=-r(2.4,3.6),yy=yAnd(k);if(ch(.7)){F.b(a,yy,f,1.9,.35,.95,pk(MAD),r(-.3,.3));F.b(a,yy+.35,f,1.85,.2,.9,pk(PANO),r(-.3,.3))}else{F.b(a,yy,f,.8,1.7,.55,pk(MAD),r(-.2,.2),0,r(-.1,.1))}}
        for(let i=0;i<3;i++){const a=x.a+(i-1)*2.6+r(-.4,.4);if(Math.abs(a-x.a)>m)continue;const yy=yAnd(k),z=-(x.f==='L'?5.2:6.3);F.b(a,yy,z,1,2.1,.06,ch(.5)?0x1a1816:0x5a4632);F.b(a,yy+2.1,z,1.2,.1,.1,0x7a7263);F.b(a+1.3,yy+.9,z,.7,.9,.03,pk(PANO),0,0,r(-.2,.2),.1,.6)}
        for(let i=0;i<16;i++){const a=x.a+r(-m,m)*1.1,z=r(-5.2,-2.6);F.b(a,yAnd(k),z,r(.2,.8),r(.1,.4),r(.2,.7),pk([0x6d675c,0x7b766a,...TIJ]),r(0,3),r(-.3,.3),r(-.3,.3),.1,.75)}
        F.v([x.a+r(-m,m)*.5,y,-3.2],[x.a+r(-m,m)*.5,y-r(.5,1),-3],.02,ESC)}}
    const gx=F.w(x.a,0,2.6),gy=hAt(gx.x,gx.z)-b.y;entulho(F,x.a+(x.t==='aberto'?0:r(-2,2)-x.r*1.4),gy,x.t==='aberto'?2.6:4.8,x.t==='aberto'?2.6:1.5,x.t==='aberto'?70:26);x.F=F;x.g=gy;x.b=b}

  /* ---------- consertos ---------- */
  /* andaime da rua até o buraco: tubo de aço ou madeira */
  function andaime(F,a0,a1,g0,top,b,o={}){const cols=Math.round((a1-a0)/2.3),dx=(a1-a0)/cols,f0=o.f0??1.45,f1=f0+1.25,cm=()=>o.mad?pk(MAD):ch(.7)?ACO:pk(FER),th=o.mad?.14:.075,niv=[];for(let k=0;k<b.n;k++){const y=yAnd(k)-.12;if(k>0&&y<top)niv.push(y)}if(!o.mad)niv.unshift(2.1);
    for(let i=0;i<=cols;i++)for(const f of [f0,f1]){const a=a0+i*dx;F.v([a+r(-.03,.03),g0-.1,f],[a+(o.mad?r(-.12,.12):0),top+r(.6,1.4),f],th,cm());F.b(a,g0-.02,f,.35,.08,.35,pk(MADN))}
    niv.forEach((y,n)=>{for(const f of [f0,f1])F.v([a0-.25,y-.06,f],[a1+.25,y-.06,f],th*.85,cm());for(let i=0;i<=cols;i++)F.v([a0+i*dx,y-.06,f0-.35],[a0+i*dx,y-.06,f1+.2],th*.85,cm());
      F.v([a0,y+.95,f1],[a1,y+.95+r(-.05,.05),f1],th*.7,cm());
      for(let i=0;i<cols;i++){if(ch(.1))continue;for(let k=0;k<4;k++)F.p('tab',a0+(i+.5)*dx+r(-.12,.12),y,f0+.12+k*.31,dx+.3,.05,.28,pk(ch(.6)?MADN:MAD),0,0,r(-.012,.012))}
      const i=(n*2+1)%cols;F.v([a0+i*dx,y-.1,f1+.04],[a0+(i+1)*dx,(niv[n+1]??top)-.1,f1+.04],th*.7,cm());F.v([a0+(i+1)*dx,y-.1,f1+.04],[a0+i*dx,(niv[n+1]??top)-.1,f1+.04],th*.7,cm());
      const e0=n===0?g0:niv[n-1],ea=n%2?a0+.55:a1-.55;escada(F,ea,e0,y,f0+.95,f0+.45)});
    /* telas e lonas de proteção presas por fora */
    for(let n=1;n<niv.length;n++)for(let i=0;i<cols;i++)if(ch(o.lona??.22)){const h=(niv[n]-niv[n-1])*r(.7,1);F.b(a0+(i+.5)*dx,niv[n]+.9-h,f1+.09,dx*r(.7,1.04),h*r(.6,1),.02,pk(LONA),0,r(-.04,.06),r(-.02,.02),.1,.9)}
    /* roldana com balde */
    const y=niv[niv.length-1]+2.1,a=o.rold??a1+.7;F.v([a1-.6,y,f1],[a+.3,y,f1+.3],.1,pk(MAD));F.p('cil',a,y-.25,f1+.3,.14,.06,.14,ESC,0,1.57);const by=g0+r(2,top-g0-3);F.v([a,by+.3,f1+.3],[a,y-.2,f1+.3],.025,0xc0ad82);F.v([a+.14,g0+.2,f1+.3],[a+.14,y-.2,f1+.3],.025,0xc0ad82);F.p('cil',a,by-.05,f1+.3,.18,.32,.18,0x4a4e52);
    return {niv,f0,f1}}
  const obra=(F,a,g0,f)=>{/* canteiro ao pé do andaime */
    for(let j=0;j<4;j++)for(let i=0;i<5;i++)for(let k=0;k<2;k++)if(j<3||i<3)F.b(a+i*.42,g0+.12+j*.24,f+k*.3,.4,.22,.28,pk(TIJ),r(-.03,.03));F.p('tab',a+.85,g0,f+.15,2.3,.12,.9,pk(MADN));
    F.p('cone',a-2,g0-.1,f+.3,1.2,.85,1.1,0xb9a271);F.v([a-1.6,g0+.5,f+.6],[a-1.1,g0+1.6,f+1],.045,pk(MADN));
    /* betoneira */const m=a+3.6;F.p('cil',m,g0+.6,f+.2,.48,.85,.48,0xc9772d,.3,.5);F.p('cone',m,g0+1.3,f+.62,.42,.4,.42,0xa85f24,.3,.5);for(const s of [-1,1])F.v([m+s*.6,g0,f],[m+s*.35,g0+.95,f+.2],.08,ACO);F.p('pneu',m-.7,g0+.33,f,.95,.7,.95,0x26272a,0,0,1.57);
    for(let i=0;i<7;i++)F.b(a+5.4+r(-.1,.1),g0+Math.floor(i/2)*.2,f+(i%2)*.5,.75,.22,.45,0xb9b5a6,r(-.1,.1));for(let i=0;i<8;i++)F.p('tab',a-4.4+r(-.1,.1),g0+.1+Math.floor(i/3)*.13,f+(i%3)*.3,3,.12,.26,pk(MADN),r(-.04,.04));
    /* carrinho de mão */F.b(a-.2,g0+.35,f+1.9,.75,.32,.55,0x4f7a52,.4);F.p('pneu',a+.35,g0+.22,f+1.7,.55,.6,.55,0x26272a,0,0,1.57);F.v([a-.4,g0+.45,f+1.7],[a-1.2,g0+.6,f+2],.04,pk(MADN));F.v([a-.3,g0+.45,f+2.1],[a-1.1,g0+.6,f+2.4],.04,pk(MADN));
    gente(F,a+2.6,g0,f+1.4,.6,{obra:1,curva:.35});gente(F,a-1.2,g0,f+1.2,-.8,{obra:1})};
  const alvenaria=(F,x,lim,pal,w=.44,h=.23)=>{for(let y=x.y-x.r;y<x.y+x.r;y+=h){const m=Math.sqrt(Math.max(0,(x.r*1.02)**2-(y-x.y)**2)),j=Math.round(y/h)%2*w/2;for(let a=-m;a<m;a+=w){const A=x.a+a+j,t=lim(A-x.a);if(y>t)continue;/* vão da janela nova */const k=Math.round((A+1.5)/BAY)*BAY-1.5+0,yy=y-TER-Math.floor((y-TER)/FL)*FL;if(Math.abs(A-(Math.floor(A/BAY)*BAY+1.5))<.72&&yy>.9&&yy<2.3)continue;F.b(A,y,-.13,w*.95,h*.9,.2,pk(pal),0,0,0,.1)}}};
  const remendo=(F,x,cob,tipos,f=.04)=>{for(let y=x.y-x.r*.95;y<x.y+x.r*.8;y+=r(1.1,1.5)){const m=Math.sqrt(Math.max(0,x.r**2-(y+.6-x.y)**2));for(let a=-m;a<m;a+=r(1.1,1.7)){if(!ch(cob))continue;const t=pk(tipos),A=x.a+a+.6,fz=f+r(0,.09),z=r(-.09,.09);
      if(t==='ond')F.p('ond',A,y,fz,r(1.5,2.1),r(1.4,2),.04,ch(.55)?pk(FER):pk(CHAPA),0,0,z);else if(t==='tab')for(let i=0;i<5;i++)F.p('tab',A+r(-.1,.1),y+i*.31,fz,r(1.6,2.2),.27,.04,pk(ch(.5)?MAD:MADN),0,0,z+r(-.03,.03));
      else if(t==='porta'){F.b(A,y,fz,.95,2.05,.06,pk([0xd3cdbd,0x7a5a3e,0x5f7f86]),0,0,z+pk([0,1.57,0]));F.b(A+.3,y+1,fz+.05,.08,.08,.05,0xb9b9b4)}
      else{F.b(A,y,fz,r(1.4,1.9),r(1,1.2),.05,pk(TINTA),0,0,z);F.b(A,y+.3,fz+.04,.8,.5,.03,ESC,0,0,z)}}}};
  const escoras=(F,x)=>{for(let k=1;k<x.b.n;k++){const y=yAnd(k);if(y>x.y-x.r&&y+FL<x.y+x.r*1.3)for(let i=-2;i<=2;i++){const a=x.a+i*x.r*.36;F.v([a+r(-.2,.2),y,-1.1+r(-.4,.2)],[a,y+FL-.26,-1.1],.13,pk(MADN));if(ch(.5))F.v([a,y+.2,-1],[a+x.r*.36,y+FL-.5,-1],.08,pk(MADN))}}};
  const lona=(F,a0,a1,y0,y1,f,c)=>{const n=Math.max(3,Math.round((a1-a0)/1.1));for(let i=0;i<n;i++){const w=(a1-a0)/n,q=r(0,.7);F.b(a0+(i+.5)*w,y0+q,f+.05*Math.sin(i*1.9),w*1.04,y1-y0-q,.03,c,r(-.1,.1),0,0,.06)}F.v([a0-.2,y1,f+.05],[a1+.2,y1,f+.05],.09,pk(MADN));for(const a of [a0,a1])sag(F,[a,y0+.4,f],[a+(a===a0?-1.1:1.1),y0-1.2,.05],.025,0xc0ad82,.1,2)};
  for(const b of B)for(const x of b.X){const F=x.F,g0=x.g;
    if(x.t==='tijolo'){alvenaria(F,x,d=>x.y+.6+d*.32+Math.sin(d*2)*.35,TIJ);escoras(F,x);const s=andaime(F,x.a-6.9,x.a+6.9,g0,x.y+x.r+.8,b);obra(F,x.a-2,g0,4.6);for(const [n,u,cv2] of [[3,-3,.3],[4,.5,.4],[5,2.4,0],[5,-1.8,.35],[6,3.5,0]])if(s.niv[n])gente(F,x.a+u,s.niv[n]+.05,s.f0+.6,Math.PI,{obra:1,curva:-cv2});for(const n of [4,5])if(s.niv[n])for(let i=0;i<9;i++)F.b(x.a-4.6+(i%3)*.44,s.niv[n]+.05+Math.floor(i/3)*.23,s.f0+.3,.42,.22,.26,pk(TIJ));tela(F,pm,x.a,s.niv[1]+1.1,s.f1+.12,5,.7,.02,6);tela(F,pm,x.a-4.6,s.niv[2]+.65,s.f1+.13,4.2,.55,-.03,5)}
    if(x.t==='andaime'){escoras(F,x);alvenaria(F,x,d=>x.y-1.7+Math.sin(d*1.6)*.5,BLOCO,.5,.26);const s=andaime(F,x.a-6.9,x.a+6.9,g0,x.y+x.r+.9,b,{lona:.22});lona(F,x.a-.6,x.a+x.r+.9,x.y-.4,x.y+x.r+.6,.5,LONA[0]);lona(F,x.a-x.r-.8,x.a-1.6,x.y+1.4,x.y+x.r+.7,.42,LONA[3]);obra(F,x.a+1.5,g0,4.6);for(const [n,u] of [[4,-2],[5,1.6],[6,-3.4],[6,3],[2,4]])if(s.niv[n])gente(F,x.a+u,s.niv[n]+.05,s.f0+.6,Math.PI+r(-.6,.6),{obra:1,curva:-r(0,.4)});solda.push(F.w(x.a-3,x.y-.2,.6))}
    if(x.t==='madeira'){escoras(F,x);remendo(F,{...x,y:x.y-1.6,r:x.r*.8},.8,['tab','ond','capo','tab']);const s=andaime(F,x.a-5.8,x.a+5.8,g0,x.y+x.r+.4,b,{mad:1,lona:.14});lona(F,x.a+.4,x.a+x.r+.7,x.y+.7,x.y+x.r+.5,.45,LONA[2]);obra(F,x.a+9.5,g0,4.2);for(const [n,u] of [[3,2],[4,-2.6],[5,.6],[5,3.8]])if(s.niv[n])gente(F,x.a+u,s.niv[n]+.05,s.f0+.6,Math.PI+r(-.5,.5),{obra:1,curva:-r(0,.4)});solda.push(F.w(x.a+2,x.y-.6,.55))}
    if(x.t==='remendo'){remendo(F,x,1,['ond','tab','porta','capo','ond','porta']);F.v([x.a-x.r,x.y-2,.22],[x.a+x.r,x.y+1.8,.22],.2,pk(MAD),'tab',.08);F.v([x.a+x.r,x.y-2.2,.26],[x.a-x.r,x.y+1.5,.26],.2,pk(MAD),'tab',.08);
      /* chaminé e janela no meio do remendo: já tem gente morando */F.p('cx_jan',x.a-.4,x.y-.6,.24,.8,.8,1,0xd8d4c8);F.b(x.a-.4,x.y-.6,.2,1.3,1.15,.03,0x23282b);luz.push([F.w(x.a-.4,x.y,.23),F,1.25,1.1,'q']);F.p('cil',x.a+1.8,x.y+.4,.4,.1,3,.1,0x4a4642);fumaca.push(F.w(x.a+1.8,x.y+3.6,.4));varal(F,x.a-3,x.a-.6,x.y-1.1,.6)}
    if(x.t==='chapas')remendo(F,x,.72,['ond','ond','tab','capo']);
    if(x.t==='balancim'){escoras(F,x);remendo(F,{...x,a:x.a-1.4,r:x.r*.75},.75,['tab','ond','tab']);
      /* balancim: plataforma pendurada por cordas da cobertura */const y=x.y-1.2,w=6.4;for(let k=0;k<3;k++)F.p('tab',x.a+.6,y,.55+k*.3,w,.07,.28,pk(MADN),0,0,.025);for(const s of [-1,1]){const a=x.a+.6+s*w*.44;for(const f of [.5,1.2])F.v([a,y+s*.07,f],[a,b.H+.3,.85],.04,0xc0ad82);F.v([a,b.H+.65,-1.2],[a,b.H+.65,1],.16,pk(MAD));F.v([a,y,1.25],[a,y+1,1.25],.07,pk(MAD))}F.v([x.a+.6-w/2,y+.95,1.25],[x.a+.6+w/2,y+1.1,1.25],.06,pk(MAD));gente(F,x.a-1.2,y+.07,.85,Math.PI,{obra:1,curva:-.2});gente(F,x.a+2.2,y+.1,.85,Math.PI+.4,{obra:1});F.p('cil',x.a+.7,y+.08,.8,.17,.3,.17,0x4a4e52)}
    if(x.t==='aberto'){/* ainda sem conserto: só corda de segurança e escoras */escoras(F,{...x,r:x.r*.8});for(let k=1;k<b.n;k++){const y=yAnd(k);if(Math.abs(y+1-x.y)<x.r*.8){const m=Math.sqrt(x.r**2-(y+1-x.y)**2);sag(F,[x.a-m-.5,y+1,-2.6],[x.a+m+.5,y+1,-2.6],.04,0xc9772d,.2,5);for(let i=0;i<4;i++)F.b(x.a-m*.7+i*m*.45,y+.65,-2.6,.22,.28,.02,i%2?0xa3312a:0xe6e1d4)}}F.b(x.a-2.6,x.y-2.9,.2,1.8,.3,.9,pk(MAD),.2,.75,.15);F.b(x.a-2.6,x.y-2.65,.35,1.7,.2,.85,pk(PANO),.2,.75,.15)}}

  /* ---------- murais e hera ---------- */
  const mural=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');fn(x,w,h);x.globalCompositeOperation='destination-out';for(let k=0;k<420;k++){x.fillStyle=`rgba(0,0,0,${R()*.55})`;x.beginPath();x.ellipse(R()*w,R()*h,2+R()*14,1+R()*8,R()*3,0,7);x.fill()}for(let y=0;y<h;y+=h/7){x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,y,w,2)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})};
  const m1=mural(512,768,(x,w,h)=>{x.fillStyle='#2c4a66';x.fillRect(0,0,w,h);x.fillStyle='#e0a03a';x.beginPath();x.arc(w/2,h*.42,120,0,7);x.fill();x.strokeStyle='#e8c46a';x.lineWidth=12;for(let k=0;k<20;k++){const a=k/20*6.283;x.beginPath();x.moveTo(w/2+Math.cos(a)*145,h*.42+Math.sin(a)*145);x.lineTo(w/2+Math.cos(a)*(190+k%2*40),h*.42+Math.sin(a)*(190+k%2*40));x.stroke()}
    x.fillStyle='#1d2b33';[[40,250,90],[150,320,80],[250,210,100],[370,290,90]].forEach(([a,t,q])=>{x.fillRect(a,h-130-t*.6,q,t*.6+130);x.fillStyle='#f0c860';for(let j=0;j<5;j++)for(let i=0;i<3;i++)if((i*3+j*5+a)%4)x.fillRect(a+12+i*q*.29,h-110-t*.6+j*38,13,18);x.fillStyle='#1d2b33'});
    x.fillStyle='#3f6b45';x.fillRect(0,h-120,w,120);x.fillStyle='#efe4c8';x.font='700 56px "Marker Felt","Arial Black",sans-serif';x.textAlign='center';x.fillText('AINDA',w/2,h-68);x.fillText('ESTAMOS AQUI',w/2,h-16)});
  tela(B[0].F.O,m1,0,15.2,.07,12,18);
  const m2=mural(512,512,(x,w,h)=>{x.fillStyle='#41603f';x.fillRect(0,0,w,h);x.strokeStyle='#d8c78c';x.lineWidth=16;x.lineCap='round';x.beginPath();x.moveTo(256,500);x.bezierCurveTo(240,380,280,300,256,170);x.stroke();for(const [a,y,s] of [[-1,360,1],[1,300,1],[-1,240,.8],[1,200,.7]]){x.fillStyle=a>0?'#9dbb5e':'#7fa04c';x.beginPath();x.ellipse(256+a*75*s,y-20,85*s,32*s,a*-.5,0,7);x.fill()}x.fillStyle='#8a5a3a';x.fillRect(120,470,272,42)});
  tela(B[2].F.L,m2,0,6.9,.07,11,10.5);
  const hera=(F,a,y0,y1,s)=>{let x=a;for(let y=y0;y<y1;y+=r(.18,.34)){x+=r(-.28,.28);x=Math.max(a-s*1.8,Math.min(a+s*1.8,x));const q=1-(y-y0)/(y1-y0)*.65;for(let k=0;k<3;k++)F.p('ico',x+r(-1,1)*s*q,y+r(-.2,.2),r(.06,.24),r(.22,.42),r(.22,.5),r(.12,.24),pk([0x4d6d38,0x5c7c3c,0x6f8a42,0x3f5c33]),r(0,3))}};
  hera(B[1].F.S,6.2,0,17,1);hera(B[0].F.S,-30.6,0,11,.8);hera(B[2].F.S,30.5,0,14,.9);hera(B[2].F.N,-14,0,10,1);hera(B[1].F.N,24,0,19,.9);hera(B[0].F.N,-25,0,8,1);

  /* ============================================================
     PONTES (cada uma de um jeito) e PASSAGENS entre elas
     ============================================================ */
  const ZP=3,ponte=(i,j,fl)=>{const p=new V(B[i].u+W/2,B[i].y+yAnd(fl),B[i].z+ZP),q=new V(B[j].u-W/2,B[j].y+yAnd(fl),B[j].z+ZP),d=q.clone().sub(p),F=quadro(new M().makeRotationZ(Math.atan2(d.y,d.x)).setPosition(p));F.L=d.length();return F};
  const G1a=ponte(0,1,4),G1b=ponte(0,1,7),G2a=ponte(1,2,5),G2b=ponte(1,2,8),LG=G1a.L;
  const guarda=(F,a0,a1,f,y=0)=>{for(let a=a0;a<=a1+.01;a+=(a1-a0)/Math.max(1,Math.round((a1-a0)/1.6)))F.v([a,y,f],[a+r(-.05,.05),y+1.05,f],.07,pk(MAD));for(const h of [.5,1.02])F.v([a0,y+h,f],[a1,y+h+r(-.04,.04),f],.06,pk(MADN))};
  const piso=(F,a0,a1,w,y=0)=>{for(let a=a0;a<a1;a+=.33)if(ch(.96))F.p('tab',a+.16,y-.06,r(-.05,.05),.3,.06,w*r(.94,1.06),pk(ch(.5)?MAD:MADN),r(-.03,.03))};
  /* 1) dois contêineres emendados */
  {const F=G1a;for(const s of [-.95,.95]){F.b(LG/2,-.42,s,LG+.6,.3,.2,0x5b5148);for(let a=0;a<LG;a+=2.6)F.v([a,-.4,s],[a+1.3,-1.5,s*.4],.08,pk(FER)),F.v([a+1.3,-1.5,s*.4],[Math.min(LG,a+2.6),-.4,s],.08,pk(FER))}F.b(LG/2,-1.6,0,LG-1,.12,.8,0x5b5148);
    [[1.2,0x8f4a36],[18.6,0x3f6d7c]].forEach(([a0,c],n)=>{const w=12.2;F.b(a0+w/2,-.12,0,w,.14,2.44,0x55504a);F.b(a0+w/2,2.5,0,w,.1,2.5,c);for(const s of [-1,1]){for(let i=0;i<10;i++){const a=a0+(i+.5)*w/10,ab=(i%3===1);if(ab){F.b(a,0,s*1.2,w/10,.95,.06,c);F.b(a,2.05,s*1.2,w/10,.45,.06,c);if(ch(.5))F.b(a,1.55,s*1.17,1.1,.5,.03,pk(PANO))}else{F.b(a,0,s*1.2,w/10,2.5,.05,c);for(let k=0;k<3;k++)F.b(a-.4+k*.4,0,s*1.24,.09,2.5,.05,c,0,0,0,.05,.8)}}for(const q of [0,w])F.b(a0+q,-.1,s*1.18,.16,2.65,.16,ESC);F.p('ond',a0+r(3,9),r(.2,.9),s*1.29,r(1,1.8),r(.8,1.3),.03,pk(FER),0,0,r(-.08,.08))}
      for(let k=0;k<3;k++){vaso(F,a0+2+k*4,2.6,r(-.6,.6),3)}bulbos.push(F.w(a0+6,2.2,0))});
    piso(F,-.3,1.3,2.2);piso(F,13.3,18.7,2.5);piso(F,30.7,LG+.3,2.2);guarda(F,13.4,18.6,-1.2);guarda(F,13.4,14.2,1.2);guarda(F,17.8,18.6,1.2);gente(F,15.4,0,.2,1.2);gente(F,16.6,0,-.4,-1.6);F.p('ond',16,2.75,0,5.6,.05,3,pk(FER),0,.06,0);for(const a of [13.6,18.4])for(const s of [-1,1])F.v([a,0,s*1.2],[a,2.75,s*1.2],.09,pk(MAD))}
  /* 2) ponte de corda e tábuas */
  const SAG=1.35,yc=a=>-SAG*4*(a/LG)*(1-a/LG);
  {const F=G1b;for(let a=.1;a<LG;a+=.36){if(ch(.05))continue;F.p('tab',a,yc(a)-.05,r(-.06,.06),.3,.05,1.9*r(.93,1.07),pk(ch(.4)?MADN:MAD),r(-.04,.04),r(-.03,.03),-4*SAG/LG*(1-2*a/LG))}
    for(const s of [-1,1]){for(const [h,th] of [[-.1,.09],[.55,.045],[1.1,.07]])for(let i=0;i<16;i++){const a=i*LG/16,z=(i+1)*LG/16;F.v([a,yc(a)+h,s*(.92+h*.08)],[z,yc(z)+h,s*(.92+h*.08)],th,0xb09a6c)}for(let i=1;i<24;i++){const a=i*LG/24;F.v([a,yc(a)-.1,s*.92],[a,yc(a)+1.1,s*1],.035,0xb09a6c)}for(const a of [0,LG])F.v([a,-.2,s*1.05],[a+(a?-.05:.05),2.2,s*1.05],.17,pk(MAD));sag(F,[0,2.2,s*1.05],[LG,2.2,s*1.05],.05,0x3a3832,2.1,14)}
    for(let i=0;i<30;i++){const a=1+i*(LG-2)/30;F.b(a,2.2-2.1*4*(a/LG)*(1-a/LG)-.42,1.05,.3,.36,.02,pk(PANO),0,r(-.2,.2),0)}gente(F,7,yc(7),0,1.57);gente(F,24.5,yc(24.5),.1,-1.57);F.b(24.5,yc(24.5)+.9,.42,.4,.35,.3,pk(MAD))}
  /* 3) ônibus velho apoiado em vigas */
  {const F=G2a,c=0xa8873c,c2=0xd6cfbb;for(const s of [-.85,.85])F.b(LG/2,-.62,s,LG+.6,.42,.24,0x5a4f47);for(let a=1.2;a<LG;a+=2.4)F.b(a,-.5,0,.14,.14,1.9,0x5a4f47);
    for(const [a0,w] of [[5.6,10],[16.9,9.4]]){F.b(a0+w/2,-.18,0,w,.18,2.4,ESC);for(const s of [-1,1]){F.b(a0+w/2,0,s*1.22,w,.62,.06,c);F.b(a0+w/2,.6,s*1.225,w,.3,.06,c2);F.b(a0+w/2,2.05,s*1.22,w,.42,.06,c);for(let i=0;i<=6;i++)F.b(a0+i*w/6,.85,s*1.22,.12,1.25,.07,ESC);for(let i=0;i<6;i++){const t=R(),a=a0+(i+.5)*w/6;if(t<.4)F.p('vidro',a,.9,s*1.22,w/6-.1,1.15,1,0xffffff);else if(t<.62)F.b(a,.9,s*1.2,w/6-.12,1.12,.03,pk(PANO));else if(t<.75)F.p('ond',a,.85,s*1.25,w/6,1.2,.03,pk(FER),0,0,r(-.05,.05))}for(const q of [1.7,w-1.7]){F.b(a0+q,-.15,s*1.23,1.15,.55,.05,0x17181a);F.p('pneu',a0+q,-.12,s*1.12,1,1.2,1,0x26272a,0,1.57)}}
      F.b(a0+w/2,2.45,0,w,.12,2.44,c2);F.p('ond',a0+w*.6,2.58,.2,2.4,.04,1.6,pk(FER),.1);bulbos.push(F.w(a0+w/2,2.1,0))}
    for(let i=0;i<5;i++)F.b(15.7+i*.27,-.05,0,.16,2.5,2.3,i%2?0x2c2d2f:0x3b3c3f);for(const s of [-1,1])F.b(5.62,.2,s*.85,.05,2,.55,0x55524c);
    piso(F,-.3,5.6,2.1);piso(F,26.3,LG+.3,2.1);for(const s of [-1,1]){guarda(F,.2,5.4,s*1.05);guarda(F,26.5,LG-.2,s*1.05)}for(let i=0;i<4;i++)F.p('ond',1+i*1.3,.05,1.12,1.25,.9,.03,pk(CHAPA),0,0,r(-.05,.05));gente(F,3.2,0,0,1.4);gente(F,28.6,0,.2,-1.4);vaso(F,8,2.58,-.4,4);vaso(F,21,2.58,.3,4);saco(F,12,2.58,0,3,1)}
  /* 4) lança de guindaste treliçada, com telhado em pedaços */
  {const F=G2b,c=()=>ch(.8)?0xc08a2c:pk(FER),w=1.15,h=2.35,st=1.78;for(const s of [-1,1])for(const y of [-.15,h])F.v([-.4,y,s*w],[LG+.4,y,s*w],.13,0xc08a2c);
    for(let i=0;i*st<LG;i++){const a=i*st,z=Math.min(LG,a+st);for(const s of [-1,1]){F.v([a,-.15,s*w],[a,h,s*w],.08,c());F.v(i%2?[a,-.15,s*w]:[a,h,s*w],i%2?[z,h,s*w]:[z,-.15,s*w],.07,c())}F.v([a,-.15,-w],[a,-.15,w],.08,c());F.v([a,h,-w],[a,h,w],.07,c());F.v([a,-.15,-w],[z,-.15,w],.05,c());if(ch(.55))F.p('ond',a+st/2,h+.1,r(-.1,.1),st+.3,.04,2.8,ch(.5)?pk(FER):pk(CHAPA),r(-.05,.05),.05,r(-.02,.02));if(ch(.3))F.b(a+st/2,.05,1.22,st,r(.8,1.3),.03,pk(LONA))}
    piso(F,-.2,LG+.2,2);for(const s of [-1,1])F.v([0,1,s*1.05],[LG,1,s*1.05],.05,0xb09a6c);gente(F,11,0,0,1.5);gente(F,22,0,.3,3);bulbos.push(F.w(8,2,0),F.w(24,2,0))}
  /* lance de escada entre dois pontos, com degraus e corrimão */
  const lance=(F,A,Z,w,c=MADN)=>{const d=[Z[0]-A[0],Z[1]-A[1]],n=Math.max(3,Math.round(Math.abs(d[1])/.24));for(const s of [-1,1]){F.v([A[0],A[1]-.12,A[2]+s*w/2],[Z[0],Z[1]-.12,Z[2]+s*w/2],.13,pk(MAD),'box',.07);F.v([A[0],A[1]+.95,A[2]+s*w/2],[Z[0],Z[1]+.95,Z[2]+s*w/2],.05,pk(MAD));for(let i=0;i<=4;i++){const t=i/4;F.v([A[0]+d[0]*t,A[1]+d[1]*t-.1,A[2]+s*w/2],[A[0]+d[0]*t,A[1]+d[1]*t+.95,A[2]+s*w/2],.05,pk(MAD))}}for(let i=0;i<n;i++){const t=(i+.5)/n;F.p('tab',A[0]+d[0]*t,A[1]+d[1]*t,A[2],Math.max(.24,Math.abs(d[0])/n*.95),.05,w,pk(c))}};
  /* passagem A: torre de escadas do chão até as duas pontes do primeiro vão */
  {const X=-49,Z=-27+3.15,g0=hAt(X,Z),F=quadro(new M().makeTranslation(X,0,Z)),y1=G1a.w(LG/2,0,0).y,y2=G1b.w(LG/2,yc(LG/2),0).y,hw=2.7,hz=1.25,cs=()=>ch(.6)?ACO:pk(FER);
    for(const s of [-1,1])for(const q of [-1,1]){F.v([s*hw,g0-.3,q*hz],[s*hw,y2+2.6,q*hz],.13,cs());F.b(s*hw,g0-.1,q*hz,.7,.25,.7,CONC)}
    const pat=[];{const n1=Math.round((y1-g0)/3),n2=Math.round((y2-y1)/3);for(let i=0;i<=n1;i++)pat.push(g0+(y1-g0)*i/n1);for(let i=1;i<=n2;i++)pat.push(y1+(y2-y1)*i/n2)}
    pat.forEach((y,i)=>{if(i){for(const s of [-1,1]){F.v([s*hw,y-.1,-hz],[s*hw,y-.1,hz],.1,cs())}for(const q of [-1,1])F.v([-hw,y-.1,q*hz],[hw,y-.1,q*hz],.1,cs());
        const s=i%2?1:-1;for(let k=0;k<4;k++)F.p('tab',s*(hw-.15-k*.3),y,0,.28,.05,2.5,pk(MADN));if(y===y1||y===y2){for(let k=0;k<9;k++)F.p('tab',-hw+.3+k*.62,y,-hz+.35,.6,.05,.75,pk(MADN));for(let k=0;k<4;k++)F.p('tab',-.7+k*.45,y+.02,-hz-.42,.42,.05,1.1,pk(MADN))}}
      if(i<pat.length-1){const s=i%2?1:-1,q=i%2?.62:-.3;lance(F,[s*(hw-.9),y,q],[-s*(hw-.9),pat[i+1],q],.85);for(const z of [-1,1])F.v([-hw,y,z*hz],[hw,pat[i+1]-.15,z*hz],.055,cs());if(ch(.45))F.p('ond',r(-1.2,1.2),y+.1,hz+.08,2.4,r(1,1.7),.03,ch(.5)?pk(FER):pk(CHAPA),0,0,r(-.05,.05));else if(ch(.4))F.b(r(-1,1),y+.2,hz+.08,2.4,1.6,.02,pk(LONA))}
      if(ch(.35)&&i)gente(F,(i%2?1:-1)*(hw-.6),y+.05,.2,r(0,6))});
    for(let i=0;i<4;i++)F.p('ond',-2.2+i*1.5,y2+2.6,0,1.7,.05,3.3,pk(FER),0,.1,0);bulbos.push(F.w(0,y1+2.2,0),F.w(0,y2+2.2,0),F.w(0,g0+2.6,1.1));
    /* estais que seguram a torre */for(const s of [-1,1])F.v([s*hw,y2+1,hz],[s*12,hAt(X+s*12,Z+7),7],.035,0x3a3832)}
  /* passagem B: escadaria pendurada entre o ônibus e o guindaste, mais escada marinheiro */
  {const P=(F,a,y,f)=>F.w(a,y,f),A=P(G2a,3.4,0,2),C=P(G2b,24.8,0,2),X=A.x,F=quadro(new M().makeTranslation(X,A.y,A.z)),dx=C.x-A.x,dy=C.y-A.y;
    const p1=[dx*.42,dy*.45],p2=[dx*.56,dy*.45];const plat=(a0,a1,y,z0,z1)=>{for(let a=a0;a<a1;a+=.32)F.p('tab',a+.15,y-.05,(z0+z1)/2,.29,.06,z1-z0,pk(MADN));F.v([a0,y-.15,z1],[a1,y-.15,z1],.1,pk(MAD));F.v([a0,y-.15,z0],[a1,y-.15,z0],.1,pk(MAD))};
    plat(-1.4,1.2,0,-.95,.7);guarda(F,-1.4,1.1,.68);lance(F,[1.2,0,0],[p1[0],p1[1],0],1.1);plat(p1[0],p2[0],p1[1],-.7,.7);guarda(F,p1[0],p2[0],.7,p1[1]);guarda(F,p1[0],p2[0],-.7,p1[1]);lance(F,[p2[0],p2[1],0],[dx-1.2,dy,0],1.1);plat(dx-1.2,dx+1.4,dy,-.95,.7);guarda(F,dx-1.1,dx+1.4,.68,dy);
    const topo=G2b.w(0,2.3,1.15).y-A.y;for(const a of [p1[0]+.2,p2[0]-.2,p1[0]*.5])for(const z of [-.6,.6]){const y=a>p1[0]?p1[1]:p1[1]*.42;F.v([a,y,z],[a,topo-.9*(a/dx)*0,-.85],.035,0x3a3832)}
    F.p('ond',(p1[0]+p2[0])/2,p1[1]+2.35,0,p2[0]-p1[0]+.6,.05,2,pk(FER),0,.12,0);for(const a of [p1[0]+.1,p2[0]-.1])for(const z of [-.7,.7])F.v([a,p1[1],z],[a,p1[1]+2.35,z],.07,pk(MAD));gente(F,(p1[0]+p2[0])/2,p1[1],0,.4);gente(F,p1[0]*.45,p1[1]*.4,0,-1.5);bulbos.push(F.w((p1[0]+p2[0])/2,p1[1]+2.1,0));
    /* escada marinheiro com gaiola */const L0=P(G2a,28.6,0,-1.35),L1=P(G2b,28.6,0,-1.35),E=quadro(new M().makeTranslation(L0.x,L0.y,L0.z)),hh=L1.y-L0.y;for(const s of [-.25,.25])E.v([s,0,0],[s,hh+1.1,0],.06,pk(FER));for(let y=.3;y<hh+1;y+=.33)E.b(0,y,0,.5,.04,.04,pk(FER));for(let y=2.3;y<hh+.6;y+=.9)for(const [a,z,w,d] of [[-.38,-.35,.04,.7],[.38,-.35,.04,.7],[0,-.7,.78,.04]])E.b(a,y,z,w,.05,d,pk(FER));for(const a of [-.38,0,.38])E.v([a,2.3,-.7],[a,hh+.6,-.7],.035,pk(FER));gente(E,0,hh*.45,-.3,0)}
  /* tirolesa de carga até a cozinha e varal de lâmpadas */
  {const F=quadro(new M()),a=B[1].F.S.w(-6,yAnd(5)+2,1.1),z=new V(-20,hAt(-20,26)+3.4,26);sag(F,a.toArray(),z.toArray(),.045,0x3a3832,1.2,10);F.v([z.x,z.y-3.6,z.z],[z.x,z.y+.3,z.z],.2,pk(MAD));const t=.45,c=a.clone().lerp(z,t);c.y-=1.2*4*t*(1-t);F.b(c.x,c.y-1.25,c.z,.9,.6,.9,pk(MAD));for(const s of [-.4,.4])F.v([c.x+s,c.y-.7,c.z],[c.x,c.y,c.z],.03,0xb09a6c);F.p('ico',c.x,c.y-.6,c.z,.4,.25,.4,0x7a9446);
    for(const [p,q,n] of [[B[0].F.S.w(26,6.6,.2),B[1].F.S.w(-26,6.6,.2),16],[B[1].F.S.w(27,6.6,.2),B[2].F.S.w(-26,7.4,.2),16],[B[1].F.S.w(3,4.5,4.3),new V(-19,hAt(-19,24)+3.6,24),16],[B[0].F.S.w(4,4.5,4.3),new V(-37,hAt(-37,24)+3.6,24),20]]){sag(F,p.toArray(),q.toArray(),.03,0x26241f,1.6,n);for(let i=1;i<n;i++){const t=i/n,c2=p.clone().lerp(q,t);c2.y-=1.6*4*t*(1-t)+.12;F.p('ico',c2.x,c2.y,c2.z,.09,.12,.09,0xe8d9a8);bulbos.push(c2)}}}
  tela(B[0].F.S,pm,-22.5,hAt(B[0].u-22.5,-14)-B[0].y+1.4,8.2,3.6,.45,.03,7);{const F=B[0].F.S,g0=hAt(B[0].u-22.5,-14)-B[0].y;for(const s of [-1.5,1.5])F.v([-22.5+s,g0-.1,8.12],[-22.5+s,g0+1.75,8.12],.09,pk(MAD));for(let i=0;i<14;i++)F.b(-24.2+(i%5)*.8,g0+Math.floor(i/5)*.35,6.9+r(-.2,.2),r(.5,.8),.34,r(.5,.8),pk([...MADN,...TIJ,...BLOCO]),r(-.2,.2))}

  /* ---------- telhados e plantações (telhados.js) ---------- */
  const canteiros=[];
  for(const o of D.inst)if(o.g===0)for(let i=0;i<o.m.length/12;i++){const m=o.m,q=i*12,w=Math.hypot(m[q],m[q+2]),d=Math.hypot(m[q+6],m[q+8]);if(Math.abs(w-4.5)<.03&&Math.abs(d-1.1)<.03&&m[q+4]>3.2&&m[q+4]<4.2)canteiros.push([m[q+9],m[q+10]+m[q+4]-.32,m[q+11],Math.atan2(-m[q+2],m[q])])}
  const some=(o,i)=>{const m=o.m,q=i*12,x=m[q+9],y=m[q+10],z=m[q+11],w=Math.abs(m[q])+Math.abs(m[q+6]);
    /* pessoas do mapa: corpo, tronco e cabeça */
    if(o.g===0){const a=Math.hypot(m[q],m[q+2]),d=Math.hypot(m[q+6],m[q+8]),P=(u,v)=>Math.abs(a-u)<.012&&Math.abs(d-v)<.012;if(P(.55,.38)||P(.5,.34)||P(.5,.38)||(P(.24,.24)&&m[q+4]<.35))return true;
      /* tralha antiga do pátio: dá lugar às zonas novas (árvores ficam) */
      if(!P(.28,.28)&&y+m[q+4]<hAt(Math.max(-199,Math.min(199,x)),Math.max(-117,Math.min(117,z)))+12&&((x>-82&&x<140&&z>-17&&z<66.4)||(x>-143&&x<141&&z>-68&&z<-41)||(x<-124&&x>-144&&z>-9&&z<-3)))return true}
    else if(o.g!==5&&o.g!==3&&((x>-82&&x<140&&z>-17&&z<66.4)||(x>-143&&x<141&&z>-68&&z<-41)||(x<-124&&x>-144&&z>-9&&z<-3)))return true;
    for(const b of B){const a=x-b.u,f=z-b.z,h=y-b.y-b.H;if(h>-.2&&h<3.5&&Math.abs(a)<33&&Math.abs(f)<7.2){if(o.g===5)return true;if(b.i===0&&w<.7&&h>1&&f<1&&Math.abs(a)<24.5+6)return !(Math.abs(a)>29);if(b.i===0&&a>8&&a<16&&f>2)return true}}
    if(o.g===0&&w<.6&&m[q+4]<.7&&canteiros.some(c=>Math.hypot(x-c[0],z-c[2])<2.5&&Math.abs(y-c[1]-.32)<.3))return true;
    for(const gx of [-128,-108])if(Math.abs(x-gx)<4.3&&Math.abs(z-64)<2.6&&y<hAt(gx,64)+3)return true;return false};
  const GX={...kit};
  const telh=montarTelhados({B,quadro,R,r,pk,ch,gente,vaso,varal,saco,sag,escada,telaMat:null,hAt,novo,bulbos,fumaca,luz,canteiros,PAL:{FER,CHAPA,MAD,MADN,TINTA,PANO,SACO,LONA,ACO,ESC,CONC,TIJ},G:GX});

  /* ---------- pátio (patio.js) ---------- */
  const chamas=[],XP={B,quadro,R,r,pk,ch,vaso,varal,saco,sag,escada,hAt,novo,fumaca,solda,LUZ,chamas,uvAntigas,cortinas:[],PAL:{FER,CHAPA,MAD,MADN,TINTA,PANO,SACO,LONA,ACO,ESC,CONC,TIJ},G:GX};
  const pat=montarPatio(XP);
  /* luz das janelas escorrendo pela fachada e refletores de obra */
  for(const b of B){for(const k of ['S','N'])for(let a=-28;a<=28;a+=8)LUZ.push({p:b.F[k].w(a,15,1.6),t:b.i===2&&Math.abs(a)>18?'uv':'q',r:9,i:k==='S'?.36:.26,h:.02,hb:0});for(const x of b.X)if(x.t!=='aberto'&&x.t!=='chapas'){const F=x.F;for(const s of [-1,1]){const y=Math.min(24,x.y+1.5);F.b(x.a+s*3.4,y,3,.4,.3,.12,0xb59550,s*-.6);F.p('lf',x.a+s*3.4,y+.03,2.93,.34,.24,.03,0xffffff,s*-.6);LUZ.push({p:F.w(x.a+s*3.4,y,2.6),t:'f',r:7,i:.75,h:1.8})}}}
  /* luminárias dos telhados */
  for(const b of B){const F=quadro(new M().makeTranslation(b.u,b.y+b.H+.6,b.z));for(const [a,f] of [[-20.5,1],[-9.6,1.2],[2,2],[20.6,3.4],[27.5,-5.2]]){if(b.i===1&&a<4)continue;F.v([a,0,f],[a,2.9,f],.08,pk(MAD));F.v([a,2.85,f],[a+.5,2.95,f],.05,pk(MADN));F.p('cone',a+.5,2.7,f,.24,.2,.24,0x7d8186);F.p('lq',a+.5,2.66,f,.13,.08,.13,0xffffff);LUZ.push({p:F.w(a+.5,2.6,f),t:b.i===2&&a>10?'uv':'q',r:9,i:.85,h:1.7})}}
  bulbos.forEach((p,i)=>LUZ.push({p,t:'q',r:p.y>10||i%2?6.5:.1,i:.55,h:1.1}));

  /* ============================================================
     GEOMETRIAS E MATERIAIS
     ============================================================ */
  const junta=cx=>{const p=[],n=[],u=[],ix=[];for(const [x0,x1,y0,y1,z0,z1] of cx){const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),o=p.length/3;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<24;i++){const X=g.attributes.position.getX(i),Y=g.attributes.position.getY(i);u.push(X/3+.5,Y/FL)}ix.push(...Array.from(g.index.array,v=>v+o))}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g};
  const painel=(w,h,p)=>junta([...(p>.1?[[-w/2,w/2,0,p,-.25,0]]:[]),[-w/2,w/2,p+h,FL,-.25,0],[-1.5,-w/2,0,FL,-.25,0],[w/2,1.5,0,FL,-.25,0],...(p>.1?[[-w/2-.12,w/2+.12,p-.09,p,-.2,.13]]:[]),[-w/2-.08,w/2+.08,p+h,p+h+.12,-.05,.05]]);
  /* versão simples para longe: só as faces da frente e de cima */
  const frente=g=>{const p=[],n=[],u=[],P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,I=g.index;for(let i=0;i<I.count;i+=3){const a=I.getX(i);if(N.getZ(a)<.5&&N.getY(a)<.5)continue;for(let k=0;k<3;k++){const q=I.getX(i+k);p.push(P.getX(q),P.getY(q),P.getZ(q));n.push(N.getX(q),N.getY(q),N.getZ(q));u.push(U.getX(q),U.getY(q))}}const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));return b};
  const GP={jan:painel(...JAN.jan),porta:painel(...JAN.porta),cego:junta([[-1.5,1.5,0,FL,-.25,0]])};
  const caix=(w,h,mt)=>junta([[-w/2,-w/2+.09,0,h,-.05,.05],[w/2-.09,w/2,0,h,-.05,.05],[-w/2,w/2,0,.09,-.05,.05],[-w/2,w/2,h-.09,h,-.05,.05],[-.045,.045,0,h,-.04,.04],[-w/2,w/2,mt,mt+.06,-.04,.04]]);
  const tex=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  const parede=v=>tex(512,512,(x,w,h)=>{x.fillStyle='#d9d6cd';x.fillRect(0,0,w,h);for(let k=0;k<5200;k++){const q=R()<.5?255:40;x.fillStyle=`rgba(${q},${q},${q-8},${R()*.09})`;x.fillRect(R()*w,R()*h,1+R()*3,1+R()*3)}
    for(let k=0;k<14;k++){const a=R()*w,b=R()*h,s=30+R()*110,g2=x.createRadialGradient(a,b,2,a,b,s);const c=R()<.6?'70,60,45':'240,236,225';g2.addColorStop(0,`rgba(${c},${.07+R()*.13})`);g2.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g2;x.fillRect(a-s,b-s,s*2,s*2)}
    if(v===3){for(let j=0;j<h;j+=16)for(let i=0;i<w;i+=16){const q=190+R()*55;x.fillStyle=`rgba(${q},${q},${q-6},.55)`;x.fillRect(i+1,j+1,14,14)}for(let k=0;k<3;k++){x.fillStyle='rgba(214,211,203,.95)';x.fillRect(R()*380,R()*400,60+R()*130,40+R()*90)}}
    if(v===2)for(let k=0,m=2+Math.floor(R()*3);k<m;k++){const a=30+R()*450,b=30+R()*450,s=18+R()*58;x.save();x.beginPath();for(let q=0;q<11;q++){const t=q/11*6.283,d=s*(.65+R()*.6);x.lineTo(a+Math.cos(t)*d*1.3,b+Math.sin(t)*d)}x.closePath();x.fillStyle='#6d665b';x.fill();x.clip();for(let j=-s*1.4;j<s*1.4;j+=13)for(let i=-s*1.9;i<s*1.9;i+=30){x.fillStyle=pk(['#a5553c','#97492f','#b0664a','#8b4330']);x.fillRect(a+i+(Math.round(j/13)%2?15:0),b+j,27,10)}x.restore()}
    const nr=v===0?5:16;for(let k=0;k<nr;k++){const a=R()*w,b=R()*h*.6,g2=x.createLinearGradient(0,b,0,b+90+R()*170);g2.addColorStop(0,`rgba(${R()<.4?'120,72,40':'50,46,38'},${.1+R()*.22})`);g2.addColorStop(1,'rgba(50,46,38,0)');x.fillStyle=g2;x.fillRect(a,b,2+R()*8,260)}
    if(v){x.strokeStyle='rgba(38,34,28,.6)';for(let k=0;k<(v===1?6:3);k++){x.lineWidth=.8+R()*1.6;x.beginPath();let a=R()*w,b=R()*h;x.moveTo(a,b);for(let q=0;q<9;q++){a+=(R()-.5)*70;b+=(R()-.2)*46;x.lineTo(a,b)}x.stroke()}}
    x.fillStyle='rgba(45,42,36,.62)';x.fillRect(0,0,w,4);x.fillRect(0,h-4,w,4);x.fillRect(0,0,4,h);x.fillRect(w-4,0,4,h);x.fillStyle='rgba(255,255,250,.25)';x.fillRect(4,4,w-8,2);
    const g3=x.createLinearGradient(0,h-90,0,h);g3.addColorStop(0,'rgba(60,54,42,0)');g3.addColorStop(1,'rgba(60,54,42,.24)');x.fillStyle=g3;x.fillRect(0,h-90,w,90)});
  const mp=[0,1,2,3,2,2].map(v=>{const t=parede(v);return new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:1.6,roughness:.95,metalness:0})});
  const tCaco=tex(128,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='rgba(150,178,186,.75)';for(const [a,b] of [[0,0],[w,0],[0,h],[w,h]])for(let k=0;k<3;k++){x.beginPath();x.moveTo(a,b);x.lineTo(a?a-20-R()*50:20+R()*50,b);x.lineTo(a?a-R()*18:R()*18,b?b-30-R()*52:30+R()*52);x.lineTo(a,b?b-20-R()*60:20+R()*60);x.fill()}});
  const bc=(g,lo)=>{const n=g.attributes.position,c=new Float32Array(n.count*3).fill(1);if(lo){g.computeBoundingBox();const a=g.boundingBox.min.y,b=g.boundingBox.max.y;for(let i=0;i<n.count;i++)c.fill(lo+(1-lo)*(n.getY(i)-a)/(b-a||1),i*3,i*3+3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
  const plano=()=>new THREE.PlaneGeometry(1,1).translate(0,.5,0),lisa=new THREE.MeshStandardMaterial({roughness:.8});
  const grade=[[-1.35,1.35,.95,1.01,-.03,.03],[-1.35,1.35,.06,.1,-.02,.02]];for(let i=0;i<=13;i++)grade.push([-1.34+i*.206-.012,-1.34+i*.206+.012,.06,.96,-.012,.012]);
  const G={...GX,cx_jan:[caix(1.7,1.5,1.02),lisa,frente(caix(1.7,1.5,1.02))],cx_porta:[caix(1.9,2.3,.75),lisa,frente(caix(1.9,2.3,.75))],grade:[junta(grade),lisa,frente(junta(grade))],ico:[bc(new THREE.IcosahedronGeometry(1,0),.6),new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}),bc(new THREE.OctahedronGeometry(1.05,0),.6)],
    vidro:[plano(),new THREE.MeshStandardMaterial({color:0x8fb0bc,roughness:.12,metalness:.35,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide})],caco:[plano(),new THREE.MeshStandardMaterial({map:tCaco,alphaTest:.3,side:THREE.DoubleSide,roughness:.2,metalness:.3})]};
  for(const k in GP)for(let v=0;v<6;v++)G[k+v]=[GP[k],mp[v],frente(GP[k])];
  let pecas=0;const cont={};
  for(const k in L){Lotes.cria(G[k],L[k],novo,{sombra:!['vidro','caco','filme'].includes(k),recebe:k!=='vidro',ordem:k==='vidro'||k==='filme'?3:0,irr:['couve','rama','tufo','milho','girassol'].includes(k)?.75:0,nome:'predio-'+k});pecas+=L[k].length;cont[k]=L[k].length}

  /* andares por dentro (interior.js): só baixam quando são abertos */
  const interior=montarInterior({andares,origem:(b,fl)=>new V(B[b].u,B[b].y+yAnd(fl),B[b].z),W,DP,novo});

  /* ---------- noite: janelas acesas, lâmpadas; e o que se mexe ---------- */
  const noite=new THREE.Group();novo.add(noite);
  {const CL={q:0xffb45c,f:0xcfe0ff,uv:0x7a4cff},g1=new THREE.PlaneGeometry(1,1),im=new THREE.InstancedMesh(g1,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),luz.length);luz.forEach(([p,F,w,h,c],i)=>{const m=F.base.clone().setPosition(p);m.scale(new V(w,h,1));im.setMatrixAt(i,m);cor.set(CL[c]);im.setColorAt(i,cor.multiplyScalar(r(.5,1.05)))});im.frustumCulled=false;noite.add(im);
    const g2=new THREE.BufferGeometry().setFromPoints(bulbos);g2.dispose()}
  const vivo=new THREE.Group();novo.add(vivo);
  /* fumaça: um só desenho, movida na placa de vídeo */
  const fz=(()=>{const n=fumaca.length*4,P=new Float32Array(n*3),K=new Float32Array(n*2);fumaca.forEach((p,j)=>{for(let i=0;i<4;i++){P.set([p.x,p.y,p.z],(j*4+i)*3);K.set([i/4+R()*.1,R()*6],(j*4+i)*2)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('k',new THREE.BufferAttribute(K,2));
    const m=new THREE.ShaderMaterial({uniforms:{t:{value:0},esc:{value:800},cor:{value:new THREE.Color()},op:{value:.3}},transparent:true,depthWrite:false,vertexShader:'attribute vec2 k;uniform float t,esc;varying float a;void main(){float u=fract(t*.13+k.x);vec3 p=position+vec3(u*1.5+sin(t*.5+k.y)*.2*u,u*4.2,u*.7);vec4 v=modelViewMatrix*vec4(p,1.);a=sin(3.1416*min(1.,u*1.05+.02));gl_PointSize=(.5+u*2.2)*esc/max(1.,-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 cor;uniform float op;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(cor,pow(1.-d,1.6)*a*op);}'});const o=new THREE.Points(g,m);o.frustumCulled=false;vivo.add(o);return m.uniforms})();
  const fai=solda.map(p=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:0xbfe0ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.position.copy(p);vivo.add(s);return s});
  const fg=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');for(const [r0,k] of [[30,'255,90,20'],[20,'255,160,50'],[11,'255,235,170']]){const g=x.createRadialGradient(32,92,1,32,92,r0);g.addColorStop(0,`rgba(${k},.95)`);g.addColorStop(1,`rgba(${k},0)`);x.fillStyle=g;x.save();x.translate(0,-r0*1.2);x.scale(1,1.0);x.beginPath();x.moveTo(32-r0*.8,100+r0*.9);x.quadraticCurveTo(32-r0,70,32,40-r0*.2);x.quadraticCurveTo(32+r0,70,32+r0*.8,100+r0*.9);x.fill();x.restore()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
  const fogos=[];for(const [p,s] of chamas)for(let i=0;i<3;i++){const q=new THREE.Sprite(new THREE.SpriteMaterial({map:fg,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,rotation:0}));q.center.set(.5,.12);vivo.add(q);fogos.push([q,p,s,i,R()*9])}
  const parado=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function anima(t,n,alt){if(parado)t=2;telh.anima(t);pat.anima(t);for(const [q,p,s,i,k] of fogos){const f=1+.22*Math.sin(t*(9+i*3)+k)+.12*Math.sin(t*21+k*2);q.position.set(p.x+(i-1)*.22*s+Math.sin(t*5+k)*.05,p.y-.2*s,p.z+(i%2)*.15*s);q.scale.set(s*(.75-.1*i),s*(1.5-.25*i)*f,1);q.material.opacity=n?.9:.65}fz.t.value=t;fz.esc.value=alt;fz.op.value=n?.16:.34;fz.cor.value.set(n?0x4a4c55:0x9a9892)
    fai.forEach((s,i)=>{const on=!parado&&Math.sin(t*.9+i*2.2)>.2&&Math.sin(t*61+i)*Math.sin(t*37)>-.2;s.visible=on;const q=1.1+Math.abs(Math.sin(t*83))*1.4;s.scale.set(q,q,1)})}

  /* ---------- esconde o prédio antigo (o botão Original devolve) ---------- */
  const velho=[];for(const o of D.inst)for(let i=0;i<o.m.length/12;i++){const x=o.m[i*12+9],y=o.m[i*12+10],z=o.m[i*12+11];let f=B.some(b=>Math.abs(x-b.u)<W/2+1.7&&Math.abs(z-b.z)<9.8&&y<b.y+b.H-.25&&y>b.y-4);if(!f&&Math.abs(x)>32&&Math.abs(x)<66&&Math.abs(z+27.5)<2.6&&y>5)f=true;if(!f)f=some(o,i);if(f)velho.push([o.im,i,o.im.instanceMatrix.array.slice(i*16,i*16+16)])}
  const zero=new Float32Array(16);zero[15]=1;
  const troca=on=>{for(const [im,i,a] of velho){im.instanceMatrix.array.set(on?zero:a,i*16);im.instanceMatrix.needsUpdate=true}};troca(true);
  return {pat,velho,noite,vivo,interior,anima,troca,pecas,cont,velhas:velho.length};
};
/* ============================================================
   A Base no mapa da cidade. A cidade já nasce com a Base simples (v9); esta versão detalhada
   só é baixada quando a câmera chega perto, e a simples volta quando se afasta, no modo de
   facções/perigo e para o jogador que ainda não explorou o bairro.
   C = AREA_CTX do cidade.html. Medidas locais: centro da área em (0,0,0) = (-952, 14, 202.5).
   ============================================================ */
const ORG=new THREE.Vector3(-952,14,202.5),BAIRRO=5,W2=200,D2=118,PERTO=C.compact?620:900,LONGE=PERTO*1.25,SOL=520;
const {scene,camera,controls,renderer,sun}=C,$=s=>document.querySelector(s),leve=C.compact;
let modelo=null,estado=0,ativa=false,falhou=0,dentro=null,focado=false,abrindo=false,simples=false;

async function carrega(){
  estado=1;C.toast('Carregando a Base em detalhe');
  try{
    const [r,p]=await Promise.all([fetch(PASTA+'base.json'+VER),fetch(PASTA+'andares.json'+VER)]);if(!r.ok||!p.ok)throw new Error('sem arquivo');
    const D=await r.json(),PL=await p.json();await new Promise(k=>setTimeout(k,30));modelo=monta(D,PL);estado=2;C.redesenha();
  }catch(e){console.error(e);estado=0;falhou=performance.now()}
}

function monta(D,PL){
  const attr=(g,o)=>{for(const [k,n] of [['position',3],['normal',3],['uv',2],['color',3]])if(o[k]&&o[k].length)g.setAttribute(k,new THREE.Float32BufferAttribute(o[k],n));if(o.ix)g.setIndex(o.ix);return g};
  const mats=D.mats.map(m=>new THREE.MeshStandardMaterial({color:m.color,roughness:m.rough,metalness:m.metal,vertexColors:m.vc,flatShading:m.flat,side:m.side}));
  const novo=new THREE.Group();novo.name='v11-base';novo.position.copy(ORG);novo.updateMatrixWorld(true);
  const m4=new THREE.Matrix4();
  /* peças da Base simples: servem de molde para os módulos (altura do muro, o que sai e o que fica) */
  for(const o of D.inst){const n=o.m.length/12,im=new THREE.InstancedMesh(attr(new THREE.BufferGeometry(),D.geos[o.g]),mats[o.mat],n);
    for(let i=0;i<n;i++){const a=o.m,q=i*12;m4.set(a[q],a[q+3],a[q+6],a[q+9],a[q+1],a[q+4],a[q+7],a[q+10],a[q+2],a[q+5],a[q+8],a[q+11],0,0,0,1);im.setMatrixAt(i,m4)}
    if(o.c.length)im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(o.c),3);o.im=im}
  const [nx,nz]=D.hgt.n,hAt=(x,z)=>{const i=Math.min(nx-1,Math.max(0,Math.floor((x+W2)/(2*W2)*nx))),j=Math.min(nz-1,Math.max(0,Math.floor((z+D2)/(2*D2)*nz))),fx=(x+W2)/(2*W2)*nx-i,fz=(z+D2)/(2*D2)*nz-j,h=(a,b)=>D.hgt.h[b*(nx+1)+a];
    return (h(i,j)*(1-fx)+h(i+1,j)*fx)*(1-fz)+(h(i,j+1)*(1-fx)+h(i+1,j+1)*fx)*fz};

  /* muro fechado ao lado dos portões: [lado, início, fim] */
  const caixas=[],cx=(x,y,z,w,h,p,a,c,t=0)=>caixas.push([x,y,z,w,h,p,a,c,t]);
  const CONC=0xc2beb4,CONC2=0xb4b1a8,ACO=0x7d8084,ESC=0x3f4246,CHAPA=[0x8c5a42,0x6c8790,0x8d8a7c,0x9a7f4c];
  const VAOS=[['s',-16.7,-6.7],['s',6.7,7.7],['n',99.05,104.3],['n',115.7,116.7],['l',-41.2,-37.7],['o',7.55,13.3],['o',22.7,23.7]],FRESTAS=[['s',-121.5],['s',63.25],['n',25.5]];
  const lado=(l,t,f=0)=>l==='s'?[t,72+f,0]:l==='n'?[t,-72-f,0]:l==='l'?[146+f,t,Math.PI/2]:[-146-f,t,Math.PI/2];
  VAOS.forEach(([l,a,b],vi)=>{const n=Math.max(1,Math.round((b-a)/2.6)),s=(b-a)/n;
    for(let k=0;k<n;k++){const t=a+(k+.5)*s,[x,z,g]=lado(l,t),y=Math.min(...[0,.5,1].map(q=>{const p=lado(l,a+(k+q)*s);return hAt(p[0],p[1])}))-.4;
      cx(x,y,z,s+.04,3.7,.4,g,k%2?CONC2:CONC);cx(x,y+3.7,z,s+.06,.14,.56,g,ESC);
      if(n>1&&k%2===0){const [px,pz]=lado(l,t,.25);cx(px,y+.9,pz,s*.86,1.9,.07,g,CHAPA[(vi+k)%4],k%4?.03:-.03)}
      if(n>1){const [ex,ez]=lado(l,t,-.75);cx(ex,y+.3,ez,.16,2.7,.16,g,ACO)}}
    if(n>1){for(let k=0;k<=n;k++){const [x,z,g]=lado(l,a+k*s);cx(x,hAt(x,z)-.4,z,.22,4,.6,g,ACO)}
      for(const q of [.35,.6]){const [x,z,g]=lado(l,(a+b)/2);cx(x,hAt(x,z)+3.3+q,z,b-a,.05,.05,g,ESC)}}});
  FRESTAS.forEach(([l,t])=>{const [x,z,g]=lado(l,t);cx(x,hAt(x,z)-.3,z,.9,3.2,.5,g,ACO)});
  {const q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),c=new THREE.Color();
    Lotes.cria([D.inst[0].im.geometry,mats[1]],caixas.map(([x,y,z,w,h,p,a,col,t])=>{e.set(0,a,t);c.set(col);return [new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q.setFromEuler(e),new THREE.Vector3(w,h,p)),c.r,c.g,c.b]}),novo)}

  const gc=document.createElement('canvas');gc.width=gc.height=64;{const x=gc.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
  const glowT=new THREE.CanvasTexture(gc),LUZ=[];
  const muro=montarMuro({D,hAt,novo,mat:mats[1],vaos:VAOS,glowT});
  const predios=montarPredios({D,hAt,novo,kit:muro.kit,glowT,LUZ,andares:PL,uvAntigas:D.spr.filter(s=>s[4]===0x8b5cff).map(s=>new THREE.Vector3(s[0],s[1]-.2,s[2]))});
  /* o que continua da Base simples, só dentro do muro (o resto do quarteirão é da cidade) */
  const some=new Map(),sai=new Set(),ch=(x,y,z)=>`${Math.round(x*20)},${Math.round(y*20)},${Math.round(z*20)}`,MURO=(x,z)=>Math.abs(x)<150&&Math.abs(z)<77;
  for(const [im,i,a] of predios.velho){if(!some.has(im))some.set(im,new Set());some.get(im).add(i);sai.add(ch(a[12],a[13],a[14]))}
  for(const o of D.inst){if(Object.keys(o.ex).length)continue;const a=o.im,s=some.get(a)||new Set(),l=[];
    for(let i=0;i<a.count;i++){if(s.has(i))continue;const m=new THREE.Matrix4();a.getMatrixAt(i,m);if(!MURO(m.elements[12],m.elements[14]))continue;const c=a.instanceColor?a.instanceColor.array:[1,1,1],q=a.instanceColor?i*3:0;l.push([m,c[q],c[q+1],c[q+2]])}
    if(l.length)Lotes.cria([a.geometry,a.material],l,novo,{sombra:o.cast,ordem:o.ro})}
  for(const [p,s,c] of muro.luzes)LUZ.push({p,t:c===0x8b5cff?'uv':'q',r:8,i:.8,h:1.8});
  for(const s of D.spr)if(s[4]===0xff2a2a)LUZ.push({p:new THREE.Vector3(s[0],s[1],s[2]),t:'r',r:5,i:.6,h:5});
  const luzes=montarLuzes({THREE,scene:novo,novo,lista:LUZ,predios:D.B,W2,D2,origem:ORG});
  const brilho=predios.noite.children[0].material;
  brilho.onBeforeCompile=s=>{Object.assign(s.uniforms,{uCx:luzes.U.uCx,uCy:luzes.U.uCy,uOrig:luzes.U.uOrig});s.vertexShader='uniform vec3 uOrig;varying vec3 vLW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvLW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz-uOrig;');s.fragmentShader='varying vec3 vLW;\n'+luzes.CORTE_V+s.fragmentShader.replace('#include <clipping_planes_fragment>',luzes.CORTE_F+'#include <clipping_planes_fragment>')};
  muro.noite.visible=false;
  Lotes.limite=leve?3:1.5;Lotes.longe=leve?60:26;Lotes.sombraMin=leve?.3:.08;luzes.hm.uniforms.teto.value=leve?240:420;

  /* esconde a Base simples da cidade: guarda a matriz de cada peça para devolver depois */
  const trocas=[],zero=new Float32Array(16);zero[15]=1;
  for(const im of C.instMeshes.concat(C.facadeMeshes.filter(m=>!C.instMeshes.includes(m)))){if(!im.isInstancedMesh)continue;const A=im.instanceMatrix.array,mp=new Map(),fach=C.facadeMeshes.includes(im);
    for(let i=0;i<A.length;i+=16){const x=A[i+12]-ORG.x,y=A[i+13]-ORG.y,z=A[i+14]-ORG.z;if(!MURO(x,z)&&!(Math.abs(x)<W2&&Math.abs(z)<D2&&sai.has(ch(x,y,z))))continue;if(fach&&!sai.has(ch(x,y,z)))continue;mp.set(i/16,A.slice(i,i+16))}
    if(mp.size)trocas.push([im,mp])}
  const spr=C.night.children.filter(o=>o.isSprite&&MURO(o.position.x-ORG.x,o.position.z-ORG.z)&&o.scale.x<60),pts=[];
  for(const o of C.night.children)if(o.isPoints){const p=o.geometry.attributes.position,l=[];for(let i=0;i<p.count;i++)if(MURO(p.getX(i)-ORG.x,p.getZ(i)-ORG.z))l.push([i,p.getY(i)]);if(l.length)pts.push([p,l])}
  const troca=on=>{for(const [im,mp] of trocas){const A=im.instanceMatrix.array;for(const [i,a] of mp)A.set(on?zero:a,i*16);im.instanceMatrix.needsUpdate=true;im.userData.escondidas=on?mp:null}
    for(const s of spr)s.visible=!on;for(const [p,l] of pts){for(const [i,y] of l)p.setY(i,on?-9999:y);p.needsUpdate=true}};
  novo.visible=false;scene.add(novo);novo.updateMatrixWorld(true);
  const nomes=PL.length;return {novo,predios,luzes,muro,brilho,troca,LUZ,nomes,INT:predios.interior,pecas:[...trocas].reduce((n,t)=>n+t[1].size,0)}}

/* ---------- quando aparece ---------- */
const pode=()=>C.st.mode===0&&!simples&&(!C.pview()||!!C.DATA.distritos[BAIRRO].descoberto)&&!C.V9.subOn;
function liga(on){if(on===ativa)return;ativa=on;modelo.novo.visible=on;modelo.troca(on);if(!on)foca(false);renderer.shadowMap.needsUpdate=true;C.redesenha()}
/* sombra: de perto, o mapa de sombras inteiro cobre só os arredores da Base */
const larga=sun.shadow.camera.right,vies=sun.shadow.normalBias;
function foca(on){if(on===focado)return;focado=on;const c=sun.shadow.camera,k=on?SOL:larga;Object.assign(c,{left:-k,right:k,top:k,bottom:-k});c.updateProjectionMatrix();sun.shadow.normalBias=on?.25:vies;sun.target.position.set(on?ORG.x:0,0,on?ORG.z:0);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}
let luzAnt=-1,foraAnt=0;
/* chamado pelo cidade.html a cada quadro, antes de desenhar */
function quadro(now,dn,dnl){
  const d=camera.position.distanceTo(ORG),quer=pode()&&d<(ativa?LONGE:PERTO);
  if(estado===0&&quer&&(!falhou||now-falhou>20000)){carrega();return}
  if(estado!==2)return;
  liga(quer||!!dentro);if(!ativa)return;
  foca(d<620||!!dentro);if(focado){sun.position.x+=ORG.x;sun.position.z+=ORG.z}
  const {novo,predios,luzes,INT}=modelo;if(Math.abs(dnl-luzAnt)>.004){luzAnt=dnl;luzes.intensidade(dnl*.8);predios.pat.acende(dnl);predios.noite.visible=dnl>.02;INT.luz(dn>.5?1:dnl>.3?2:0)}
  const h=renderer.domElement.height,t=now/1000,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
  predios.anima(t,dn>.5,h*1.539);luzes.anima(t,h*1.275,calmo);
  camera.updateMatrixWorld();if(renderer.shadowMap.needsUpdate)Lotes.sombra();else Lotes.ajusta(camera,innerHeight,novo);
}

/* ---------- por dentro: só o mestre ---------- */
let antes=null;
const css=document.createElement('style');css.textContent=`#bd-bar{position:fixed;left:0;right:0;bottom:0;z-index:60;display:none;flex-direction:column;gap:6px;padding:8px 10px calc(10px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(8,10,12,.86) 34%)}
body.bd-dentro #bd-bar{display:flex}#bd-tit{font-weight:600;font-size:14px;text-shadow:0 1px 3px #000}.bd-l{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.bd-l::-webkit-scrollbar{display:none}.bd-l .btn{flex:none;min-height:40px;white-space:nowrap}
#bd-bar select,#bd-sel{min-height:40px;max-width:100%}body.bd-dentro #btnLimpo{display:none!important}#bd-nomes{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:5;display:none}body.bd-dentro #bd-nomes{display:block}
#bd-nomes span{position:absolute;left:0;top:0;white-space:nowrap;font-size:12px;font-weight:600;padding:2px 7px;border-radius:6px;background:rgba(12,15,18,.82);color:#eef1f3}`;document.head.append(css);
const bar=document.createElement('div');bar.id='bd-bar';bar.innerHTML='<div id="bd-tit" role="status"></div><div class="bd-l" id="bd-com"></div><div class="bd-l"><button class="btn acc" id="bd-sai">Voltar para fora</button><select id="bd-outro" aria-label="Trocar de andar"></select></div>';
const nom=document.createElement('div');nom.id='bd-nomes';document.body.append(nom,bar);
const espera=async()=>{for(let i=0;i<600;i++){if(estado===2)return;if(estado===0)await carrega();else await new Promise(k=>setTimeout(k,100));if(estado===0)throw new Error('falhou')}};
const opcoes=l=>['Prédio 1','Prédio 2','Prédio 3'].map((t,b)=>`<optgroup label="${t}">`+l.filter(a=>a.b===b).map(a=>`<option value="${C.esc(a.id)}">${t} · ${C.esc(a.titulo)}</option>`).join('')+'</optgroup>').join('');
function olha(p,t,dur=900){const V=THREE.Vector3;C.voaPara(new V(...t).add(ORG),new V(...p).sub(new V(...t)),dur)}
function comodo(id){const c=dentro.salas.find(q=>q.id===id),{x,y,z}=dentro.O;
  if(!c){if(camera.aspect<.85)olha([x+66,y+54,z+.1],[x+3,y,z]);else{const k=Math.max(1,1.9/camera.aspect);olha([x,y+52*k,z+46*k],[x,y,z+2])}}
  else{const k=Math.max(1,.95/camera.aspect)*Math.max(1,c.w/7,c.d/7)*1.25;olha([c.p.x+.01,c.p.y+11.5*k,c.p.z+5.5*k],[c.p.x,c.p.y,c.p.z])}
  for(const b of $('#bd-com').children)b.classList.toggle('acc',b.dataset.c===(id||''))}
async function entra(id){if(abrindo)return;abrindo=true;
  try{C.toast('Baixando o andar');await espera();const {INT,luzes,predios,brilho}=modelo,a=INT.lista.find(q=>q.id===id);if(!a||a===dentro)return;
    await INT.carrega(a);simples=false;if(dentro){dentro.grupo.visible=false;INT.solta(dentro)}
    else{antes={limpo:C.limpoOn,min:controls.minDistance,max:controls.maxDistance,t:controls.target.clone(),p:camera.position.clone()};if(!C.limpoOn)C.limpo(true);controls.minDistance=5;controls.maxDistance=170;document.body.classList.add('bd-dentro');luzes.cortar(true);brilho.defines={ANDAR:1};brilho.needsUpdate=true;predios.vivo.visible=false}
    dentro=a;fura(a);api.y=ORG.y+a.O.y;a.grupo.visible=true;luzes.U.uCx.value.set(a.O.x,a.O.z,50,12);luzes.U.uCy.value.set(a.O.y-.3,a.O.y+INT.CORTE);luzes.hm.uniforms.corte.value=a.O.y-.3;luzAnt=-1;
    $('#bd-tit').textContent=['Prédio 1','Prédio 2','Prédio 3'][a.b]+' · '+a.titulo;$('#bd-outro').innerHTML=opcoes(INT.lista);$('#bd-outro').value=a.id;
    const s=a.salas.filter(c=>!/^(esc|corr|var|ponte|elev)/.test(c.id));$('#bd-com').innerHTML='<button class="btn acc" data-c="">Andar inteiro</button>'+s.map(c=>`<button class="btn" data-c="${C.esc(c.id)}">${C.esc(c.nome)}</button>`).join('');
    nom.innerHTML=s.map(c=>`<span>${C.esc(c.nome)}</span>`).join('');nomesEl=s.map((c,i)=>({e:nom.children[i],p:new THREE.Vector3(c.p.x,c.p.y+2.2,c.p.z).add(ORG),w:0}));nomesEl.forEach(n=>n.w=n.e.offsetWidth);comodo('');renderer.shadowMap.needsUpdate=true}
  catch(e){console.error(e);C.toast('Não deu para baixar o andar. Tente de novo.')}
  finally{abrindo=false;if(dentro)$('#bd-outro').value=dentro.id}}
function sai(){if(!dentro)return;const {INT,luzes,predios,brilho}=modelo;dentro.grupo.visible=false;INT.solta(dentro);dentro=null;buraco.value.set(0,0,0,0);api.y=0;luzes.cortar(false);brilho.defines={};brilho.needsUpdate=true;predios.vivo.visible=true;luzes.hm.uniforms.corte.value=1e6;luzAnt=-1;
  document.body.classList.remove('bd-dentro');nomesEl=[];nom.innerHTML='';controls.minDistance=antes.min;controls.maxDistance=antes.max;if(!antes.limpo)C.limpo(false);C.voaPara(antes.t.setY(0),antes.p.sub(antes.t),900);renderer.shadowMap.needsUpdate=true;C.redesenha()}
/* o chão da cidade passa por cima do piso do térreo em alguns pontos: some debaixo do prédio aberto */
const buraco={value:new THREE.Vector4(0,0,0,0)};let furado=false;
function fura(a){buraco.value.set(ORG.x+a.O.x,ORG.z+a.O.z,32.8,7.3);if(furado)return;furado=true;const m=C.chao,ant=m.__obc,k=m.customProgramCacheKey;
  m.onBeforeCompile=function(s,r){if(ant)ant.call(this,s,r);s.uniforms.uBura=buraco;s.vertexShader='varying vec2 vBura;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvBura=(modelMatrix*vec4(transformed,1.)).xz;');
    s.fragmentShader='uniform vec4 uBura;varying vec2 vBura;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','{vec2 q=abs(vBura-uBura.xy);if(q.x<uBura.z&&q.y<uBura.w)discard;}\n#include <clipping_planes_fragment>')};
  m.customProgramCacheKey=function(){return k.call(this)+'|bura'};m.needsUpdate=true}
let nomesEl=[];const pv=new THREE.Vector3();
function nomes(){if(!dentro)return;const w=innerWidth,h=innerHeight,us=[];for(const n of nomesEl){pv.copy(n.p).project(camera);const x=(pv.x+1)/2*w-n.w/2,y=(1-pv.y)/2*h-11,ok=pv.z<1&&x>-n.w&&x<w&&y>0&&y<h-120&&!us.some(u=>x<u[0]+u[2]+4&&x+n.w+4>u[0]&&Math.abs(y-u[1])<24);n.e.style.visibility=ok?'':'hidden';if(ok){us.push([x,y,n.w]);n.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}}}
$('#bd-sai').onclick=sai;$('#bd-outro').onchange=e=>entra(e.target.value);$('#bd-com').onclick=e=>{const b=e.target.closest('button');if(b&&dentro)comodo(b.dataset.c)};
/* seletor no painel do mapa: a lista de andares é curta e vem só para o mestre */
const sel=$('#bd-sel');if(sel&&C.OR.ger){fetch(PASTA+'andares.json'+VER).then(r=>r.json()).then(l=>{sel.innerHTML='<option value="">Escolha um andar</option>'+opcoes(l)}).catch(()=>{});sel.onchange=()=>{const v=sel.value;sel.value='';if(!v||!C.masterNow())return;$('#side').classList.remove('open');entra(v)}}
const api={y:0,noMuro:(x,z)=>Math.abs(x-ORG.x)<150&&Math.abs(z-ORG.z)<77,quadro,nomes,entra,sai,comodo,get dentro(){return dentro},get estado(){return estado},get ativa(){return ativa},get modelo(){return modelo},carrega,
  /* área em detalhe na mesa: todas as malhas em tamanho completo, sem a versão simplificada nem os andares */
  malhas(){if(!ativa)return [];const l=[],fora=new Set([modelo.predios.noite,modelo.muro.noite,modelo.luzes.noite,...modelo.INT.lista.map(a=>a.grupo)]);const anda=o=>{if(fora.has(o))return;if(o.isMesh&&!(o.isInstancedMesh&&!o.userData.lote&&Lotes.todos.some(L=>L.lg===o)))l.push(o);for(const f of o.children)anda(f)};anda(modelo.novo);return l},Lotes};
return api;
}};
