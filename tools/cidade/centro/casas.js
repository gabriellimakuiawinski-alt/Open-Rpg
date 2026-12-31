/* ---------- casas do Centro Velho: modelos ---------- */
const PI=Math.PI;
const CP={MAD:[.40,.29,.19],MADE:[.24,.17,.12],MADC:[.55,.43,.29],PED:[.66,.63,.56],PEDE:[.47,.45,.40],TIJ:[.50,.27,.19],CAR:[.09,.08,.075],FER:[.44,.26,.15],PALHA:[.52,.43,.26],PALHAE:[.38,.31,.20],TURFA:[.27,.34,.15],
  OSSO:[.84,.79,.67],OCRE:[.64,.24,.11],BRANCO:[.86,.84,.78],LONA:[[.22,.30,.38],[.44,.34,.20],[.42,.17,.12],[.28,.34,.22]],PRETO:[.07,.08,.08],COURO:[[.36,.25,.16],[.46,.35,.24],[.28,.20,.14]],VID:[.20,.29,.33],COBRE:[.30,.46,.40]};
const PAL={
  mercadores:[[.86,.71,.36],[.80,.52,.44],[.60,.72,.60],[.55,.65,.75],[.90,.87,.80],[.82,.66,.48],[.72,.56,.70],[.85,.79,.66],[.66,.34,.28],[.44,.56,.52]],
  artesaos:[[.88,.84,.74],[.80,.72,.56],[.72,.62,.48],[.84,.76,.66],[.66,.58,.50]],nobre:[[.86,.80,.68],[.78,.68,.64],[.90,.88,.82],[.72,.72,.66],[.82,.70,.48]],
  mar:[[.52,.62,.68],[.70,.74,.72],[.42,.50,.54],[.80,.76,.66],[.60,.42,.32],[.48,.58,.48]],queimado:[[.42,.38,.35],[.34,.31,.29],[.50,.44,.38],[.46,.34,.28]],
  tribal:[[.62,.54,.43],[.54,.46,.37],[.68,.60,.48],[.48,.42,.36],[.58,.44,.34]],jardins:[[.62,.72,.72],[.80,.68,.36],[.58,.64,.50],[.68,.46,.38],[.58,.66,.76],[.84,.79,.66],[.50,.38,.30]]};
