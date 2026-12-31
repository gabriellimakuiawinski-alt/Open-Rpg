/* ---------- v14 (31/12/2026): Centro Velho refeito — plano de ruas e quarteirões ----------
   O bairro é um polígono (a muralha) cortado em faces pelas ruas principais e depois em quarteirões.
   Toda linha de corte vira rua, então toda casa nasce encostada numa rua e nenhuma rua fica solta. */
const X0=HC[0],Z0=HC[1],TAU=Math.PI*2;
const rng0=mulberry32(140140);
const r_=()=>rng0(),Q=(a,b)=>a+(b-a)*rng0(),pk=a=>a[Math.floor(rng0()*a.length)],ch=p=>rng0()<p,sg=()=>rng0()<.5?-1:1;
const tom=(c,j=.1)=>{const f=1+(rng0()-.5)*2*j;return [c[0]*f,c[1]*f,c[2]*f]};
const elip=(x,z)=>Math.hypot((x-X0)/HR,(z-Z0)/(HR*SY/S));
const dentro=(x,z)=>z<=Z0+9&&elip(x,z)<1.03;
/* lugares únicos: centro, raio reservado. Os sete primeiros já existiam e ficam onde estavam. */
const LUG={
  igreja:[-812,-1735,50],museu:[-112,-1735,36],catedral:[-640,-1490,26],museumar:[128,-1510,46],mirante:[-1264,-1660,14],
  castelo:[-1238,-1515,94],tribo:[-165,-1398,104],
  mosteiro:[-960,-1400,56],teatro:[-668,-1385,33],cemiterio:[-1180,-1345,44],banhos:[-560,-1405,24],biblioteca:[-590,-1955,50],
  estufa:[-1015,-1850,54],mercado:[-375,-1870,40],cervejaria:[-745,-2105,42],moinho:[-560,-2265,20],hospital:[-985,-1725,42],
  kino:[-300,-1602,27],hotel:[0,-1665,31],aviao:[45,-1845,78],carvalho:[-262,-2085,42],cratera:[228,-1742,41],corredores:[-838,-1500,24],
  escola:[205,-1385,42],irmas:[-440,-2015,20],bondes:[-372,-1395,36],ninho:[-92,-2105,40],provas:[45,-1395,36],torta:[-860,-1335,16],observatorio:[-1085,-1965,24]
};
const RETO=[[X0,-1440,16],[X0,-1600,95],[380,-1470,40]]; // onde as ruas não se entortam
const lug=id=>LUG[id];
/* ondulação das ruas: suave, zero na muralha, na praça e junto dos lugares únicos */
function onda(x,z){
  let m=sstep(0,75,(.954-elip(x,z))*900)*sstep(0,60,Z0-36-z);
  if(m>0)for(const k in LUG){const L=LUG[k];m*=sstep(0,60,Math.hypot(x-L[0],z-L[1])-L[2])}
  if(m>0)for(const L of RETO)m*=sstep(0,60,Math.hypot(x-L[0],z-L[1])-L[2]);
  if(m<=0)return [x,z];
  const A=46*m;return [x+A*(fbm(x*.0052+31,z*.0052+8,2)-.5),z+A*(fbm(x*.0052+5,z*.0052+77,2)-.5)];
}
const reamostra=(a,b,st=3.5)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/st)),o=[];for(let i=0;i<=n;i++)o.push(onda(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n));return o};
/* grade fina do bairro: 1 rua, 2 construção, 4 reservado, 8 beco ou pátio */
const FC=1.5,FX=-1410,FZ=-2415,FNX=1260,FNZ=790,FG=new Uint8Array(FNX*FNZ);
const fk=(x,z)=>{const i=Math.floor((x-FX)/FC),j=Math.floor((z-FZ)/FC);return i<0||j<0||i>=FNX||j>=FNZ?-1:j*FNX+i};
function fdisco(x,z,r,f){for(let u=-r;u<=r;u+=FC)for(let v=-r;v<=r;v+=FC)if(u*u+v*v<=r*r){const k=fk(x+u,z+v);if(k>=0)FG[k]|=f}}
function fret(x,z,w,dp,a,fn){const nu=Math.max(1,Math.ceil(w/1.2)),nv=Math.max(1,Math.ceil(dp/1.2)),c=Math.cos(a),s=Math.sin(a);
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=(i/nu-.5)*w,v=(j/nv-.5)*dp;if(fn(fk(x+u*c+v*s,z-u*s+v*c))===false)return false}return true}
const flivre=(x,z,w,dp,a,mask=255)=>fret(x,z,w,dp,a,k=>k>=0&&!(FG[k]&mask));
const fmarca=(x,z,w,dp,a,f=2)=>fret(x,z,w,dp,a,k=>{if(k>=0)FG[k]|=f});
const vazio=(x,z,r=1)=>{for(const [u,v] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const k=fk(x+u,z+v);if(k<0||FG[k])return false}return elip(x,z)<.985&&z<Z0-6};
/* ---------- faces iniciais (ruas principais) ---------- */
const QA=HR-42,QB=HR*SY/S-46,ZB=Z0-36;
const bordaT=t=>[X0+Math.cos(t)*QA,Z0+Math.sin(t)*QB]; // t de PI (oeste) a 2PI (leste)
const tDe=(x,z)=>{let t=Math.atan2((z-Z0)/QB,(x-X0)/QA);return t<0?t+TAU:t};
const arco=(t0,t1)=>{const n=Math.max(2,Math.ceil(Math.abs(t1-t0)/.045)),o=[];for(let i=0;i<=n;i++)o.push(bordaT(t0+(t1-t0)*i/n));return o};
const PLANO={ruas:[],quadras:[],feito:false};
function faces(){
  const A=[X0,ZB],P0=[X0,-1530],P1=[-545,-1530],P2=[-399,-1530],P3=[-399,-1668],P4=[-545,-1668],N0=[X0,-1668];
  const tO=tDe(-1310,-1705),tNO=tDe(-1040,-2110),tN=tDe(-500,-2380),tNL=tDe(180,-2070),tL=tDe(383,-1470);
  const tBO=tDe(X0-QA*.9995,ZB),tBL=tDe(X0+QA*.9995,ZB),BO=[bordaT(tBO)[0],ZB],BL=[bordaT(tBL)[0],ZB];
  const O=[P1,[-740,-1562],[-930,-1605],[-1110,-1640],bordaT(tO)],NO=[P4,[-650,-1768],[-790,-1915],bordaT(tNO)],N=[N0,[-478,-1800],[-500,-2050],bordaT(tN)],
    NL=[P3,[-262,-1808],[-90,-1965],[60,-2035],bordaT(tNL)],L=[P2,[-190,-1532],[40,-1588],[240,-1590],bordaT(tL)];
  const rev=a=>[...a].reverse(),E=(p,w)=>p.map(q=>({x:q[0],z:q[1],w}));
  const junta=(...ps)=>{const o=[];for(const [p,w] of ps){const e=E(p,w);e.pop();o.push(...e)}return o};
  const G=11,M=9.5,MU=7;
  const rua=(p,w,nome)=>PLANO.ruas.push({p,w,nome,principal:true});
  rua([A,P0],G,'portao');rua([P1,P0,P2,P3,N0,P4,P1],M,'praca');rua(O,M,'oeste');rua(NO,8.5,'noroeste');rua(N,8.5,'norte');rua(NL,8.5,'nordeste');rua(L,M,'leste');
  rua([BO,...arco(tBO,tBL),BL],MU,'muralha');rua([BL,A,BO],MU,'muralhasul');
  return [
    junta([[A,P0],G],[[P0,P1],M],[O,M],[arco(tO,tBO),MU],[[BO,A],MU]),
    junta([[P0,A],G],[[A,BL],MU],[arco(tBL,tL),MU],[rev(L),M],[[P2,P0],M]),
    junta([rev(O),M],[[P1,P4],M],[NO,8.5],[arco(tNO,tO),MU]),
    junta([rev(NO),8.5],[[P4,N0],M],[N,8.5],[arco(tN,tNO),MU]),
    junta([rev(N),8.5],[[N0,P3],M],[NL,8.5],[arco(tNL,tN),MU]),
    junta([rev(NL),8.5],[[P3,P2],M],[L,M],[arco(tL,tNL),MU])
  ];
}
const areaDe=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a.x*b.z-b.x*a.z}return s/2};
const centroDe=p=>{let x=0,z=0,s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=a.x*b.z-b.x*a.z;x+=(a.x+b.x)*c;z+=(a.z+b.z)*c;s+=c}return [x/3/s,z/3/s]};
const naPoli=(x,z,p)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i].z>z)!==(p[j].z>z)&&x<(p[j].x-p[i].x)*(z-p[i].z)/(p[j].z-p[i].z)+p[i].x)r=!r;return r};
const segDist=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t)};
/* sub-bairros: cada um com casas, cores e estrago próprios */
const SUB=[[-472,-1610,'mercadores'],[-500,-1420,'mercadores'],[-880,-1600,'artesaos'],[-1000,-1480,'artesaos'],[-1240,-1500,'nobre'],[-1060,-1700,'nobre'],
  [-620,-2200,'mar'],[-900,-2050,'mar'],[-330,-2150,'mar'],[60,-1880,'queimado'],[180,-1700,'queimado'],[-100,-2100,'queimado'],
  [-165,-1395,'tribal'],[90,-1500,'tribal'],[-60,-1640,'tribal'],[330,-1380,'tribal'],[-1080,-1330,'jardins'],[-760,-1330,'jardins'],[-1010,-1880,'jardins'],[-620,-1850,'mercadores'],[-300,-1850,'mercadores']];
