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