const TEL={barro:[[.62,.31,.21],[.55,.27,.18],[.68,.38,.24],[.50,.30,.22]],ardosia:[[.27,.30,.33],[.33,.35,.36],[.24,.26,.27]],musgo:[[.36,.36,.22],[.42,.34,.22]],zinco:[[.40,.42,.42],[.46,.34,.25]],cobre:[[.29,.44,.38]]};
const TELSUB={mercadores:['barro','barro','barro','ardosia','musgo'],artesaos:['barro','musgo','barro','musgo'],nobre:['ardosia','ardosia','cobre','barro'],mar:['ardosia','zinco','barro','musgo'],queimado:['ardosia','barro'],tribal:['musgo','barro','musgo'],jardins:['barro','zinco','musgo','ardosia']};
let D0=0;const DOMOS=[],MEUST=[],FUMO=[],LUZES=[];
const cega=fn=>{const o=captureStructures;captureStructures=false;fn();captureStructures=o};
const parede=(col,st,fn)=>{forceWall=tom(col,.07);forceStyle=st;fn();forceWall=null;forceStyle=2};
/* quadro local: +v é a frente (rua) */
function Fr(x,z,a,y){const F=v9F(x,z,a,D0);F.y=y??H(x,z);
  F.b=(u,v,y0,w,h,dp,col,da=0,tx=0,tz=0)=>{const [px,pz]=toW(x,z,a,u,v);
    if(tx&&!tz){pushA(boxes,px,F.y+y0,pz,dp,h,w,a+da+PI/2,col,D0,0,tx);return} // inclina no eixo da própria peça
    pushA(boxes,px,F.y+y0,pz,w,h,dp,a+da,col,D0,tx,tz)};
  F.c=(u,v,y0,r,h,col,tx=0,tz=0)=>{const [px,pz]=toW(x,z,a,u,v);pushA(cyls,px,F.y+y0,pz,r,h,r,a,col,D0,tx,tz)};
  F.cx=(u,v,y0,r,h,col,da=0)=>{const [px,pz]=toW(x,z,a,u,v);pushA(cyls,px,F.y+y0,pz,r,h,r,a+da,col,D0,0,PI/2)}; // deitado, de u para u-h
  F.cz=(u,v,y0,r,h,col)=>F.cx(u,v,y0,r,h,col,PI/2); // deitado, de v para v+h
  F.d=(u,v,y0,r,h,col)=>{const [px,pz]=toW(x,z,a,u,v);pushA(DOMOS,px,F.y+y0,pz,r,h,r,a,col,D0)}; // meia esfera
  F.g=(u,v,y0,w,h,dp,col,da=0,tz=0)=>{const [px,pz]=toW(x,z,a,u,v);pushA(glass,px,F.y+y0,pz,w,h,dp,a+da,col,D0,0,tz)};
  F.k=(u,v,y0,r,h,col)=>{const [px,pz]=toW(x,z,a,u,v);pushA(cones,px,F.y+y0,pz,r,h,r,a,col,D0)};
  F.f=(u,v,y0,s,col,sy=.8)=>{const [px,pz]=toW(x,z,a,u,v);pushA(trees,px,F.y+y0,pz,s,s*sy,s,Q(0,6),col,D0)};
  // volume com fachada (janelas), empilhável
  F.vol=(u,v,y0,w,h,dp,col,st=0,da=0)=>{const [px,pz]=toW(x,z,a,u,v);const c=tom(col,.07),sd=rng0();structures.push({x:px,z:pz,w,h,dp,a:a+da,d:D0,style:st,col:c,seed:sd,y0:y0?F.y+y0-H(px,pz):0,shop:F.loja??0});
    const af=y0?0:3.5;pushA(boxes,px,F.y+y0-af,pz,w,h+af,dp,a+da,c,D0);return c};
  // telhado: 'f' oitão para a rua, 'l' beiral para a rua, 'q' quatro águas
  F.tel=(u,v,y0,w,dp,rh,col,k='f',da=0)=>{const [px,pz]=toW(x,z,a,u,v),s={x:px,z:pz,h:rh,w,dp,a,y0,d:D0},ky=roofKey(px,pz);MEUST.push([ky,s]);
    if(k!=='q'&&rh>2.2){const c=[col[0]*.78,col[1]*.78,col[2]*.78];if(k==='f')F.b(u,v,y0+rh-.12,.5,.3,dp+.3,c,da);else F.b(u,v,y0+rh-.12,w+.3,.3,.5,c,da);if(!da)for(const s of [-1,1]){F.agua(u,v,y0,w,dp,rh,k,s,0,.02,.35,k==='f'?dp+.2:w+.2,[.26,.19,.14],.22);for(const f of [.3,.6])F.agua(u,v,y0,w,dp,rh,k,s,Q(-.02,.02),f,.16,(k==='f'?dp:w)*.98,[col[0]*.84,col[1]*.84,col[2]*.84],.09)}}
    if(k==='q'){if(dp>w)pushA(hips,px,F.y+y0,pz,dp,rh,w,a+da+PI/2,col,D0);else pushA(hips,px,F.y+y0,pz,w,rh,dp,a+da,col,D0)}
    else if(k==='f')pushA(roofs,px,F.y+y0,pz,dp,rh,w,a+da+PI/2,col,D0);else pushA(roofs,px,F.y+y0,pz,w,rh,dp,a+da,col,D0)};
  // chapa deitada sobre a água do telhado: s lado (-1/1), t ao longo (-.5..5), f altura (0..1)
  F.agua=(u,v,y0,w,dp,rh,k,s,t,f,la,lb,col,e=.14)=>{const vao=(k==='f'?w:dp)/2,cp=k==='f'?dp:w,th=Math.atan2(rh,vao),ac=s*(1-f)*vao,al=t*cp,[du,dv]=k==='f'?[ac,al]:[al,ac],[px,pz]=toW(x,z,a,u+du,v+dv);
    pushA(boxes,px,F.y+y0+f*rh+.02,pz,la,e,lb,k==='f'?a:a-PI/2,col,D0,0,-s*th)};
  return F}
/* estrago do telhado: buracos, tábuas, lonas e mato */
function gastaTelhado(F,u,v,y0,w,dp,rh,k,n){for(let i=0;i<n;i++){const s=sg(),t=Q(-.38,.38),f=Q(.15,.75),r=rng0();
    if(r<.5)F.agua(u,v,y0,w,dp,rh,k,s,t,f,Q(1.4,3),Q(1.4,3.4),tom(CP.CAR,.2),.12);
    else if(r<.72){for(let j=0;j<3;j++)F.agua(u,v,y0,w,dp,rh,k,s,t+j*.045,f,2.6,.5,tom(CP.MADC,.2),.2)}
    else if(r<.84)F.agua(u,v,y0,w,dp,rh,k,s,t,f,Q(2.5,4),Q(2.5,4.5),tom(pk(CP.LONA),.12),.16);
    else F.agua(u,v,y0,w,dp,rh,k,s,t,f,Q(1.5,3),Q(1.5,3),tom(CP.TURFA,.2),.3)}}
