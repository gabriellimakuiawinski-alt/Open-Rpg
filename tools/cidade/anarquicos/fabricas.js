/* ============================================================
   FÁBRICAS dos Anárquicos: três cascas ocas de tijolo, com arcos, pilastras,
   rombos, telhado dente de serra e a "Catedral" (nave central, torre e rosácea).
   O que fica acima das paredes vai para o grupo 'telhado', que pode ser escondido.
   ============================================================ */
window.montarFabricas=function(K){
  const {R,r,pk,ch,V,PAL,quadro,solto,usar,arteEm,recorte,furo,hAt,LUZ,luz,saco,escada,sag,F0,pixo,risca,cartazes,faixa,varal,vaso,tambor,calha,festao,placa,chamas,fumaca,lampiao,cadeira}=K,{FER,CHAPA,MAD,MADN,TINTA,LONA,ACO,ESC,CONC,TIJ,PANO}=PAL;
  const T1=0xb0988c,BW=6,HT=5.4,HA=8.2,HB=3.6;
  /* ---------- painéis de 6 m ---------- */
  const ret=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
  recorte('te_jan',ret(BW,HT),[furo.ret(-1.35,1.5,1.9,2.7),furo.ret(1.35,1.5,1.9,2.7)]);recorte('te_por',ret(BW,HT),[furo.arco(0,.02,4.4,4.8)]);recorte('te_peq',ret(BW,HT),[furo.ret(-1.4,.02,1.5,2.6),furo.ret(1.2,1.5,2.2,2.7)]);recorte('te_ceg',ret(BW,HT),[]);recorte('te_rom',ret(BW,HT),[furo.rombo(.3,2.5,4,3.4)]);
  recorte('al_arc',ret(BW,HA),[furo.arco(0,.7,3.9,6.6)]);recorte('al_ceg',ret(BW,HA),[]);recorte('al_rom',ret(BW,HA),[furo.rombo(-.2,4.1,4.9,5.8)]);recorte('al_dup',ret(BW,HA),[furo.arco(-1.3,.8,1.7,6),furo.arco(1.3,.8,1.7,6)]);
  recorte('at_cir',ret(BW,HB),[furo.circ(0,1.8,1.15)]);
  recorte('dente',[[-.5,0],[.5,0],[.5,1]],[],.55);

  /* pilastra com base e capitel */
  const pilastra=(F,a,H,g=1)=>{if(ch(.4))pixo(F,K.da(K.SIM),a,r(1.8,4.2),.62,1.15);if(ch(.22))pixo(F,K.da(K.PIX),a,r(HT+2,HT+5.5),.62,4.6,Math.PI/2,{h:1.05});F.p('tij',a,-.3,.18,1.15*g,H+.3,.8,0xa38b80,0,0,0,.05);F.p('conc',a,-.3,.24,1.45*g,1.2,1.05,0x8f897e);F.p('conc',a,HT-.25,.24,1.35*g,.5,1,0x8f897e);F.p('conc',a,H-.5,.24,1.4*g,.5,1.05,0x8f897e)};
  /* vedações de rombo e de janela */
  const tapa=(F,a,y,w,h)=>{const t=R();if(t<.4)for(let i=0;i<Math.round(h/.42);i++)F.p('tab',a+r(-.2,.2),y+i*.42,-.1,w*r(.85,1.1),.26,.06,pk(MAD),0,0,r(-.07,.07));else if(t<.75)for(let i=0;i<3;i++)F.p('ond',a-w/2+(i+.5)*w/3,y+r(-.2,.2),-.05+i*.04,w/3+.3,h+r(-.3,.4),.05,ch(.6)?pk(FER):pk(CHAPA),0,0,r(-.06,.06));else F.p('pano',a,y,-.15,w,h,.05,pk(LONA),0,.02,r(-.03,.03))};
  const vergalhoes=(F,a,y,w,h)=>{for(let i=0;i<9;i++){const q=r(0,6.28),x=a+Math.cos(q)*w*.46,z=y+Math.sin(q)*h*.46;F.v([x,z,-.3],[x-Math.cos(q)*r(.3,1)+r(-.2,.2),z-Math.sin(q)*r(.2,.8),r(-.5,.5)],.035,pk(FER))}for(let i=0;i<9;i++)F.p('tij',a+r(-w/2,w/2),-.05,r(.3,2),r(.3,.8),r(.15,.45),r(.3,.6),0xa38b80,r(0,3),r(-.4,.4),r(-.4,.4))};

  /* uma face inteira. o.t = lista do térreo, o.m = onde ficam os murais (posição do vão), o.at = tem ático */
  const TER={j:'te_jan',p:'te_por',d:'te_peq',c:'te_ceg',r:'te_rom'};
  function face(F,Lm,n,o){const w=Lm/n,H=HT+HA+(o.at?HB:0),mur=new Set(),s=w/BW;(o.m||[]).forEach(i=>{mur.add(i);mur.add(i+1)});
    for(let i=0;i<=n;i++)if(!(mur.has(i)&&mur.has(i-1)&&(o.m||[]).includes(i-1)))pilastra(F,-Lm/2+i*w,H);
    for(let i=0;i<n;i++){const a=-Lm/2+(i+.5)*w;let t=(o.t||'')[i]||pk(['j','j','j','c','d','r','j','c']);if(mur.has(i))t='c';if(t==='-')continue;
      F.p(TER[t],a,0,0,s,1,1,T1,0,0,0,.05);
      if(t==='j')for(const q of [-1.35,1.35]){const z=R();if(z<.6)F.p(ch(.3)?'vidA':ch(.5)?'vid0':'vid1',a+q*s,1.5,-.35,1.95,2.7,1,0xffffff,0,0,0,.02);else tapa(F,a+q*s,1.5,1.9,2.6);F.p('conc',a+q*s,1.25,.08,2.2,.25,.3,0x8f897e)}
      if(t==='d'){F.p('ond',a-1.4*s+.5,0,.25,1.4,2.5,.06,pk(FER),-.9);F.p('vid1',a+1.2*s,1.5,-.35,2.25,2.7,1,0xffffff);F.p('lq',a-1.4*s,2.85,.1,.5,.14,.16,0xffffff);luz(F,a-1.4*s,2.7,1.4,'q',7,.75,1.4)}
      if(t==='p'){/* portão: chapa de enrolar pela metade, trilho, luz e espinhos */F.b(a,4.75,-.35,4.7,.5,.5,ESC);if(ch(.55))F.p('ond',a,r(2.6,3.4),-.35,4.4,1.9,.06,pk(FER),0,0,r(-.05,.05));F.p('asf',a,-.12,1.4,4.8,.2,3,0x6d6a64);for(const q of [-1,1]){F.p('conc',a+q*2.55,-.2,.7,.5,1.1,.5,0xc2992c);if(ch(.6))for(let k=0;k<4;k++)F.estaca([a+q*2.5,.8+k*.9,.4],[a+q*3,1.1+k*.9,1.5],.09,pk(FER))}F.p('lf',a,4.9,.35,1.6,.1,.2,0xffffff);luz(F,a,4.6,2.4,pk(['q','q','uv','r']),11,.9,2.4)}
      if(t==='r'){vergalhoes(F,a+.3,2.5,4,3.4);if(ch(.6))tapa(F,a+.3,1.2,3.6,2.4)}
      if(t==='c'&&!mur.has(i))risca(F,a,2.6,.05,w*.78,3.4);if(t!=='p'&&t!=='r'&&!mur.has(i)){if(ch(.6))risca(F,a+r(-.3,.3),.8,.07,w*.76,1.3);if(ch(.5))risca(F,a,4.72,.07,w*.78,1.25)};if(ch(.38)&&!mur.has(i))cartazes(F,a+r(-1,1),1.9,.09,2+Math.floor(R()*2));
      /* andar de cima */
      const u=mur.has(i)?'al_ceg':ch(.09)?'al_rom':ch(.1)?'al_ceg':ch(.2)?'al_dup':'al_arc';F.p(u,a,HT,0,s,1,1,T1,0,0,0,.05);
      if(u==='al_arc'||u==='al_dup'){const z=R();F.p(z<.36?'vidA':z<.62?'vid0':'vid1',a,HT+.7,-.35,4.1*s,3.3,1,0xffffff,0,0,0,.02);F.p(z<.36?'vidA':z<.6?'vid1':'vid0',a,HT+4,-.35,4.1*s,3.3,1,0xffffff,0,0,0,.02);F.p('conc',a,HT+.42,.14,4.5*s,.28,.5,0x8f897e);if(z<.36&&ch(.6))LUZ.push({p:F.w(a,HT+3,1.6),t:'q',r:7,i:.42,h:.02,hb:0});if(ch(.13))tapa(F,a,HT+r(.7,2),4,r(2,3.4));if(ch(.12))varal(F,a-1.8,a+1.8,HT+2.2,.35);if(ch(.1))F.p('serra',a,HT+7.75,.3,.8,.8,1,0x9a5e42)}
      if(u==='al_rom'){vergalhoes(F,a-.2,HT+4.1,4.9,5.8);tapa(F,a-.2,HT+r(1.6,3),4.4,r(2,3))}if(u==='al_ceg'&&!mur.has(i))ch(.5)?risca(F,a,HT+4,.05,w*.8,5):pixo(F,pk(K.SIM),a,HT+4.4,.05,4);
      if(ch(.55)&&!mur.has(i))risca(F,a,HT+.15,.52,4.4,1.2);if(ch(.3)&&u==='al_arc')risca(F,a+r(-.3,.3),HT+r(1.8,3),.1,5.2,2.2);
      if(o.at){F.p('at_cir',a,HT+HA,0,s,1,1,T1,0,0,0,.05);F.p(ch(.5)?'vidA':'vid1',a,HT+HA+.6,-.3,2.4,2.4,1,0xffffff)}
      /* faixas penduradas do parapeito */if(ch(o.fx??.16))faixa(F,a+(mur.has(i)?w/2:0)*0,H-.2,1.05,r(1.8,2.5))}
    for(const i of o.m||[]){const a=-Lm/2+(i+1)*w;pixo(F,o.mu?o.mu[(o.m).indexOf(i)]:pk(K.MUR),a,(HT+HA)/2+.2,.06,Math.min(2*w-1.75,10.35),0,{h:12.2});}
    /* cimalha, parapeito e espinhos */
    F.p('conc',0,HT-.12,.12,Lm+1.2,.34,.7,0x8f897e);F.p('conc',0,H-.1,.2,Lm+1.6,.5,1.1,0x8f897e);for(let a=-Lm/2+.5;a<Lm/2;a+=1.3)F.p('tij',a,H-.6,.25,.5,.5,.55,0xa38b80);
    for(let i=0;i<n;i++){const a=-Lm/2+(i+.5)*w,h=ch(.16)?r(.2,.8):1.3;F.p('tij',a,H+.4,-.1,w,h,.55,0xa8928a,0,0,0,.05);if(h>1)F.p('conc',a,H+.4+h,-.1,w+.1,.2,.75,0x8f897e);const y=H+.5+h;const q=(i+Lm)%4|0;if(q===0)F.p('rolo',a,y+.4,0,w/2,1.1,1.1,0x6b6e72,0,r(0,6));if(q===1||q===3)for(let k=0;k<7;k++)F.estaca([a-w/2+k*w/7,y-.5,.1],[a-w/2+k*w/7+r(-.1,.1),y+r(.8,1.6),r(.5,1.2)],.07,ch(.6)?ESC:pk(FER));if(q===2&&ch(.6))F.p('serra',a,y+.25,.1,.9,.9,1,pk(FER),0,0,r(0,6))}
    /* canos */for(let k=0;k<n/5;k++){const a=-Lm/2+Math.floor(r(1,n-1))*w+.85;F.p('cil',a,0,.35,.12,H,.12,pk(FER));F.p('cone',a,H,.35,.3,.4,.3,pk(FER),0,Math.PI)}
    return H}

  /* ---------- telhado dente de serra ---------- */
  function serra(f,H){usar('telhado');arteEm('telhado');const n=12,w=f.w/n,al=5.6,F=solto(f.x,0,f.z,Math.PI),D=f.dp-1.2,m=14,d=D/m,an=Math.atan2(al,w),C=Math.hypot(al,w);
    for(let i=0;i<n;i++){const x0=-f.w/2+i*w,x1=x0+w;for(let j=0;j<m;j++){const z=-D/2+(j+.5)*d;for(let k=0;k<3;k++){const t=(k+.5)/3,q=R();if(q<.055)continue;const c=q<.14?pk(LONA):ch(.4)?pk(FER):pk([0x3d4146,0x4a4d50,0x565350,0x37393d]);F.p(q<.14?'pano':'ond',x0+w*t,H+al*t+(q<.14?.1:0)+r(0,.05),z,C/3+.35,.07,d+.14,c,r(-.01,.01),0,an+r(-.012,.012),.12)}
        const z2=R();F.p(z2<.4?'vidA':z2<.7?'vid0':'vid1',x1-.05,H+.3,z,d,al-.4,1,0xffffff,Math.PI/2,0,0,.02);F.v([x1,H,z-d/2],[x1,H+al+.15,z-d/2],.2,ESC);if(j%2===0){F.v([x0,H+.05,z],[x1,H+al-.1,z],.2,0x3a3633);F.v([x0,H-.2,z],[x1,H-.2,z],.2,0x3a3633);F.v([x0+w/2,H-.2,z],[x0+w/2,H+al/2,z],.12,0x3a3633)}}
      F.b(x1,H+al,0,.4,.3,D+.6,0x2c2a28);F.v([x1,H-.1,-D/2],[x1,H-.1,D/2],.35,0x3a3633);
      for(const s of [-1,1]){F.p('dente',x0+w/2,H-.1,s*(D/2+.6)+(s>0?0:.55),w,al+.2,1,T1,0,0,0,.05);if(ch(.75))pixo(solto(f.x,0,f.z+s*(D/2+.6),s>0?0:Math.PI),pk(K.SIM),-s*(x0+w*.7),H+2.1,.04,2.9)}
      if(i%3===1)for(let k=0;k<9;k++)F.estaca([x1,H+al,-D/2+(k+.5)*D/9],[x1+r(-.3,.6),H+al+r(1.2,2.2),-D/2+(k+.5)*D/9+r(-.3,.3)],.12,pk(FER))}
    usar('fixo');arteEm('fixo')}
  /* tinta grande numa água do telhado i da serra */
  const noDente=(f,H,i,id,z,w)=>{const n=12,L=f.w/n,al=5.6,an=Math.atan2(al,L);arteEm('telhado');const Q=quadro(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,0,an)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2)).setPosition(-f.w/2+(i+.5)*L,H+al/2+.22,f.z-z).premultiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(f.x,0,f.z)));pixo(Q,id,0,0,0,w,Math.PI/2);arteEm('fixo')};

  /* torre de canto de tijolo */
  function torre(x,z,w,H,o={}){const F=solto(x,0,z);F.p('conc',0,-.3,0,w+.9,1.6,w+.9,0x8f897e);F.p('tij',0,0,0,w,H,w,T1);for(const s of [-1,1])for(const q of [-1,1])F.p('tij',s*w/2,0,q*w/2,1.2,H+.8,1.2,0xa38b80);for(const y of [HT-.1,HT+HA,H-.3])F.p('conc',0,y,0,w+1,.45,w+1,0x8f897e);
    for(let i=0;i<4;i++){const Q=solto(x+Math.sin(i*1.5708)*w/2,0,z+Math.cos(i*1.5708)*w/2,i*1.5708);for(let y=HT+1;y<H-5;y+=5.2){Q.b(0,y,.02,1.5,3.6,.06,0x0e0d0d);Q.p(ch(.5)?'vidA':'vid1',0,y,.07,1.5,3.6,1,0xffffff);Q.p('conc',0,y-.25,.1,2,.25,.4,0x8f897e)}risca(Q,0,2.6,.06,w*.9,3.6);if(H>HT+HA+4)pixo(Q,pk(K.SIM),0,H-2.6,.06,w*.55);if(ch(.7))faixa(Q,ch(.5)?-w*.3:w*.3,H-.6,.75,1.8)}
    const T=o.topo||'pir';if(T==='pir'){F.p('pir',0,H+.1,0,w+1.6,w*1.25,w+1.6,pk([0x3a2f2c,0x4a2620,0x2b2d31]));F.estaca([0,H+w*1.1,0],[0,H+w*1.25+4,0],.24,ESC);F.p('serra',0,H+w*1.25+2.4,0,.9,.9,1,0x9a5e42);for(let i=0;i<16;i++){const a=i/16*6.283,q=w*.62;F.estaca([Math.cos(a)*q,H,Math.sin(a)*q],[Math.cos(a)*(q+1.4),H+r(1,2.2),Math.sin(a)*(q+1.4)],.13,pk(FER))}}
    else{for(let i=0;i<18;i++){const a=i/18*6.283,q=w*.6;F.estaca([Math.cos(a)*q,H-.4,Math.sin(a)*q],[Math.cos(a)*(q+1.5),H+r(1.6,3),Math.sin(a)*(q+1.5)],.16,pk(FER))}for(const s of [-1,1])for(const q of [-1,1])F.v([s*w*.36,H,q*w*.36],[s*w*.34,H+3.2,q*w*.34],.16,pk(MAD));for(let i=0;i<4;i++)F.p('ond',-w*.4+i*w*.27,H+3.2,0,w*.3,.06,w*1.05,pk(FER),0,-.1,r(-.04,.04));saco(F,0,H,w*.38,6,3);F.p('lf',0,H+2.6,w*.42,.7,.5,.1,0xffffff);luz(F,0,H+2.4,w*.7,'f',16,.9,4);F.v([w*.3,H+3,0],[w*.3,H+9,0],.12,pk(FER));K.pixo(F,pk(K.FAI),w*.3+1.1,H+7.6,0,2.1,-Math.PI/2)}}

  const FB=K.fab,faces=f=>({S:solto(f.x,-.05,f.z+f.dp/2),N:solto(f.x,-.05,f.z-f.dp/2,Math.PI),L:solto(f.x+f.w/2,-.05,f.z,Math.PI/2),O:solto(f.x-f.w/2,-.05,f.z,-Math.PI/2)});
  const piso=(f,c)=>{const F=solto(f.x,0,f.z);F.p('conc',0,-.3,0,f.w-.8,.45,f.dp-.8,c)};
  const colunas=(f,H,nx,zs)=>{const F=solto(f.x,.1,f.z);for(let i=1;i<nx;i++)for(const z of zs){const x=-f.w/2+i*f.w/nx;for(const s of [-.22,.22])F.b(x+s,0,z,.08,H-.3,.5,0x4a3b34);F.b(x,0,z,.4,H-.3,.08,0x4a3b34);F.p('conc',x,0,z,1.1,.7,1.1,0x8f897e);if(ch(.35))F.b(x,1,z,.56,1.1,.6,pk([0xc79a2c,0x9a2a24,0xb5316f]))}};

  /* ================= FÁBRICA 1: oficinas ================= */
  {const f=FB[0],Q=faces(f);piso(f,0x67625a);face(Q.S,f.w,25,{t:'jjpjcrjjppjjdjjpjjrjcpjdj',m:[4,17],mu:['mu2','mu3']});face(Q.N,f.w,25,{t:'jrjpjjcjjdjjcjpjjrjjcjpjj',m:[5,19],mu:['mu1','mu0']});face(Q.L,f.dp,12,{t:'jjcpjjjpjrjj',m:[8],mu:['mu1']});const H=face(Q.O,f.dp,12,{t:'jcjjpjjrjjdj',m:[1],mu:['mu0']});serra(f,H+.2);colunas(f,H,12,[-17,0,17]);noDente(f,H+.2,3,'m2',f.z+4,10);noDente(f,H+.2,8,'ANARHIA',f.z,30);noDente(f,H+.2,10,'KAOS',f.z+3,26);
    torre(f.x+f.w/2,f.z+f.dp/2,8,24,{});torre(f.x-f.w/2,f.z+f.dp/2,7,19,{topo:'v'});torre(f.x-f.w/2,f.z-f.dp/2,7,21,{})}
  /* ================= FÁBRICA 3: alojamentos ================= */
  {const f=FB[2],Q=faces(f);piso(f,0x6b645a);face(Q.S,f.w,25,{t:'jdjjpjcjjjrjpjjdjjjcjpjjj',m:[6,18],mu:['mu0','mu1'],fx:.28});face(Q.N,f.w,25,{t:'jjpjjjdrjjjpjjjcjjpjjdjcj',m:[3,14],mu:['mu3','mu2']});face(Q.L,f.dp,12,{t:'jjdjpjjcjjrj',m:[1],mu:['mu3']});const H=face(Q.O,f.dp,12,{t:'jrjjpjdjjcjj',m:[8],mu:['mu2']});serra(f,H+.2);colunas(f,H,12,[-18,0,18]);noDente(f,H+.2,2,'FODA-SE',f.z,30);noDente(f,H+.2,5,'a3',f.z-6,10);noDente(f,H+.2,9,'mk',f.z+8,10);
    torre(f.x+f.w/2,f.z+f.dp/2,8,25,{topo:'v'});torre(f.x-f.w/2,f.z+f.dp/2,8,22,{});torre(f.x+f.w/2,f.z-f.dp/2,6.5,19,{})}

  /* ================= FÁBRICA 2: a Catedral ================= */
  {const f=FB[1],Q=faces(f),F=solto(f.x,0,f.z);piso(f,0x5f5a53);face(Q.S,f.w,28,{at:1,t:'jjpjjcjjdjj------jjdjjjcjpjj',m:[4,23],mu:['mu1','mu2'],fx:.3});face(Q.N,f.w,28,{at:1,t:'jjpjcjjpjjdjjrjcjjpjjjjcjpjj',m:[8,14,21],mu:['mu3','mu0','mu2'],fx:.2});face(Q.L,f.dp,13,{at:1,t:'jpjj-----jjpj',m:[]});face(Q.O,f.dp,13,{at:1,t:'jpjj-----jjpj',m:[]});
    const H=HT+HA+HB,NZ=19,Y1=23,Y2=31,Y3=43,X=f.w/2;
    /* frentes da nave: parede alta com rosácea */
    recorte('front',[[-NZ-1,0],[NZ+1,0],[NZ+1,Y2],[NZ+2.4,Y2],[NZ+2.4,Y2+2.6],[NZ-1.6,Y2+2.6],[NZ-1.6,Y2+4.2],[NZ-5.6,Y2+4.2],[NZ-5.6,Y2+7.4],[NZ-9.6,Y2+7.4],[NZ-9.6,Y3-1],[4.6,Y3-1],[4.6,Y3+3],[-4.6,Y3+3],[-4.6,Y3-1],[-NZ+9.6,Y3-1],[-NZ+9.6,Y2+7.4],[-NZ+5.6,Y2+7.4],[-NZ+5.6,Y2+4.2],[-NZ+1.6,Y2+4.2],[-NZ+1.6,Y2+2.6],[-NZ-2.4,Y2+2.6],[-NZ-2.4,Y2],[-NZ-1,Y2]],[furo.arco(0,.02,8,11),furo.arco(-12,1.5,4.4,10),furo.arco(12,1.5,4.4,10),furo.circ(0,24,6.6),furo.arco(-13.4,16,2.6,9),furo.arco(13.4,16,2.6,9),furo.arco(0,34,3,6)],.9);
    recorte('cunha',[[0,0],[NZ+1,0],[0,Y1-H]],[],.6);
    for(const s of [1,-1]){const P=solto(f.x+s*(X+.35),0,f.z,s*Math.PI/2);P.p('front',0,0,0,1,1,1,T1,0,0,0,.03);P.p('rosa',0,17.3,-.5,13.4,13.4,1,0xffffff);LUZ.push({p:P.w(0,24,3),t:'r',r:16,i:.55,h:.02,hb:0});for(const a of [-12,12]){P.p('vidA',a,1.5,-.6,4.6,5,1,0xffffff);P.p('vid0',a,6.5,-.6,4.6,5,1,0xffffff)}for(const a of [-13.4,13.4]){P.p('vid1',a,16,-.6,2.8,4.6,1,0xffffff);P.p('vidA',a,20.6,-.6,2.8,4.6,1,0xffffff)}P.b(0,34,-.7,3.2,6,.1,0x0e0d0d);
      for(const a of [-19.5,-7.6,7.6,19.5]){P.p('tij',a,-.3,.5,1.9,(Math.abs(a)>10?Y2:Y3-4)+.3,1.3,0xa38b80);P.p('conc',a,-.3,.6,2.3,1.7,1.7,0x8f897e);P.p('pir',a,(Math.abs(a)>10?Y2+2.6:Y3-4),.5,2.6,4.4,2.2,0x3a2f2c)}for(const y of [13.6,Y2-.4])P.p('conc',0,y,.3,40,.5,1,0x8f897e);
      P.p('conc',0,Y3+3,-.4,10,.5,1.6,0x8f897e);P.estaca([0,Y3+3,-.4],[0,Y3+11,-.4],.3,ESC);for(let i=0;i<9;i++)P.estaca([-4.4+i*1.1,Y3+3.3,-.3],[-4.4+i*1.1,Y3+r(4.6,6),.2],.14,pk(FER));
      for(const a of [-4.7,4.7])for(let k=0;k<7;k++)P.estaca([a,1.5+k*1.4,.4],[a*1.1,2+k*1.4,2.2],.13,pk(FER));for(const a of [-5.6,5.6])faixa(P,a,16.5,1.4,2.6);pixo(P,s>0?'m1':'a1',-12,13.2,.08,3.6);pixo(P,s>0?'a2':'m3',12,13.2,.08,3.6);pixo(P,'RENEGADO BOM É MORTO',0,15.4,1.05,13.5,0);risca(P,-15.8,3,.08,4,3);risca(P,15.8,3,.08,4,3);
      calha(P,0,11.8,1,4,0,13,1);luz(P,0,9,4,'q',15,.8,.1);
      /* fecho das naves laterais */for(const q of [-1,1]){const C=q*s>0?solto(f.x+s*(X-(s>0?0:0)),H,f.z+q*NZ,0):null;const W2=solto(f.x+s*X,H,f.z+q*NZ,-q*Math.PI/2);usar('telhado');W2.p('cunha',0,-.1,q*s>0?.3:.3,1,1,1,T1);usar('fixo')}}
    /* colunas da nave e paredes altas com janelas */
    const nb=14,bw=f.w/nb;for(const q of [-1,1]){for(let i=0;i<=nb;i++){const x=-X+i*bw;F.p('tij',x,0,q*NZ,1.7,H-1,1.7,0xa38b80);F.p('conc',x,0,q*NZ,2.3,1.3,2.3,0x8f897e);F.p('conc',x,H-1.4,q*NZ,2.3,.6,2.3,0x8f897e);if(i%2===0)faixa(solto(f.x+x,0,f.z+q*(NZ-1),q>0?Math.PI:0),0,12.5,.1,2)}
      usar('telhado');arteEm('telhado');const P=solto(f.x,0,f.z+q*(NZ+.4),q>0?0:Math.PI);for(let i=0;i<nb;i++){const a=-X+(i+.5)*bw;P.p('tij',a,H-1,-.4,bw,Y1-H+1.6,.7,T1);P.p('tij',a,Y2-1.1,-.4,bw,1.3,.7,T1);for(const k of [-1.5,1.5]){const z=R();P.p(z<.45?'vidA':z<.7?'vid0':'vid1',a+k,Y1+.6,-.4,2.95,Y2-Y1-1.7,1,0xffffff)}P.p('tij',a-bw/2,H,-.2,1.1,Y2-H,1.2,0xa38b80);
          /* arcobotante: viga de aço da pilastra de fora até a nave */const o=20;P.v([a-bw/2,H+1.6,o-.6],[a-bw/2,Y2-1.4,.4],.42,0x3a2c27);P.v([a-bw/2,H+1.2,o-7],[a-bw/2,Y1+4,.4],.24,0x3a2c27);for(let k=1;k<4;k++)P.v([a-bw/2,H+1.6+(Y2-3-H)*(1-(o-k*4.5)/o)-.2,o-k*4.5],[a-bw/2,Y1-(o-k*4.5)*.24+.2,o-k*4.5],.14,0x3a2c27);P.p('tij',a-bw/2,H,o,1.5,3.4,1.7,0xa38b80);P.p('pir',a-bw/2,H+3.4,o,1.9,3,2.1,0x3a2f2c);P.estaca([a-bw/2,H+6,o],[a-bw/2,H+7.6,o],.13,ESC)}
        P.p('conc',0,Y2-.1,.1,f.w+1,.5,1.4,0x8f897e);
        /* nave lateral: telha remendada */const n=34,an=Math.atan2(Y1-H,20),C=Math.hypot(Y1-H,20);for(let i=0;i<n;i++)for(let k=0;k<3;k++){const z=R();if(z<.05)continue;const t=(k+.5)/3;P.p(z<.12?'pano':'ond',-X+(i+.5)*f.w/n,Y1-(Y1-H)*t+r(0,.06)+(z<.12?.08:0),20*t,f.w/n+.14,.07,C/3+.4,z<.12?pk(LONA):ch(.42)?pk(FER):pk([0x3d4146,0x4a4d50,0x565350]),0,an+r(-.01,.01),0,.12)}
        /* água da nave: chapa escura, íngreme */const A=Math.atan2(Y3-Y2,NZ+.6),C2=Math.hypot(Y3-Y2,NZ+.6);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const z=R();if(z<.06)continue;const t=(k+.5)/4;P.p('ond',-X+(i+.5)*f.w/n,Y3-(Y3-Y2)*t+r(0,.07),-NZ-.4+(NZ+.6)*t,f.w/n+.16,.08,C2/4+.4,ch(.24)?pk(FER):pk([0x2e3034,0x383a3e,0x26282b,0x43362f]),0,A+r(-.01,.01),0,.12)}
        for(let i=0;i<=nb;i++)P.v([-X+i*bw,Y2,-.4],[-X+i*bw,Y3-.2,-NZ-.4],.36,0x3a2c27);
        /* letreiro pintado na água do telhado */const L=quadro(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(A-Math.PI/2,0,0)).setPosition(0,Y3-(Y3-Y2)*.5+.32,-NZ-.4+(NZ+.6)*.5+.12).premultiply(P.base));pixo(L,q>0?'VÃO TOMAR NO CU':'CAI FORA',q>0?-36:0,0,0,q>0?70:46,0,{h:16});if(q>0){pixo(L,'m1',44,0,0,17);pixo(L,'a2',68,0,0,15)}else{pixo(L,'a1',-52,0,0,16);pixo(L,'cv',50,0,0,15)}
        usar('fixo');arteEm('fixo')}
    /* cumeeira: espinhaço de trilhos */
    usar('telhado');for(let i=0;i<44;i++){const x=-X+1+i*(f.w-2)/43,h=1.4+2.2*Math.abs(Math.sin(i*.55));F.estaca([x,Y3-.2,0],[x+.5,Y3+h,r(-.3,.3)],.2,pk([...FER,ESC]))}F.b(0,Y3-.25,0,f.w,.4,1,0x2c2a28);
    /* vigias no telhado: três ninhos com escada */for(const [x,z] of [[-52,28],[34,29],[-20,-29]]){const N=solto(f.x+x,20.6,f.z+z);for(const s of [-1,1])for(const q of [-1,1])N.v([s*2,-2,q*1.6],[s*2,4,q*1.6],.14,pk(MAD));for(let i=0;i<6;i++)N.p('tab',-2+i*.8,1,0,.75,.1,3.8,pk(MADN));for(let i=0;i<5;i++)N.p('ond',-2+i,.8,1.7,1.1,r(1.3,1.8),.05,pk(FER),0,0,r(-.05,.05));for(let i=0;i<4;i++)N.p('ond',-1.8+i*1.2,3.9,0,1.4,.06,4.2,pk(FER),0,-.1,r(-.04,.04));saco(N,0,1.1,1.3,5,2);N.p('lf',1.5,2.6,1.9,.5,.4,.1,0xffffff);luz(N,1.5,2.6,3,'f',12,.8,3);K.pixo(N,pk(K.FAI),2.9,5.6,0,1.6,-Math.PI/2);N.v([2,3.8,0],[2,7,0],.1,pk(FER))}
    usar('fixo');
    /* ---------- torre do portal, na frente sul ---------- */
    const Z=f.z+f.dp/2,TW=26,TD=11,TH=50,P=solto(8,0,Z+TD),B=solto(8,0,Z+TD/2);
    recorte('portal',ret(TW,TH),[furo.arco(0,.02,10,14),furo.circ(0,27,5.6),furo.arco(-9.4,2,2.6,9),furo.arco(9.4,2,2.6,9),furo.arco(-9.4,18,2.4,14),furo.arco(9.4,18,2.4,14),furo.arco(-5,36.5,3,9.5),furo.arco(0,36.5,3,9.5),furo.arco(5,36.5,3,9.5)],1);
    recorte('portal2',ret(TD,TH),[furo.arco(0,19,2.6,12),furo.arco(-2.3,36.5,2.6,9),furo.arco(2.3,36.5,2.6,9)],.8);
    P.p('portal',0,0,0,1,1,1,T1);solto(8,0,Z-1,Math.PI).p('portal',0,20,0,1,.6,1,T1);for(const s of [-1,1])solto(8+s*TW/2,0,Z+TD/2,s*Math.PI/2).p('portal2',0,0,0,1,1,1,T1);
    P.p('rosa',0,21.3,-.6,11.4,11.4,1,0xffffff);LUZ.push({p:P.w(0,27,3),t:'r',r:18,i:.7,h:.02,hb:0});for(const a of [-9.4,9.4]){P.p('vidA',a,2,-.7,2.8,4.5,1,0xffffff);P.p('vid0',a,6.5,-.7,2.8,4.5,1,0xffffff);for(let k=0;k<3;k++)P.p(ch(.5)?'vidA':'vid1',a,18+k*4.7,-.7,2.6,4.7,1,0xffffff)}
    for(const a of [-13,-6.4,6.4,13]){const h=Math.abs(a)>10?TH:35;P.p('tij',a,-.3,.5,2,h+.3,1.5,0xa38b80);P.p('conc',a,-.3,.6,2.6,2.2,2,0x8f897e);P.p('pir',a,h,.5,2.8,6,2.6,0x3a2f2c);P.estaca([a,h+5,.5],[a,h+8.4,.5],.2,ESC)}for(const y of [15.4,34.8,TH-.5])B.p('conc',0,y,0,TW+1.8,.7,TD+1.8,0x8f897e);
    /* campanário: fundo escuro, sinos feitos de cilindros de gás */for(const y of [35.4,TH-.4])B.p('conc',0,y,0,TW-1,.4,TD-1,0x6d685e);for(const a of [-5,0,5]){B.v([a,TH-1,0],[a,43.6,0],.1,ESC);B.p('cil',a,41,0,.9,2.6,.9,pk([0x6b2f26,0x8a6a2c,0x4d5f6b]));B.p('cil',a,40.7,0,1.15,.35,1.15,ESC);luz(B,a,39,0,'r',9,.7,3.2)}
    B.p('pir',0,TH+.2,0,TW+2,17,TD+2,0x2b2a2c);B.estaca([0,TH+15,0],[0,TH+27,0],.4,ESC);for(const [y,s] of [[TH+20,1.8],[TH+23.5,1.1]])B.p('serra',0,y,0,s,s,2,0x9a5e42);for(let i=0;i<34;i++){const t=i/34*4,k=Math.floor(t),u=(t-k)*2-1,[x,z]=k===0?[u*13.6,6.2]:k===1?[13.6,-u*6.2]:k===2?[-u*13.6,-6.2]:[-13.6,u*6.2],n=Math.hypot(x/13.6,z/6.2);B.estaca([x,TH,z],[x*1.13,TH+r(2,4),z*1.24],.2,ch(.5)?pk(FER):ESC)}
    /* a boca: degraus, correntes, espinhos e a grande mão pintada */
    for(let i=0;i<3;i++)P.p('conc',0,-.3,1.6-i*.5+1.6,13-i*.8,.25+i*.18+.3,4-i,0x9b958a);for(const s of [-1,1]){for(let k=0;k<9;k++)P.estaca([s*5.3,1.4+k*1.4,.3],[s*6,2+k*1.4,2.8],.16,pk(FER));for(let k=0;k<3;k++)faixa(P,s*(8.4+k*2.1)-(s>0?0:0),14.6,1.5+k*.04,1.9);pixo(P,s<0?'a1':'cc',s*9.6,13.4,.1,3.4);pixo(P,s<0?'mk':'cv',s*9.6,34,1.12-1,2.4);chamas.push([P.w(s*7.4,2,3.4),1.5]);P.p('cil',s*7.4,0,3.4,.55,1.5,.55,0x4a2a20);P.p('cil',s*7.4,1.4,3.4,.8,.3,.8,ESC);luz(P,s*7.4,2.6,3.6,'fogo',17,1,5,.8)}
    P.b(0,15.7,1.25,18,3,.2,0x1a1817);pixo(P,'NINGUÉM MANDA NESSA PORRA',0,17.2,1.38,17,0,{h:2.85});for(let i=0;i<4;i++)P.p('lf',-6.6+i*4.4,18.9,2,.7,.2,.3,0xffffff);luz(P,0,17,4,'q',16,.9,.1);pixo(P,'ANARHIA',0,20.1,.08,9);for(let i=0;i<9;i++)P.v([-4.4+i*1.1,14.2-Math.abs(i-4)*.55,-.4],[-4.4+i*1.1,12.6-Math.abs(i-4)*.7,-.4],.05,ESC);
    for(const s of [-1,1]){const W=solto(8+s*TW/2,0,Z+TD/2,s*Math.PI/2);risca(W,0,3,.06,8.6,4);pixo(W,pk(K.MUR),0,11,.06,8.6);faixa(W,0,35,.8,2.6)}
    /* torres menores nos cantos */
    for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]])torre(f.x+x*X,f.z+z*f.dp/2,8.5,z>0?31:27,{topo:z>0?'pir':'v'})}

  /* ================= CHAMINÉ ================= */
  {const F=solto(7,-.1,-188.5);F.p('conc',0,-.3,0,11,3,11,0x8f897e);let y=2.6;for(let i=0;i<7;i++){const q=4.1-i*.26;F.p('cilt',0,y,0,q,10.2,q,i%2?T1:0x7a2a22);F.p('cil',0,y+9.9,0,q*.95,.5,q*.95,0x3a2f2c);y+=10.1}
    for(let i=0;i<14;i++){const a=i/14*6.283;F.estaca([Math.cos(a)*2,y-1,Math.sin(a)*2],[Math.cos(a)*4.4,y+r(2,4.6),Math.sin(a)*4.4],.22,pk(FER))}F.p('cil',0,y-.2,0,2.5,.6,2.5,0x232528);fumaca.push(F.w(0,y+1,0),F.w(.6,y+1.6,0));
    /* letras na vertical e bandeiras em volta */for(let k=0;k<4;k++){const a=k*Math.PI/2+.4,q=F.em(Math.sin(a)*3.75,0,Math.cos(a)*3.75,a);pixo(q,['ANARHIA','VÃO TOMAR NO CU','FODA-SE','SEM DONO'][k],0,26,.3,k===1?34:22,-Math.PI/2,{h:k===1?4.4:4.6,rx:-.026});pixo(q,k%2?'m2':'a3',0,50,-.35,3.8,0,{rx:-.026});pixo(q,pk(K.SIM),0,6,.6,4.2)}
    for(let i=0;i<26;i++)F.b(0,3+i*2.4,-4.35+i*.066,.7,.09,.3,ACO);
    /* plataforma de vigia no meio da chaminé */for(let i=0;i<12;i++){const a=i/12*6.283,p=[Math.cos(a)*5.4,46,Math.sin(a)*5.4];F.v([Math.cos(a)*2.9,43,Math.sin(a)*2.9],p,.14,pk(FER));F.p('tab',Math.cos(a)*4.1,46,Math.sin(a)*4.1,2.9,.12,2.3,pk(MAD),-a);F.p('ond',Math.cos(a)*5.4,46,Math.sin(a)*5.4,.05,r(1.1,1.6),2.9,pk(FER),-a)}luz(F,0,48,5.6,'f',16,.8,4);luz(F,0,y+2,0,'r',10,.8,6)}
  return {H2:HT+HA+HB,H1:HT+HA}};
