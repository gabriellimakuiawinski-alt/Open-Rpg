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
  return BK[key]={parts:out,w:x1-x0,d:z1-z0,h:hh}}
/* fila de instâncias; flush() funde todos os prédios em malhas estáticas por (material, distrito) e já aplica a cor de cada um nos vértices */
const FILA=new Map(),FINOS=[],POR={},DMAT=new Map(),DCLONE=new Map();let nInst=0;
function colocar(id,wear,x,y,z,a,s,tint,d){const k=id+'|'+wear;let L=FILA.get(k);if(!L){L=[];FILA.set(k,L)}L.push({x,y,z,a,s,tint,d});nInst++;POR[d]=(POR[d]||0)+1}
function matDist(cm,d){const k=cm.uuid+'|'+d;let m=DCLONE.get(k);if(!m){m=cm.clone();m.userData=Object.assign({},cm.userData);DCLONE.set(k,m);let L=DMAT.get(d);if(!L){L=[];DMAT.set(d,L)}L.push(m)}return m}
function flush(add){
  const acc=new Map();
  for(const [k,L] of FILA){
    const [id,w]=k.split('|'),B=bake(id,+w);
    for(const it of L){
      const co=Math.cos(it.a),si=Math.sin(it.a),s=it.s,tr=it.tint;
      for(const P of B.parts){
        const key=P.mat.uuid+'|'+it.d+'|'+(P.fino?1:0);let A=acc.get(key);if(!A){A={m:P.mat,d:it.d,fino:P.fino,p:[],n:[],u:[],c:[]};acc.set(key,A)}
        const g=P.geo.attributes,pa=g.position.array,na=g.normal.array,ua=g.uv.array,ca=g.color.array,n=pa.length/3;
        const p=new Float32Array(n*3),nn=new Float32Array(n*3),c=new Float32Array(n*3);
        for(let i=0;i<n;i++){const x=pa[i*3]*s,y=pa[i*3+1]*s,z=pa[i*3+2]*s;
          p[i*3]=x*co+z*si+it.x;p[i*3+1]=y+it.y;p[i*3+2]=-x*si+z*co+it.z;
          const nx=na[i*3],nz=na[i*3+2];nn[i*3]=nx*co+nz*si;nn[i*3+1]=na[i*3+1];nn[i*3+2]=-nx*si+nz*co;
          c[i*3]=ca[i*3]*tr[0];c[i*3+1]=ca[i*3+1]*tr[1];c[i*3+2]=ca[i*3+2]*tr[2]}
        A.p.push(p);A.n.push(nn);A.u.push(ua);A.c.push(c)}}}
  let draws=0;
  const cat=(L,per)=>{let t=0;for(const a of L)t+=a.length;const o=new Float32Array(t);let k=0;for(const a of L){o.set(a,k);k+=a.length}return o};
  for(const A of acc.values()){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(cat(A.p),3));geo.setAttribute('normal',new THREE.BufferAttribute(cat(A.n),3));
    geo.setAttribute('uv',new THREE.BufferAttribute(cat(A.u),2));geo.setAttribute('color',new THREE.BufferAttribute(cat(A.c),3));
    geo.computeBoundingSphere();
    const m=new THREE.Mesh(geo,matDist(A.m,A.d));m.castShadow=!A.fino;m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.d=A.d;
    add(m);if(A.fino)FINOS.push(m);draws++}
  FILA.clear();
  for(const L of DMAT.values())for(const m of L)if(m.emissiveMap)m.emissiveIntensity=noiteOn?1.05:0;
  return draws}
function lod(on){for(const m of FINOS)m.visible=on}
function noite(on){noiteOn=!!on;for(const L of DMAT.values())for(const m of L)if(m.emissiveMap)m.emissiveIntensity=noiteOn?1.05:0}
/* cor do distrito (destaque, modo facção/perigo, distrito não descoberto) */
function dim(d,r,g,b){const L=DMAT.get(d);if(L)for(const m of L)m.color.setRGB(r,g,b)}
return{MODELOS,bake,colocar,flush,noite,lod,dim,get n(){return nInst},get por(){return POR}};