function chamine(F,u,v,y0,h=3){F.b(u,v,y0,.95,h,.95,tom(CP.TIJ,.12));F.b(u,v,y0+h,1.2,.25,1.2,tom(CP.PEDE,.1));if(ch(.4))F.c(u,v,y0+h+.25,.22,.6,tom(CP.TIJ,.1))}
/* detalhes da frente: soleira, tábuas nas janelas, venezianas, lampião, floreira */
function frente(F,w,dp,h,o={}){const v=dp/2;F.b(0,v+.7,-.2,2.6,.45,1.3,tom(CP.PED,.1));
  const nb=ch(o.tab??.45)?1+(rng0()*3|0):0;for(let i=0;i<nb;i++){const u=Q(-w/2+1.4,w/2-1.4),y=1.1+3.5*Math.floor(rng0()*Math.max(1,h/3.5-.4));for(const q of [-.3,.35])F.b(u,v+.2,y+.8+q,1.9,.24,.08,tom(CP.MADC,.2),0,0,Q(-.25,.25))}
  if(ch(.3)){const u=sg()*(w/2-.7);F.b(u,v+.55,3,.12,.12,1,CP.PRETO);F.b(u,v+1,2.5,.35,.5,.35,[.5,.44,.28])}
  if(ch(.2)){const u=Q(-w/4,w/4);F.b(u,v+.35,3.9,1.8,.3,.5,tom(CP.MAD,.1));for(let j=-2;j<3;j++)F.f(u+j*.35,v+.4,4.3,.3,tom([.28,.40,.16],.3))}
  if(ch(.3))for(let i=0;i<2;i++)F.b(Q(-w/2,w/2),v+Q(.8,1.7),0,Q(.5,1.1),Q(.4,.9),Q(.5,1),tom(pk([CP.MAD,CP.PEDE,CP.MADE]),.15),Q(0,2))}
