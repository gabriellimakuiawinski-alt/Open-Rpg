/* ===== V12: modelos 3D do catálogo, assados para instâncias ===== */
const MODELOS=MODELS.map(m=>({id:m.id,grupo:m.grupo,nome:m.nome,fl:m.fl}));
const IMGID=new Map();let imgN=0;
const imgId=i=>{if(!i)return 0;let v=IMGID.get(i);if(!v){v=++imgN;IMGID.set(i,v)}return v};
const TEXB=new Map();
function texOf(img){let t=TEXB.get(img);if(!t){t=new THREE.CanvasTexture(img);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;TEXB.set(img,t)}return t}
const CMAT=new Map();let noiteOn=false;
function canonMat(m){
  const mi=m.map?m.map.image:null,ei=m.emissiveMap?m.emissiveMap.image:null;
  if(!mi&&!ei){ // sem textura: um material por (rugosidade, metal, transparência) e a cor vai nos vértices
    const k='liso|'+[m.roughness,m.metalness,m.transparent?m.opacity:1,m.side,m.alphaTest||0].join('|');let c=CMAT.get(k);
    if(!c){c=new THREE.MeshStandardMaterial({vertexColors:true,roughness:m.roughness,metalness:m.metalness,side:m.side,transparent:m.transparent,opacity:m.opacity});if(m.alphaTest)c.alphaTest=m.alphaTest;c.userData.liso=true;CMAT.set(k,c)}
    return c}
  const key=[imgId(mi),imgId(ei),m.roughness,m.metalness,m.transparent?m.opacity:1,m.side,m.alphaTest||0].join('|');
  let c=CMAT.get(key);if(c)return c;
  const o={vertexColors:true,roughness:m.roughness,metalness:m.metalness,side:m.side,transparent:m.transparent,opacity:m.opacity};
  if(m.alphaTest)o.alphaTest=m.alphaTest;
  if(mi)o.map=texOf(mi);
  if(ei){o.emissiveMap=texOf(ei);o.emissive=new THREE.Color(0xffffff);o.emissiveIntensity=noiteOn?1.05:0}
  c=new THREE.MeshStandardMaterial(o);c.userData.emis=!!ei;CMAT.set(key,c);return c}