const subDe=(x,z)=>{let b=1e9,q='mercadores';for(const [sx,sz,k] of SUB){const d=Math.hypot(sx-x,sz-z)+50*fbm(x*.006+sx,z*.006,2);if(d<b){b=d;q=k}}return q};
const ALVO={mercadores:7600,artesaos:8200,nobre:12500,mar:10500,queimado:10500,tribal:10500,jardins:13500};
function corta(p,w){
  // caixa de menor área: corta de través no lado comprido
  let best=null;for(let k=0;k<9;k++){const q=k*Math.PI/18,c=Math.cos(q),s=Math.sin(q);let a=1e9,b=-1e9,d=1e9,e=-1e9;for(const v of p){const m=v.x*c+v.z*s,n=-v.x*s+v.z*c;a=Math.min(a,m);b=Math.max(b,m);d=Math.min(d,n);e=Math.max(e,n)}
    const A=(b-a)*(e-d);if(!best||A<best.A)best={A,q,lu:b-a,lv:e-d,mu:(a+b)/2,mv:(d+e)/2}}
  const longo=best.lu>=best.lv,dentroK=Object.values(LUG).filter(L=>naPoli(L[0],L[1],p));
  for(const eixo of [longo,!longo]){let bom=null;
    const q=best.q+(eixo?0:Math.PI/2),len=eixo?best.lu:best.lv,c=Math.cos(q),s=Math.sin(q);
    const cx=best.mu*Math.cos(best.q)-best.mv*Math.sin(best.q),cz=best.mu*Math.sin(best.q)+best.mv*Math.cos(best.q);
    if(len<70)continue;
    for(let t=0;t<40;t++){
      const lar=dentroK.length?.42:.13,off=Q(-lar,lar)*len,j=Q(-.13,.13),ox=cx+c*off,oz=cz+s*off,dx=-Math.sin(q+j),dz=Math.cos(q+j),cr=[];
      for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],sa=(a.x-ox)*dz-(a.z-oz)*dx,sb=(b.x-ox)*dz-(b.z-oz)*dx;if((sa>0)!==(sb>0)){const f=sa/(sa-sb);cr.push([i,a.x+(b.x-a.x)*f,a.z+(b.z-a.z)*f])}}
      if(cr.length!==2)continue;const [[i0,x0,z0],[i1,x1,z1]]=cr,cp=Math.hypot(x1-x0,z1-z0);if(cp<34)continue;
      if(dentroK.some(L=>segDist(L[0],L[1],[x0,z0],[x1,z1])<L[2]+w/2+1.5))continue;
      const A=[...p.slice(0,i0+1),{x:x0,z:z0,w},{x:x1,z:z1,w:p[i1].w},...p.slice(i1+1)],B=[{x:x0,z:z0,w:p[i0].w},...p.slice(i0+1,i1+1),{x:x1,z:z1,w}];
      const aA=Math.abs(areaDe(A)),aB=Math.abs(areaDe(B));if(Math.min(aA,aB)<2300)continue;
      const nota=Math.abs(aA-aB)/(aA+aB)+cp/len*.4+Math.abs(j)*.5;if(!bom||nota<bom.nota)bom={nota,A,B,a:[x0,z0],b:[x1,z1]};
    }
    if(bom)return bom}
  return null;
}
function planeja(){
  if(PLANO.feito)return PLANO;PLANO.feito=true;
  const fila=faces();
  while(fila.length){
    const p=fila.pop(),A=Math.abs(areaDe(p)),[cx,cz]=centroDe(p),q=subDe(cx,cz),ks=Object.entries(LUG).filter(([,L])=>naPoli(L[0],L[1],p));
    let parar=false;
    if(ks.length===1){const r=ks[0][1][2];parar=A<Math.max((2*r+24)**2*1.25,7000)}else if(!ks.length)parar=A<ALVO[q]*Q(.75,1.35);
    const w=A>70000?8:A>28000?7:A>14000?6:5.2,c=parar?null:corta(p,w);
    if(!c){PLANO.quadras.push({p,A,c:[cx,cz],q,lug:ks.map(k=>k[0])});continue}
    PLANO.ruas.push({p:[c.a,c.b],w});fila.push(c.A,c.B);
  }
  for(const r of PLANO.ruas){r.pts=[];for(let i=1;i<r.p.length;i++){const s=reamostra(r.p[i-1],r.p[i]);if(i>1)s.shift();r.pts.push(...s)}
    for(const [x,z] of r.pts)fdisco(x,z,r.w/2+.4,1)}
  for(const k in LUG)fdisco(LUG[k][0],LUG[k][1],LUG[k][2],4);
  for(let x=-545;x<=-399;x+=FC)for(let z=-1668;z<=-1530;z+=FC)FG[fk(x,z)]|=4;
  return PLANO;
}
/* lista de ruas no formato do makeRoads: [pontos, largura] */
const ruas3=()=>planeja().ruas.map(r=>[r.pts.map(p=>new THREE.Vector3(p[0],0,p[1])),r.w]);
/* relevo: a colina do castelo e a cratera (só liga depois que o resto da cidade já nasceu) */
function rel(x,z){
  if(x<-1420||x>460||z>Z0+20)return 0;let h=0;
  const C=LUG.castelo,d=Math.hypot(x-C[0],z-C[1]);if(d<150)h+=9*sstep(140,88,d)*sstep(1,.93,elip(x,z));
  const K=LUG.cratera,e=Math.hypot(x-K[0],z-K[1]);if(e<60)h+=-11*sstep(36,9,e)+1.8*sstep(56,42,e)*sstep(26,40,e);
  return h;
}