const corT=q=>tom(pk(TEL[pk(TELSUB[q])]),.1);
const corP=q=>pk(PAL[q]);
/* cada modelo: faixa de largura e fundo, e o desenho */
const TIP={
  // mercador: oitão em degraus para a rua, guincho no alto
  degraus:{w:[8,11],dp:[13,18],f(F,w,dp,q){const n=3+(rng0()*2|0),h=n*3.3+.6,rh=w*Q(.95,1.2),c=F.vol(0,0,0,w,h,dp,corP(q),ch(.25)?7:0);F.tel(0,0,h,w,dp,rh,corT(q));
    for(const s of [1,-1]){const m=5;for(let k=0;k<m;k++)F.b(0,s*(dp/2-.25),h+k*rh/m,w*(1-(k+.35)/m)+.5,rh/m+.45,.8,c);F.b(0,s*(dp/2-.25),h+rh,.9,1.1,.9,CP.PED)}
    F.b(0,dp/2+.7,h+rh*.62,.28,.3,1.8,CP.MADE);F.b(0,dp/2+1.4,h+rh*.62-1.3,.08,1.3,.08,CP.PRETO);F.b(0,dp/2+.18,h+rh*.22,1.3,1.7,.1,CP.MADE);if(ch(.5))chamine(F,w*.2,-dp*.2,h+rh*.35,rh*.6);frente(F,w,dp,h);return [h,rh,'f']}},
  // oitão curvo barroco
  sino:{w:[9,12],dp:[12,16],f(F,w,dp,q){const n=3,h=n*3.4+.4,rh=w*.85,c=F.vol(0,0,0,w,h,dp,corP(q),7);F.tel(0,0,h,w-.4,dp,rh,corT(q));
    for(let k=0;k<9;k++){const t=k/8,la=t<.35?1-.55*Math.sin(t/.35*PI/2)*.8:.56-.34*((t-.35)/.65)**2;F.b(0,dp/2-.2,h+k*rh*1.12/9,w*la+.2,rh*1.12/9+.04,.75,c)}
    F.b(0,dp/2-.1,h-.2,w+.9,.4,1.1,CP.BRANCO);F.cz(0,dp/2+.15,h+rh*.55,.9,.14,CP.PRETO);F.f(0,dp/2-.2,h+rh*1.12+.6,.55,CP.BRANCO,1);for(const s of [-1,1])F.f(s*w*.44,dp/2-.1,h+.8,.5,CP.BRANCO,1.4);frente(F,w,dp,h);return [h,rh,'f']}},
  // enxaimel: andares que avançam sobre a rua, madeira aparente
  enxaimel:{w:[8,13],dp:[10,14],f(F,w,dp,q){const n=2+(rng0()*2|0),h0=3.1,k=ch(.55)?'f':'l',c=pk(PAL.artesaos);F.vol(0,-.4,0,w-.8,h0,dp-1.6,CP.PED,5);let y=h0;
    for(let i=1;i<=n;i++){const e=(i-1)*.45;F.vol(0,e/2-.2,y,w-.4+e*.4,2.95,dp-1.2+e,c,6);const vf=e/2-.2+(dp-1.2+e)/2;F.b(0,vf-.05,y-.18,w+.1+e*.4,.35,.6,CP.MADE);for(let u=-w/2+.7;u<w/2;u+=1.7)F.b(u,vf+.12,y-.5,.22,.35,.5,CP.MADE);y+=2.95}
    const dd=dp-1.2+(n-1)*.45,rh=(k==='f'?w:dd)*Q(.62,.85),vv=((n-1)*.45)/2-.2;F.tel(0,vv,y,w+.9,dd+1,rh,corT(q),k);if(k==='f'){for(const s of [-1,1])F.b(s*w*.24,vv+dd/2+.45,y+rh*.02,.24,rh*1.15,.2,CP.MADE,0,0,s*Math.atan2(w/2,rh)*.98);F.b(0,vv+dd/2+.42,y+rh*.4,w*.5,.24,.2,CP.MADE)}
    if(ch(.6))chamine(F,w*.25,-dp*.15,y+rh*.3,rh*.55);frente(F,w-.8,dp-1.6,h0,{tab:.3});return [y,rh,k,vv,w+.9,dd+1]}},
  // casarão de beiral para a rua com águas-furtadas
  largo:{w:[14,22],dp:[11,14],f(F,w,dp,q){const n=2+(rng0()*2|0),h=n*3.4+.5,rh=dp*Q(.48,.62);F.vol(0,0,0,w,h,dp,corP(q),pk([0,0,7]));F.tel(0,0,h,w+.8,dp+1,rh,corT(q),ch(.4)?'q':'l');F.b(0,dp/2+.15,h-.35,w+.5,.4,.7,CP.BRANCO);
    const m=Math.round(w/5);for(let i=0;i<m;i++){const u=(i-(m-1)/2)*(w*.72/m);F.b(u,dp*.27,h+rh*.12,1.7,2.1,2.6,tom(CP.BRANCO,.08));F.b(u,dp*.27+1.32,h+rh*.12+.5,1,1.1,.08,CP.PRETO);F.tel(u,dp*.27,h+rh*.12+2.1,2.1,3,.9,CP.PEDE)}
    if(ch(.6)){const u=Q(-w*.25,w*.25);F.b(u,dp/2+.05,0,3.6,3.7,.35,CP.PEDE);F.b(u,dp/2+.2,0,2.8,3.1,.2,CP.MADE)}
    chamine(F,-w*.3,0,h+rh*.6,rh*.75);if(ch(.5))chamine(F,w*.32,0,h+rh*.6,rh*.7);frente(F,w,dp,h);return [h,rh,'l']}},
  // torreão redondo na quina
  torreao:{w:[13,17],dp:[12,15],f(F,w,dp,q){const n=3+(rng0()*2|0),h=n*3.4,s=sg(),c=corP(q),rh=dp*.55;F.vol(0,0,0,w,h,dp,c,7);F.tel(0,0,h,w+.6,dp+.6,rh,corT(q),'q');const th=h+Q(2.5,4.5),r=2.7;F.c(s*(w/2-.6),dp/2-.6,-3,r,th+3,tom(c,.05));
    for(let y=1.4;y<th-1.4;y+=3.4)for(let g=0;g<6;g++){const t=g/6*TAU+.3;F.b(s*(w/2-.6)+Math.cos(t)*r,dp/2-.6+Math.sin(t)*r,y,.9,1.6,.9,CP.PRETO,-t)}
    F.c(s*(w/2-.6),dp/2-.6,th,r+.45,.5,CP.BRANCO);F.k(s*(w/2-.6),dp/2-.6,th+.5,r+.7,Q(6,8.5),tom(pk([CP.COBRE,...TEL.ardosia]),.1));F.b(s*(w/2-.6),dp/2-.6,th+7,.12,3,.12,CP.PRETO);frente(F,w,dp,h);return [h,rh,'q']}},
  // casa-torre medieval de pedra
  casatorre:{w:[8,10],dp:[8,11],f(F,w,dp,q){const h=Q(15,22),c=F.vol(0,0,0,w,h,dp,tom(CP.PED,.08),8);F.b(0,0,h,w+1.1,.9,dp+1.1,tom(CP.PEDE,.05));
    if(ch(.5)){for(let i=0;i<4;i++)for(const s of [-1,1]){F.b(-w/2+w*i/3,s*dp/2,h+.9,1.2,1.3,.8,c);F.b(s*w/2,-dp/2+dp*i/3,h+.9,.8,1.3,1.2,c)}}else F.tel(0,0,h+.9,w+1.4,dp+1.4,w*.8,corT('nobre'),'q');
    F.b(-w*.2,dp/2+1,h*.55,w*.4,2.6,1.8,tom(CP.MAD,.1));F.tel(-w*.2,dp/2+1,h*.55+2.6,w*.4+.4,2.2,1.1,CP.MADE,'l');frente(F,w,dp,h,{tab:.2});return [h+.9,w*.8,'q']}},
  // armazém hanseático: portões de carga em cada andar e guincho
  armazem:{w:[11,15],dp:[17,24],f(F,w,dp,q){const n=3+(rng0()*2|0),h=n*3.3,rh=w*1.15,st=pk([2,5,2]),c=F.vol(0,0,0,w,h,dp,st===2?CP.TIJ:CP.PED,st);F.tel(0,0,h,w+.3,dp,rh,corT('mar'));
    for(let i=0;i<n;i++){F.b(0,dp/2+.12,i*3.3+.2,2.5,2.6,.16,tom(CP.MADE,.15));if(i)F.b(0,dp/2+.6,i*3.3,3,.16,1.1,CP.MADE)}for(let i=0;i<3;i++)F.b(0,dp/2+.1,h+.7+i*rh*.24,1.5,1.7,.14,CP.MADE);
    for(const s of [-1,1])for(let k=0;k<2;k++)for(let j=-1;j<=1;j++)F.agua(0,0,h,w,dp,rh,'f',s,j*.28,.22+k*.3,1.3,1.6,CP.PRETO,.5);
    F.b(0,dp/2+1.1,h+rh*.86,.4,.4,2.8,CP.MADE);F.b(0,dp/2+2.2,h*.4,.07,h*.6+rh*.86,.07,CP.PRETO);F.b(0,dp/2+2.2,h*.4-1,1.1,1,1.1,tom(CP.MADC,.1));frente(F,w,dp,h,{tab:.3});return [h,rh,'f']}},
  // palacete com colunas e frontão
  palacete:{w:[20,28],dp:[14,17],f(F,w,dp,q){const h=8.6,rh=dp*.36,c=corP('nobre');F.vol(0,-1,0,w,h,dp-2,c,7);F.tel(0,-1,h,w+1,dp-1,rh,corT('nobre'),'q');F.b(0,-1,h-.3,w+1,.5,dp-1,CP.BRANCO);const m=w*.4;
    F.b(0,dp/2-1.1,0,m,.7,3.4,CP.PED);for(let i=0;i<5;i++)F.c(-m/2+.7+i*(m-1.4)/4,dp/2-.2,.7,.42,6.4,CP.BRANCO);F.b(0,dp/2-.8,7.1,m+.4,1,3,CP.BRANCO);F.tel(0,dp/2-.8,8.1,m+.4,3,2.6,CP.BRANCO);
    for(const s of [-1,1]){F.b(s*(w/2-.4),dp/2-1.9,0,1,h,.4,CP.BRANCO);chamine(F,s*w*.3,-2,h+rh*.4,rh*.8)}frente(F,w,dp-3,h);return [h,rh,'q',-1,w+1,dp-1]}},
  // sobrado com arcada no térreo
  arcada:{w:[14,20],dp:[12,15],f(F,w,dp,q){const n=2+(rng0()*2|0),c=corP(q),h=4+n*3.3,rh=dp*.5;F.vol(0,-1.4,0,w,4,dp-2.8,c,0);F.vol(0,0,4,w,n*3.3,dp,c,pk([0,7]));F.b(0,dp/2-1.4,3.7,w,.35,2.9,CP.PEDE);const m=Math.round(w/3.4);
    for(let i=0;i<=m;i++)F.b(-w/2+.45+i*(w-.9)/m,dp/2-.45,-.3,.9,4.1,.9,CP.PED);for(let i=0;i<m;i++)F.b(-w/2+.45+(i+.5)*(w-.9)/m,dp/2-.3,3.1,(w-.9)/m,.7,.5,c);
    F.tel(0,0,h,w+.7,dp+.8,rh,corT(q),ch(.3)?'q':'l');chamine(F,w*.25,-1,h+rh*.5,rh*.7);return [h,rh,'l']}},
  // art nouveau de esquina arredondada com mansarda
  mansarda:{w:[15,22],dp:[13,16],f(F,w,dp,q){const n=3+(rng0()*2|0),h=n*3.5+.6,c=corP(q),t=tom(pk(TEL.ardosia),.1);F.vol(0,0,0,w,h,dp,c,7);F.b(0,0,h,w+.9,.5,dp+.9,CP.BRANCO);F.vol(0,0,h+.5,w-1.6,3,dp-1.6,t,7);F.tel(0,0,h+3.5,w-1,dp-1,1.8,t,'q');
    for(let y=3.5;y<h-1;y+=3.5){F.b(0,dp/2+.7,y,w*.32,.2,1.4,CP.PEDE);F.b(0,dp/2+1.35,y+.2,w*.32,.9,.07,CP.PRETO)}for(const s of [-1,1]){F.b(s*w*.32,dp/2+.35,3.5,2.7,h-3.7,.9,tom(c,.05));F.b(s*w*.32,dp/2+.85,3.9,1.8,h-5,.06,CP.PRETO)}frente(F,w,dp,h);return [h+3.5,1.8,'q']}},
  // cortiço em U com galerias de madeira no pátio
  cortico:{w:[18,24],dp:[17,20],f(F,w,dp,q){const n=3,h=n*3.2+.3,c=corP(q),t=corT(q),b=6.4;F.vol(0,dp/2-b/2,0,w,h,b,c,0);F.tel(0,dp/2-b/2,h,w+.5,b+.6,3,t,'l');for(const s of [-1,1]){F.vol(s*(w/2-b/2),-b/2,0,b,h-3.2,dp-b,c,2);F.tel(s*(w/2-b/2),-b/2,h-3.2,b+.5,dp-b,2.8,t,'f');
      for(let k=1;k<n-1;k++){F.b(s*(w/2-b-.7),-b/2,k*3.2,1.4,.18,dp-b,CP.MAD);F.b(s*(w/2-b-1.35),-b/2,k*3.2+.18,.07,.9,dp-b,CP.MADE)}}
    F.b(0,dp/2+.05,0,3.4,3.3,.3,CP.PRETO);if(ch(.7)){F.b(0,-3,5.5,w-2*b,.04,.04,CP.PRETO);for(let u=-(w/2-b)+.8;u<w/2-b-.5;u+=1)F.b(u,-3,4.7,.7,.8,.04,tom(pk([[.7,.3,.25],[.3,.4,.6],[.8,.78,.7],[.35,.5,.35]]),.2))}frente(F,w,b,h);return [h,3,'l',dp/2-b/2,w+.5,b+.6]}},
  // casa baixa de pedra
  baixa:{w:[9,14],dp:[8,11],f(F,w,dp,q){const h=Q(3.4,4.2),k=ch(.5)?'f':'l',rh=(k==='f'?w:dp)*Q(.6,.8);F.vol(0,0,0,w,h,dp,ch(.6)?CP.PED:corP(q),ch(.6)?5:0);F.tel(0,0,h,w+1,dp+1,rh,corT(q),k);chamine(F,Q(-.2,.2)*w,0,h+rh*.55,rh*.7);frente(F,w,dp,h);return [h,rh,k]}},
  // casa de madeira com varanda e jardim
  madeira:{w:[10,14],dp:[9,12],f(F,w,dp,q){const n=ch(.5)?1:2,h=n*3.1+.5,c=pk(PAL.jardins),rh=dp*.5;F.vol(0,-1,0,w,h,dp-2,c,4);F.tel(0,-1,h,w+1,dp-1,rh,corT('jardins'),'l');F.b(0,dp/2-1,0,w*.7,.4,2.4,CP.MAD);for(const s of [-1,0,1])F.b(s*w*.32,dp/2-.05,.4,.2,2.5,.2,CP.BRANCO);F.agua(0,dp/2-1.1,2.8,w*.75,2.6,.7,'l',1,0,.5,1.6,w*.78,tom(CP.FER,.1));
    F.b(0,dp*.2,h+.3,3,2.2,3,c);F.tel(0,dp*.2,h+2.5,3.5,3.6,1.7,corT('jardins'));chamine(F,-w*.28,-1.5,h+rh*.5,rh*.7);frente(F,w,dp-2,h,{tab:.35});return [h,rh,'l',-1,w+1,dp-1]}},
  // oficina de artesão: portão largo, telheiro e lenha
  oficina:{w:[12,17],dp:[10,13],f(F,w,dp,q){const h=5,rh=dp*.55;F.vol(-1.6,0,0,w-3.2,h,dp,CP.TIJ,2);F.tel(-1.6,0,h,w-2.6,dp+.8,rh,corT('artesaos'),'l');F.b(-1.6,dp/2+.1,0,4,3.6,.2,CP.MADE);for(const s of [-1,1])F.b(-1.6+s*2.2,dp/2+1,0,.15,3.4,2,CP.MAD);for(const v of [-dp*.35,dp*.35])F.b(w/2-.3,v,0,.28,3,.28,CP.MAD);F.b(w/2-1.7,0,3,3.7,.16,dp*.85,tom(CP.FER,.1),0,0,-.12);
    for(let i=0;i<4;i++)F.cx(w/2-.5,-dp*.3+i*.8,.35+(i%2)*.5,.32,2,CP.MADC);chamine(F,-w*.3,-1,h+rh*.4,rh+1);frente(F,w-3.2,dp,h);return [h,rh,'l',0,w-2.6,dp+.8,-1.6]}},
  // casa estreitíssima e alta
  estreita:{w:[5,6.4],dp:[11,15],f(F,w,dp,q){const n=4+(rng0()*2|0),h=n*3,rh=w*1.3;F.vol(0,0,0,w,h,dp,corP(q),ch(.4)?6:0);F.tel(0,0,h,w+.4,dp+.4,rh,corT(q));F.b(0,dp/2+.6,h+rh*.5,.22,.22,1.5,CP.MADE);frente(F,w,dp,h);return [h,rh,'f']}},
  // bloco modernista enxertado no pós-guerra, hoje em pedaços
  enxerto:{w:[17,24],dp:[12,14],f(F,w,dp,q){const n=4,h=n*3.1+.5;F.vol(0,0,0,w,h,dp,[.62,.60,.55],3);for(let y=3.6;y<h-1;y+=3.1)for(let u=-w/2+3;u<w/2-1;u+=5.5){if(ch(.2))continue;F.b(u,dp/2+.65,y,3.2,.18,1.3,CP.PEDE);F.b(u,dp/2+1.25,y+.18,3.2,.95,.08,tom(pk([CP.FER,CP.VID,[.6,.55,.4]]),.15))}F.b(-w*.3,0,h,3,2.4,3,CP.PEDE);frente(F,w,dp,h,{tab:.8});return [h,0,'z']}}
};
/* ---------- ruínas: casca de paredes com janelas vazadas ---------- */
function casca(F,u0,v0,w,dp,h,col,o={}){
  const fh=3.3,e=.6,ce=o.cego??.34,cu=o.cu??Q(-.5,.5)*w,cv=o.cv??Q(-.5,.5)*dp,dg=Math.hypot(w,dp)*(o.raio??.75),mn=o.min??.12;
  const alt=(u,v)=>h*Math.min(1,mn+sstep(0,1,Math.hypot(u-cu,v-cv)/dg)*(.85+.4*rng0()));
  for(const [pu,pv,L,da] of [[0,dp/2,w,0],[0,-dp/2,w,0],[w/2,0,dp,PI/2],[-w/2,0,dp,PI/2]]){const n=Math.max(2,Math.round(L/3)),b=L/n;
    for(let i=0;i<n;i++){const t=(i+.5)/n-.5,pt=i/n-.5,[au,av]=da?[pu,t*L]:[t*L,pv],[bu,bv]=da?[pu,pt*L]:[pt*L,pv],H1=alt(au,av),H2=alt(bu,bv),c=tom(col,.1);
      F.b(u0+bu,v0+bv,-3,1.15,H2+3,e+.1,c,da);
      if(ch(ce)){F.b(u0+au,v0+av,-3,b-.9,H1*Q(.8,1)+3,e,tom(col,.12),da);if(ch(.3))F.b(u0+au,v0+av,Q(1,Math.max(1.2,H1-3)),.7,1.2,e+.12,CP.PRETO,da);continue}
      let y=0;while(y<H1){const p=y===0&&i===(n>>1)&&!da&&pv>0?0:1.15,a=Math.min(p,H1-y);if(a>.1)F.b(u0+au,v0+av,y-(y?0:3),b-.9,a+(y?0:3),e,c,da);if(H1>y+2.7)F.b(u0+au,v0+av,y+2.6,b-.9,Math.min(.75,H1-y-2.6),e,c,da);y+=fh}}}
  return [cu,cv]}