const BK={};
const _v=new THREE.Vector3(),_n=new THREE.Vector3();
function bake(id,wear){
  const key=id+'|'+wear;if(BK[key])return BK[key];
  const mod=MODELS.find(x=>x.id===id);ST.wear=wear;ST.night=0;EM=[];
  const g=new THREE.Group();mod.build(g);g.updateMatrixWorld(true);
  const parts=new Map();let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,hh=0;
  g.traverse(o=>{
    if(!o.isMesh)return;const geo=o.geometry,pos=geo.attributes.position,nor=geo.attributes.normal,uv=geo.attributes.uv,idx=geo.index;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    const grs=geo.groups&&geo.groups.length?geo.groups:[{start:0,count:idx?idx.count:pos.count,materialIndex:0}];
    const Ms=[];
    if(o.isInstancedMesh){for(let i=0;i<o.count;i++){const M=new THREE.Matrix4().fromArray(o.instanceMatrix.array,i*16);M.premultiply(o.matrixWorld);Ms.push(M)}}else Ms.push(o.matrixWorld);
    for(const M of Ms){
      const NM=M.clone().invert().transpose();
      for(const gr of grs){
        const mm=mats[gr.materialIndex||0];if(!mm)continue;
        const cm=canonMat(mm),fino=o.isInstancedMesh&&o.count>=16,pk=cm.uuid+(fino?'f':'');let P=parts.get(pk);if(!P){P={m:cm,fino,p:[],n:[],u:[],c:[]};parts.set(pk,P)}
        const cc=mm.color;
        const tx=mm.map||mm.emissiveMap,rx=tx?tx.repeat.x:1,ry=tx?tx.repeat.y:1,ox=tx?tx.offset.x:0,oy=tx?tx.offset.y:0;
        for(let t=gr.start;t<gr.start+gr.count;t++){
          const vi=idx?idx.getX(t):t;
          _v.fromBufferAttribute(pos,vi).applyMatrix4(M);P.p.push(_v.x,_v.y,_v.z);
          if(_v.x<x0)x0=_v.x;if(_v.x>x1)x1=_v.x;if(_v.z<z0)z0=_v.z;if(_v.z>z1)z1=_v.z;if(_v.y>hh)hh=_v.y;
          if(nor){_n.fromBufferAttribute(nor,vi).transformDirection(NM);P.n.push(_n.x,_n.y,_n.z)}else P.n.push(0,1,0);
          if(uv)P.u.push(uv.getX(vi)*rx+ox,uv.getY(vi)*ry+oy);else P.u.push(0,0);
          P.c.push(cc.r,cc.g,cc.b)}}}
  });
  const cx=(x0+x1)/2,cz=(z0+z1)/2,out=[];
  // triângulos de parede (para colar marcas de desgaste e explosões em cima da fachada de verdade)
  const walls=[];let wallArea=0;
  for(const P of parts.values()){if(P.fino||P.m.transparent)continue;const pp=P.p,nn=P.n;
    for(let t=0;t+8<pp.length;t+=9){const ny=nn[t+1];if(Math.abs(ny)>.25)continue;
      const ax=pp[t],ay=pp[t+1],az=pp[t+2],bx=pp[t+3],by=pp[t+4],bz=pp[t+5],ex=pp[t+6],ey=pp[t+7],ez=pp[t+8];
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=ex-ax,vy=ey-ay,vz=ez-az;
      const cxx=uy*vz-uz*vy,cyy=uz*vx-ux*vz,czz=ux*vy-uy*vx,ar=Math.hypot(cxx,cyy,czz)/2;
      if(ar<10||Math.max(ay,by,ey)<4)continue;
      walls.push({a:[ax-cx,ay,az-cz],u:[ux,uy,uz],v:[vx,vy,vz],n:[nn[t],ny,nn[t+2]],ar});wallArea+=ar}}
  walls.sort((p,q)=>q.ar-p.ar);if(walls.length>260){wallArea=0;walls.length=260;for(const w of walls)wallArea+=w.ar}
  let cum=0;for(const w of walls){cum+=w.ar;w.cum=cum}
  // embasamento: afunda sob o chão para a base nunca flutuar em rampas
  {const w=x1-x0+.8,d=z1-z0+.8,pmm=mat('#6b6964',.95),pm=canonMat(pmm),pk=pm.uuid;let P=parts.get(pk);if(!P){P={m:pm,fino:false,p:[],n:[],u:[],c:[]};parts.set(pk,P)}
    const q=(a,b,c)=>{for(const v of [a,b,c])P.p.push(v[0],v[1],v[2])},X=w/2,Z=d/2,Y0=-9,Y1=.02;
    const V=[[-X,Y0,-Z],[X,Y0,-Z],[X,Y1,-Z],[-X,Y1,-Z],[-X,Y0,Z],[X,Y0,Z],[X,Y1,Z],[-X,Y1,Z]];
    const fc=[[[4,5,6],[4,6,7],0,0,1],[[1,0,3],[1,3,2],0,0,-1],[[5,1,2],[5,2,6],1,0,0],[[0,4,7],[0,7,3],-1,0,0]];
    for(const [a,b,nx,ny,nz] of fc){q(V[a[0]],V[a[1]],V[a[2]]);q(V[b[0]],V[b[1]],V[b[2]]);for(let k=0;k<6;k++){P.n.push(nx,ny,nz);P.u.push(0,0);P.c.push(pmm.color.r,pmm.color.g,pmm.color.b)}}
    // o embasamento é centrado no modelo; compensa a subtração do centro abaixo
    for(let i=P.p.length-72;i<P.p.length;i+=3){P.p[i]+=cx;P.p[i+2]+=cz}}
  for(const P of parts.values()){
    const n=P.p.length/3,pa=new Float32Array(n*3),na=new Float32Array(n*3),ua=new Float32Array(n*2);
    for(let i=0;i<n;i++){pa[i*3]=P.p[i*3]-cx;pa[i*3+1]=P.p[i*3+1];pa[i*3+2]=P.p[i*3+2]-cz}
    na.set(P.n);ua.set(P.u);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pa,3));geo.setAttribute('normal',new THREE.BufferAttribute(na,3));geo.setAttribute('uv',new THREE.BufferAttribute(ua,2));
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(P.c),3));
    geo.computeBoundingSphere();out.push({geo,mat:P.m,fino:P.fino})}
  return BK[key]={parts:out,w:x1-x0,d:z1-z0,h:hh,walls,wallArea}}
