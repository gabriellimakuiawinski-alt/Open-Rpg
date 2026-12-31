/* ============================================================
   MUROS dos Anárquicos: doze tipos de trecho feitos do que havia na fábrica,
   com espinhos, serras, arame, passarelas, torres e quatro portões.
   ============================================================ */
window.montarMuros=function(K){
  const {R,r,pk,ch,V,PAL,quadro,hAt,LUZ,luz,saco,escada,sag,F0,pixo,risca,cartazes,faixa,carro,onibus,roda,calha,tambor,poste,chamas,fumaca,lugar,placa,fogueira}=K,{FER,CHAPA,MAD,MADN,TINTA,LONA,ACO,ESC,CONC,TIJ,PANO}=PAL,VERN=K.VERN;
  const LADO={s:[0,247,0,106],n:[0,-247,Math.PI,106],l:[106,0,Math.PI/2,247],o:[-106,0,-Math.PI/2,247]};
  const PORTAO={s:[10,17],n:[40,13],l:[190,13],o:[60,12]};
  /* quadro num ponto t (coordenada do mapa) de um lado; f = para fora */
  const no=(l,t,f=0,g=0)=>{const [bx,bz,q]=LADO[l],hz=l==='s'||l==='n',p=new V(0,0,f).applyAxisAngle(new V(0,1,0),q),x=(hz?t:bx)+p.x,z=(hz?bz:t)+p.z;return K.solto(x,hAt(x,z)-.05,z,q+g)};

  /* ---------- espinhos ---------- */
  const lancas=(F,w,y,f,d=.55,g=1)=>{for(let a=-w/2+.2;a<w/2;a+=r(d*.7,d*1.3)){const h=r(.9,1.9)*g;F.estaca([a,y-.4,f-.1],[a+r(-.12,.12),y+h*.75,f+h*r(.35,.7)],r(.045,.08),ch(.6)?pk(FER):ESC)}};
  const serras=(F,w,y,f)=>{for(let a=-w/2+.8;a<w/2-.4;a+=r(1.2,1.9)){const s=r(.55,.95);F.p('serra',a,y+s*.25,f,s,s,1,pk([0x8d9092,0x9a5e42,0x6e7174]),r(-.15,.15),r(-.1,.1),r(0,6))}};
  const rolos=(F,w,y,f,n=1)=>{for(let a=-w/2+.9;a<w/2;a+=1.75)for(let k=0;k<n;k++)F.p('rolo',a+r(-.1,.1),y+.36+k*.62,f+r(-.1,.15),1.02,r(.9,1.15),r(.9,1.15),ch(.35)?0x7a4a34:0x6b6e72,r(-.07,.07),r(0,6),r(-.05,.05))};
  /* estacas grossas no pé do muro, viradas para fora */
  const estacas=(F,w,f)=>{for(let a=-w/2;a<w/2;a+=r(.7,1.25)){const k=r(2,3.6);F.estaca([a,-.3,f],[a+r(-.4,.4),k*r(.62,.8),f+k*r(.55,.75)],r(.15,.25),pk(MAD));if(ch(.14))F.p('ico',a,k*.66,f+k*.6,.2,.24,.2,0xcfc4a6)}F.v([-w/2,.55,f+.55],[w/2,.7,f+.6],.16,pk(MAD))};
  const ourico=(F,a,f,s=1)=>{const g=r(0,6),c=pk(FER);for(const [x,h,z] of [[1,.62,.2],[-.6,.62,.85],[-.45,.62,-.95]]){const X=(x*Math.cos(g)-z*Math.sin(g))*s,Z=(x*Math.sin(g)+z*Math.cos(g))*s;F.v([a-X,0,f-Z],[a+X,1.4*s,f+Z],.17,c)}};
  const chapas=(F,a0,a1,y,h,f,n)=>{const w=(a1-a0)/n;for(let i=0;i<n;i++)F.p('ond',a0+(i+.5)*w+r(-.1,.1),y+r(-.15,.1),f+(i%2)*.05,w+r(.05,.3),h+r(-.5,.7),.05,ch(.5)?pk(FER):pk(CHAPA),r(-.02,.02),r(-.02,.03),r(-.04,.04),.14)};
  const escora=(F,h)=>{F.v([r(-1,1),0,-r(2,2.8)],[r(-.3,.3),h*.75,-.3],.18,pk(MAD))};

  /* ---------- tipos de trecho: recebem a largura e devolvem [altura, face de fora] ---------- */
  const T={
    /* resto da parede da própria fábrica, com topo desmoronado */
    tijolo(F,w){const h=r(5,6.5);let a=-w/2;while(a<w/2-.05){const q=Math.min(w/2-a,r(.8,2)),y=h+r(-1.6,.5);F.p('tij',a+q/2,-.3,0,q,y+.3,.6,0xb9a79c,0,0,0,.05);if(ch(.5))F.p('tij',a+q/2+r(-.2,.2),y,0,q*.4,.35,.55,0xb9a79c);a+=q}for(const s of [-w/2+.4,0,w/2-.4])F.p('tij',s,-.3,.1,.95,h-.4,1,0xa8958a);F.p('conc',0,-.2,.12,w,.9,.75,0x9b958a);return [h-.8,.62]},
    /* carros esmagados em pilha, presos por trilhos */
    carros(F,w){const n=Math.max(2,Math.round(w/4.9)),h=4.9;for(let i=0;i<n;i++){const a=-w/2+(i+.5)*w/n;for(let j=0;j<4;j++){const c=pk(VERN),q=j*1.22,s=r(-.12,.12),y=q+.05;F.b(a+s,y,0,w/n-.25,.62,1.9,c,r(-.05,.05),r(-.03,.03),r(-.03,.03));F.b(a+s+.1,y+.58,0,2.3,.5,1.7,ESC,r(-.05,.05),0,r(-.05,.05));F.b(a+s+.1,y+.95,0,2.1,.12,1.72,c,0,0,r(-.05,.05));for(const k of [-1,1]){F.p('pneu',a+s+k*1.35,y+.22,.93,.8,1.2,.8,0x1d1e20,0,Math.PI/2);F.b(a+s+k*1.9,y+.3,.96,.4,.16,.05,k>0?0xa3271f:0xd8d4c4)}}F.v([a-w/n/2+.1,-.3,1.05],[a-w/n/2+.1+r(-.1,.1),h+r(.4,1.2),1.05],.2,pk(FER))}return [h,1.1]},
    /* ônibus atravessado sobre base de concreto, com chapas */
    onibus(F,w){if(w<10)return T.chapa(F,w);for(let i=0;i<5;i++)F.p('conc',-w/2+(i+.5)*w/5,-.2,0,w/5-.1,1.9,1.5,CONC,r(-.03,.03));onibus(0,0,0,pk([0x7a2a24,0x4d5f6b,0x5a5f48]),pk([0xb8b3a5,0x2f3339,0xa3823f]),{F:F.em(0,1.7,0,Math.PI/2)});chapas(F,-w/2,-5,0,4.6,.2,2);chapas(F,5,w/2,0,4.6,.2,2);for(let i=0;i<6;i++)F.p('ond',-4.4+i*1.75,2.2+r(-.2,.2),1.32,1.7,r(1,1.9),.05,ch(.6)?pk(FER):pk(CHAPA),0,0,r(-.08,.08));return [4.75,1.4]},
    /* paliçada de postes e dormentes com ponta */
    palicada(F,w){for(let a=-w/2+.2;a<w/2;a+=r(.42,.55)){const h=r(4.6,6.8);F.estaca([a,-.3,r(-.06,.06)],[a+r(-.1,.1),h,r(-.1,.2)],r(.34,.46),pk(MAD),'cil2')}for(const y of [1.2,3.4])F.v([-w/2,y,.32],[w/2,y+r(-.2,.2),.32],.24,pk(MAD));return [4.6,.45]},
    chapa(F,w){for(let a=-w/2;a<=w/2+.1;a+=w/4)F.v([a,-.3,-.15],[a,6,-.15],.22,pk(FER));chapas(F,-w/2,w/2,0,3.3,0,Math.round(w/1.7));chapas(F,-w/2,w/2,2.6,3,.08,Math.round(w/2.1));for(let i=0;i<4;i++)F.p('ond',r(-w/2+1,w/2-1),r(.5,4),.18,r(1,2.2),r(.8,1.6),.05,pk(FER),0,0,r(-.3,.3));return [5.5,.22]},
    /* portas, janelas e placas arrancadas de tudo que é lugar */
    portas(F,w){for(let a=-w/2;a<=w/2+.1;a+=w/3)F.v([a,-.3,-.2],[a,5.8,-.2],.2,pk(MAD));for(let j=0;j<3;j++)for(let a=-w/2+.55;a<w/2-.2;a+=1.05){const c=pk([...TINTA,0x7a5a3e,0x5f7f86,0xd3cdbd,0x55604a]),y=j*1.95+r(-.12,.12);if(j<2||ch(.7)){F.b(a,y,(j%2)*.07,1,2.02,.08,c,r(-.02,.02),0,r(-.05,.05));for(const q of [.2,1.1])F.b(a,y+q,(j%2)*.07+.05,.66,.68,.02,ESC,0,0,0,.05,1.4);F.b(a+.36,y+.95,(j%2)*.07+.07,.07,.1,.08,0xb59550)}}for(const y of [1.8,3.8])F.v([-w/2,y,.2],[w/2,y+.1,.2],.13,pk(FER));return [5.5,.22]},
    /* manilhas de concreto empilhadas, espinhos saindo de dentro */
    manilhas(F,w){const d=2.1,n=Math.floor(w/d);for(let j=0;j<3;j++)for(let i=0;i<n-(j%2);i++){const a=-w/2+d/2+i*(w-d)/(n-1||1)+(j%2)*d/2,y=d/2*.98+j*d*.88;F.p('tubo',a,y,-1.1,d/2,d/2,2.2,j%2?0xa8a297:0xb4aea2);for(let k=0;k<3;k++)F.estaca([a+r(-.4,.4),y+r(-.4,.4),.2],[a+r(-.7,.7),y+r(-.2,.6),r(1.7,2.5)],.07,pk(FER))}for(const s of [-1,1])F.v([s*w/2,-.3,.2],[s*w/2,5.9,.2],.24,pk(FER));return [5.6,1.15]},
    /* vagão de carga tombado do ramal da fábrica */
    vagao(F,w){const c=pk([0x6b2f26,0x4c4238,0x3f4a4d]),L=w-.6;F.b(0,.9,0,L,3.5,2.6,c);F.b(0,.55,0,L+.3,.36,2.2,ESC);F.p('ond',0,4.35,0,L+.2,.12,2.9,pk(FER));for(let i=0;i<=Math.round(L/1.1);i++)F.b(-L/2+i*L/Math.round(L/1.1),.95,1.33,.12,3.4,.08,c,0,0,0,.05,.7);F.b(0,1,1.36,2.4,3.2,.1,c,0,0,0,.05,1.3);F.v([-1.1,1.1,1.44],[1.1,4,1.44],.12,ESC);F.v([1.1,1.1,1.44],[-1.1,4,1.44],.12,ESC);for(const s of [-1,1])for(const k of [-.9,.9])F.p('cil',s*L*.34+k,.5,.95,.48,.16,.48,0x4a4038,0,Math.PI/2);for(const s of [-1,1])F.b(0,-.05,s*.75,w,.16,.12,pk(FER));return [4.5,1.45]},
    /* muro de pneus de caminhão recheados de terra */
    pneus(F,w){for(let j=0;j<11;j++)for(let a=-w/2+.6+(j%2)*.5;a<w/2-.2;a+=1.05)F.p('pneu',a+r(-.05,.05),.17+j*.4,r(-.08,.08),1.15,1.5,1.15,0x25262a,r(0,3),r(-.03,.03),r(-.03,.03),.3);for(let i=0;i<5;i++)F.v([-w/2+(i+.5)*w/5,-.3,.62],[-w/2+(i+.5)*w/5+r(-.2,.2),r(5,6),.5],.14,pk(FER));return [4.5,.68]},
    /* grade de fábrica forrada de placas de trânsito */
    placas(F,w){for(let a=-w/2;a<=w/2+.1;a+=w/4){F.v([a,-.3,0],[a,5.4,0],.18,ACO);F.v([a,5.3,0],[a,6.1,.9],.1,ACO)}for(let a=-w/2;a<w/2;a+=.34)F.v([a,.1,-.05],[a,5.2,-.05],.035,ESC);for(const y of [.4,2.8,5.1])F.v([-w/2,y,-.05],[w/2,y,-.05],.09,ACO);for(let i=0;i<w*2.6;i++){const a=r(-w/2+.5,w/2-.5),y=r(.3,4.3),t=R();if(t<.35){F.p('cil',a,y+.4,.1+r(0,.1),.45,.04,.45,pk([0xa3271f,0xd8d4c4]),0,Math.PI/2);F.b(a,y+.33,.2,.6,.13,.03,pk([0xe6e1d4,ESC]),0,0,r(-.3,.3))}else if(t<.6)F.b(a,y,.12+r(0,.08),.8,.8,.04,0xc79a2c,0,0,.78+r(-.2,.2));else F.b(a,y,.12+r(0,.08),r(1,2),r(.5,.9),.04,pk([0x2d5c8a,0x2f6a50,0xa3271f,0xd8d4c4]),0,0,r(-.25,.25))}for(let i=0;i<3;i++){const a=r(-w/2+1,w/2-1);F.v([a+.2,5.3,0],[a,6.05,.85],.02,ACO)}return [5.3,.28]},
    /* blocos de concreto da defesa civil, com vergalhões */
    blocos(F,w){const n=Math.round(w/2.4);for(let i=0;i<n;i++){const a=-w/2+(i+.5)*w/n;for(let j=0;j<3;j++){const y=j*1.72;if(j===2&&ch(.2))continue;F.p('conc',a+(j%2?.3:0),y-.1,r(-.08,.08),w/n-.06,1.7,1.1,pk([0xb4aea2,0xa39d92,0xbdb7ab]),r(-.03,.03));if(ch(.4))F.p('conc',a,y+.4,.56,.5,.12,.2,0x6d685e)}for(let k=0;k<3;k++)F.v([a+r(-.8,.8),4.9,r(-.3,.3)],[a+r(-1,1),r(5.6,6.4),r(0,.7)],.05,pk(FER))}return [5,.62]},
    /* contêiner em pé de guerra: só um de cada vez, furado e chapado */
    conteiner(F,w){const c=pk([0x5a231e,0x34474d,0x57502f,0x5b1f45,0x26282b]);for(let j=0;j<2;j++){const s=j?r(-.8,.8):0;F.b(s,j*2.62-.1,0,w-.3,2.6,2.44,j?pk([0x5a231e,0x34474d,0x26282b]):c,j?r(-.05,.05):0);for(let a=-w/2+.5;a<w/2-.3;a+=.5)F.b(a+s,j*2.62,1.24,.12,2.4,.06,c,0,0,0,.2,.8)}for(let i=0;i<3;i++)F.p('ond',r(-w/2+1,w/2-1),r(.4,3.6),1.31,r(1,2),r(.9,1.7),.05,pk(FER),0,0,r(-.2,.2));return [5.2,1.3]}};
  const ORDEM=['tijolo','carros','palicada','chapa','onibus','portas','blocos','manilhas','placas','vagao','pneus','tijolo','chapa','conteiner'];

  /* passarela de vigia por dentro */
  const ronda=(F,w,h,fd)=>{const y=h-1.35,f=-fd-.9;for(let a=-w/2+.3;a<w/2;a+=r(2.2,3)){F.v([a,0,f-.6],[a,y,f-.6],.13,pk(FER));F.v([a,y-1.1,f-.6],[a,y,f+.4],.08,pk(FER))}for(let k=0;k<4;k++)F.p('tab',0,y,f-.5+k*.34,w,.07,.31,pk(ch(.5)?MAD:MADN),0,0,r(-.004,.004));F.v([-w/2,y+1,f-.65],[w/2,y+1,f-.65],.05,ch(.5)?ACO:pk(MADN));if(ch(.4))saco(F,r(-1,1),y+.07,f+.4,4,2);if(ch(.35))escada(F,r(-w/3,w/3),0,y,f-1.8,f-.75);if(ch(.25))F.p('pneu',r(-w/3,w/3),y+.2,f,1,1,1,0x232427)};

  /* ---------- percorre os quatro lados ---------- */
  let k=0,nt=0;
  for(const l in LADO){const L=LADO[l][3],[pc,pw]=PORTAO[l],par=[[-L+1.5,pc-pw/2-2.6],[pc+pw/2+2.6,L-1.5]];
    for(const [i0,i1] of par){const n=Math.max(1,Math.round((i1-i0)/11)),w=(i1-i0)/n;for(let i=0;i<n;i++){k=(k+1+(ch(.3)?1:0))%ORDEM.length;const t=i0+(i+.5)*w,F=no(l,t);const nome=ORDEM[k],[h,fd]=T[nome](F,w-.1);nt++;
        /* emenda entre trechos: trilho e pilar de sucata */
        const E=F.em(w/2,0,0);E.b(0,-.2,.1,.5,h+r(.3,1.4),.7,pk([0x4c4640,0x5a4a40,0x3f4246]));E.estaca([0,h,.2],[r(-.2,.2),h+r(1.6,2.8),.7],.16,pk(FER));
        /* topo */
        const c=(k+i)%5;if(c===0||c===3)lancas(F,w,h,fd*.6,.5,1.15);if(c===1){serras(F,w,h,fd*.4);rolos(F,w,h+.35,fd*.2)}if(c===2){rolos(F,w,h,fd*.3,2);lancas(F,w,h,fd*.7,1.4)}if(c===4){for(let a=-w/2+.6;a<w/2;a+=r(1.1,1.8))F.estaca([a,h-1.2,fd*.5],[a+r(-.3,.3),h+r(1,1.9),fd+r(.9,1.8)],.17,pk(MAD));rolos(F,w,h,0)}
        /* pé */
        if(i%3!==1||ch(.4))estacas(F,w-.8,fd+.5);else for(let q=0;q<2;q++)ourico(F,-w/4+q*w/2,fd+2.2,r(1,1.35));
        /* tinta */
        const fp=fd+.09;if(!['pneus','manilhas'].includes(nome)){risca(F,r(-.12,.12)*w,h*r(.5,.62),fp,w*.86,h*.52);if(ch(.6))K.risca(F,r(-.33,.33)*w,h*.28,fp+.01,3.4,1.5);if(ch(.35))cartazes(F,r(-.3,.3)*w,1.7,fp+.02,2+Math.floor(R()*3));const q=-(nome==='tijolo'?.36:nome==='blocos'?.62:.99);if(['tijolo','blocos'].includes(nome))pixo(F,pk([...K.PIX,...K.SIM]),r(-2,2),2,q-.04,3,r(-.05,.05),{ry:Math.PI})}
        if(ch(.28))faixa(F,r(-w/3,w/3),h+.1,fp+.12,r(1.3,1.7));
        if(ch(.42))ronda(F,w,h,Math.max(fd,.4));else escora(F,h);
        if(ch(.2)){F.v([r(-2,2),0,-1],[r(-2,2),h+r(3,5),-1],.09,pk(FER));}
        if(i%4===2)calha(F,0,h+.7,fd+.7,1.5,0,10,.8)}}}

  /* ---------- torres de vigia ---------- */
  const farol=(F,a,y,f,t='q')=>{F.v([a,y-.6,f-.2],[a,y,f],.06,ACO);F.p('cil',a,y,f,.24,.34,.24,ESC,0,Math.PI/2+.35);F.p('lf',a,y-.14,f+.28,.34,.3,.04,0xffffff,0,.35);luz(F,a,y-.4,f+2.4,t,13,.9,3.4)};
  const cabana=(F,y,w,d)=>{for(let i=0;i<Math.round(d/.32);i++)F.p('tab',r(-.1,.1),y-.08,-d/2+.16+i*.32,w+r(0,.5),.09,.3,pk(MAD));for(let i=0;i<Math.round(w/.95);i++)F.p('ond',-w/2+(i+.5)*w/Math.round(w/.95),y-.3,d/2+.04*(i%2),1.1,r(1.2,1.7),.05,ch(.5)?pk(FER):pk(CHAPA),0,0,r(-.07,.07));for(const s of [-1,1]){for(let i=0;i<2;i++)F.p('ond',s*w/2,y-.2,-d/4+i*d/2,.05,r(1.1,1.6),d/2+.1,ch(.5)?pk(FER):pk(CHAPA),0,r(-.05,.05));for(const q of [-1,1])F.v([s*w/2,y-.3,q*d/2],[s*w/2,y+2.5+(q>0?.35:0),q*d/2],.12,pk(MAD))}for(let i=0;i<3;i++)F.p('ond',-w/2+(i+.5)*w/3,y+2.55+i*.04,r(-.1,.2),w/3+.4,.05,d+1.3,ch(.6)?pk(FER):pk(CHAPA),r(-.06,.06),-.13,r(-.06,.06));lancas(F.em(0,y-.2,d/2),w,0,.1,.7,.8);saco(F,0,y,d/2-.35,Math.round(w/.75),2);F.v([w/2-.3,y+2.4,-d/2],[w/2-.3+r(-.2,.2),y+r(5,6.6),-d/2],.08,pk(FER));K.pixo(F,pk(K.FAI),w/2+.45,y+r(4.3,4.8),-d/2,1.4,-Math.PI/2+r(-.06,.06));farol(F,-w/2+.3,y+2,d/2+.3)};
  const TORRE={
    /* ônibus em pé: a cabana fica em cima */
    onibus(F){const B=F.em(0,.1,-.4,0,-Math.PI/2);B.b(0,0,0,.1,.1,.1,ESC);onibus(0,0,0,pk([0x7a2a24,0x8f7a3a,0x3f4a4d]),pk([0xb8b3a5,0x2f3339]),{F:F.em(0,5.4,.9,0,-Math.PI/2)});for(const s of [-1,1]){F.v([s*3.2,-.2,-1.6],[s*1.2,8.4,-1.4],.24,pk(FER));F.v([s*3.4,-.2,1.8],[s*1.2,6,.8],.22,pk(FER))}for(const y of [3,6.5])F.v([-2.2,y,-1.9],[2.2,y,-1.9],.16,pk(FER));cabana(F.em(0,0,-.8),10.9,4.2,3.6);for(let i=0;i<3;i++)escada(F,1.8-i*1.1,i*3.6,(i+1)*3.6,-3.4,-2.6);return 11},
    /* treliça de guindaste */
    treliça(F){const h=11,w=1.5;for(const s of [-1,1])for(const q of [-1,1])F.v([s*w*1.4,-.3,q*w*1.4],[s*w,h,q*w],.2,pk([0xa3823f,0x9a5e42]));for(let y=.4;y<h-1.6;y+=1.8)for(const q of [-1,1]){F.v([-w*1.25,y,q*w*1.25],[w*1.2,y+1.8,q*w*1.2],.09,0xa3823f);F.v([q*w*1.25,y,w*1.25],[q*w*1.2,y+1.8,-w*1.2],.09,0xa3823f)}cabana(F,h,4,3.8);for(let i=0;i<3;i++)escada(F,-.5+i*.5,i*3.7,(i+1)*3.7,-2.9,-2.1);F.v([1.4,h+2.8,0],[7.5,h+4.6,2.5],.2,0xa3823f);F.v([7.3,h+4.5,2.4],[7.3,h+1.2,2.4],.03,ESC);const J=F.em(7.3,h-.4,2.4,r(0,3));J.b(0,0,0,1.6,1.6,1.6,0x2a2622,0,0,0,.05,.4);for(let i=0;i<6;i++)for(const s of [-1,1])J.v([-.7+i*.28,0,s*.8],[-.7+i*.28,1.7,s*.8],.05,ACO);for(const y of [0,1.65])J.b(0,y,0,1.8,.1,1.8,pk(FER));return h},
    /* tanque de água cortado sobre pernas */
    tanque(F){const h=8.6;for(let i=0;i<6;i++){const a=i/6*6.283;F.v([Math.cos(a)*2.6,-.3,Math.sin(a)*2.6],[Math.cos(a)*1.9,h,Math.sin(a)*1.9],.2,pk(FER))}for(const y of [2.6,5.6])for(let i=0;i<6;i++){const a=i/6*6.283,b=a+1.047,q=2.55-y*.07;F.v([Math.cos(a)*q,y,Math.sin(a)*q],[Math.cos(b)*q,y+.3,Math.sin(b)*q],.1,pk(FER))}F.p('cil',0,h,0,2.5,1.9,2.5,pk([0x7a3a2a,0x4d5f6b]));for(let i=0;i<14;i++){const a=i/14*6.283;F.estaca([Math.cos(a)*2.4,h+1.5,Math.sin(a)*2.4],[Math.cos(a)*3.3,h+r(2.6,3.4),Math.sin(a)*3.3],.09,pk(FER))}for(let i=0;i<4;i++){const a=i*1.571+.4;F.v([Math.cos(a)*2,h+1.8,Math.sin(a)*2],[Math.cos(a)*1.9,h+4.2,Math.sin(a)*1.9],.1,pk(MAD))}F.p('cone',0,h+4.1,0,3.1,1.5,3.1,pk(FER));for(let i=0;i<2;i++)escada(F,.6-i,i*4.4,(i+1)*4.4,-3.3,-2.3);K.pixo(F,pk(K.SIM),0,h+.95,2.53,1.8);farol(F,0,h+2.2,2.8);return h+2},
    /* casebre alto em cima de duas camadas de sucata */
    casebre(F){for(let j=0;j<2;j++){F.b(r(-.2,.2),j*2.62-.1,-.2,6.1,2.6,2.44,pk([0x26282b,0x5b1f45,0x5a231e,0x57502f]),r(-.06,.06));for(let i=0;i<12;i++)F.b(-2.8+i*.5,j*2.62,1.06,.12,2.4,.05,ESC,0,0,0,.2,1.8)}K.risca(F,0,2.6,1.12,5.4,2.6);cabana(F.em(0,0,-.2),5.4,5,3.2);cabana(F.em(-.7,0,-.4),8.5,2.8,2.6);for(let i=0;i<4;i++)F.v([(i%2?1:-1)*1.9-.4,5.4,i<2?-1.6:1.1],[(i%2?1:-1)*1.3-.7,8.5,i<2?-1.5:.8],.14,pk(MAD));escada(F,2.5,0,5.4,-3.4,-1.8);escada(F,1.2,5.4,8.5,-2.6,-1.9);return 9}};
  const TS=[['s',-86,'treliça'],['s',-46,'casebre'],['s',-8,'onibus'],['s',28,'onibus'],['s',70,'tanque'],['n',-78,'tanque'],['n',-30,'casebre'],['n',12,'treliça'],['n',74,'onibus'],['l',-205,'casebre'],['l',-150,'onibus'],['l',-98,'treliça'],['l',-48,'tanque'],['l',12,'casebre'],['l',60,'onibus'],['l',112,'treliça'],['l',160,'casebre'],['l',222,'tanque'],['o',-206,'onibus'],['o',-150,'tanque'],['o',-96,'casebre'],['o',-40,'treliça'],['o',24,'onibus'],['o',96,'tanque'],['o',146,'treliça'],['o',200,'casebre']];
  for(const [l,t,q] of TS)TORRE[q](no(l,t,-3.6,r(-.04,.04)));

  /* ---------- cantos: bastiões com coroa de espinhos ---------- */
  for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*103,z=sz*244,F=K.solto(x,hAt(x,z)-.1,z,Math.atan2(sx,sz));
    for(let j=0;j<5;j++)F.p('conc',0,j*2.1,0,8.6-j*.45,2.1,8.6-j*.45,j%2?0xa09a8e:0x8f897e,j*.03);for(let i=0;i<4;i++){const a=i*Math.PI/2,Q=F.em(Math.sin(a)*4.35,0,Math.cos(a)*4.35,a);K.risca(Q,0,2.2,.02,7,3);pixo(Q,pk(K.SIM),0,6.4,-.75,3.4,r(-.05,.05),{rx:-.1});for(let k=0;k<4;k++)Q.p('ond',-2.8+k*1.9,r(3.4,7.6),-.3,1.9,r(1.4,2.4),.06,pk(FER),0,-.1,r(-.06,.06))}
    for(let i=0;i<26;i++){const a=i/26*6.283;F.estaca([Math.cos(a)*3.6,10,Math.sin(a)*3.6],[Math.cos(a)*r(4.8,5.8),r(11.4,13),Math.sin(a)*r(4.8,5.8)],.16,ch(.5)?pk(FER):pk(MAD))}cabana(F,10.6,5,4.4);F.v([0,13,0],[0,21,0],.18,pk(FER));for(let k=0;k<3;k++)pixo(F,pk(K.FAI),.95,19.6-k*2.6,0,1.7,r(-.05,.05),{ry:k*.3});F.p('serra',0,21,0,1.1,1.1,1,0x8d9092)}

  /* ---------- portões ---------- */
  function portao(l,o){const [t,w]=PORTAO[l],F=no(l,t),H=o.h;
    for(const s of [-1,1]){/* torres do portão */const X=s*(w/2+2);for(const [a,f] of [[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]])F.v([X+a,-.3,f],[X+a*.8,H+3,f*.8],.34,pk(FER));for(let y=.3;y<H+1;y+=2.4)for(const f of [-1,1]){F.v([X-1.45,y,f*1.45],[X+1.4,y+2.4,f*1.35],.12,pk(FER));F.v([X+f*1.45,y,-1.45],[X+f*1.35,y+2.4,1.4],.12,pk(FER))}
      F.p('conc',X,-.3,0,4,3.2,4,0x9b958a);K.pixo(F,pk(K.SIM),X,1.7,2.05,2.5);for(let j=0;j<4;j++)F.p('ond',X+r(-.3,.3),3+j*1.7,1.5,3.2,1.9,.06,ch(.6)?pk(FER):pk(CHAPA),0,0,r(-.07,.07));for(const q of [1.62])pixo(F,o.mural?pk(['m1','m2','cc']):pk(K.SIM),X,H*.62,q,2.9);
      lancas(F.em(X,0,1.6),3.4,H*.45,0,.5,1.2);faixa(F,X,H+1.6,1.7,1.9);F.p('pir',X,H+3,0,4.2,3.4,4.2,pk(FER));F.estaca([X,H+5.6,0],[X,H+8.6,0],.2,ESC);
      for(let i=0;i<5;i++){const y=1+i*1.6;F.estaca([X-s*1.7,y,1],[X-s*2.6,y+.5,2.1],.12,pk(FER))}
      /* folhas de chapa e viga, entreabertas para dentro */const g=s*o.abre,D=F.em(s*w/2,0,0,g);const m=-s*w/4;D.b(m,.2,0,w/2-.2,H*.62,.22,0x33302d);for(let i=0;i<4;i++)D.p('ond',m-w/4+(i+.5)*w/8,.35,.14,w/8+.1,H*.6,.05,i%2?pk(FER):pk(CHAPA),0,0,r(-.02,.02));for(const y of [.8,H*.32,H*.56]){D.b(m,y,.2,w/2-.1,.26,.18,ESC);for(let i=0;i<6;i++)D.p('cone',m-w/4+(i+.6)*w/12.5,y+.13,.28,.1,.8,.1,pk(FER),0,Math.PI/2)}for(let i=0;i<8;i++)D.estaca([m-w/4+(i+.5)*w/16,H*.62,0],[m-w/4+(i+.5)*w/16,H*.62+r(.9,1.7),.2],.1,pk(FER));K.pixo(D,s<0?'m1':'a1',m,H*.34,.3,w*.3);
      K.calha(F,s*w*.25,H-.2,.9,w*.32,0,11,1);tambor(F,X-s*.6,0,3.2,0x4a2a20);chamas.push([F.w(X-s*.6,1.05,3.2),1.1]);luz(F,X-s*.6,1.5,3.2,'fogo',13,.95,3.4,.8)}
    /* verga: o que cruza por cima */
    const L=w+7.4;for(const y of [H,H+1.9])for(const f of [-1,1])F.v([-L/2,y,f],[L/2,y,f],.26,pk(FER));for(let a=-L/2;a<L/2-.5;a+=1.9)for(const f of [-1,1])F.v([a,H,f],[a+1.9,H+1.9,f],.11,pk(FER));F.p('tab',0,H+1.95,0,L,.12,2.4,pk(MAD));lancas(F.em(0,0,.9),w+3,H+2,0,.45,1.35);
    F.b(0,H-.15,1.16,w*.86,2.15,.12,0x1d1b1a);pixo(F,o.txt,0,H+.95,1.27,w*.84,0,{h:w*.84/6.02});rolos(F.em(0,0,-.6),w+2,H+2,0,2);
    for(let i=0;i<Math.round(w/2.2);i++){const a=-w/2+1.1+i*2.2;F.v([a,H,.6],[a,H-r(.7,1.5),.6],.03,ESC);ch(.5)?F.p('ico',a,H-1.6,.6,.2,.26,.2,0xcfc4a6):F.p('cone',a,H-1.4,.6,.13,.7,.13,pk(FER),0,Math.PI)}
    /* funil de barricadas por fora e por dentro */
    for(const s of [-1,1]){ourico(F,s*(w/2-1),3.6,1.25);for(let i=0;i<3;i++)saco(F,s*(w/2+.5),0,-4-i*2.6,4,3);F.p('conc',s*w*.3,-.1,-7-s*2,4,1.2,.9,CONC,r(-.2,.2));lancas(F.em(s*w*.3,0,-7-s*2),3.6,1.1,.2,.5,.8)}
    F.b(0,.01,0,w,.1,3,0x2a2724);return F}
  {const F=portao('s',{h:9.5,abre:.95,txt:'ENTROU, MORREU',mural:1});onibus(0,0,0,0x7a2a24,0x232528,{F:F.em(0,12.6,0,Math.PI/2)});pixo(F,'ANARHIA',0,13.9,1.33,6.4);for(let i=0;i<5;i++)F.p('ond',-4+i*2,13.2,1.29,1.5,1.2,.04,pk(FER),0,0,r(-.1,.1));lancas(F.em(0,0,.6),10,15.7,0,.5,1.4);for(const s of [-1,1])F.v([s*4.4,11.5,0],[s*4.4,13.2,0],.4,pk(FER));luz(F,0,14.6,3,'r',14,.8,4)}
  portao('l',{h:7.5,abre:1.2,txt:'FODA-SE A AMC'});portao('n',{h:7.5,abre:.6,txt:'SAI DAQUI, PORRA'});portao('o',{h:7,abre:.5,txt:'ATIRAMOS PRIMEIRO'});
  return {trechos:nt,torres:TS.length+4,no}};