function entulho(F,u,v,r,n,pal=[CP.PED,CP.TIJ,CP.PEDE,CP.MADE]){for(let i=0;i<n;i++){const q=Q(0,TAU),t=Math.sqrt(rng0())*r,s=Q(.5,2.2);F.b(u+Math.cos(q)*t,v+Math.sin(q)*t,(1-t/r)*r*.2-.2,s*Q(.8,1.6),s*Q(.4,.8),s,tom(pk(pal),.2),Q(0,3),Q(-.4,.4),Q(-.4,.4))}}
const matoCor=()=>tom(pk([[.26,.36,.15],[.32,.38,.18],[.40,.38,.18],[.22,.30,.14],[.52,.38,.16]]),.18);
function mato(F,u,v,r,n,s0=.7,s1=2){for(let i=0;i<n;i++){const q=Q(0,TAU),t=Math.sqrt(rng0())*r,s=Q(s0,s1);F.f(u+Math.cos(q)*t,v+Math.sin(q)*t,s*.3,s,matoCor(),.7)}}
function arvore(x,z,s,seca=false){const y=H(x,z),a=Q(0,6);pushA(cyls,x,y-.5,z,s*.09,s*1.1,s*.09,a,tom([.27,.21,.15],.12),D0,Q(-.06,.06),Q(-.06,.06));
  if(seca){for(let i=0;i<5;i++){const q=Q(0,TAU);pushA(boxes,x,y+s*Q(.5,.95),z,s*.05,s*.7,s*.05,q,[.22,.18,.14],D0,0,Q(.6,1.1))}return}
  const c=ch(.18)?[.62,.40,.14]:ch(.14)?[.58,.24,.12]:matoCor();for(let i=0;i<3;i++)pushA(trees,x+Q(-.35,.35)*s,y+s*Q(1,1.5),z+Q(-.35,.35)*s,s*Q(.42,.62),s*Q(.38,.56),s*Q(.42,.62),Q(0,6),tom(c,.12),D0)}