/* ===== desgaste individual: cada prédio tem o seu nível (0 conservado · 1 abandonado · 2 muito castigado · 3 ruína) ===== */
const LVN=[0,0,0,0];
let DECTEX=null;
function decalTex(){ if(DECTEX)return DECTEX;
  const cv=document.createElement('canvas');cv.width=640;cv.height=128;const x=cv.getContext('2d');
  const hole=(k)=>{const cx=k*128+64,r=rngf(900+k*31),n=15,sx=k===1?1.45:1,sy=k===2?1.25:1;
    let g=x.createRadialGradient(cx,64,8,cx,64,62);g.addColorStop(0,'rgba(10,8,6,.9)');g.addColorStop(.5,'rgba(18,14,11,.5)');g.addColorStop(1,'rgba(18,14,11,0)');x.fillStyle=g;x.fillRect(k*128,0,128,128);
    x.beginPath();const base=22+k*3;for(let i=0;i<n;i++){const a=i/n*6.283,rr=base*(.62+r()*.75);const px=cx+Math.cos(a)*rr*sx,py=64+Math.sin(a)*rr*sy;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();
    x.fillStyle='#070605';x.fill();x.lineWidth=7;x.strokeStyle='#8c8372';x.stroke();x.lineWidth=2.5;x.strokeStyle='#1d1914';x.stroke();x.fillStyle='#050403';x.fill();
    x.strokeStyle='rgba(22,18,14,.85)';x.lineWidth=1.6;for(let i=0;i<8;i++){const a=r()*6.283,r0=base*.9,r1=base*(1.5+r()*.9);x.beginPath();x.moveTo(cx+Math.cos(a)*r0,64+Math.sin(a)*r0);x.lineTo(cx+Math.cos(a+.15)*r1,64+Math.sin(a+.15)*r1);x.stroke()}
    if(k===2){x.strokeStyle='#6b645a';x.lineWidth=3;for(let i=-1;i<=1;i++){x.beginPath();x.moveTo(cx-base*.7,64+i*9);x.lineTo(cx+base*.7,64+i*9+2);x.stroke()}}
    if(k===0){x.strokeStyle='#8a4a2a';x.lineWidth=1.6;for(let i=0;i<4;i++){const px=cx-base*.5+i*base*.33;x.beginPath();x.moveTo(px,64-base*.2);x.lineTo(px+4,64+base*.55);x.stroke()}}};
  hole(0);hole(1);hole(2);
  { // faixa de sujeira / ferrugem que escorre das janelas
    const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(38,28,20,.0)');g.addColorStop(.12,'rgba(38,28,20,.62)');g.addColorStop(.8,'rgba(60,40,26,.22)');g.addColorStop(1,'rgba(60,40,26,0)');
    for(let i=0;i<5;i++){const px=384+14+i*20+(i%2)*3;x.fillStyle=g;x.fillRect(px,0,6+((i*7)%6),128)}}
  { // reboco caído mostrando o tijolo
    const cx=576,r=rngf(77);x.beginPath();for(let i=0;i<13;i++){const a=i/13*6.283,rr=30*(.55+r()*.7);const px=cx+Math.cos(a)*rr*1.25,py=64+Math.sin(a)*rr*.9;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();
    x.fillStyle='rgba(122,64,46,.92)';x.fill();x.lineWidth=2;x.strokeStyle='rgba(60,44,36,.8)';x.stroke();x.save();x.clip();x.strokeStyle='rgba(40,28,22,.55)';x.lineWidth=1;
    for(let yy=40;yy<92;yy+=8){x.beginPath();x.moveTo(520,yy);x.lineTo(640,yy);x.stroke();for(let xx=520+(yy/8%2)*8;xx<640;xx+=16){x.beginPath();x.moveTo(xx,yy);x.lineTo(xx,yy+8);x.stroke()}}x.restore()}
  const t=new THREE.CanvasTexture(cv);t.anisotropy=4;DECTEX=t;return t}
let DECMAT=null,LISOM=null;
const decMat=()=>DECMAT||(DECMAT=new THREE.MeshStandardMaterial({map:decalTex(),vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,roughness:1,metalness:0,side:2}));
const lisoMat=()=>LISOM||(LISOM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97,metalness:0}));
const LIV=[[1,.97,.94],[.99,.93,.86],[.96,.88,.78],[.92,.82,.72]];
/* fila de instâncias; flush() funde todos os prédios em malhas estáticas por (material, distrito) e já aplica a cor de cada um nos vértices */
const FILA=new Map(),FINOS=[],POR={},DMAT=new Map(),DCLONE=new Map();let nInst=0;const LISTA=[];
function colocar(id,lv,x,y,z,a,s,tint,d,seed){const w=lv>0?1:0,k=id+'|'+w;let L=FILA.get(k);if(!L){L=[];FILA.set(k,L)}LISTA.push([x,z,lv,id,s,a,y]);L.push({x,y,z,a,s,tint,d,lv,seed:seed||((x*73856093^z*19349663)>>>0)});nInst++;LVN[lv]++;POR[d]=(POR[d]||0)+1}
function matDist(cm,d){const k=cm.uuid+'|'+d;let m=DCLONE.get(k);if(!m){m=cm.clone();m.userData=Object.assign({},cm.userData);DCLONE.set(k,m);let L=DMAT.get(d);if(!L){L=[];DMAT.set(d,L)}L.push(m)}return m}
const sm=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
function flush(add){
  const acc=new Map();
  const getA=(m,d,fino,nosh)=>{const key=m.uuid+'|'+d+'|'+(fino?1:0);let A=acc.get(key);if(!A){A={m,d,fino,nosh,p:[],n:[],u:[],c:[]};acc.set(key,A)}return A};
  for(const [k,L] of FILA){
    const [id,w]=k.split('|'),B=bake(id,+w);
    for(const it of L){
      const co=Math.cos(it.a),si=Math.sin(it.a),s=it.s,tr=it.tint,lv=it.lv,rs=rngf(it.seed);
      // ruína: parte do topo desabou e/ou o prédio inclinou (só no nível 3, e cada um do seu jeito)
      const Hh0=B.h||1,keep=lv===3&&rs()<.55?.52+rs()*.38:1,cutY=Hh0*keep,leanA=rs()*6.283,leanK=lv===3&&rs()<.45?(.012+rs()*.03)*Hh0:0,lx=Math.cos(leanA)*leanK,lz=Math.sin(leanA)*leanK;
      const LN=y=>{const t=Math.max(0,y)/Hh0;return t*t};
      const dk=[0,.16,.32,.48][lv],base=[1,.9,.78,.64][lv]*(.95+rs()*.12),ds=[.02,.16,.3,.4][lv],lw=LIV[lv],Hh=B.h||1;
      for(const P of B.parts){
        const A=getA(P.mat,it.d,P.fino);
        const g=P.geo.attributes,pa=g.position.array,na=g.normal.array,ua=g.uv.array,ca=g.color.array,n=pa.length/3;
        const p=new Float32Array(n*3),nn=new Float32Array(n*3),c=new Float32Array(n*3),u2=keep<1?new Float32Array(ua):ua;
        for(let i=0;i<n;i++){let y0=pa[i*3+1],x0=pa[i*3],z0=pa[i*3+2];
          if(keep<1&&y0>cutY){const y1=cutY+(y0-cutY)*.03;if(Math.abs(na[i*3+1])<.5)u2[i*2+1]*=y1/y0;y0=y1}
          if(leanK){const l=LN(y0);x0+=lx*l;z0+=lz*l}
          const x=x0*s,y=y0*s,z=z0*s;
          p[i*3]=x*co+z*si+it.x;p[i*3+1]=y+it.y;p[i*3+2]=-x*si+z*co+it.z;
          const nx=na[i*3],nz=na[i*3+2];nn[i*3]=nx*co+nz*si;nn[i*3+1]=na[i*3+1];nn[i*3+2]=-nx*si+nz*co;
          const gr=base*(1-dk*(1-sm(0,Hh*.55,pa[i*3+1])))*(lv>=2?1-.22*sm(Hh*.72,Hh,pa[i*3+1]):1); // mais suja embaixo
          let r=ca[i*3]*tr[0],gg=ca[i*3+1]*tr[1],b=ca[i*3+2]*tr[2];
          if(lv){const lum=(r+gg+b)/3;r+=(lum-r)*ds;gg+=(lum-gg)*ds;b+=(lum-b)*ds}
          c[i*3]=r*gr*lw[0];c[i*3+1]=gg*gr*lw[1];c[i*3+2]=b*gr*lw[2]}
        A.p.push(p);A.n.push(nn);A.u.push(u2);A.c.push(c)}
      if(!lv||!B.walls.length)continue;
      // ---- marcas coladas nas paredes e entulho ----
      const T=(x,y,z,o)=>{x*=s;y*=s;z*=s;o.push(x*co+z*si+it.x,y+it.y,-x*si+z*co+it.z)},TN=(nx,ny,nz,o)=>o.push(nx*co+nz*si,ny,-nx*si+nz*co);
      const pick=()=>{const t=rs()*B.wallArea;let lo=0,hi=B.walls.length-1;while(lo<hi){const m=(lo+hi)>>1;if(B.walls[m].cum<t)lo=m+1;else hi=m}return B.walls[lo]};
      const ponto=(ymin,ymax)=>{ymax=Math.min(ymax,cutY*.96);for(let k=0;k<6;k++){const w=pick(),u=.15+.7*rs(),v=(1-u)*(.15+.7*rs());
        const q=[w.a[0]+w.u[0]*u+w.v[0]*v,w.a[1]+w.u[1]*u+w.v[1]*v,w.a[2]+w.u[2]*u+w.v[2]*v];if(q[1]>=ymin&&q[1]<=ymax){if(leanK){const l=LN(q[1]);q[0]+=lx*l;q[2]+=lz*l}return {q,n:w.n}}}return null};
      const dec=(kind,w2,h2,pt)=>{const A=getA(decMat(),it.d,false,true),[nx,ny,nz]=pt.n,hl=Math.hypot(nx,nz)||1,rx=nz/hl,rz=-nx/hl,off=.16;
        const qx=pt.q[0]+nx*off,qy=pt.q[1],qz=pt.q[2]+nz*off,u0=kind/5,u1=(kind+1)/5,p=[],nn=[],uv=[],cc=[];
        const cs=[[-1,-1,u0,0],[1,-1,u1,0],[1,1,u1,1],[-1,-1,u0,0],[1,1,u1,1],[-1,1,u0,1]],sh=.8+rs()*.2;
        for(const [a1,b1,uu,vv] of cs){T(qx+rx*w2*a1,qy+h2*b1,qz+rz*w2*a1,p);TN(nx,0,nz,nn);uv.push(uu,vv);cc.push(sh,sh,sh)}
        A.p.push(new Float32Array(p));A.n.push(new Float32Array(nn));A.u.push(new Float32Array(uv));A.c.push(new Float32Array(cc))};
      const ft=B.wallArea/1500;
      const nStr=Math.min(16,Math.round((1.2+ft*1.6)*(.6+rs()*1.1)*(lv===1?1:1.4))),nPat=Math.round(nStr*.7);
      for(let i=0;i<nStr;i++){const pt=ponto(Hh*.3,Hh*.97);if(pt)dec(3,1.2+rs()*1.8,Math.min(Hh*.3,7+rs()*16),pt)}
      for(let i=0;i<nPat;i++){const pt=ponto(2,Hh*.95);if(pt)dec(4,2.5+rs()*4,2+rs()*3.2,pt)}
      const nH=lv===2?2+Math.floor(rs()*(1+ft*.6)):lv===3?4+Math.floor(rs()*(3+ft*1.2)):0;
      for(let i=0;i<Math.min(nH,12);i++){const alto=lv===3&&rs()<.4,pt=alto?ponto(Hh*.62,Hh*.96):ponto(3,Hh*.85);if(!pt)continue;
        const r=Math.min(Hh*.36,(lv===3?5:3.5)+rs()*(lv===3?11:6.5)),kk=Math.floor(rs()*3);dec(kk,r*(kk===1?1.35:1),r*(kk===2?1.2:1.05),pt)}
      // topo quebrado (vergalhões e lajes tortas) onde o prédio desabou
      if(keep<1){const A=getA(lisoMat(),it.d,false);
        const caixa=(cx0,cy0,cz0,sx,sy,sz,yaw,col,tilt)=>{const cyaw=Math.cos(yaw),syaw=Math.sin(yaw),hx=sx/2,hz=sz/2,V=[[-hx,0,-hz],[hx,0,-hz],[hx,sy,-hz],[-hx,sy,-hz],[-hx,0,hz],[hx,0,hz],[hx,sy,hz],[-hx,sy,hz]];
          const F=[[4,5,6,7,0,0,1],[1,0,3,2,0,0,-1],[5,1,2,6,1,0,0],[0,4,7,3,-1,0,0],[3,7,6,2,0,1,0]];
          for(const [a0,b0,c0,d0,nx,ny,nz] of F)for(const q of [a0,b0,c0,a0,c0,d0]){const v=V[q],px=cx0+v[0]*cyaw+v[2]*syaw+(tilt?v[1]*tilt:0),pz=cz0-v[0]*syaw+v[2]*cyaw;
            const pp=[],np=[];T(px,cy0+v[1],pz,pp);TN(nx*cyaw+nz*syaw,ny,-nx*syaw+nz*cyaw,np);A.p.push(new Float32Array(pp));A.n.push(new Float32Array(np));A.u.push(new Float32Array([0,0]));A.c.push(new Float32Array(col))}};
        const nT=5+Math.floor(rs()*6);
        for(let i=0;i<nT;i++){const pt=ponto(cutY*.85,cutY);if(!pt)continue;const g2=.2+rs()*.16,col=[g2*1.05,g2,g2*.92];
          if(rs()<.55)caixa(pt.q[0]+(rs()-.5)*3,cutY-.5,pt.q[2]+(rs()-.5)*3,.35+rs()*.4,3+rs()*9,.35+rs()*.4,rs()*3,[.3,.2,.14],(rs()-.5)*.7);
          else caixa(pt.q[0]+(rs()-.5)*4,cutY-.5,pt.q[2]+(rs()-.5)*4,2+rs()*5,.5+rs()*1.4,2+rs()*5,rs()*3,col,0)}}
      // entulho ao pé da parede
      const nR=lv===3?6+Math.floor(rs()*5):lv===2?3+Math.floor(rs()*3):Math.floor(rs()*2.5);
      if(nR){const ptt=ponto(0,Hh);if(ptt){const A=getA(lisoMat(),it.d,false),hl=Math.hypot(ptt.n[0],ptt.n[2])||1,ox=ptt.n[0]/hl,oz=ptt.n[2]/hl;
        for(let i=0;i<nR;i++){const sx=.8+rs()*(lv===3?3.4:2.2),sy=.5+rs()*(lv===3?2.4:1.5),sz=.8+rs()*2.4,dd=1.4+rs()*3.4,lat=(rs()-.5)*Math.min(14,Hh*.5),yaw=rs()*3.14;
          const cx0=ptt.q[0]+ox*dd+(-oz)*lat,cz0=ptt.q[2]+oz*dd+ox*lat,cyaw=Math.cos(yaw),syaw=Math.sin(yaw),gc=.22+rs()*.2,col=[gc*1.05,gc,gc*.92];
          const hx=sx/2,hz=sz/2,V=[[-hx,0,-hz],[hx,0,-hz],[hx,sy,-hz],[-hx,sy,-hz],[-hx,0,hz],[hx,0,hz],[hx,sy,hz],[-hx,sy,hz]];
          const F=[[4,5,6,7,0,0,1],[1,0,3,2,0,0,-1],[5,1,2,6,1,0,0],[0,4,7,3,-1,0,0],[3,7,6,2,0,1,0]];
          for(const [a0,b0,c0,d0,nx,ny,nz] of F)for(const q of [a0,b0,c0,a0,c0,d0]){const v=V[q],px=cx0+v[0]*cyaw+v[2]*syaw,pz=cz0-v[0]*syaw+v[2]*cyaw;
            const pp=[],np=[];T(px,v[1],pz,pp);TN(nx*cyaw+nz*syaw,ny,-nx*syaw+nz*cyaw,np);A.p.push(new Float32Array(pp));A.n.push(new Float32Array(np));A.u.push(new Float32Array([0,0]));A.c.push(new Float32Array(col))}}}}
    }}
  let draws=0;
  const cat=(L,per)=>{let t=0;for(const a of L)t+=a.length;const o=new Float32Array(t);let k=0;for(const a of L){o.set(a,k);k+=a.length}return o};
  for(const A of acc.values()){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(cat(A.p),3));geo.setAttribute('normal',new THREE.BufferAttribute(cat(A.n),3));
    geo.setAttribute('uv',new THREE.BufferAttribute(cat(A.u),2));geo.setAttribute('color',new THREE.BufferAttribute(cat(A.c),3));
    geo.computeBoundingSphere();
    const m=new THREE.Mesh(geo,matDist(A.m,A.d));m.castShadow=!A.fino&&!A.nosh;m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.d=A.d;
    if(A.nosh)m.renderOrder=2;
    add(m);if(A.fino)FINOS.push(m);draws++}
  FILA.clear();
  for(const L of DMAT.values())for(const m of L)if(m.emissiveMap)m.emissiveIntensity=noiteOn?1.05:0;
  return draws}
function lod(on){for(const m of FINOS)m.visible=on}
function noite(on){noiteOn=!!on;for(const L of DMAT.values())for(const m of L)if(m.emissiveMap)m.emissiveIntensity=noiteOn?1.05:0}
/* cor do distrito (destaque, modo facção/perigo, distrito não descoberto) */
function dim(d,r,g,b){const L=DMAT.get(d);if(L)for(const m of L)m.color.setRGB(r,g,b)}
return{MODELOS,bake,colocar,flush,noite,lod,dim,get n(){return nInst},get por(){return POR},get lv(){return LVN},get lista(){return LISTA}};
