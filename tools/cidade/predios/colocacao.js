/* ===== colocação dos modelos do catálogo no mapa (usa funções do mapa: okRect, markOcc, toW, H) ===== */
const CATU={};let catSeed=20261214;
const catR=()=>{catSeed=(catSeed+0x6D2B79F5)|0;let t=Math.imul(catSeed^catSeed>>>15,1|catSeed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const catRR=(a,b)=>a+(b-a)*catR();
// variações de cor (multiplicam a textura do modelo): bege, quente, frio, verde, rosa, grafite
const CATFAM=[
 [[1.28,1.26,1.2],[1.12,1.12,1.14],[1.34,1.28,1.1],[1.02,1.08,1.18]],
 [[1.5,1.18,.84],[1.46,1.02,.82],[1.38,1.28,.92],[1.3,1.1,.9]],
 [[.86,1.16,1.5],[1,1.22,1.44],[.82,1.02,1.3],[.95,1.18,1.3]],
 [[.96,1.36,1.02],[.86,1.26,.92],[1.1,1.3,.9]],
 [[1.5,1.02,1.1],[1.4,1.12,1.32],[1.46,.96,.96]],
 [[.88,.88,.94],[.74,.76,.82],[.96,.94,.9]]];
const CATMAX={c01:2,c02:3,c07:2,c09:2,c10:3,c13:2,c18:2,c06:5,r06:2,r15:3};
// nível de degradação de cada prédio, sorteado individualmente: 0 conservado, 1 abandonado, 2 muito castigado, 3 ruína
function catLv(p){const r=catR();return r<(p?.[0]??.16)?0:r<(p?.[1]??.46)?1:r<(p?.[2]??.78)?2:3}
function catEscolher(sw,sd,o={}){
  const minS=o.minS??.74,maxS=o.maxS??1.12,L=[];
  for(const m of V12.MODELOS){
    if(o.grp&&m.grupo!==o.grp)continue;if(o.ids&&!o.ids.includes(m.id))continue;if(o.fora&&o.fora.includes(m.id))continue;if(CATMAX[m.id]!==undefined&&(CATU[m.id]||0)>=CATMAX[m.id])continue;
    const [mw,md,mh]=CATM[m.id];
    for(const rot of [0,1]){
      const w0=rot?md:mw,d0=rot?mw:md,sF=Math.min(sw/w0,sd/d0);if(sF<minS)continue;
      const s=Math.min(sF,maxS),h=mh*s;if(o.hMin&&h<o.hMin)continue;if(o.hMax&&h>o.hMax)continue;
      let sc=Math.pow(1+(CATU[m.id]||0),-1.5)*(.3+Math.min(1,(w0*d0*s*s)/(sw*sd)))*Math.pow(s,1.5);
      if(o.hT)sc*=Math.exp(-Math.abs(Math.log(h/o.hT))*2.4);
      if(o.minArea&&w0*d0*s*s<o.minArea)continue;
      L.push({id:m.id,rot,s,sc})}}
  if(!L.length)return null;
  let tot=0;for(const c of L)tot+=c.sc;let r=catR()*tot;for(const c of L){r-=c.sc;if(r<=0)return c}return L[L.length-1]}
function catAltura(x,z,a,fw,fd){let y=1e9;for(const u of [-.5,.5])for(const v of [-.5,.5]){const [qx,qz]=toW(x,z,a,u*fw,v*fd);y=Math.min(y,H(qx,qz))}return y}
function catTint(cl,i){const fam=CATFAM[cl.fam%CATFAM.length],t=fam[(i+cl.off)%fam.length],k=1+(catR()-.5)*.08;return [t[0]*k,t[1]*k,t[2]*k]}
/* coloca o modelo no lote (centro x,z; ângulo a do lote); retorna true se coube */
function catColocar(id,rot,s,x,z,a,d,o={}){
  const [mw,md,mh]=CATM[id],fw=(rot?md:mw)*s,fd=(rot?mw:md)*s;
  if(!o.semOk&&!okRect(x,z,fw+1,fd+1,a,d))return false;
  const y=catAltura(x,z,a,fw,fd)+(o.y0||0)-.12;
  const lv=o.lv??catLv(o.pl);
  V12.colocar(id,lv,x,y,z,a+(rot?Math.PI/2:0)+(o.vira?Math.PI:0),s,o.tint||[1,1,1],d,Math.floor(catR()*4294967296));
  CATU[id]=(CATU[id]||0)+1;if(!o.semOk)markOcc(x,z,fw,fd,a);return true}
/* conjunto: o mesmo modelo repetido com cores diferentes */
function catCluster(sw,sd,o={}){const c=catEscolher(sw,sd,o);if(!c)return null;c.fam=catR()<.15?0:1+Math.floor(catR()*(CATFAM.length-1));c.off=Math.floor(catR()*4);c.n=0;return c}
function catNoCl(cl,x,z,a,sw,sd,d,o={}){
  const [mw,md]=CATM[cl.id],w0=cl.rot?md:mw,d0=cl.rot?mw:md,sF=Math.min(sw/w0,sd/d0);if(sF<(o.minS??.62))return false;
  const s=Math.min(sF,o.maxS??1.1)*catRR(.96,1);
  const ok=catColocar(cl.id,cl.rot,s,x,z,a,d,Object.assign({tint:catTint(cl,cl.n),vira:o.vira},o));if(ok)cl.n++;return ok}

/* uma fileira do mesmo modelo ao longo de um lado de quadra (centro cx,cz; comprimento Ls; ângulo a; profundidade sd) */
function catSideRow(cl,cx,cz,Ls,a,sd,d){
  const [mw,md]=CATM[cl.id],w0=cl.rot?md:mw,d0=cl.rot?mw:md,sc=Math.min(1.05,sd/d0);if(Ls<w0*.62)return 0;
  const n=Math.max(1,Math.floor((Ls+3)/(w0*sc+3)));let ok=0;
  for(let i=0;i<n;i++){const [px,pz]=toW(cx,cz,a,-Ls/2+(i+.5)*Ls/n,0);if(catNoCl(cl,px,pz,a,Ls/n-3,sd,d))ok++}
  return ok}
/* Centro Comercial: um lote (ou dois juntos, para os modelos compridos) vira um prédio do catálogo; baixo=true para os sobrados */
const CATBAIXOS=['r16','r12','c12','c11','c17','r09','r02','c16','c14'];
function catLoteCom(x,z,a,w,dp,d,near,baixo){
  const tn=()=>catTint({fam:Math.floor(catR()*CATFAM.length),off:Math.floor(catR()*4)},0);
  if(baixo){const c=catEscolher(w,dp,{grp:'com',ids:CATBAIXOS,hT:catRR(14,26),minS:.6})||catEscolher(w,dp,{ids:CATBAIXOS,hT:catRR(14,26),minS:.55});
    return !!(c&&catColocar(c.id,c.rot,c.s,x,z,a,d,{pw:.28,tint:tn()}))}
  const hT=catRR(34,78)+near*catRR(10,70);
  if(catR()<.42){const [mx,mz]=toW(x,z,a,0,28);
    if(okRect(mx,mz,w,dp+56,a,d)){const c=catEscolher(w,dp+56,{grp:'com',hT:hT*1.1,minArea:w*dp*1.25,minS:.7});
      if(c&&catColocar(c.id,c.rot,c.s,mx,mz,a,d,{pw:.28,tint:tn()}))return true}}
  const c=catEscolher(w,dp,{grp:'com',hT,minS:.66});
  return !!(c&&catColocar(c.id,c.rot,c.s,x,z,a,d,{pw:.28,tint:tn()}))}