const RUI={
  queimada:{w:[9,15],dp:[10,16],f(F,w,dp){const h=Q(6,12);casca(F,0,0,w,dp,h,pk([[.22,.20,.19],[.30,.26,.23],[.17,.15,.14]]),{min:.35,raio:.6});for(let i=0;i<5;i++)if(ch(.75)){const v=(i/4-.5)*dp*.85,rh=w*.6;for(const s of [-1,1])if(ch(.8))F.b(s*w*.25,v,h*.72,.26,Math.hypot(w/2,rh),.26,CP.CAR,0,0,s*Math.atan2(w/2,rh))}F.b(0,0,h*.35,w-.6,.3,.35,CP.CAR);F.b(Q(-2,2),0,0,.35,h*.6,.35,CP.CAR,0,Q(-.5,.5),Q(-.5,.5));entulho(F,0,0,w*.45,9,[CP.CAR,[.2,.18,.17],CP.PEDE]);if(ch(.6))F.b(w*.3,-dp*.3,0,1.6,h*1.1,1.4,tom(CP.TIJ,.1))}},
  desabada:{w:[10,16],dp:[11,17],f(F,w,dp,q){const h=Q(7,11),[cu,cv]=casca(F,0,0,w,dp,h,corP(q));const s=cu>0?-1:1;F.b(s*w*.25,-Math.sign(cv||1)*dp*.12,3.2,w*.46,.3,dp*.6,CP.MAD,0,0,s*Q(0,.12));F.b(s*w*.25,-Math.sign(cv||1)*dp*.2,6.4,w*.44,.3,dp*.4,CP.MAD,0,0,s*.1);F.agua(0,0,h*.75,w,dp,w*.6,'f',s,-.15,.35,w*.5,dp*.4,tom(pk(TEL.barro),.1),.25);entulho(F,cu*.6,cv*.6,w*.5,14);mato(F,0,0,w*.4,5)}},
  mata:{w:[10,15],dp:[10,15],f(F,w,dp){casca(F,0,0,w,dp,Q(5,9),pk([CP.PED,CP.PEDE,CP.TIJ]),{min:.4});mato(F,0,0,w*.4,8,1,2.6);const [x,z]=F.P(Q(-2,2),Q(-2,2));arvore(x,z,Q(7,11));for(const s of [-1,1])for(let k=0;k<4;k++)F.f(s*w/2,Q(-.4,.4)*dp,Q(1,5),Q(.8,1.8),matoCor(),1.2)}},
  escorada:{w:[9,13],dp:[11,15],f(F,w,dp,q){const h=Q(9,12);F.vol(0,-dp*.18,0,w,h,dp*.62,corP(q),0);F.tel(0,-dp*.18,h,w+.5,dp*.62,w*.7,corT(q));casca(F,0,dp*.32,w,dp*.36,h*.8,corP(q),{cv:dp*.3,cu:0});for(const u of [-w*.35,0,w*.35])F.b(u,dp/2+1.6,0,.35,h*.8,.35,CP.MAD,0,-.36,0);entulho(F,0,dp*.32,w*.35,8)}}
};
/* casa tomada pelos Tribais: palha no telhado, couros, ossos, estacas e totem na porta */
function tribaliza(F,w,dp,R){const [h,rh,k='f',vv=0,rw=w,rd=dp,ru=0]=R;
  for(let i=0;i<3;i++)F.agua(ru,vv,h,rw,rd,Math.max(rh,.6),k==='q'?'l':k,sg(),Q(-.3,.3),Q(.2,.6),Q(3,5),Q(3,5),tom(pk([CP.PALHA,CP.PALHAE]),.12),.3);
  const v=dp/2+.35;F.b(-w*.27,v,1.2,1.8,2.6,.08,tom(pk(CP.COURO),.15));F.b(w*.27,v,3.2,1.2,2.8,.08,tom(CP.OCRE,.15));for(let u=-w/2+.4;u<w/2;u+=1.1){if(Math.abs(u)<1.3||ch(.25))continue;F.b(u,dp/2+1.5,0,.17,Q(1.7,2.5),.17,tom(CP.MAD,.15),0,.3,0)}
  F.b(1.7,dp/2+1.2,0,.2,2.7,.2,CP.MADE);F.b(1.7,dp/2+1.2,2.7,.45,.5,.42,CP.OSSO);if(ch(.5)){F.b(0,dp/2+.5,3.3,2.6,.22,.22,CP.MADE);for(let i=-2;i<3;i++)F.b(i*.5,dp/2+.5,2.6,.06,.7,.06,CP.OSSO)}}
