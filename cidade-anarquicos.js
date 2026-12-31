/* GERADO por tools/cidade/anarquicos/montar.py: não edite aqui. Base dos Anárquicos em detalhe no mapa da cidade. */
window.CidadeAnarquicos={iniciar(C){'use strict';const THREE=C.THREE,VER='1';

const Lotes=(()=>{
  const todos=[],E=new Float32Array(3);let limite=1.6,longe=26,sombraMin=0;
  const cor=new THREE.Color(),v=new THREE.Vector3(),esf=new THREE.Sphere(),pv=new THREE.Matrix4(),fr=new THREE.Frustum();
  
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
    
    ajusta(cam,altura,org){const px=altura/(2*Math.tan(cam.fov*Math.PI/360));pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);pv.multiply(org.matrixWorld);fr.setFromProjectionMatrix(pv);v.copy(cam.position).sub(org.position);
      for(const L of todos){if(!fr.intersectsBox(L.caixa)){L.im.visible=false;if(L.lg)L.lg.visible=false;continue}const d=Math.max(1,L.caixa.distanceToPoint(v)),n=quantos(L.m,limite*d/px),s=L.lg&&L.m[0]*px/d<longe;L.im.count=n;L.im.visible=n>0&&!s;if(L.lg){L.lg.count=n;L.lg.visible=n>0&&s}}},
    
    sombra(){for(const L of todos){L.im.count=quantos(L.m,sombraMin);L.im.visible=L.im.count>0;if(L.lg)L.lg.visible=false}}};
})();

const montarLuzes=function({THREE,scene,novo,lista,predios,W2,D2,semCeu,det=2,origem}){
  const COR={q:[1,.63,.3],f:[.78,.9,1],uv:[.36,.12,1],v:[.35,1,.5],r:[1,.16,.12],m:[1,.16,.55]},NX=Math.round(W2*2*det),NZ=Math.round(D2*2*det),dados=new Uint8Array(NX*NZ*3*4);
  const c=document.createElement('canvas');c.width=NX;c.height=NZ;const x=c.getContext('2d',{willReadFrequently:true}),t=document.createElement('canvas');t.width=NX;t.height=NZ;const y=t.getContext('2d');
  const E=NX/(2*W2),PX=p=>(p.x+W2)*E,PZ=p=>(p.z+D2)*NZ/(2*D2),camada=p=>p.y<10?0:p.y<26?1:2;
  const pinta=(ctx,l,cor)=>{const a=PX(l.p),b=PZ(l.p),r=l.r*E,g=ctx.createRadialGradient(a,b,0,a,b,r),k=l.i;for(const [s,v] of [[0,1],[.12,.86],[.3,.5],[.55,.19],[.8,.05],[1,0]])g.addColorStop(s,`rgb(${cor.map(q=>Math.round(Math.min(1,q*k*v)*255)).join()})`);
    if(l.i<=0)return;const X=Math.max(0,Math.floor(a-r)),Y=Math.max(0,Math.floor(b-r)),w=Math.min(NX-X,Math.ceil(r*2)+2),h=Math.min(NZ-Y,Math.ceil(r*2)+2);if(w<=0||h<=0)return;y.save();y.beginPath();y.rect(X,Y,w,h);y.clip();y.fillStyle=g;y.fillRect(X,Y,w,h);
    
    if(l.p.y<10)for(const q of predios){const x0=(q.u-q.w/2+W2)*E,x1=(q.u+q.w/2+W2)*E,z0=(q.v-q.dp/2+D2)*E,z1=(q.v+q.dp/2+D2)*E;if((a>x0&&a<x1&&b>z0&&b<z1)||a+r<x0||a-r>x1||b+r<z0||b-r>z1)continue;y.fillStyle='#000';const C=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];for(let i=0;i<4;i++){const A=C[i],B=C[(i+1)%4],F=v=>[v[0]+(v[0]-a)*40,v[1]+(v[1]-b)*40];y.beginPath();y.moveTo(...A);y.lineTo(...B);y.lineTo(...F(B));y.lineTo(...F(A));y.fill()}}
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
      float uv=clamp((L.b-max(L.r,L.g)*1.15)*1.7,0.,1.),cl=smoothstep(.34,.8,min(diffuseColor.r+.12,min(diffuseColor.g,diffuseColor.b)+.08));totalEmissiveRadiance+=vec3(.2,.3,1.)*cl*uv*w*.5;}}`;
  
  Object.assign(U,{uCx:{value:new THREE.Vector4()},uCy:{value:new THREE.Vector2()}});
  const CORTE_V='#ifdef ANDAR\nuniform vec4 uCx;uniform vec2 uCy;\n#endif\n',CORTE_F='#ifdef ANDAR\n{vec2 a=abs(vLW.xz-uCx.xy);if(a.x<uCx.z&&a.y<uCx.w&&vLW.y>uCy.y)discard;if(a.x<32.76&&a.y<7.24&&vLW.y>uCy.x)discard;}\n#endif\n';
  const feito=new Set();
  function ilumina(m){if(!m||!m.isMeshStandardMaterial||feito.has(m))return;feito.add(m);const ant=m.__obc||(()=>{}),kant=m.customProgramCacheKey,ch=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?kant.call(m):m.__obc?String(ant):'';
    m.onBeforeCompile=function(s,r){ant.call(this,s,r);Object.assign(s.uniforms,U);s.vertexShader='uniform vec3 uOrig;varying vec3 vLW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 lw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlw=instanceMatrix*lw;\n#endif\nvLW=(modelMatrix*lw).xyz-uOrig;}');
      s.fragmentShader='uniform sampler2D uLuzT;uniform float uLuz,uFogo;uniform vec2 uArea;varying vec3 vLW;\n'+CORTE_V+s.fragmentShader.replace('#include <clipping_planes_fragment>',CORTE_F+'#include <clipping_planes_fragment>').replace('#include <emissivemap_fragment>',FR)};
    m.customProgramCacheKey=()=>ch+'|luzA';m.needsUpdate=true}
  scene.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(ilumina)});

  
  const noite=new THREE.Group();novo.add(noite);
  const n=lista.length,P=new Float32Array(n*3),K=new Float32Array(n*3),S=new Float32Array(n*2);const HC={q:[1,.62,.26],f:[.75,.88,1],uv:[.42,.16,1],fogo:[1,.42,.1],v:[.3,1,.5],r:[1,.15,.1],m:[1,.2,.6]};
  lista.forEach((l,i)=>{P.set([l.p.x,l.p.y,l.p.z],i*3);K.set(HC[l.t].map(v=>v*(l.hb??1)),i*3);S.set([l.h??1.6,l.t==='fogo'?1:0],i*2)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('cor',new THREE.BufferAttribute(K,3));g.setAttribute('tam',new THREE.BufferAttribute(S,2));
  const hm=new THREE.ShaderMaterial({uniforms:{esc:{value:600},teto:{value:420},uLuz:U.uLuz,t:{value:0},corte:{value:1e6},cx:U.uCx},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec3 cor;attribute vec2 tam;uniform float esc,t,teto,corte;uniform vec4 cx;varying vec3 vC;void main(){vC=cor;vec4 m=modelViewMatrix*vec4(position,1.);float f=1.+tam.y*(.13*sin(t*11.+position.x)+.09*sin(t*23.+position.z*3.));gl_PointSize=min(teto,tam.x*f*esc/max(1.,-m.z));m.z+=.35;if(position.y>corte&&abs(position.x-cx.x)<cx.z&&abs(position.z-cx.y)<cx.w)gl_PointSize=0.;gl_Position=projectionMatrix*m;if(gl_PointSize==0.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader:'uniform float uLuz;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,3.)*.62+pow(max(0.,1.-d*4.2),2.)*1.5;gl_FragColor=vec4((vC+vec3(pow(max(0.,1.-d*5.),2.)))*a*uLuz,1.);}'});
  const hp=new THREE.Points(g,hm);hp.frustumCulled=false;hp.renderOrder=8;noite.add(hp);

  return {U,hm,CORTE_V,CORTE_F,cortar(v){for(const m of feito){m.defines=m.defines||{};if(v)m.defines.ANDAR=1;else delete m.defines.ANDAR;m.needsUpdate=true}},noite,intensidade(v){U.uLuz.value=v;noite.visible=v>0},anima(t,h,parado){hm.uniforms.t.value=parado?0:t;hm.uniforms.esc.value=h;U.uFogo.value=parado?1:1+.1*Math.sin(t*9.3)+.08*Math.sin(t*17.1+1)+.05*Math.sin(t*31)}}
};

const montarKit=function({hAt,novo,LUZ}){
  let sd=1312;const R=()=>{sd|=0;sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const r=(a,b)=>a+R()*(b-a),pk=a=>a[Math.floor(R()*a.length)],ch=p=>R()<p;
  const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4,UP=new V(0,1,0);
  const FER=[0x9a5e42,0xa86e50,0x7e5846,0x6e4a3a],CHAPA=[0x6d7f86,0x85827a,0x8f7a52,0x6a6d70,0x5a6a5f,0x8a5a48,0x3b3e42],MAD=[0x7a5c40,0x654a32,0x8a6c4c,0x4c3a2b],MADN=[0xa8845a,0x9a774e,0xb8966a],TINTA=[0x9a2a24,0x2b2d30,0xc9c4b4,0xb5316f,0xc79a2c],PANO=[0xa3241f,0x1c1c1e,0xd8cfb8,0x8f2f62,0xc99a45,0x4d5f78,0x5b6b4a,0x6b2420],SACO=[0x96875f,0x857853,0xa3946f],LONA=[0x4b5f70,0x8f2c26,0x4f5f4c,0xad7e50,0x2a2c30],ACO=0x6f7378,ESC=0x232528,CONC=0xa09c92,TIJ=[0x94472f,0x86402b,0xa2543c,0x74382a];
  const PAL={FER,CHAPA,MAD,MADN,TINTA,PANO,SACO,LONA,ACO,ESC,CONC,TIJ};
  
  const TODAS={fixo:{},telhado:{},sub:{}};let L=TODAS.fixo,cor=new THREE.Color();const usar=n=>{L=TODAS[n];uso=n};
  
  const troca=(fn,q)=>(...a)=>{const T=false;if(!T)return fn(...a);if(!mudo){const t=q(...a);if(!t)return fn(...a);for(const o of [].concat(t))T.push({n:o.n,w:o.w,d:o.d,k:o.k||[1,1,1],p:o.p||{},u:uso,m:Array.from(o.F.base.elements)})}mudo++;try{return fn(...a)}finally{mudo--}},hx=c=>'#'+c.toString(16).padStart(6,'0');
  let mudo=0,uso='fixo';const poe=(k,m,c,v=.08,esc=1)=>{cor.set(c);const q=(1+(R()*2-1)*v)*esc;(L[k]||(L[k]=[])).push(mudo?[m,0,0,0,1]:[m,cor.r*q,cor.g*q,cor.b*q])};
  const e=new THREE.Euler(0,0,0,'YXZ'),qq=new Q();
  const quadro=base=>{const F={base,
    p(k,a,y,f,w,h,d,c,ry=0,rx=0,rz=0,v,s){e.set(rx,ry,rz);poe(k,new M().compose(new V(a,y,f),qq.setFromEuler(e),new V(w,h,d)).premultiply(base),c,v,s);return F},
    b(...z){return F.p('box',...z)},
    v(A,B,th,c,k='box',t2=th){const i=new V(...A),d=new V(...B).sub(i),n=d.length();poe(k,new M().compose(i,qq.setFromUnitVectors(UP,d.normalize()),new V(th,n,t2)).premultiply(base),c);return F},
    
    estaca(A,B,th,c,k='box'){F.v(A,B,th,c,k);const i=new V(...A),j=new V(...B),d=j.clone().sub(i).normalize();poe('cone',new M().compose(j,qq.setFromUnitVectors(UP,d),new V(th*.7,th*3.4,th*.7)).premultiply(base),c);return F},
    w(a,y,f){return new V(a,y,f).applyMatrix4(base)},
    
    em(a,y,f,g=0,rx=0,rz=0){return quadro(new M().makeRotationFromEuler(new THREE.Euler(rx,g,rz,'YXZ')).setPosition(a,y,f).premultiply(base))}};return F};
  const solto=(x,y,z,g=0)=>quadro(new M().makeRotationY(g).setPosition(x,y,z));

  
  const tex=(w,h,fn,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
  const tOnd=tex(256,256,(x,w,h)=>{for(let i=0;i<w;i++){const v=205+Math.sin(i/w*Math.PI*2*11)*46;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(i,0,1,h)}
    for(let k=0;k<55;k++){const a=R()*w,b=R()*h*.6-20,q=x.createLinearGradient(0,b,0,b+30+R()*110);q.addColorStop(0,`rgba(125,72,42,${.1+R()*.28})`);q.addColorStop(1,'rgba(120,60,30,0)');x.fillStyle=q;x.fillRect(a,b,1+R()*5,140)}
    for(let k=0;k<26;k++){x.fillStyle=`rgba(92,50,30,${.12+R()*.25})`;x.beginPath();x.ellipse(R()*w,R()<.5?R()*28:h-R()*34,5+R()*22,4+R()*12,0,0,7);x.fill()}for(let k=0;k<12;k++){x.fillStyle='#2a2320';x.beginPath();x.arc(12+R()*232,k%2?10:246,2.4,0,7);x.fill()}});
  const tTab=tex(256,64,(x,w,h)=>{x.fillStyle='#e2dccf';x.fillRect(0,0,w,h);for(let k=0;k<60;k++){x.fillStyle=`rgba(${R()<.6?'60,42,26':'255,245,225'},${.08+R()*.22})`;x.fillRect(R()*w-40,R()*h,60+R()*200,1+R()*2)}for(let k=0;k<4;k++){x.fillStyle='rgba(50,32,18,.6)';x.beginPath();x.ellipse(R()*w,R()*h,7,3.5,0,0,7);x.fill()}x.fillStyle='#2a2522';for(const a of [8,247])for(const b of [14,50])x.fillRect(a,b,3,3)});

  const graos=(x,w,h,n,o)=>{for(let k=0;k<n;k++){const q=R()<.5?255:20;x.fillStyle=`rgba(${q},${q},${q},${R()*o})`;x.fillRect(R()*w,R()*h,1+R()*3,1+R()*3)}};
  const manchas=(x,w,h,n,c,o)=>{for(let k=0;k<n;k++){const a=R()*w,b=R()*h,s=20+R()*90;for(const [dx,dy] of [[0,0],[w,0],[-w,0],[0,h],[0,-h]]){const g=x.createRadialGradient(a+dx,b+dy,1,a+dx,b+dy,s);g.addColorStop(0,`rgba(${c},${o*(.4+.6*((k*.618)%1))})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(0,0,w,h)}}};
  const tTij=tex(512,512,(x,w,h)=>{x.fillStyle='#8d857a';x.fillRect(0,0,w,h);const H=w/16,W=w/8;for(let j=0;j<16;j++)for(let i=-1;i<9;i++){const q=170+((i*37+j*91)%8+8)%8*9,s=((i+8)%8*53+j*17)%11/11;x.fillStyle=s>.86?`rgb(${q*.74},${q*.66},${q*.62})`:`rgb(${q+28},${q*.93},${q*.86})`;x.fillRect(i*W+(j%2?W/2:0)+2,j*H+2,W-4,H-4);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(i*W+(j%2?W/2:0)+2,j*H+2,W-4,2)}graos(x,w,h,5000,.13);manchas(x,w,h,7,'25,20,16',.3)},1);
  const tConc=tex(512,512,(x,w,h)=>{x.fillStyle='#d2cec4';x.fillRect(0,0,w,h);graos(x,w,h,7000,.12);manchas(x,w,h,12,'60,54,44',.17);x.strokeStyle='rgba(40,36,30,.55)';for(let k=0;k<6;k++){x.lineWidth=.8+R()*1.4;x.beginPath();let a=60+R()*390,b=60+R()*390;x.moveTo(a,b);for(let q=0;q<7;q++){a+=(R()-.5)*60;b+=(R()-.5)*60;x.lineTo(a,b)}x.stroke()}},1);
  const tAsf=tex(512,512,(x,w,h)=>{x.fillStyle='#a5a29c';x.fillRect(0,0,w,h);graos(x,w,h,12000,.2);manchas(x,w,h,9,'20,18,16',.42);x.strokeStyle='rgba(15,14,12,.7)';for(let k=0;k<9;k++){x.lineWidth=1+R()*2;x.beginPath();let a=R()*w,b=R()*h;x.moveTo(a,b);for(let q=0;q<9;q++){a+=(R()-.5)*80;b+=(R()-.5)*80;x.lineTo(a,b)}x.stroke()}},1);
  
  const vidraca=(sm,acesa)=>{const g=document.createElement('canvas');g.width=256;g.height=384;const G=g.getContext('2d');G.fillRect(0,0,256,384);
    const t=tex(256,384,(x,w,h)=>{const nx=6,ny=9,a=w/nx,b=h/ny;x.clearRect(0,0,w,h);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const q=R(),X=i*a,Y=j*b;let c=null;
        if(q<sm){if(R()<.55){x.fillStyle='rgba(150,170,172,.95)';x.beginPath();x.moveTo(X,Y);x.lineTo(X+a*R(),Y);x.lineTo(X+a*.2*R(),Y+b*R());x.fill();x.beginPath();x.moveTo(X+a,Y+b);x.lineTo(X+a*R(),Y+b);x.lineTo(X+a,Y+b*R());x.fill()}continue}
        if(q<sm+.1)c=pk(['#8f2c26','#1d1d1f','#b5316f','#c2902c','#3f5a52']);else if(q<sm+.17)c='#9a7a52';else{const v=.55+R()*.4;c=acesa&&R()<.8?`rgb(${150*v+20},${138*v+18},${104*v+16})`:`rgb(${92*v+20},${112*v+22},${114*v+20})`}
        x.fillStyle=c;x.fillRect(X,Y,a,b);if(acesa&&c[0]==='r'){G.fillStyle=`rgba(255,${190+R()*30},120,${.35+R()*.65})`;G.fillRect(X,Y,a,b)}x.fillStyle='rgba(20,18,14,.25)';x.fillRect(X,Y+b*.7,a,b*.3)}
      x.fillStyle='#2c2622';G.fillStyle='#000';for(let i=0;i<=nx;i++){const W=i%3?5:9;x.fillRect(i*a-W/2,0,W,h);G.fillRect(i*a-W/2,0,W,h)}for(let j=0;j<=ny;j++){const W=j%3?5:9;x.fillRect(0,j*b-W/2,w,W);G.fillRect(0,j*b-W/2,w,W)}});
    const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.4,side:THREE.DoubleSide,roughness:.35,metalness:.2,vertexColors:true});if(acesa){m.emissiveMap=new THREE.CanvasTexture(g);m.emissive.set(0xffa040);m.emissiveIntensity=0}return m};
  const rosacea=(()=>{const g=document.createElement('canvas');g.width=g.height=512;const t=tex(512,512,(x,w)=>{x.translate(256,256);const C=['#8f1f1c','#1b1b1d','#d9d0b8','#b5316f','#c2902c'];for(let k=0;k<3;k++)for(let i=0;i<16;i++){const a=i/16*6.283,b=a+.393,r0=[70,130,190][k],r1=[130,190,252][k];if(R()<.13)continue;x.fillStyle=k===1?C[i%2?0:1]:R()<.7?C[(i+k)%2?0:2]:pk(C);x.beginPath();x.arc(0,0,r1,a,b);x.arc(0,0,r0,b,a,true);x.fill()}x.fillStyle='#d9d0b8';x.beginPath();x.arc(0,0,70,0,7);x.fill();x.strokeStyle='#231f1c';for(const q of [70,130,190,250]){x.lineWidth=q>200?14:8;x.beginPath();x.arc(0,0,q,0,7);x.stroke()}x.lineWidth=7;for(let i=0;i<16;i++){const a=i/16*6.283;x.beginPath();x.moveTo(Math.cos(a)*70,Math.sin(a)*70);x.lineTo(Math.cos(a)*250,Math.sin(a)*250);x.stroke()}
      x.fillStyle='#231f1c';x.beginPath();x.arc(0,-10,42,0,7);x.fill();x.fillRect(-24,14,48,36);x.fillStyle='#d9d0b8';for(const s of [-1,1]){x.beginPath();x.arc(s*17,-8,12,0,7);x.fill()}for(let i=-1;i<2;i++)x.fillRect(i*13-2,28,4,22);x.setTransform(1,0,0,1,0,0)});
    const m=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffb070,emissiveIntensity:0,alphaTest:.4,side:THREE.DoubleSide,roughness:.4,vertexColors:true});return m})();

  
  const branca=(q,lo=.8)=>{const n=q.attributes.position,c=new Float32Array(n.count*3);q.computeBoundingBox();const a=q.boundingBox.min.y,b=q.boundingBox.max.y;for(let i=0;i<n.count;i++)c.fill(lo+(1-lo)*(n.getY(i)-a)/(b-a||1),i*3,i*3+3);q.setAttribute('color',new THREE.BufferAttribute(c,3));return q};
  const cubo=()=>branca(new THREE.BoxGeometry(1,1,1).translate(0,.5,0)),plano=()=>branca(new THREE.PlaneGeometry(1,1).translate(0,.5,0),1);
  const rolo=(()=>{const p=[],voltas=5,seg=voltas*9,ra=.42,at=i=>{const k=i/seg,a=k*voltas*Math.PI*2,q=ra*(1+.08*Math.sin(i*2.3));return new V(k*2-1,Math.sin(a)*q,Math.cos(a)*q)};const T=.017,tri=(a,b,c)=>p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    for(let i=0;i<seg;i++){const A=at(i),B=at(i+1),d=B.clone().sub(A).normalize(),n=new V(1,0,0).cross(d).normalize(),m=d.clone().cross(n),an=[0,2.09,4.19].map(w=>n.clone().multiplyScalar(Math.cos(w)*T).addScaledVector(m,Math.sin(w)*T));
      for(let j=0;j<3;j++){const u=an[j],v=an[(j+1)%3],a=A.clone().add(u),b=A.clone().add(v),c=B.clone().add(v),e=B.clone().add(u);tri(a,b,c);tri(a,c,e)}
      if(i%2){const s=.085;tri(A.clone().addScaledVector(n,s),A.clone().addScaledVector(d,T),A.clone().addScaledVector(n,-s));tri(A.clone().addScaledVector(m,s),A.clone().addScaledVector(d,-T),A.clone().addScaledVector(m,-s))}}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.computeVertexNormals();return branca(q,1)})();
  const roloL=(()=>{const p=[],n=30,at=i=>{const a=i/n*5*Math.PI*2;return new V(i/n*2-1,Math.sin(a)*.42,Math.cos(a)*.42)};for(let i=0;i<n;i++){const A=at(i),B=at(i+1),w=.028;p.push(A.x-w,A.y,A.z,A.x+w,A.y,A.z,B.x+w,B.y,B.z,A.x-w,A.y,A.z,B.x+w,B.y,B.z,B.x-w,B.y,B.z)}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.computeVertexNormals();return branca(q,1)})();
  const base={vertexColors:true,roughness:.93,metalness:.02};
  
  const mundial=(t,esc,o={})=>{const m=new THREE.MeshStandardMaterial({...base,map:t,bumpMap:t,bumpScale:o.b??1.5,roughness:o.r??.95});m.onBeforeCompile=s=>{
      s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_INSTANCING
{vec3 wp=(instanceMatrix*vec4(position,1.)).xyz,wn=abs(normalize(mat3(instanceMatrix)*normal));vMapUv=(wn.y>.65?wp.xz:(wn.x>wn.z?wp.zy:wp.xy))*${esc.toFixed(4)};vBumpMapUv=vMapUv;}
#endif`);
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
diffuseColor.rgb*=mix(${(o.m0??.62).toFixed(2)},1.18,texture2D(map,vMapUv*.093+.37).g);`)};m.customProgramCacheKey=()=>'mundo'+esc+(o.m0||'');return m};
  const mat=new THREE.MeshStandardMaterial(base),mTij=mundial(tTij,1/2.1),mConc=mundial(tConc,1/5,{m0:.82}),mAsf=mundial(tAsf,1/7,{b:2});
  const tAzu=tex(256,256,(x,w,h)=>{x.fillStyle='#6f6c64';x.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const q=205+((i*5+j*11)%7)*7;x.fillStyle=(i*7+j*3)%19===0?'#8d8a80':`rgb(${q},${q},${q-8})`;x.fillRect(i*32+1.5,j*32+1.5,29,29)}graos(x,w,h,900,.12)},1),mAzu=mundial(tAzu,1/1.6,{m0:.8}),tPis=tex(256,256,(x,w,h)=>{x.fillStyle='#8e8c88';x.fillRect(0,0,w,h);for(let j=0;j<16;j++)for(let i=0;i<16;i++){x.save();x.translate(i*16+8,j*16+8);x.rotate((i+j)%2?.785:-.785);x.fillStyle='#bdbbb6';x.fillRect(-6,-1.6,12,3.2);x.restore()}graos(x,w,h,1500,.15)},1),mPis=mundial(tPis,1/2,{m0:.96});
  const G={box:[cubo(),mat],ond:[cubo(),new THREE.MeshStandardMaterial({...base,map:tOnd,roughness:.75,metalness:.15})],tab:[cubo(),new THREE.MeshStandardMaterial({...base,map:tTab})],
    cone:[branca(new THREE.ConeGeometry(1,1,5).translate(0,.5,0)),mat],pir:[branca(new THREE.ConeGeometry(.7071,1,4,1).rotateY(Math.PI/4).translate(0,.5,0)),new THREE.MeshStandardMaterial({...base,map:tOnd,flatShading:true})],cil:[branca(new THREE.CylinderGeometry(1,1,1,10).translate(0,.5,0)),mat,branca(new THREE.CylinderGeometry(1,1,1,6).translate(0,.5,0))],pneu:[branca(new THREE.TorusGeometry(.33,.14,6,12).rotateX(Math.PI/2)),mat,branca(new THREE.TorusGeometry(.33,.14,3,7).rotateX(Math.PI/2))],
    rolo:[rolo,new THREE.MeshStandardMaterial({...base,side:THREE.DoubleSide,roughness:.5,metalness:.35}),roloL],ico:[branca(new THREE.IcosahedronGeometry(1,0),.6),new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}),branca(new THREE.OctahedronGeometry(1.05,0),.6)],
    tij:[cubo(),mTij],conc:[cubo(),mConc],asf:[cubo(),mAsf],azu:[cubo(),mAzu],pis:[cubo(),mPis],cilt:[branca(new THREE.CylinderGeometry(.86,1,1,24).translate(0,.5,0),.95),mTij],
    vid0:[plano(),vidraca(.16)],vid1:[plano(),vidraca(.42)],vidA:[plano(),vidraca(.1,1)],rosa:[plano(),rosacea]};
  
  {const s=new THREE.Shape();for(let i=0;i<=36;i++){const a=i/36*6.283,q=i%2?.82:1;i?s.lineTo(Math.cos(a)*q,Math.sin(a)*q):s.moveTo(q,0)}const h=new THREE.Path();h.absarc(0,0,.13,0,6.283,true);s.holes.push(h);G.serra=[branca(new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),1),new THREE.MeshStandardMaterial({...base,roughness:.45,metalness:.4})];
    const t=new THREE.Shape();t.absarc(0,0,1,0,6.283);const b=new THREE.Path();b.absarc(0,0,.8,0,6.283,true);t.holes.push(b);G.tubo=[branca(new THREE.ExtrudeGeometry(t,{depth:1,bevelEnabled:false,curveSegments:10}),1),mConc]}
  
  const recorte=(nome,pts,furos,d=.6,m=mTij)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));for(const f of furos)s.holes.push(f);G[nome]=[branca(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8}).translate(0,0,-d),.86),m]};
  const furo={ret:(x,y,w,h)=>new THREE.Path([[x-w/2,y],[x-w/2,y+h],[x+w/2,y+h],[x+w/2,y]].map(p=>new THREE.Vector2(...p))),
    arco:(x,y,w,h)=>{const p=new THREE.Path();p.moveTo(x-w/2,y);p.lineTo(x-w/2,y+h-w/2);p.absarc(x,y+h-w/2,w/2,Math.PI,0,true);p.lineTo(x+w/2,y);p.closePath();return p},
    circ:(x,y,q)=>{const p=new THREE.Path();p.absarc(x,y,q,0,Math.PI*2,true);return p},
    rombo:(x,y,w,h)=>{const n=17,p=[];for(let i=0;i<n;i++){const a=-i/n*6.283,k=.72+R()*.36;p.push(new THREE.Vector2(x+Math.round(Math.cos(a)*w/2*k/.26)*.26,y+Math.round(Math.sin(a)*h/2*k/.13)*.13))}return new THREE.Path(p)}};

  
  const fumaca=[],solda=[],chamas=[];
  const vaso=(F,a,y,f,n=2)=>{F.b(a,y,f,.2+n*.22,.2,.24,pk([0x9a5a3c,0x7a5a40,0x4f6b52,0xb0a890]));for(let i=0;i<n+1;i++)F.p('ico',a+(i-n/2)*.24,y+.32+r(0,.12),f+r(-.05,.05),r(.13,.22),r(.14,.3),r(.13,.2),pk([0x5c7c3c,0x4d6d38,0x7a9446,0x6a8a50]),r(0,3))};
  const varal=(F,a0,a1,y,f)=>{F.v([a0,y,f],[a1,y,f],.02,ESC);for(let a=a0+.25;a<a1-.2;a+=r(.38,.62)){const h=r(.4,.8);F.b(a,y-h,f,r(.28,.46),h,.025,pk(PANO),r(-.12,.12),r(-.08,.08),r(-.04,.04))}};
  const saco=(F,a,y,f,n,m)=>{for(let j=0;j<m;j++)for(let i=0;i<n-j;i++)F.b(a+(i-(n-j-1)/2)*.68,y+j*.25,f+r(-.05,.05),.66,.27,.4,pk(SACO),r(-.1,.1),0,r(-.05,.05))};
  const sag=(F,A,Z,th,c,q=.6,n=6)=>{let p=A;for(let i=1;i<=n;i++){const t=i/n,z=[0,1,2].map(j=>A[j]+(Z[j]-A[j])*t);z[1]-=q*4*t*(1-t);F.v(p,z,th,c);p=z}};
  const escada=(F,a,y0,y1,f0,f1)=>{for(const s of [-.22,.22])F.v([a+s,y0,f0],[a+s,y1+.6,f1],.06,pk(MADN));for(let y=.3;y<y1-y0;y+=.36){const t=y/(y1-y0+.6);F.b(a,y0+y,f0+(f1-f0)*t,.46,.05,.05,pk(MADN))}};
  
  function planta(partes,ralo){const p=[],c=[];let nf=0;const tri=(a,b,d,k0,k1,k2)=>{for(const [v,k] of [[a,k0],[b,k1],[d,k2]]){p.push(v.x,v.y,v.z);c.push(...k)}};
    const col=(h,q)=>{cor.set(h);return [cor.r*q,cor.g*q,cor.b*q]};
    const folha=(o,ang,len,larg,ini,cai,h,n=3)=>{if(ralo){if(nf++%2)return;n=n>2?2:1;larg*=1.5}const d=new V(Math.cos(ang),0,Math.sin(ang)),s=new V(-d.z,0,d.x);let q=o.clone(),t=ini,ant=null;for(let i=0;i<=n;i++){const u=i/n,w=larg*Math.sin(Math.PI*Math.min(.98,.18+u*.82))/2,a=q.clone().addScaledVector(s,w),b=q.clone().addScaledVector(s,-w),k=col(h,.55+.5*u);if(ant){tri(ant[0],a,b,ant[2],k,k);tri(ant[0],b,ant[1],ant[2],k,ant[2])}ant=[a,b,k];q=q.clone().addScaledVector(d,Math.cos(t)*len/n).add(new V(0,Math.sin(t)*len/n,0));t-=cai/n}};
    const talo=(o,h,w,cr)=>{for(let k=0;k<3;k++){const a=k*2.09,b=a+2.09,A=new V(o.x+Math.cos(a)*w,o.y,o.z+Math.sin(a)*w),C=new V(o.x+Math.cos(b)*w,o.y,o.z+Math.sin(b)*w),U=A.clone(),W=C.clone();U.y+=h;W.y+=h;const x=col(cr,.7),y=col(cr,1);tri(A,U,W,x,y,y);tri(A,W,C,x,y,x)}};
    partes({folha,talo,tri,col,V});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g}
  const O=(y=0,x=0,z=0)=>new V(x,y,z),pm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide});
  {const f=({folha})=>{for(let i=0;i<9;i++)folha(O(0,Math.cos(i)*.04,Math.sin(i)*.04),i*2.4,.42+.1*(i%3),.05,1.45-.2*(i%3),.9,0x6f9a48,2)};G.tufo=[planta(f),pm,planta(f,1)]}
  {const f=({folha})=>{for(let i=0;i<9;i++){const a=i*2.4,q=.12+.055*i;folha(O(.05+.05*(i%3),Math.cos(a)*q,Math.sin(a)*q),a+.5,.28,.29,.7,1.1,0x5f8a40,2)}};G.rama=[planta(f),pm,planta(f,1)]}
  {const f=({folha})=>{for(let i=0;i<8;i++)folha(O(),i*2.4,.36,.26,1.25-(i%2)*.35,1.3,0x7d9f5c);for(let i=0;i<4;i++)folha(O(.04),i*1.57+.4,.24,.2,1.5,.7,0xa8c07a)};G.couve=[planta(f),pm,planta(f,1)]}
  {const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#d8d2c8';x.fillRect(0,0,256,256);for(let k=0;k<2600;k++){const q=R()<.5?30:250;x.fillStyle=`rgba(${q},${q*.85},${q*.7},${R()*.22})`;x.beginPath();x.arc(R()*256,R()*256,R()*3.4,0,7);x.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;G.terra=[G.box[0],new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:3,vertexColors:true,roughness:1})]}
  const g=hAt,VERN=[0x7a2a24,0x4d5f6b,0xb8b3a5,0x55604a,0xa3823f,0x2f3339,0x73787a,0x7a2552,0x8f5a3a],MIL=0x4f5640;
  
  const pinta=(q,lo=.72)=>{const n=q.attributes.position,c=new Float32Array(n.count*3);q.computeBoundingBox();const a=q.boundingBox.min.y,b=q.boundingBox.max.y;for(let i=0;i<n.count;i++)c.fill(lo+(1-lo)*(n.getY(i)-a)/(b-a||1),i*3,i*3+3);q.setAttribute('color',new THREE.BufferAttribute(c,3));return q};
  const solido=(v,f)=>{const p=[];for(const q of f)for(let i=1;i<q.length-1;i++)for(const k of [q[0],q[i],q[i+1]])p.push(...v[k]);const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const u=[];for(let i=0;i<p.length;i+=3)u.push(p[i]+.5+p[i+2]*.3,p[i+1]);b.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));b.computeVertexNormals();return pinta(b)};
  G.cab=[solido([[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-.42,1,-.3],[.42,1,-.3],[.42,1,.24],[-.42,1,.24]],[[3,2,6,7],[1,0,4,5],[0,3,7,4],[2,1,5,6],[7,6,5,4],[0,1,2,3]]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.25,side:THREE.DoubleSide})];
  const pano=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#e6e3da';x.fillRect(0,0,256,256);for(let i=0;i<256;i+=4){x.fillStyle=`rgba(0,0,0,${R()*.07})`;x.fillRect(i,0,2,256);x.fillRect(0,i,256,1)}for(let k=0;k<26;k++){const a=R()*256,b=R()*256,s=12+R()*50,h=x.createRadialGradient(a,b,1,a,b,s);h.addColorStop(0,`rgba(74,60,40,${.08+R()*.2})`);h.addColorStop(1,'rgba(74,60,40,0)');x.fillStyle=h;x.fillRect(a-s,b-s,s*2,s*2)}x.strokeStyle='rgba(40,34,26,.4)';x.setLineDash([5,4]);for(const q of [64,192]){x.beginPath();x.moveTo(q,0);x.lineTo(q,256);x.stroke()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.95,side:THREE.DoubleSide})})();
  G.tenda=[solido([[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[0,1,-.5],[0,1,.5]],[[0,3,5,4],[2,1,4,5],[1,0,4],[3,2,5]]),pano];
  G.domo=[pinta(new THREE.SphereGeometry(1,12,6,0,6.2832,0,Math.PI/2)),pano];G.pano=[G.box[0],pano];
  G.lq=[G.box[0],new THREE.MeshStandardMaterial({color:0xfff0d2,emissive:0xffa64a,emissiveIntensity:0,roughness:.4})];G.lf=[G.box[0],new THREE.MeshStandardMaterial({color:0xf2f7ff,emissive:0xcfe4ff,emissiveIntensity:0,roughness:.4})];G.luv=[G.box[0],new THREE.MeshStandardMaterial({color:0xcbbdf0,emissive:0x7436ff,emissiveIntensity:0,roughness:.3})];G.brasa=[G.box[0],new THREE.MeshStandardMaterial({color:0x2a1a12,emissive:0xff4a10,emissiveIntensity:1.4,roughness:1})];
  G.aro=[pinta(new THREE.TorusGeometry(.32,.028,5,16).rotateX(Math.PI/2),.9),G.box[1]];

  
  
  const lugar=(x,z,a=0,dy=0,reto=false)=>{const n=reto?new V(0,1,0):new V(g(x-1.5,z)-g(x+1.5,z),3,g(x,z-1.5)-g(x,z+1.5)).normalize(),xa=new V(Math.cos(a),0,-Math.sin(a));xa.addScaledVector(n,-xa.dot(n)).normalize();const za=xa.clone().cross(n);return quadro(new M().makeBasis(xa,n,za).setPosition(x,g(x,z)+dy,z))};
  const F0=quadro(new M());
  const luz=(F,a,y,f,t='q',raio=9,i=.75,h=1.5,hb=1)=>LUZ.push({p:F.w(a,y,f),t,r:raio,i,h,hb});
  const chao=(x0,x1,z0,z1,c,q=2.5,k='terra')=>{const nx=Math.max(1,Math.round((x1-x0)/q)),nz=Math.max(1,Math.round((z1-z0)/q)),w=(x1-x0)/nx,d=(z1-z0)/nz;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*w,z=z0+(j+.5)*d;F0.p(k,x,g(x,z)-.1,z,w*1.03,.16,d*1.03,c,0,-Math.atan2(g(x,z+1)-g(x,z-1),2),Math.atan2(g(x+1,z)-g(x-1,z),2),.07)}};
  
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

  
  const cones=[];
  function poste(x,z,a=0,tipo=0,t='q'){const F=lugar(x,z,a,0,true),h=5.2;
    if(tipo===0){F.v([0,-.3,0],[r(-.06,.06),h+.7,0],.2,pk(MAD));F.v([0,h-.7,0],[1,h+.05,0],.07,pk(MADN));F.v([0,h+.1,0],[1.35,h+.1,0],.09,pk(MADN));F.p('cone',1.25,h-.28,0,.44,.32,.44,ch(.5)?0x4f6b52:0x7d8186);F.p('lq',1.25,h-.34,0,.2,.09,.2,0xffffff);F.b(0,1.6,.13,.3,.42,.14,0x8d9094);F.v([0,2,.12],[0,h,.12],.03,ESC);luz(F,1.25,h-.5,0,t,14,.95,2.4);cones.push([F.w(1.25,h-.35,0),t,h-.4,3]);}
    else if(tipo===1){F.p('cil',0,-.2,0,.09,h+1.1,.09,0x75797a);F.p('cil',0,-.1,0,.17,.7,.17,0x5b5f60);F.v([0,h+.8,0],[1.5,h+1,0],.07,0x75797a);F.b(1.6,h+.88,0,.75,.14,.3,0x8d9294);F.p('lf',1.6,h+.84,0,.6,.05,.22,0xffffff);if(ch(.6))F.p('ond',0,2.2,.13,.7,.5,.03,pk(FER));luz(F,1.6,h+.6,0,'f',16,.85,2.4);cones.push([F.w(1.6,h+.8,0),'f',h+.6,3.8])}
    else{for(const q of [0,2.09,4.19])F.v([Math.cos(q)*.7,0,Math.sin(q)*.7],[0,1.6,0],.05,ACO);F.v([0,.8,0],[0,3.4,0],.06,ACO);for(const s of [-.32,.32]){F.b(s,3.3,.05,.48,.34,.14,0xb59550,0,.45,0);F.p('lf',s,3.33,.14,.4,.27,.03,0xffffff,0,.45,0)}luz(F,0,3.3,2.2,'f',12,.95,2.2)}}
  
  const calha=(F,a,y,f,w,ry=0,raio=9,i=.9)=>{const k=Math.cos(ry),s=Math.sin(ry);F.b(a,y+.1,f,w+.14,.07,.34,0x55595c,ry);for(const q of [-.09,.09])F.p('luv',a+s*q,y+.02,f+k*q,w,.06,.06,0xffffff,ry);for(const q of [-1,1])F.b(a+k*q*(w/2+.03),y,f-s*q*(w/2+.03),.06,.12,.32,ESC,ry);const n=Math.max(1,Math.round(w/1.2));for(let j=0;j<n;j++){const u=(j+.5-n/2)*w/n;LUZ.push({p:F.w(a+k*u,y,f-s*u),t:'uv',r:j===Math.floor(n/2)?raio:.1,i:j===Math.floor(n/2)?i:0,h:1.7,hb:.75})}};
  
  const festao=(A,Z,n,q=.9)=>{sag(F0,A,Z,.03,0x26241f,q,Math.max(6,n));for(let i=1;i<n;i++){const t=i/n,p=[0,1,2].map(j=>A[j]+(Z[j]-A[j])*t);p[1]-=q*4*t*(1-t)+.1;F0.p('lq',p[0],p[1]-.08,p[2],.1,.13,.1,0xffffff);LUZ.push({p:new V(...p),t:'q',r:i%2?6.5:.1,i:i%2?.5:0,h:.95})}};

  
  const PLA=[];const placa=(F,a,y,f,w,t,fu='#e6dfca',te='#33291e',o={})=>{PLA.push([F,a,y,f,w,t,fu,te,o.rz??r(-.04,.04),o.ry??0]);F.p('tab',a,y-w*.0625*1.12,f-.04,w*1.05,w*.14,.05,pk(MAD),o.ry??0,0,0);if(o.pe){for(const s of [-1,1])F.v([a+s*w*.36,-.1,f-.06],[a+s*w*.36,y+.1,f-.06],.08,pk(MAD))}};

  
  const roda=(F,a,f,s=1,y=.34)=>{F.p('pneu',a,y*s,f,.72*s,1.25*s,.72*s,0x232427,0,0,Math.PI/2);F.p('cil',a-.1*Math.sign(a),y*s,f,.17*s,.2*s,.17*s,0x9a9d9e,0,0,Math.PI/2*-Math.sign(a))};
  
  function carro(x,z,a,o={}){const F=o.F||lugar(x,z,a),c=o.c??pk(VERN),van=o.t==='van',pic=o.t==='pickup',L=van?4.9:pic?5.1:4.2,W=van?1.95:1.8,y=.38+(o.alto||0),ch2=o.sucata;
    for(const s of [-1,1])for(const [i,q] of [[0,L*.31],[1,-L*.31]]){if(ch2&&ch(.5)){F.b(s*(W/2-.2),0,q,.4,.3,.35,pk(TIJ))}else roda(F,s*(W/2-.08),q,1+(o.alto||0)*.6)}
    F.b(0,y,0,W,.42,L,c);F.b(0,y-.12,0,W-.3,.14,L-.4,ESC);for(const s of [-1,1])for(const q of [L*.31,-L*.31])F.b(s*(W/2-.02),y-.05,q,.1,.42,.86,0x17181a);
    for(const s of [-1,1]){F.b(0,y+.02,s*(L/2+.03),W*.98,.2,.14,s>0?0x6f7376:0x595c5e);for(const q of [-1,1]){if(s>0)F.p('lf',q*W*.36,y+.24,L/2+.01,.34,.15,.04,0xffffff);else F.b(q*W*.38,y+.24,-L/2-.01,.24,.13,.04,0xa3271f)}F.b(s*(W/2+.02),y+.27,0,.02,.03,L*.4,ESC);F.b(s*(W/2+.13),y+.52,L*.16,.18,.13,.1,c)}F.b(0,y+.22,L/2+.02,W*.42,.13,.03,ESC);
    if(van){F.p('cab',0,y+.42,-.1,W,1.05,L*1.0,0x1c2227);F.b(0,y+.42,-L*.19,W-.02,1.02,L*.6,c);F.b(0,y+1.44,-L*.1,W*.9,.07,L*.78,c);for(const s of [-1,1]){F.b(s*W/2,y+.78,-L*.02,.03,.42,.8,0x20282d);F.b(s*(W/2+.01),y+.45,-L*.2,.02,.9,.03,ESC)}F.b(0,y+.42,L*.4,W*.94,.14,L*.18,c)}
    else if(pic){F.p('cab',0,y+.42,.35,W*.96,.72,1.75,0x1c2227);F.b(0,y+1.12,.3,W*.76,.05,.95,c);F.b(0,y+.42,L*.36,W*.94,.13,L*.25,c);F.b(0,y+.42,-L*.29,W,.05,L*.4,ESC);for(const s of [-1,1])F.b(s*(W/2-.04),y+.42,-L*.29,.08,.42,L*.4,c);F.b(0,y+.42,-L/2+.05,W,.42,.08,c);if(!o.vazio){pilhaCarga(F,0,y+.47,-L*.29)}}
    else{F.p('cab',0,y+.42,-.25,W*.96,.62,2.5,0x1c2227);F.b(0,y+1.03,-.32,W*.79,.05,1.33,c);if(!o.capo)F.b(0,y+.42,L*.34,W*.93,.07,L*.29,c);else{F.b(0,y+.44,L*.2,W*.93,.05,1.15,c,0,-1,0);F.b(0,y+.42,L*.34,.8,.22,.7,0x55585a);F.b(.2,y+.62,L*.33,.35,.12,.3,0xb59550)}F.b(0,y+.42,-L*.41,W*.93,.07,L*.17,c)}
    const T=y+(van?1.52:pic?1.17:1.08);
    if(o.blind){for(const s of [-1,1]){F.p('ond',s*(W/2+.05),y+.02,-.1,.04,.5,L*.6,pk(FER),0,0,s*.04);for(let i=0;i<5;i++)F.v([s*(W/2+.02),y+.45,-.9+i*.4],[s*W*.43,T,-.85+i*.36],.035,pk(FER))}for(let i=0;i<5;i++)F.v([-.6+i*.3,y+.47,L*.22],[-.5+i*.25,T,L*.1],.03,pk(FER));for(const s of [-1,1]){F.v([s*.6,y-.1,L/2+.25],[s*.55,y+.75,L/2+.2],.08,ACO);F.v([s*.6,y-.05,L/2+.25],[s*.4,y-.15,L/2-.3],.07,ACO)}for(const h of [0,.35,.7])F.v([-.75,y+h,L/2+.25],[.75,y+h,L/2+.25],.07,ACO);for(let i=0;i<5;i++)F.p('cone',-.6+i*.3,y+.05,L/2+.27,.05,.42,.05,pk(FER),0,1.45,0);for(const s of [-.45,0,.45]){F.b(s,T+.05,.35,.28,.16,.1,ESC);F.p('luv',s,T+.08,.41,.22,.1,.03,0xffffff)}}
    if(o.teto){for(const s of [-1,1])F.v([s*W*.36,T+.06,-1],[s*W*.36,T+.06,.5],.04,ESC);for(let i=0;i<4;i++)F.p(ch(.5)?'pano':'box',r(-.4,.4),T+.08+(i>2?.25:0),-.9+i*.38,r(.5,.8),r(.2,.35),r(.35,.5),pk([...PANO,...MADN]),r(-.2,.2));if(ch(.5))F.p('pneu',.3,T+.2,-1.05,.9,1,.9,0x232427)}
    if(ch2){for(let i=0;i<4;i++)F.b(r(-W/2,W/2),y+r(.1,.42),r(-L/2,L/2),r(.3,.9),.03,r(.3,.7),pk(FER));for(let i=0;i<4;i++)F.p('rama',r(-1,1),.02,r(-2,2),1.6,1.3,1.6,0xc6d2a4)}return F}
  function pilhaCarga(F,a,y,f){for(let i=0;i<5;i++)F.b(a+r(-.5,.5),y+(i>3?.35:0),f+r(-.6,.6),r(.35,.6),r(.3,.45),r(.35,.6),pk([...MADN,...SACO,...PANO]),r(-.3,.3))}
  
  function caminhao(x,z,a,o={}){const F=lugar(x,z,a),c=o.c??pk(VERN);for(const s of [-1,1])for(const q of [2.6,-1.3,-2.5])roda(F,s*1.05,q,1.45);F.b(0,.75,-.2,2,.25,7.4,ESC);F.b(0,.85,2.9,2.25,1,1.9,c);F.p('cab',0,1.85,2.75,2.2,.95,2,0x1c2227);F.b(0,2.78,2.65,1.8,.06,1.1,c);F.b(0,.6,3.95,2.3,.35,.2,0x6f7376);for(const s of [-1,1]){F.p('lf',s*.85,1.05,3.87,.34,.24,.05,0xffffff);F.v([s*1.15,1.8,3.5],[s*1.35,2.3,3.7],.04,ESC);F.b(s*1.36,2,3.7,.06,.5,.3,ESC)}for(let i=0;i<4;i++)F.b(0,1.05+i*.15,3.87,1.1,.05,.04,ESC);
    F.p('tab',0,1.02,-1.3,2.35,.1,4.7,pk(MADN));if(o.bau){F.b(0,1.1,-1.3,2.35,2.1,4.7,o.bau);for(let i=0;i<9;i++)for(const s of [-1,1])F.b(s*1.19,1.12,-3.4+i*.53,.04,2.05,.07,o.bau,0,0,0,.05,.8);F.p('ond',1.22,1.3,-1.6,.04,1.2,1.5,pk(FER))}else{for(const s of [-1,1])for(let i=0;i<2;i++)F.p('tab',s*1.15,1.12+i*.32,-1.3,.06,.27,4.7,pk(MAD));const l=o.lona??MIL;for(let i=0;i<5;i++){const q=-3.5+i*1.1;F.v([-1.12,1.1,q],[-1.05,2.6,q],.05,ACO);F.v([1.12,1.1,q],[1.05,2.6,q],.05,ACO);F.v([-1.05,2.6,q],[0,2.95,q],.05,ACO);F.v([1.05,2.6,q],[0,2.95,q],.05,ACO)}for(const s of [-1,1]){F.p('pano',s*.56,2.78,-1.3,1.2,.04,4.6,l,0,0,-s*.32);F.p('pano',s*1.13,1.75,-1.7,.04,.9,3.8,l)}}return F}
  function moto(x,z,a){const F=lugar(x,z,a),c=pk(VERN);for(const q of [-.65,.68]){F.p('pneu',0,.33,q,.75,.6,.75,0x232427,0,0,Math.PI/2);F.p('cil',.05,.33,q,.09,.1,.09,ACO,0,0,Math.PI/2)}F.b(0,.42,0,.28,.32,.5,0x55585a);F.b(0,.78,.18,.26,.22,.45,c);F.b(0,.78,-.35,.27,.1,.65,ESC);F.v([0,.33,.68],[0,1,.45],.06,ACO);F.v([-.34,1.03,.42],[.34,1.03,.42],.035,ESC);F.v([0,.33,-.65],[0,.55,0],.06,ACO);F.p('lf',0,.85,.6,.16,.16,.08,0xffffff);F.v([.12,.32,-.7],[.12,.32,.1],.08,0x9a9d9e);F.b(0,.62,-.75,.4,.3,.3,pk(PANO))}
  
  function onibus(x,z,a,c,c2,o={}){const F=o.F||lugar(x,z,a),L=10.5;for(const s of [-1,1])for(const q of [3.2,-3])roda(F,s*1.1,q,1.4);F.b(0,.55,0,2.45,1.05,L,c);F.b(0,1.6,0,2.46,.16,L,c2);F.b(0,1.76,0,2.36,.85,L-.2,0x1b2126);F.b(0,2.6,0,2.45,.4,L,c2);F.b(0,3,0,2.2,.08,L-.6,c2);for(const s of [-1,1]){for(let i=0;i<=8;i++)F.b(s*1.2,1.74,-L/2+.15+i*(L-.3)/8,.07,.88,.13,c2);for(let i=0;i<8;i++)if(ch(.45))F.p('pano',s*1.19,1.8,-L/2+.8+i*(L-.3)/8,.03,.75,1,pk(PANO));else if(ch(.45))F.p('lq',s*1.175,1.8,-L/2+.8+i*(L-.3)/8,.02,.72,1,0xffffff);F.p('lf',s*.9,.85,L/2+.02,.34,.24,.05,0xffffff)}F.b(0,1.85,L/2-.02,2.1,.8,.06,0x20282d);F.b(0,.5,L/2+.05,2.4,.28,.12,ESC);F.b(1.24,.6,3.9,.04,1.95,.95,ESC);
    luz(F,2.4,2.2,0,'q',7,.5,.1);if(o.toldo){F.p('pano',2.35,2.55,-1,2.4,.04,5.6,o.toldo,0,0,-.12);for(const q of [-3.7,1.7])F.v([3.5,0,q],[3.5,2.42,q],.06,pk(MAD));F.p('tab',2.3,.02,-1,2.3,.08,5.2,pk(MADN));cadeira(F,2.6,.1,-2.4,1.4);cadeira(F,2.6,.1,-1.2,1.7);mesa(F,2.5,.4,.9,.7);vaso(F,2,.1,1.3,3);vaso(F,1.6,.1,-3.4,3);F.p('lq',3.3,2.2,-1,.12,.16,.12,0xffffff);luz(F,3.3,2.2,-1,'q',7,.7,1.3)}if(o.teto){for(let i=0;i<5;i++)F.b(r(-.6,.6),3.08,-4+i*1.7,r(.7,1.2),r(.3,.5),r(.7,1.1),pk([...MADN,...PANO]),r(-.2,.2));F.b(0,3.1,3.6,1.6,.05,1,0x1d2c48,0,.25,0)}return F}
  
  function trailer(x,z,a,c){const F=lugar(x,z,a);for(const s of [-1,1])roda(F,s*1,0,1);F.b(0,.45,0,2.2,1.9,4.6,0xd6d1c2);F.b(0,.95,0,2.22,.3,4.62,c);F.b(0,2.35,0,2,.14,4.2,0xc4c0b2);for(const q of [-1.4,1.3]){F.b(1.11,1.35,q,.03,.65,1,0x20282d);F.p(ch(.6)?'lq':'pano',1.12,1.38,q,.02,.58,.9,0xffffff);F.p('ond',1.45,2.05,q,.75,.03,1.2,pk(FER),0,0,-.35)}F.b(1.12,.5,-.05,.03,1.65,.7,0x8a8576);F.b(1.35,.15,-.05,.5,.2,.7,pk(MADN));F.v([0,.45,2.3],[0,.35,3.3],.1,ESC);F.b(0,0,3.3,.3,.35,.3,CONC);F.p('cil',.6,2.45,-1.4,.07,.7,.07,0x4a4642);luz(F,1.8,1.7,0,'q',6,.6,.8);
    F.p('pano',2.35,2.2,.2,2.3,.04,3.6,pk(LONA),0,0,-.1);for(const q of [-1.5,1.9])F.v([3.4,0,q],[3.4,2.08,q],.05,ACO);cadeira(F,2.4,0,-.9,1.4);cadeira(F,2.5,0,1.5,1.9);mesa(F,2.6,.3,.7,.6);lampiao(F,2.6,.76,.3);vaso(F,1.6,0,-2,3);galao(F,1.7,0,2.2);return F}
  
  function casaC(x,z,a,c,dois){const F=lugar(x,z,a,0,true);const um=(y,cc)=>{F.b(0,y-.3,0,6.1,2.9,2.44,cc);for(let i=0;i<13;i++)for(const s of [-1,1])F.b(-2.9+i*.483,y,s*1.24,.1,2.5,.05,cc,0,0,0,.05,.82);F.b(-1.7,y+.05,1.27,.95,2.05,.06,pk([0x7a5a3e,0x5f7f86,0xd3cdbd]));F.b(1,y+.95,1.27,1.8,1.05,.05,0x20282d);F.p(ch(.7)?'lq':'pano',1,y+1,1.3,1.65,.92,.02,0xffffff);for(const q of [.1,1,1.9])F.b(q,y+.92,1.32,.06,1.1,.04,0xd8d4c8);F.p('ond',-.2,y+2.35,1.9,5,.04,1.5,pk(FER),0,.14,0)};um(.3,c);F.b(0,-.4,0,6.2,.6,2.5,CONC);F.p('tab',-.3,.12,2.1,5.2,.1,1.7,pk(MADN));for(const q of [-2.4,2])F.v([q,0,2.7],[q,2.55,2.6],.08,pk(MAD));vaso(F,2,.22,1.6,3);cadeira(F,-.4,.22,2.2,.2);F.p('lq',-1.05,2.2,1.4,.14,.16,.1,0xffffff);luz(F,-1,2.2,1.8,'q',7,.8,1.4);if(dois){um(3,dois);F.p('tab',-.3,2.98,1.8,6,.08,1.2,pk(MADN));for(let i=0;i<7;i++)F.v([-3.1+i*.95,3,2.4],[-3.1+i*.95,4,2.4],.05,pk(MADN));F.v([-3.1,4,2.4],[2.6,4,2.4],.06,pk(MADN));escada(F,2.9,.2,3,3.1,2.3);luz(F,-1,4.8,1.8,'q',6,.6,1.3);F.p('lq',-1.05,4.9,1.4,.14,.16,.1,0xffffff)}F.p('cil',2.4,dois?5.9:3.2,-.6,.09,.9,.09,0x4a4642);fumaca.push(F.w(2.4,(dois?6.8:4.1),-.6));return F}

  
  function barraca(x,z,a,t,o={}){const F=lugar(x,z,a),c=o.c??pk([...LONA,MIL,0xa56a44,0x6f6a8a,0x8d8a7c]);
    if(t==='canadense'){const w=2.4,d=3.1,h=1.75;F.p('tenda',0,0,0,w,h,d,c);F.p('tenda',0,.02,d/2+.01,w*.42,h*.7,.03,0x17181a);F.p('pano',.42,.05,d/2+.22,.5,1.1,.03,c,.9,0,-.3);for(const s of [-1,1]){F.v([0,h,s*d/2],[0,.05,s*(d/2+1.3)],.02,0xc0ad82);F.v([s*w/2,.12,1],[s*(w/2+.7),0,1.2],.02,0xc0ad82);F.v([s*w/2,.12,-1],[s*(w/2+.7),0,-1.2],.02,0xc0ad82)}F.p('pano',0,.0,d/2+.75,1.3,.03,.9,pk(PANO),r(-.1,.1));if(ch(.5))F.p('pano',.3,h*.45,-.4,.7,.02,.7,pk(PANO),0,0,-.97)}
    else if(t==='iglu'){const s=r(1.35,1.75);F.p('domo',0,0,0,s,s*.86,s,c);for(let k=0;k<2;k++){let p=null;for(let i=0;i<=8;i++){const u=Math.PI*i/8,q=k?.78:-.78,A=[Math.cos(u)*s*1.01*Math.cos(q),Math.sin(u)*s*.88,Math.cos(u)*s*1.01*Math.sin(q)];if(p)F.v(p,A,.035,0xc9ccca);p=A}}F.p('domo',0,.02,s*.66,.5,.95,.4,0x17181a);F.p('pano',0,0,s+.45,1.2,.03,.8,pk(PANO))}
    else if(t==='militar'){const w=4.6,d=6,h=1.7;F.p('pano',-w/2,0,0,.05,h,d,c);F.p('pano',w/2,0,0,.05,h,d,c);F.p('pano',0,0,-d/2,w,h,.05,c);for(const s of [-1,1])F.p('pano',s*w*.34,0,d/2,w*.32,h,.05,c);F.p('tenda',0,h,0,w+.5,1.15,d+.4,c);for(const s of [-1,1])for(const q of [-1.6,0,1.6]){F.b(s*(w/2+.03),.75,q,.03,.55,.8,0x23282b);F.p('lq',s*(w/2+.045),.8,q,.01,.45,.7,0xffffff);F.v([s*w/2,h,q],[s*(w/2+1.3),0,q],.025,0xc0ad82)}for(let i=0;i<3;i++){F.b(-1.4,.0,-2+i*1.7,.85,.4,1.5,pk(MAD));F.p('pano',-1.4,.4,-2+i*1.7,.8,.12,1.45,pk(PANO))}luz(F,0,1.9,0,'q',7,.8,.1);luz(F,0,2,d/2+.5,'q',6,.6,1.3);F.p('lq',0,1.95,d/2+.1,.13,.16,.13,0xffffff);if(o.cruz)for(const s of [-1,1]){const q=s*(w/4+.1);F.b(q,h+.62,0,1.1,.03,1.1,0xe6e1d4,0,0,-s*.42);F.b(q,h+.645,0,.3,.03,.9,0xa3312a,0,0,-s*.42);F.b(q,h+.645,0,.9,.03,.3,0xa3312a,0,0,-s*.42)}}
    else{const w=3,h=1.9;for(const s of [-1,1])F.v([s*w/2,0,0],[s*w/2,h,0],.07,pk(MAD));F.v([-w/2-.2,h,0],[w/2+.2,h,0],.04,0xc0ad82);F.p('pano',0,h*.52,-.75,w,.04,2.4,c,0,-.93,0);F.p('pano',0,h*.78,.55,w,.04,1.35,c,0,.72,0);F.p('pano',0,.02,-.2,w*.85,.12,1.7,pk(PANO));F.p('pano',-.8,.14,-.5,.5,.14,.3,0xd8d2c4);F.b(1,.02,.6,.5,.35,.35,pk(MADN))}
    
    const s=ch(.5)?1:-1;if(ch(.6))cadeira(F,s*r(1.6,2.1),0,2.1,r(-.4,.4)+Math.PI*(ch(.5)?0:1));if(ch(.5))F.b(-s*1.8,0,1.6,.6,.38,.4,pk([0x3a6090,0xa3312a,0xd6d1c2]),r(-.4,.4));if(ch(.5)){F.p('pano',s*1.5,0,1.2,.42,.55,.28,pk(PANO),r(0,3),-.15);F.p('pano',s*1.5,.5,1.2,.44,.14,.3,pk(PANO),r(0,3))}if(ch(.45))galao(F,-s*1.6,0,.9);if(ch(.5)&&t!=='militar'){for(const q of [-.1,.1])F.b(q+.45,0,2,.1,.12,.27,0x4a3a2a,r(-.3,.3))}if(o.luz)lampiao(F,-s*1.4,0,1.9);return F}
  
  function acampamento(cx,cz,n,raio,ti,o={}){const F=lugar(cx,cz);fogueira(F,0,0,1.15,true);for(let i=0;i<4;i++){const t=i*1.57+.5;tronco(F,Math.cos(t)*2.1,Math.sin(t)*2.1,Math.PI/2-t)}for(let i=0;i<n;i++){const t=(i+.5)/n*6.283+(o.g||0),x=cx+Math.cos(t)*raio*r(.95,1.08),z=cz+Math.sin(t)*raio*(o.az||1)*r(.95,1.05);if(o.pula&&o.pula(x,z))continue;barraca(x,z,Math.atan2(cx-x,cz-z)+r(-.15,.15),pk(ti),{luz:i%2===0})}for(let i=0;i<5;i++){const t=r(0,6.28);F.p('cil2',Math.cos(t)*3,0,Math.sin(t)*3,.4,r(.3,.45),.4,pk(MAD))}pilhaLenha(F,2.8,-2.4,1.6,3)}
  function pilhaLenha(F,a,f,w,n){for(let j=0;j<n;j++)for(let i=0;i<w/.2;i++)F.v([a-w/2+i*.2+(j%2)*.1,.1+j*.18,f-.45],[a-w/2+i*.2+(j%2)*.1,.1+j*.18,f+.45],.19,pk(MAD),'cil2',.19);for(const s of [-1,1])F.v([a+s*(w/2+.12),0,f],[a+s*(w/2+.12),n*.2+.3,f],.07,pk(MADN))}
  
  function galpao(F,w,d,h,o={}){const nx=Math.round(w/4),nz=Math.round(d/4);for(let i=0;i<=nx;i++)for(const s of [-1,1]){const a=-w/2+i*w/nx;F.v([a,-.3,s*d/2],[a,h,s*d/2],.17,pk(MAD));F.v([a,h,s*d/2],[a,h+1.5,0],.12,pk(MAD));F.v([a,h-.05,s*d/2],[a,h-.05,0],.1,pk(MAD));F.v([a,h-.9,s*d/2],[a+.6*(i<nx?1:-1),h,s*d/2],.08,pk(MADN))}F.v([-w/2-.4,h+1.5,0],[w/2+.4,h+1.5,0],.14,pk(MAD));for(const s of [-1,1])F.v([-w/2-.3,h,s*d/2],[w/2+.3,h,s*d/2],.13,pk(MAD));
    const n=Math.round(w/1.15),i2=Math.atan2(1.5,d/2),C=Math.hypot(1.5,d/2)+.5;for(let i=0;i<n;i++)for(const s of [-1,1]){const a=-w/2+(i+.5)*w/n;if(ch(o.lona??.12))F.p('pano',a,h+.72,s*d/4,w/n+.1,.04,C,pk(LONA),0,s*i2,0);else F.p('ond',a,h+.72+r(0,.05),s*d/4*1.02,w/n+.14,.04,C*r(.94,1.03),ch(.45)?pk(FER):pk(CHAPA),r(-.012,.012),s*i2,0)}}

  
  const tabuas=(x0,z0,x1,z1,w=1.3)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.42),a=-Math.atan2(z1-z0,x1-x0);for(let i=0;i<n;i++){if(ch(.04))continue;const t=(i+.5)/n,F=lugar(x0+(x1-x0)*t,z0+(z1-z0)*t,a);F.p('tab',0,.03,r(-.06,.06),.36,.06,w*r(.93,1.07),pk(ch(.5)?MAD:MADN),r(-.04,.04))}};

  
  const LIGA={lq:2.2,lf:1.9,luv:2.6,vidA:1.2,brasa:1.6};
  
  const CRU=new Map();
  function fecha(grupos,novo){let n=0;if(!CRU.size)for(const k in G){const m=G[k][1],t=q=>Object.prototype.hasOwnProperty.call(m,q)?m[q]:null;CRU.set(m,[m.__obc||null,t('customProgramCacheKey')])}const cop=new Map(),mt=(m,k)=>{if(!grupos.sub)return m;if(!cop.has(m)){const c=m.clone();const [o,q]=CRU.get(m)||[];if(o)c.onBeforeCompile=o;if(q)c.customProgramCacheKey=q;if(LIGA[k])c.emissiveIntensity=LIGA[k];cop.set(m,c)}return cop.get(m)};
    for(const q in grupos)for(const k in TODAS[q]){const l=false?TODAS[q][k].filter(t=>!t[4]):TODAS[q][k];if(!l.length)continue;if(!G[k]){console.error('sem geometria',k);continue}
      
      Lotes.cria([G[k][0],mt(G[k][1],k),G[k][2]],l,grupos[q],{sombra:!['rolo','tufo','rama'].includes(k),irr:['tufo','rama','couve'].includes(k)?.7:0,nome:k});n+=l.length}
    const vivo=new THREE.Group();novo.add(vivo);
  if(PLA.length){const n=PLA.length,co=2,li=Math.ceil(n/co),c=document.createElement('canvas');c.width=1024;c.height=li*64;const x=c.getContext('2d');const p=[],nn=[],uv=[],ix=[];PLA.forEach(([F,a,y,f,w,t,fu,te,rz,ry],i)=>{const X0=(i%co)*512,Y0=Math.floor(i/co)*64;x.fillStyle=fu;x.fillRect(X0,Y0,512,64);let s=50;do{s-=2;x.font=`700 ${s}px "Marker Felt","Arial Black","Roboto Condensed",sans-serif`}while(x.measureText(t).width>470);x.fillStyle=te;x.textAlign='center';x.textBaseline='middle';x.fillText(t,X0+256,Y0+34);for(let k=0;k<60;k++){x.fillStyle=`rgba(${R()<.5?'70,45,25':'25,25,22'},${R()*.22})`;x.fillRect(X0+R()*500,Y0+R()*60,2+R()*12,1+R()*3)}
      const m=new M().makeRotationFromEuler(new THREE.Euler(0,ry,rz,'YXZ')).setPosition(a+Math.sin(ry)*.012,y,f+Math.cos(ry)*.012).premultiply(F.base),h=w/8,o=p.length/3,N=new V(0,0,1).transformDirection(m);for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=new V(u*w/2,v*h/2,0).applyMatrix4(m);p.push(q.x,q.y,q.z);nn.push(N.x,N.y,N.z);uv.push((X0+(u+1)*256)/1024,1-(Y0+(1-v)*32)/c.height)}ix.push(o,o+1,o+2,o,o+2,o+3)});
    const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));b.setIndex(ix);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(b,new THREE.MeshStandardMaterial({map:t,roughness:.9,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=true;novo.add(m)}
  const fz=(()=>{const n=fumaca.length*4,P=new Float32Array(n*3),K=new Float32Array(n*2);fumaca.forEach((p,j)=>{for(let i=0;i<4;i++){P.set([p.x,p.y,p.z],(j*4+i)*3);K.set([i/4+R()*.1,R()*6],(j*4+i)*2)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('k',new THREE.BufferAttribute(K,2));
    const m=new THREE.ShaderMaterial({uniforms:{t:{value:0},esc:{value:800},cor:{value:new THREE.Color()},op:{value:.3}},transparent:true,depthWrite:false,vertexShader:'attribute vec2 k;uniform float t,esc;varying float a;void main(){float u=fract(t*.13+k.x);vec3 p=position+vec3(u*1.5+sin(t*.5+k.y)*.2*u,u*4.2,u*.7);vec4 v=modelViewMatrix*vec4(p,1.);a=sin(3.1416*min(1.,u*1.05+.02));gl_PointSize=(.5+u*2.2)*esc/max(1.,-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 cor;uniform float op;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(cor,pow(1.-d,1.6)*a*op);}'});const o=new THREE.Points(g,m);o.frustumCulled=false;vivo.add(o);return m.uniforms})();
  const fg=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');for(const [r0,k] of [[30,'255,90,20'],[20,'255,160,50'],[11,'255,235,170']]){const g=x.createRadialGradient(32,92,1,32,92,r0);g.addColorStop(0,`rgba(${k},.95)`);g.addColorStop(1,`rgba(${k},0)`);x.fillStyle=g;x.save();x.translate(0,-r0*1.2);x.scale(1,1.0);x.beginPath();x.moveTo(32-r0*.8,100+r0*.9);x.quadraticCurveTo(32-r0,70,32,40-r0*.2);x.quadraticCurveTo(32+r0,70,32+r0*.8,100+r0*.9);x.fill();x.restore()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
  const fogos=[];for(const [p,s] of chamas)for(let i=0;i<3;i++){const q=new THREE.Sprite(new THREE.SpriteMaterial({map:fg,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,rotation:0}));q.center.set(.5,.12);vivo.add(q);fogos.push([q,p,s,i,R()*9])}
    PLA.length=chamas.length=fumaca.length=0;
    return {n,anima(t,noite,alt){for(const [q,p,s,i,k] of fogos){const f=1+.22*Math.sin(t*(9+i*3)+k)+.12*Math.sin(t*21+k*2);q.position.set(p.x+(i-1)*.22*s+Math.sin(t*5+k)*.05,p.y-.2*s,p.z+(i%2)*.15*s);q.scale.set(s*(.75-.1*i),s*(1.5-.25*i)*f,1);q.material.opacity=noite?.9:.65}fz.t.value=t;fz.esc.value=alt;fz.op.value=noite?.16:.34;fz.cor.value.set(noite?0x4a4c55:0x8a8880)},
      acende(v){G.lq[1].emissiveIntensity=v*2.4;G.lf[1].emissiveIntensity=v*2.1;G.luv[1].emissiveIntensity=v*2.8;G.vidA[1].emissiveIntensity=v*1.25;G.rosa[1].emissiveIntensity=v*.95}}}
  const TK={
    tambor:troca(tambor,(F,a,y,f,c)=>({n:'barril',F:F.em(a,y,f),w:.62,d:.62,p:{cor:c==null?'?':hx(c)}})),
    cadeira:troca(cadeira,(F,a,y,f,q)=>({n:'cadeira',F:F.em(a,y,f,q),w:.5,d:.5,k:[1.08,1,1.08],p:{cor:'?'}})),
    banco:troca(banco,(F,a,f,w,ry=0)=>({n:'banco_vest',F:F.em(a,0,f,ry),w,d:.38,p:{uso:.12}})),
    saco:troca(saco,(F,a,y,f,n,m)=>({n:'sacos_areia',F:F.em(a,y,f),w:n*.66,d:.55,k:[1,1.35,1],p:{alt:m}})),
    mesa:troca(mesa,(F,a,f,w,d,c,h=.76)=>({n:'mesa',F:F.em(a,0,f),w,d,k:[1,h/.76,1],p:{itens:0}})),
    galao:troca(galao,(F,a,y,f)=>({n:'f:galao',F:F.em(a,y,f),w:.35,d:.35})),
    vaso:troca(vaso,(F,a,y,f,n=2)=>({n:'planta',F:F.em(a,y,f),w:.4+n*.12,d:.4+n*.12}))};
  return {troca,hx,R,r,pk,ch,V,Q,M,PAL,VERN,G,TODAS,usar,quadro,solto,tex,graos,manchas,branca,recorte,furo,mTij,mConc,tOnd,fumaca,solda,chamas,LUZ,hAt,vaso,varal,saco,sag,escada,lugar,luz,chao,rua,tambor,caixa,pilha,cadeira,mesa,banco,galao,bicicleta,fogueira,tronco,lampiao,poste,calha,festao,placa,roda,carro,caminhao,moto,onibus,trailer,casaC,barraca,acampamento,pilhaLenha,galpao,tabuas,F0,cones,fecha,...TK};
};

const montarArte=function(K,leve){
  const {R,r,pk,ch,V,M,G}=K,E=leve?.5:1,VERM='#b3221b',PRE='#121214',OSSO='#e9e2cf',MAG='#d23a86',AMA='#e0a92e',CIA='#3f9a94',CORES=[VERM,PRE,OSSO,MAG,AMA,CIA];
  const SP='"Rubik Spray Paint","Permanent Marker",Impact,sans-serif',MK='"Permanent Marker","Rubik Spray Paint",cursive',BG='Bungee,Impact,"Arial Black",sans-serif';
  const folha=(w,h)=>{const c=document.createElement('canvas');c.width=w*E;c.height=h*E;const x=c.getContext('2d');x.scale(E,E);return {c,x,w,h}};
  const ID={},poe=(n,f,x,y,w,h)=>{ID[n]={f,u0:x/f.w,u1:(x+w)/f.w,v0:1-(y+h)/f.h,v1:1-y/f.h,p:w/h}};
  const cabe=(x,t,fonte,w,h)=>{let s=h;do{s-=3;x.font=`${s}px ${fonte}`}while(x.measureText(t).width>w&&s>12);return s};
  const escorre=(x,cor,x0,x1,y,n,m)=>{x.fillStyle=cor;for(let i=0;i<n;i++){const a=r(x0,x1),l=r(.2,1)*m,w=r(2,5);x.fillRect(a,y,w,l);x.beginPath();x.arc(a+w/2,y+l,w*.75,0,7);x.fill()}};
  const respinga=(x,cor,cx,cy,q,n)=>{x.fillStyle=cor;for(let i=0;i<n;i++){const a=R()*6.283,d=q*(.6+R()*.7);x.beginPath();x.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.6,R()*3.4,0,7);x.fill()}};
  const gasta=(x,X,Y,w,h,n)=>{x.save();x.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){x.fillStyle=`rgba(0,0,0,${.3+R()*.6})`;x.fillRect(X+R()*w,Y+R()*h,1+R()*9,1+R()*3)}x.restore()};
  const corta=(x,X,Y,w,h,f)=>{x.save();x.beginPath();x.rect(X+2,Y+2,w-4,h-4);x.clip();x.translate(X,Y);f();x.restore()};

  
  const mao=(x,q,cor)=>{x.fillStyle=x.strokeStyle=cor;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-.24*q,.98*q);x.lineTo(-.26*q,.62*q);x.quadraticCurveTo(-.5*q,.5*q,-.48*q,.05*q);x.lineTo(.48*q,.05*q);x.quadraticCurveTo(.5*q,.52*q,.27*q,.64*q);x.lineTo(.26*q,.98*q);x.fill();
    x.lineWidth=.23*q;for(const [a,t] of [[-.36,-.02],[-.11,-.8],[.13,-.04],[.36,.02]]){x.beginPath();x.moveTo(a*q,.16*q);x.lineTo(a*q,t*q);x.stroke()}
    x.save();x.globalCompositeOperation='destination-out';x.strokeStyle='#000';x.lineWidth=.035*q;for(const a of [-.24,.01,.245]){x.beginPath();x.moveTo(a*q,-.06*q);x.lineTo(a*q,.3*q);x.stroke()}x.lineWidth=.04*q;x.beginPath();x.moveTo(-.5*q,.38*q);x.quadraticCurveTo(-.1*q,.26*q,.12*q,.42*q);x.stroke();x.restore()};
  const mira=(x,q,cor)=>{x.strokeStyle=x.fillStyle=cor;x.lineWidth=.1*q;for(const d of [.72,.38]){x.beginPath();x.arc(0,0,d*q,0,7);x.stroke()}for(let i=0;i<4;i++){x.save();x.rotate(i*Math.PI/2);x.fillRect(-.05*q,-.98*q,.1*q,.62*q);x.restore()}x.beginPath();x.arc(0,0,.1*q,0,7);x.fill()};
  const fuzil=(x,q,cor)=>{x.fillStyle=cor;x.fillRect(-.35*q,-.12*q,.75*q,.2*q);x.fillRect(.38*q,-.07*q,.6*q,.07*q);x.fillRect(.86*q,-.2*q,.05*q,.15*q);x.beginPath();x.moveTo(-.35*q,-.1*q);x.lineTo(-.98*q,-.02*q);x.lineTo(-.98*q,.26*q);x.lineTo(-.35*q,.08*q);x.fill();x.save();x.translate(.1*q,.06*q);x.rotate(-.22);x.fillRect(-.08*q,0,.17*q,.46*q);x.restore();x.save();x.translate(-.22*q,.06*q);x.rotate(.3);x.fillRect(-.06*q,0,.12*q,.3*q);x.restore();x.fillRect(-.2*q,-.22*q,.3*q,.08*q)};
  const circA=(x,q,cor,w=.15)=>{x.strokeStyle=cor;x.lineCap='round';x.lineWidth=w*q;x.beginPath();x.arc(0,.05*q,.74*q,-.4,5.6);x.stroke();x.beginPath();x.moveTo(-.62*q,.98*q);x.lineTo(.02*q,-.95*q);x.lineTo(.6*q,.96*q);x.stroke();x.beginPath();x.moveTo(-.9*q,.3*q);x.lineTo(.95*q,.18*q);x.stroke()};
  const coroa=(x,q,cor)=>{x.strokeStyle=cor;x.lineWidth=.13*q;x.lineJoin='round';x.beginPath();x.moveTo(-.7*q,.45*q);x.lineTo(-.85*q,-.4*q);x.lineTo(-.35*q,.05*q);x.lineTo(0,-.6*q);x.lineTo(.35*q,.05*q);x.lineTo(.85*q,-.4*q);x.lineTo(.7*q,.45*q);x.closePath();x.stroke()};
  const riscoX=(x,q,cor)=>{x.strokeStyle=cor;x.lineWidth=.17*q;x.lineCap='round';x.beginPath();x.moveTo(-.95*q,-.75*q);x.lineTo(.9*q,.8*q);x.moveTo(.9*q,-.85*q);x.lineTo(-.85*q,.8*q);x.stroke()};
  const caveira=(x,q,cor,fundo)=>{x.fillStyle=cor;x.beginPath();x.arc(0,-.15*q,.62*q,0,7);x.fill();x.fillRect(-.36*q,.25*q,.72*q,.5*q);x.fillStyle=fundo;for(const s of [-1,1]){x.beginPath();x.ellipse(s*.26*q,-.1*q,.19*q,.22*q,s*.3,0,7);x.fill()}x.beginPath();x.moveTo(0,.12*q);x.lineTo(-.1*q,.32*q);x.lineTo(.1*q,.32*q);x.fill();for(let i=-2;i<3;i++)x.fillRect(i*.14*q-.02*q,.46*q,.04*q,.3*q)};
  const olho=(x,q,cor)=>{x.strokeStyle=x.fillStyle=cor;x.lineWidth=.12*q;x.beginPath();x.moveTo(-.95*q,0);x.quadraticCurveTo(0,-.95*q,.95*q,0);x.quadraticCurveTo(0,.95*q,-.95*q,0);x.stroke();x.beginPath();x.arc(0,0,.3*q,0,7);x.fill();for(let i=-2;i<3;i++){x.beginPath();x.moveTo(i*.3*q,-.62*q+Math.abs(i)*.08*q);x.lineTo(i*.4*q,-.95*q+Math.abs(i)*.1*q);x.stroke()}};
  const mascara=(x,q,cor,l)=>{x.fillStyle=PRE;x.beginPath();x.moveTo(-.95*q,.98*q);x.quadraticCurveTo(-.9*q,-.95*q,0,-.98*q);x.quadraticCurveTo(.9*q,-.95*q,.95*q,.98*q);x.fill();x.fillStyle=cor;x.beginPath();x.moveTo(-.55*q,-.4*q);x.quadraticCurveTo(0,-.75*q,.55*q,-.4*q);x.lineTo(.5*q,.25*q);x.lineTo(.22*q,.62*q);x.lineTo(-.22*q,.62*q);x.lineTo(-.5*q,.25*q);x.fill();for(const s of [-1,1]){x.fillStyle=PRE;x.beginPath();x.arc(s*.27*q,-.16*q,.23*q,0,7);x.fill();x.fillStyle=l;x.beginPath();x.arc(s*.27*q,-.16*q,.17*q,0,7);x.fill();x.fillStyle='rgba(255,255,255,.75)';x.fillRect(s*.27*q-.09*q,-.26*q,.06*q,.12*q)}
    for(const [a,b,s] of [[0,.42,.22],[-.42,.52,.17],[.42,.52,.17]]){x.fillStyle='#3a3a3e';x.beginPath();x.arc(a*q,b*q,s*q,0,7);x.fill();x.fillStyle=PRE;for(let i=0;i<7;i++){const t=i/7*6.283;x.beginPath();x.arc(a*q+Math.cos(t)*s*.6*q,b*q+Math.sin(t)*s*.6*q,s*.14*q,0,7);x.fill()}}};

  
  const spray=(x,t,cor,w,h,fonte=MK)=>{const s=cabe(x,t,fonte,w-40,h*.8);x.textAlign='center';x.textBaseline='middle';x.save();x.translate(w/2,h*.46);x.rotate(r(-.03,.03));x.globalAlpha=.32;x.shadowColor=cor;x.shadowBlur=22*E;x.fillStyle=cor;x.fillText(t,0,0);x.shadowBlur=0;x.globalAlpha=1;x.fillText(t,0,0);x.lineWidth=s*.035;x.strokeStyle=cor;x.strokeText(t,0,0);x.restore();const m=x.measureText(t).width/2;escorre(x,cor,w/2-m,w/2+m,h*.46+s*.3,7,h*.26);respinga(x,cor,w/2,h/2,m*.8,26)};
  const bolha=(x,t,c1,c2,fora,w,h)=>{const s=cabe(x,t,BG,w*.86,h*.84),l=[...t],W=l.map(k=>x.measureText(k).width*.96),T=W.reduce((a,b)=>a+b);let a=w/2-T/2;const P=l.map((k,i)=>{const q=[k,a+W[i]/2,h/2+(i%2?-1:1)*h*.035,(i%2?1:-1)*.07];a+=W[i];return q});x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
    const cada=f=>P.forEach(([k,X,Y,g])=>{x.save();x.translate(X,Y);x.rotate(g);x.transform(1,0,-.1,1,0,0);f(k);x.restore()});
    cada(k=>{x.lineWidth=s*.34;x.strokeStyle=fora;x.strokeText(k,0,4)});cada(k=>{x.lineWidth=s*.21;x.strokeStyle=PRE;x.strokeText(k,3,6);x.strokeText(k,0,0)});const g=x.createLinearGradient(0,-s*.4,0,s*.4);g.addColorStop(0,c1);g.addColorStop(.55,c1);g.addColorStop(1,c2);cada(k=>{x.fillStyle=g;x.fillText(k,0,0);x.lineWidth=s*.02;x.strokeStyle='rgba(255,255,255,.8)';x.strokeText(k,-s*.015,-s*.02)});escorre(x,fora,w/2-T/2,w/2+T/2,h*.8,6,h*.16)};

  
  const A=folha(2048,2048),PIX=[],SIM=[],LON=[];{const x=A.x,H=170;let X=0,Y=0;
    const item=(n,w,f,l)=>{if(X+w>2048){X=0;Y+=H}corta(x,X,Y,w,H,()=>f(w,H));gasta(x,X,Y,w,H,w/6);poe(n,A,X,Y,w,H);l.push(n);X+=w};
    for(const [t,c] of [['VÃO TOMAR NO CU',VERM],['NINGUÉM MANDA NESSA PORRA',OSSO],['ENTROU, MORREU',VERM],['SAI DAQUI, PORRA',AMA],['FODA-SE A AMC',MAG],['RENEGADO BOM É MORTO',OSSO],['ATIRAMOS PRIMEIRO',AMA],['VEM TENTAR, OTÁRIO',PRE]])item(t,1024,(w,h)=>spray(x,t,c,w,h,MK),LON);
    for(const [t,a,b,c] of [['ANARHIA',VERM,'#5a0f0c',OSSO],['FODA-SE',MAG,'#5b1440',AMA],['KAOS',AMA,'#b3451a',PRE],['CAI FORA',OSSO,'#8f8a7c',VERM],['SEM DONO',CIA,'#1a4a52',OSSO],['PORRADA',VERM,AMA,PRE]])item(t,512,(w,h)=>bolha(x,t,a,b,c,w,h),PIX);
    for(const [t,c] of [['VAZA, MERDA',OSSO],['KÄI PERSE',VERM],['MORRE, AMC',PRE],['CUZÃO NÃO ENTRA',MAG],['OLHOU, LEVOU',AMA],['CALA A BOCA',OSSO],['NÃO OBEDEÇA',VERM],['FOGO NELES',PRE],['41',OSSO],['RATOS',MAG]])if(t!=='41')item(t,512,(w,h)=>spray(x,t,c,w,h,MK),PIX);
    X=0;Y=1364;for(const [n,f,c] of [['a1',circA,VERM],['a2',circA,PRE],['a3',circA,OSSO],['m1',mao,VERM],['m2',mao,OSSO],['m3',mao,PRE],['cx',(x,q,c)=>{coroa(x,q,c);riscoX(x,q,VERM)},AMA],['cv',(x,q,c)=>caveira(x,q,c,PRE),OSSO],['ol',mira,MAG],['mk',(x,q,c)=>mascara(x,q,c,AMA),OSSO],['cc',(x,q,c)=>{x.strokeStyle=c;x.lineWidth=.12*q;x.beginPath();x.arc(0,0,.88*q,0,6.1);x.stroke();mao(x,q*.72,c)},MAG],['xx',riscoX,VERM]]){if(X+341>2048){X=0;Y+=341}corta(x,X,Y,341,341,()=>{x.translate(170,158);x.save();x.shadowColor=c;x.shadowBlur=16*E;f(x,128,c);x.restore();escorre(x,c,-80,80,96,5,60);respinga(x,c,0,0,130,20)});gasta(x,X,Y,341,341,60);poe(n,A,X,Y,341,341);SIM.push(n);X+=341}}

  
  const B=folha(2048,2048),MUR=['mu0','mu1','mu2','mu3'];{const x=B.x,S=1024;
    const borda=()=>{x.save();x.globalCompositeOperation='destination-out';x.fillStyle='#000';for(let i=0;i<150;i++){const t=R(),l=20+R()*90,w=8+R()*26,k=i%4;if(k<2)x.fillRect(t*S,k?S-R()*46:R()*46-46,l,46);else x.fillRect(k===2?R()*40-40:S-R()*40,t*S,40,w)}x.restore();gasta(x,0,0,S,S,900)};
    const raios=(cx,cy,a,b,n=22)=>{x.fillStyle=a;x.fillRect(0,0,S,S);x.fillStyle=b;for(let i=0;i<n;i+=2){const p=i/n*6.283,q=(i+1)/n*6.283;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(p)*1500,cy+Math.sin(p)*1500);x.lineTo(cx+Math.cos(q)*1500,cy+Math.sin(q)*1500);x.fill()}};
    const titulo=(t,y,c,s0=150)=>{x.textAlign='center';x.textBaseline='middle';cabe(x,t,BG,900,s0);x.lineJoin='round';x.lineWidth=34;x.strokeStyle=PRE;x.strokeText(t,512,y);x.fillStyle=c;x.fillText(t,512,y)};
    corta(x,0,0,S,S,()=>{raios(512,470,VERM,'#7d1512');x.fillStyle=PRE;x.beginPath();x.arc(512,470,370,0,7);x.fill();x.strokeStyle=OSSO;x.lineWidth=16;x.beginPath();x.arc(512,470,340,0,6.1);x.stroke();x.save();x.translate(512,500);mao(x,350,OSSO);x.restore();escorre(x,OSSO,430,600,820,9,120);titulo('VAI TOMAR NO CU',925,AMA);borda()});
    corta(x,S,0,S,S,()=>{raios(512,560,'#2a1024',MAG,30);x.save();x.translate(512,600);mascara(x,430,OSSO,AMA);x.restore();x.save();x.translate(512,150);x.rotate(-.1);coroa(x,170,AMA);riscoX(x,190,VERM);x.restore();escorre(x,MAG,150,870,700,14,240);titulo('CHEFE MORRE CEDO',940,OSSO);borda()});
    corta(x,0,S,S,S,()=>{x.fillStyle=OSSO;x.fillRect(0,0,S,S);for(let i=0;i<26;i++){x.fillStyle=`rgba(20,20,22,${.05+R()*.12})`;x.fillRect(R()*900,R()*S,160+R()*400,8+R()*40)}x.save();x.translate(512,500);x.shadowColor=VERM;x.shadowBlur=30*E;circA(x,440,VERM,.2);x.restore();escorre(x,VERM,180,860,820,22,190);respinga(x,PRE,512,512,430,130);x.save();x.translate(780,790);x.rotate(.12);caveira(x,130,PRE,OSSO);x.restore();borda()});
    corta(x,S,S,S,S,()=>{const g=x.createLinearGradient(0,0,0,S);g.addColorStop(0,'#1c1526');g.addColorStop(.6,'#7a1f3c');g.addColorStop(1,AMA);x.fillStyle=g;x.fillRect(0,0,S,S);x.fillStyle=MAG;x.beginPath();x.arc(512,470,280,0,7);x.fill();x.fillStyle=PRE;for(let j=0;j<3;j++)for(let i=0;i<9;i++){const X=i*128+(j%2)*64-20,Y=690+j*110+r(-20,20);x.fillStyle=['#3a1230','#241020',PRE][j];x.beginPath();x.arc(X,Y,44,0,7);x.fill();x.fillRect(X-62,Y+44,124,300);{const c=x.fillStyle;x.save();x.translate(X+52,Y-70);x.rotate(-1.25+r(-.25,.25));i%3?fuzil(x,105,c):0;x.restore();if(i%3===0){x.save();x.translate(X+66,Y-90);mao(x,74,c);x.restore()}x.fillStyle=c;x.fillRect(X+48,Y-40,34,120)}}titulo('VEM BUSCAR, PORRA',130,OSSO);borda()});
    MUR.forEach((n,i)=>poe(n,B,(i%2)*S,(i>>1)*S,S,S))}

  
  const C=folha(2048,1024),CAR=[],FAI=[];{const x=C.x;
    [['VAZA DAQUI','OU SAI NUM SACO',2,OSSO,PRE],['FODA-SE','A SUA ORDEM',1,VERM,OSSO],['PERIGO','A GENTE ATIRA MESMO',4,AMA,PRE],['PROCURADO','MORTO, DE PREFERÊNCIA',3,OSSO,VERM],['AMC MENTE','FODAM-SE TODOS ELES',5,PRE,OSSO],['RENEGADO','AQUI VIRA ADUBO',2,OSSO,VERM],['TÁ OLHANDO','O QUÊ, OTÁRIO?',1,MAG,PRE],['BALA','PRA QUEM MANDAR',4,PRE,AMA]].forEach(([t,s,k,f,c],i)=>{const X=i*256;corta(x,X,0,256,362,()=>{x.fillStyle=f;x.fillRect(6,6,244,350);x.fillStyle=c;x.textAlign='center';x.textBaseline='middle';cabe(x,t,BG,214,64);x.fillText(t,128,52);cabe(x,s,BG,206,28);x.fillText(s,128,326);x.save();x.translate(128,190);if(k===1)mao(x,92,c);else if(k===2)caveira(x,96,c,f);else if(k===3){caveira(x,62,c,f);mira(x,98,VERM)}else if(k===4){x.rotate(-.45);fuzil(x,104,c)}else mascara(x,84,c,AMA);x.restore();
        for(let q=0;q<70;q++){x.fillStyle=`rgba(${R()<.5?'60,45,25':'255,250,235'},${R()*.2})`;x.fillRect(R()*250,R()*360,4+R()*60,1+R()*5)}x.globalCompositeOperation='destination-out';x.fillStyle='#000';for(let q=0;q<3;q++){const a=R()<.5?6:250,b=R()<.5?6:356;x.beginPath();x.moveTo(a,b);x.lineTo(a+(a<99?1:-1)*(16+R()*50),b);x.lineTo(a,b+(b<99?1:-1)*(20+R()*70));x.fill()}x.globalCompositeOperation='source-over'});poe('ca'+i,C,X,0,256,362);CAR.push('ca'+i)});
    [[PRE,VERM,mao],[VERM,PRE,circA],[PRE,OSSO,(x,q,c)=>caveira(x,q,c,PRE)],[MAG,PRE,mao],[OSSO,VERM,circA],['#1d1d20',MAG,olho],[VERM,OSSO,mao],[PRE,AMA,(x,q,c)=>{coroa(x,q,c);riscoX(x,q,VERM)}]].forEach(([f,c,s],i)=>{const X=i*256,Y=364;corta(x,X,Y,256,656,()=>{x.fillStyle=f;x.fillRect(4,4,248,640);if(i%3===1){x.fillStyle=c;x.beginPath();x.moveTo(4,644);x.lineTo(252,380);x.lineTo(252,644);x.fill()}for(let q=0;q<256;q+=9){x.fillStyle=`rgba(0,0,0,${.05+R()*.16})`;x.fillRect(q,0,5,656)}x.save();x.translate(128,215);s(x,98,c);x.restore();if(i%3!==1){x.save();x.translate(128,450);x.rotate(-Math.PI/2);x.fillStyle=c;x.textAlign='center';x.textBaseline='middle';const t=['ANARHIA','','MORRE','FODA-SE','','VAZA','SANGUE',''][i]||'SEM DONO';cabe(x,t,BG,236,80);x.fillText(t,0,0);x.restore()}
        x.globalCompositeOperation='destination-out';x.fillStyle='#000';for(let q=0;q<256;q+=20){x.beginPath();x.moveTo(q,656);x.lineTo(q+10,656-12-R()*66);x.lineTo(q+20,656);x.fill()}for(let q=0;q<4;q++){x.beginPath();x.ellipse(30+R()*200,120+R()*440,3+R()*9,6+R()*18,R(),0,7);x.fill()}x.globalCompositeOperation='source-over'});poe('fa'+i,C,X,Y,256,656);FAI.push('fa'+i)})}

  
  const LAY={fixo:[A,B,C].map(f=>({f,p:[],n:[],u:[],ix:[]})),sub:[A,B,C].map(f=>({f,p:[],n:[],u:[],ix:[]})),telhado:[A,B,C].map(f=>({f,p:[],n:[],u:[],ix:[]}))};let onde='fixo';
  
  const e=new THREE.Euler(0,0,0,'YXZ');
  function pixo(F,n,a,y,f,w,rz=r(-.05,.05),o={}){const d=ID[n];if(!d){console.error('sem arte',n);return}const L=LAY[onde].find(l=>l.f===d.f),h=o.h||w/d.p,m=new M().makeRotationFromEuler(e.set(o.rx||0,o.ry||0,rz)).setPosition(a,y,f).premultiply(F.base),b=L.p.length/3,N=new V(0,0,1).transformDirection(m);
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=new V(u*w/2,v*h/2,0).applyMatrix4(m);L.p.push(q.x,q.y,q.z);L.n.push(N.x,N.y,N.z);L.u.push(u<0?d.u0:d.u1,v<0?d.v0:d.v1)}L.ix.push(b,b+1,b+2,b,b+2,b+3)}
  const mats=new Map();
  function fecha(grupos){let n=0;for(const q in LAY)if(grupos[q])LAY[q].forEach((l,i)=>{if(!l.ix.length)return;const ch0=q==='sub'?'s'+i:i;let m=mats.get(ch0);if(!m){const t=new THREE.CanvasTexture(l.f.c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;m=new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.06,depthWrite:false,roughness:.9,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});mats.set(ch0,m)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(l.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(l.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(l.u,2));g.setIndex(l.ix);const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.renderOrder=4;grupos[q].add(o);n+=l.ix.length/6});return n}
  
  const vez=new Map(),da=l=>{let f=vez.get(l);if(!f||!f.length){f=[...l];for(let i=f.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[f[i],f[j]]=[f[j],f[i]]}vez.set(l,f)}return f.pop()};
  Object.assign(K,{da,pixo,PIX,SIM,LON,MUR,CAR,FAI,arteEm(q){onde=q},
    
    risca(F,a,y,f,w,h=2.4){const t=R();if(w>5.5&&t<.4)pixo(F,da(LON),a,y,f,Math.min(w,h*6)*r(.85,1));else if(t<.72)pixo(F,da(PIX),a,y,f,Math.min(w,h*3)*r(.8,1));else pixo(F,da(SIM),a+r(-.2,.2)*w,y,f,Math.min(w,h)*r(.8,1.05))},
    cartazes(F,a,y,f,n){for(let i=0;i<n;i++)pixo(F,da(CAR),a+(i-(n-1)/2)*.95+r(-.1,.1),y+r(-.2,.2),f+i*.004,r(.75,.95),r(-.09,.09))},
    faixa(F,a,y,f,w,ry=0){pixo(F,da(FAI),a,y-w*1.28,f,w,r(-.02,.02),{ry});F.b(a,y,f,w+.3,.07,.07,0x2a2622,ry)}});
  return {fecha,ID};
};

const montarMuros=function(K){
  const {R,r,pk,ch,V,PAL,quadro,hAt,LUZ,luz,saco,escada,sag,F0,pixo,risca,cartazes,faixa,carro,onibus,roda,calha,tambor,poste,chamas,fumaca,lugar,placa,fogueira}=K,{FER,CHAPA,MAD,MADN,TINTA,LONA,ACO,ESC,CONC,TIJ,PANO}=PAL,VERN=K.VERN;
  const LADO={s:[0,247,0,106],n:[0,-247,Math.PI,106],l:[106,0,Math.PI/2,247],o:[-106,0,-Math.PI/2,247]};
  const PORTAO={s:[10,17],n:[40,13],l:[190,13],o:[60,12]};
  
  const no=(l,t,f=0,g=0)=>{const [bx,bz,q]=LADO[l],hz=l==='s'||l==='n',p=new V(0,0,f).applyAxisAngle(new V(0,1,0),q),x=(hz?t:bx)+p.x,z=(hz?bz:t)+p.z;return K.solto(x,hAt(x,z)-.05,z,q+g)};

  
  const lancas=(F,w,y,f,d=.55,g=1)=>{for(let a=-w/2+.2;a<w/2;a+=r(d*.7,d*1.3)){const h=r(.9,1.9)*g;F.estaca([a,y-.4,f-.1],[a+r(-.12,.12),y+h*.75,f+h*r(.35,.7)],r(.045,.08),ch(.6)?pk(FER):ESC)}};
  const serras=(F,w,y,f)=>{for(let a=-w/2+.8;a<w/2-.4;a+=r(1.2,1.9)){const s=r(.55,.95);F.p('serra',a,y+s*.25,f,s,s,1,pk([0x8d9092,0x9a5e42,0x6e7174]),r(-.15,.15),r(-.1,.1),r(0,6))}};
  const rolos=(F,w,y,f,n=1)=>{for(let a=-w/2+.9;a<w/2;a+=1.75)for(let k=0;k<n;k++)F.p('rolo',a+r(-.1,.1),y+.36+k*.62,f+r(-.1,.15),1.02,r(.9,1.15),r(.9,1.15),ch(.35)?0x7a4a34:0x6b6e72,r(-.07,.07),r(0,6),r(-.05,.05))};
  
  const estacas=(F,w,f)=>{for(let a=-w/2;a<w/2;a+=r(.7,1.25)){const k=r(2,3.6);F.estaca([a,-.3,f],[a+r(-.4,.4),k*r(.62,.8),f+k*r(.55,.75)],r(.15,.25),pk(MAD));if(ch(.14))F.p('ico',a,k*.66,f+k*.6,.2,.24,.2,0xcfc4a6)}F.v([-w/2,.55,f+.55],[w/2,.7,f+.6],.16,pk(MAD))};
  const ourico=(F,a,f,s=1)=>{const g=r(0,6),c=pk(FER);for(const [x,h,z] of [[1,.62,.2],[-.6,.62,.85],[-.45,.62,-.95]]){const X=(x*Math.cos(g)-z*Math.sin(g))*s,Z=(x*Math.sin(g)+z*Math.cos(g))*s;F.v([a-X,0,f-Z],[a+X,1.4*s,f+Z],.17,c)}};
  const chapas=(F,a0,a1,y,h,f,n)=>{const w=(a1-a0)/n;for(let i=0;i<n;i++)F.p('ond',a0+(i+.5)*w+r(-.1,.1),y+r(-.15,.1),f+(i%2)*.05,w+r(.05,.3),h+r(-.5,.7),.05,ch(.5)?pk(FER):pk(CHAPA),r(-.02,.02),r(-.02,.03),r(-.04,.04),.14)};
  const escora=(F,h)=>{F.v([r(-1,1),0,-r(2,2.8)],[r(-.3,.3),h*.75,-.3],.18,pk(MAD))};

  
  const T={
    
    tijolo(F,w){const h=r(5,6.5);let a=-w/2;while(a<w/2-.05){const q=Math.min(w/2-a,r(.8,2)),y=h+r(-1.6,.5);F.p('tij',a+q/2,-.3,0,q,y+.3,.6,0xb9a79c,0,0,0,.05);if(ch(.5))F.p('tij',a+q/2+r(-.2,.2),y,0,q*.4,.35,.55,0xb9a79c);a+=q}for(const s of [-w/2+.4,0,w/2-.4])F.p('tij',s,-.3,.1,.95,h-.4,1,0xa8958a);F.p('conc',0,-.2,.12,w,.9,.75,0x9b958a);return [h-.8,.62]},
    
    carros(F,w){const n=Math.max(2,Math.round(w/4.9)),h=4.9;for(let i=0;i<n;i++){const a=-w/2+(i+.5)*w/n;for(let j=0;j<4;j++){const c=pk(VERN),q=j*1.22,s=r(-.12,.12),y=q+.05;F.b(a+s,y,0,w/n-.25,.62,1.9,c,r(-.05,.05),r(-.03,.03),r(-.03,.03));F.b(a+s+.1,y+.58,0,2.3,.5,1.7,ESC,r(-.05,.05),0,r(-.05,.05));F.b(a+s+.1,y+.95,0,2.1,.12,1.72,c,0,0,r(-.05,.05));for(const k of [-1,1]){F.p('pneu',a+s+k*1.35,y+.22,.93,.8,1.2,.8,0x1d1e20,0,Math.PI/2);F.b(a+s+k*1.9,y+.3,.96,.4,.16,.05,k>0?0xa3271f:0xd8d4c4)}}F.v([a-w/n/2+.1,-.3,1.05],[a-w/n/2+.1+r(-.1,.1),h+r(.4,1.2),1.05],.2,pk(FER))}return [h,1.1]},
    
    onibus(F,w){if(w<10)return T.chapa(F,w);for(let i=0;i<5;i++)F.p('conc',-w/2+(i+.5)*w/5,-.2,0,w/5-.1,1.9,1.5,CONC,r(-.03,.03));onibus(0,0,0,pk([0x7a2a24,0x4d5f6b,0x5a5f48]),pk([0xb8b3a5,0x2f3339,0xa3823f]),{F:F.em(0,1.7,0,Math.PI/2)});chapas(F,-w/2,-5,0,4.6,.2,2);chapas(F,5,w/2,0,4.6,.2,2);for(let i=0;i<6;i++)F.p('ond',-4.4+i*1.75,2.2+r(-.2,.2),1.32,1.7,r(1,1.9),.05,ch(.6)?pk(FER):pk(CHAPA),0,0,r(-.08,.08));return [4.75,1.4]},
    
    palicada(F,w){for(let a=-w/2+.2;a<w/2;a+=r(.42,.55)){const h=r(4.6,6.8);F.estaca([a,-.3,r(-.06,.06)],[a+r(-.1,.1),h,r(-.1,.2)],r(.34,.46),pk(MAD),'cil2')}for(const y of [1.2,3.4])F.v([-w/2,y,.32],[w/2,y+r(-.2,.2),.32],.24,pk(MAD));return [4.6,.45]},
    chapa(F,w){for(let a=-w/2;a<=w/2+.1;a+=w/4)F.v([a,-.3,-.15],[a,6,-.15],.22,pk(FER));chapas(F,-w/2,w/2,0,3.3,0,Math.round(w/1.7));chapas(F,-w/2,w/2,2.6,3,.08,Math.round(w/2.1));for(let i=0;i<4;i++)F.p('ond',r(-w/2+1,w/2-1),r(.5,4),.18,r(1,2.2),r(.8,1.6),.05,pk(FER),0,0,r(-.3,.3));return [5.5,.22]},
    
    portas(F,w){for(let a=-w/2;a<=w/2+.1;a+=w/3)F.v([a,-.3,-.2],[a,5.8,-.2],.2,pk(MAD));for(let j=0;j<3;j++)for(let a=-w/2+.55;a<w/2-.2;a+=1.05){const c=pk([...TINTA,0x7a5a3e,0x5f7f86,0xd3cdbd,0x55604a]),y=j*1.95+r(-.12,.12);if(j<2||ch(.7)){F.b(a,y,(j%2)*.07,1,2.02,.08,c,r(-.02,.02),0,r(-.05,.05));for(const q of [.2,1.1])F.b(a,y+q,(j%2)*.07+.05,.66,.68,.02,ESC,0,0,0,.05,1.4);F.b(a+.36,y+.95,(j%2)*.07+.07,.07,.1,.08,0xb59550)}}for(const y of [1.8,3.8])F.v([-w/2,y,.2],[w/2,y+.1,.2],.13,pk(FER));return [5.5,.22]},
    
    manilhas(F,w){const d=2.1,n=Math.floor(w/d);for(let j=0;j<3;j++)for(let i=0;i<n-(j%2);i++){const a=-w/2+d/2+i*(w-d)/(n-1||1)+(j%2)*d/2,y=d/2*.98+j*d*.88;F.p('tubo',a,y,-1.1,d/2,d/2,2.2,j%2?0xa8a297:0xb4aea2);for(let k=0;k<3;k++)F.estaca([a+r(-.4,.4),y+r(-.4,.4),.2],[a+r(-.7,.7),y+r(-.2,.6),r(1.7,2.5)],.07,pk(FER))}for(const s of [-1,1])F.v([s*w/2,-.3,.2],[s*w/2,5.9,.2],.24,pk(FER));return [5.6,1.15]},
    
    vagao(F,w){const c=pk([0x6b2f26,0x4c4238,0x3f4a4d]),L=w-.6;F.b(0,.9,0,L,3.5,2.6,c);F.b(0,.55,0,L+.3,.36,2.2,ESC);F.p('ond',0,4.35,0,L+.2,.12,2.9,pk(FER));for(let i=0;i<=Math.round(L/1.1);i++)F.b(-L/2+i*L/Math.round(L/1.1),.95,1.33,.12,3.4,.08,c,0,0,0,.05,.7);F.b(0,1,1.36,2.4,3.2,.1,c,0,0,0,.05,1.3);F.v([-1.1,1.1,1.44],[1.1,4,1.44],.12,ESC);F.v([1.1,1.1,1.44],[-1.1,4,1.44],.12,ESC);for(const s of [-1,1])for(const k of [-.9,.9])F.p('cil',s*L*.34+k,.5,.95,.48,.16,.48,0x4a4038,0,Math.PI/2);for(const s of [-1,1])F.b(0,-.05,s*.75,w,.16,.12,pk(FER));return [4.5,1.45]},
    
    pneus(F,w){for(let j=0;j<11;j++)for(let a=-w/2+.6+(j%2)*.5;a<w/2-.2;a+=1.05)F.p('pneu',a+r(-.05,.05),.17+j*.4,r(-.08,.08),1.15,1.5,1.15,0x25262a,r(0,3),r(-.03,.03),r(-.03,.03),.3);for(let i=0;i<5;i++)F.v([-w/2+(i+.5)*w/5,-.3,.62],[-w/2+(i+.5)*w/5+r(-.2,.2),r(5,6),.5],.14,pk(FER));return [4.5,.68]},
    
    placas(F,w){for(let a=-w/2;a<=w/2+.1;a+=w/4){F.v([a,-.3,0],[a,5.4,0],.18,ACO);F.v([a,5.3,0],[a,6.1,.9],.1,ACO)}for(let a=-w/2;a<w/2;a+=.34)F.v([a,.1,-.05],[a,5.2,-.05],.035,ESC);for(const y of [.4,2.8,5.1])F.v([-w/2,y,-.05],[w/2,y,-.05],.09,ACO);for(let i=0;i<w*2.6;i++){const a=r(-w/2+.5,w/2-.5),y=r(.3,4.3),t=R();if(t<.35){F.p('cil',a,y+.4,.1+r(0,.1),.45,.04,.45,pk([0xa3271f,0xd8d4c4]),0,Math.PI/2);F.b(a,y+.33,.2,.6,.13,.03,pk([0xe6e1d4,ESC]),0,0,r(-.3,.3))}else if(t<.6)F.b(a,y,.12+r(0,.08),.8,.8,.04,0xc79a2c,0,0,.78+r(-.2,.2));else F.b(a,y,.12+r(0,.08),r(1,2),r(.5,.9),.04,pk([0x2d5c8a,0x2f6a50,0xa3271f,0xd8d4c4]),0,0,r(-.25,.25))}for(let i=0;i<3;i++){const a=r(-w/2+1,w/2-1);F.v([a+.2,5.3,0],[a,6.05,.85],.02,ACO)}return [5.3,.28]},
    
    blocos(F,w){const n=Math.round(w/2.4);for(let i=0;i<n;i++){const a=-w/2+(i+.5)*w/n;for(let j=0;j<3;j++){const y=j*1.72;if(j===2&&ch(.2))continue;F.p('conc',a+(j%2?.3:0),y-.1,r(-.08,.08),w/n-.06,1.7,1.1,pk([0xb4aea2,0xa39d92,0xbdb7ab]),r(-.03,.03));if(ch(.4))F.p('conc',a,y+.4,.56,.5,.12,.2,0x6d685e)}for(let k=0;k<3;k++)F.v([a+r(-.8,.8),4.9,r(-.3,.3)],[a+r(-1,1),r(5.6,6.4),r(0,.7)],.05,pk(FER))}return [5,.62]},
    
    conteiner(F,w){const c=pk([0x5a231e,0x34474d,0x57502f,0x5b1f45,0x26282b]);for(let j=0;j<2;j++){const s=j?r(-.8,.8):0;F.b(s,j*2.62-.1,0,w-.3,2.6,2.44,j?pk([0x5a231e,0x34474d,0x26282b]):c,j?r(-.05,.05):0);for(let a=-w/2+.5;a<w/2-.3;a+=.5)F.b(a+s,j*2.62,1.24,.12,2.4,.06,c,0,0,0,.2,.8)}for(let i=0;i<3;i++)F.p('ond',r(-w/2+1,w/2-1),r(.4,3.6),1.31,r(1,2),r(.9,1.7),.05,pk(FER),0,0,r(-.2,.2));return [5.2,1.3]}};
  const ORDEM=['tijolo','carros','palicada','chapa','onibus','portas','blocos','manilhas','placas','vagao','pneus','tijolo','chapa','conteiner'];

  
  const ronda=(F,w,h,fd)=>{const y=h-1.35,f=-fd-.9;for(let a=-w/2+.3;a<w/2;a+=r(2.2,3)){F.v([a,0,f-.6],[a,y,f-.6],.13,pk(FER));F.v([a,y-1.1,f-.6],[a,y,f+.4],.08,pk(FER))}for(let k=0;k<4;k++)F.p('tab',0,y,f-.5+k*.34,w,.07,.31,pk(ch(.5)?MAD:MADN),0,0,r(-.004,.004));F.v([-w/2,y+1,f-.65],[w/2,y+1,f-.65],.05,ch(.5)?ACO:pk(MADN));if(ch(.4))saco(F,r(-1,1),y+.07,f+.4,4,2);if(ch(.35))escada(F,r(-w/3,w/3),0,y,f-1.8,f-.75);if(ch(.25))F.p('pneu',r(-w/3,w/3),y+.2,f,1,1,1,0x232427)};

  
  let k=0,nt=0;
  for(const l in LADO){const L=LADO[l][3],[pc,pw]=PORTAO[l],par=[[-L+1.5,pc-pw/2-2.6],[pc+pw/2+2.6,L-1.5]];
    for(const [i0,i1] of par){const n=Math.max(1,Math.round((i1-i0)/11)),w=(i1-i0)/n;for(let i=0;i<n;i++){k=(k+1+(ch(.3)?1:0))%ORDEM.length;const t=i0+(i+.5)*w,F=no(l,t);const nome=ORDEM[k],[h,fd]=T[nome](F,w-.1);nt++;
        
        const E=F.em(w/2,0,0);E.b(0,-.2,.1,.5,h+r(.3,1.4),.7,pk([0x4c4640,0x5a4a40,0x3f4246]));E.estaca([0,h,.2],[r(-.2,.2),h+r(1.6,2.8),.7],.16,pk(FER));
        
        const c=(k+i)%5;if(c===0||c===3)lancas(F,w,h,fd*.6,.5,1.15);if(c===1){serras(F,w,h,fd*.4);rolos(F,w,h+.35,fd*.2)}if(c===2){rolos(F,w,h,fd*.3,2);lancas(F,w,h,fd*.7,1.4)}if(c===4){for(let a=-w/2+.6;a<w/2;a+=r(1.1,1.8))F.estaca([a,h-1.2,fd*.5],[a+r(-.3,.3),h+r(1,1.9),fd+r(.9,1.8)],.17,pk(MAD));rolos(F,w,h,0)}
        
        if(i%3!==1||ch(.4))estacas(F,w-.8,fd+.5);else for(let q=0;q<2;q++)ourico(F,-w/4+q*w/2,fd+2.2,r(1,1.35));
        
        const fp=fd+.09;if(!['pneus','manilhas'].includes(nome)){risca(F,r(-.12,.12)*w,h*r(.5,.62),fp,w*.86,h*.52);if(ch(.6))K.risca(F,r(-.33,.33)*w,h*.28,fp+.01,3.4,1.5);if(ch(.35))cartazes(F,r(-.3,.3)*w,1.7,fp+.02,2+Math.floor(R()*3));const q=-(nome==='tijolo'?.36:nome==='blocos'?.62:.99);if(['tijolo','blocos'].includes(nome))pixo(F,pk([...K.PIX,...K.SIM]),r(-2,2),2,q-.04,3,r(-.05,.05),{ry:Math.PI})}
        if(ch(.28))faixa(F,r(-w/3,w/3),h+.1,fp+.12,r(1.3,1.7));
        if(ch(.42))ronda(F,w,h,Math.max(fd,.4));else escora(F,h);
        if(ch(.2)){F.v([r(-2,2),0,-1],[r(-2,2),h+r(3,5),-1],.09,pk(FER));}
        if(i%4===2)calha(F,0,h+.7,fd+.7,1.5,0,10,.8)}}}

  
  const farol=(F,a,y,f,t='q')=>{F.v([a,y-.6,f-.2],[a,y,f],.06,ACO);F.p('cil',a,y,f,.24,.34,.24,ESC,0,Math.PI/2+.35);F.p('lf',a,y-.14,f+.28,.34,.3,.04,0xffffff,0,.35);luz(F,a,y-.4,f+2.4,t,13,.9,3.4)};
  const cabana=(F,y,w,d)=>{for(let i=0;i<Math.round(d/.32);i++)F.p('tab',r(-.1,.1),y-.08,-d/2+.16+i*.32,w+r(0,.5),.09,.3,pk(MAD));for(let i=0;i<Math.round(w/.95);i++)F.p('ond',-w/2+(i+.5)*w/Math.round(w/.95),y-.3,d/2+.04*(i%2),1.1,r(1.2,1.7),.05,ch(.5)?pk(FER):pk(CHAPA),0,0,r(-.07,.07));for(const s of [-1,1]){for(let i=0;i<2;i++)F.p('ond',s*w/2,y-.2,-d/4+i*d/2,.05,r(1.1,1.6),d/2+.1,ch(.5)?pk(FER):pk(CHAPA),0,r(-.05,.05));for(const q of [-1,1])F.v([s*w/2,y-.3,q*d/2],[s*w/2,y+2.5+(q>0?.35:0),q*d/2],.12,pk(MAD))}for(let i=0;i<3;i++)F.p('ond',-w/2+(i+.5)*w/3,y+2.55+i*.04,r(-.1,.2),w/3+.4,.05,d+1.3,ch(.6)?pk(FER):pk(CHAPA),r(-.06,.06),-.13,r(-.06,.06));lancas(F.em(0,y-.2,d/2),w,0,.1,.7,.8);saco(F,0,y,d/2-.35,Math.round(w/.75),2);F.v([w/2-.3,y+2.4,-d/2],[w/2-.3+r(-.2,.2),y+r(5,6.6),-d/2],.08,pk(FER));K.pixo(F,pk(K.FAI),w/2+.45,y+r(4.3,4.8),-d/2,1.4,-Math.PI/2+r(-.06,.06));farol(F,-w/2+.3,y+2,d/2+.3)};
  const TORRE={
    
    onibus(F){const B=F.em(0,.1,-.4,0,-Math.PI/2);B.b(0,0,0,.1,.1,.1,ESC);onibus(0,0,0,pk([0x7a2a24,0x8f7a3a,0x3f4a4d]),pk([0xb8b3a5,0x2f3339]),{F:F.em(0,5.4,.9,0,-Math.PI/2)});for(const s of [-1,1]){F.v([s*3.2,-.2,-1.6],[s*1.2,8.4,-1.4],.24,pk(FER));F.v([s*3.4,-.2,1.8],[s*1.2,6,.8],.22,pk(FER))}for(const y of [3,6.5])F.v([-2.2,y,-1.9],[2.2,y,-1.9],.16,pk(FER));cabana(F.em(0,0,-.8),10.9,4.2,3.6);for(let i=0;i<3;i++)escada(F,1.8-i*1.1,i*3.6,(i+1)*3.6,-3.4,-2.6);return 11},
    
    treliça(F){const h=11,w=1.5;for(const s of [-1,1])for(const q of [-1,1])F.v([s*w*1.4,-.3,q*w*1.4],[s*w,h,q*w],.2,pk([0xa3823f,0x9a5e42]));for(let y=.4;y<h-1.6;y+=1.8)for(const q of [-1,1]){F.v([-w*1.25,y,q*w*1.25],[w*1.2,y+1.8,q*w*1.2],.09,0xa3823f);F.v([q*w*1.25,y,w*1.25],[q*w*1.2,y+1.8,-w*1.2],.09,0xa3823f)}cabana(F,h,4,3.8);for(let i=0;i<3;i++)escada(F,-.5+i*.5,i*3.7,(i+1)*3.7,-2.9,-2.1);F.v([1.4,h+2.8,0],[7.5,h+4.6,2.5],.2,0xa3823f);F.v([7.3,h+4.5,2.4],[7.3,h+1.2,2.4],.03,ESC);const J=F.em(7.3,h-.4,2.4,r(0,3));J.b(0,0,0,1.6,1.6,1.6,0x2a2622,0,0,0,.05,.4);for(let i=0;i<6;i++)for(const s of [-1,1])J.v([-.7+i*.28,0,s*.8],[-.7+i*.28,1.7,s*.8],.05,ACO);for(const y of [0,1.65])J.b(0,y,0,1.8,.1,1.8,pk(FER));return h},
    
    tanque(F){const h=8.6;for(let i=0;i<6;i++){const a=i/6*6.283;F.v([Math.cos(a)*2.6,-.3,Math.sin(a)*2.6],[Math.cos(a)*1.9,h,Math.sin(a)*1.9],.2,pk(FER))}for(const y of [2.6,5.6])for(let i=0;i<6;i++){const a=i/6*6.283,b=a+1.047,q=2.55-y*.07;F.v([Math.cos(a)*q,y,Math.sin(a)*q],[Math.cos(b)*q,y+.3,Math.sin(b)*q],.1,pk(FER))}F.p('cil',0,h,0,2.5,1.9,2.5,pk([0x7a3a2a,0x4d5f6b]));for(let i=0;i<14;i++){const a=i/14*6.283;F.estaca([Math.cos(a)*2.4,h+1.5,Math.sin(a)*2.4],[Math.cos(a)*3.3,h+r(2.6,3.4),Math.sin(a)*3.3],.09,pk(FER))}for(let i=0;i<4;i++){const a=i*1.571+.4;F.v([Math.cos(a)*2,h+1.8,Math.sin(a)*2],[Math.cos(a)*1.9,h+4.2,Math.sin(a)*1.9],.1,pk(MAD))}F.p('cone',0,h+4.1,0,3.1,1.5,3.1,pk(FER));for(let i=0;i<2;i++)escada(F,.6-i,i*4.4,(i+1)*4.4,-3.3,-2.3);K.pixo(F,pk(K.SIM),0,h+.95,2.53,1.8);farol(F,0,h+2.2,2.8);return h+2},
    
    casebre(F){for(let j=0;j<2;j++){F.b(r(-.2,.2),j*2.62-.1,-.2,6.1,2.6,2.44,pk([0x26282b,0x5b1f45,0x5a231e,0x57502f]),r(-.06,.06));for(let i=0;i<12;i++)F.b(-2.8+i*.5,j*2.62,1.06,.12,2.4,.05,ESC,0,0,0,.2,1.8)}K.risca(F,0,2.6,1.12,5.4,2.6);cabana(F.em(0,0,-.2),5.4,5,3.2);cabana(F.em(-.7,0,-.4),8.5,2.8,2.6);for(let i=0;i<4;i++)F.v([(i%2?1:-1)*1.9-.4,5.4,i<2?-1.6:1.1],[(i%2?1:-1)*1.3-.7,8.5,i<2?-1.5:.8],.14,pk(MAD));escada(F,2.5,0,5.4,-3.4,-1.8);escada(F,1.2,5.4,8.5,-2.6,-1.9);return 9}};
  const TS=[['s',-86,'treliça'],['s',-46,'casebre'],['s',-8,'onibus'],['s',28,'onibus'],['s',70,'tanque'],['n',-78,'tanque'],['n',-30,'casebre'],['n',12,'treliça'],['n',74,'onibus'],['l',-205,'casebre'],['l',-150,'onibus'],['l',-98,'treliça'],['l',-48,'tanque'],['l',12,'casebre'],['l',60,'onibus'],['l',112,'treliça'],['l',160,'casebre'],['l',222,'tanque'],['o',-206,'onibus'],['o',-150,'tanque'],['o',-96,'casebre'],['o',-40,'treliça'],['o',24,'onibus'],['o',96,'tanque'],['o',146,'treliça'],['o',200,'casebre']];
  for(const [l,t,q] of TS)TORRE[q](no(l,t,-3.6,r(-.04,.04)));

  
  for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*103,z=sz*244,F=K.solto(x,hAt(x,z)-.1,z,Math.atan2(sx,sz));
    for(let j=0;j<5;j++)F.p('conc',0,j*2.1,0,8.6-j*.45,2.1,8.6-j*.45,j%2?0xa09a8e:0x8f897e,j*.03);for(let i=0;i<4;i++){const a=i*Math.PI/2,Q=F.em(Math.sin(a)*4.35,0,Math.cos(a)*4.35,a);K.risca(Q,0,2.2,.02,7,3);pixo(Q,pk(K.SIM),0,6.4,-.75,3.4,r(-.05,.05),{rx:-.1});for(let k=0;k<4;k++)Q.p('ond',-2.8+k*1.9,r(3.4,7.6),-.3,1.9,r(1.4,2.4),.06,pk(FER),0,-.1,r(-.06,.06))}
    for(let i=0;i<26;i++){const a=i/26*6.283;F.estaca([Math.cos(a)*3.6,10,Math.sin(a)*3.6],[Math.cos(a)*r(4.8,5.8),r(11.4,13),Math.sin(a)*r(4.8,5.8)],.16,ch(.5)?pk(FER):pk(MAD))}cabana(F,10.6,5,4.4);F.v([0,13,0],[0,21,0],.18,pk(FER));for(let k=0;k<3;k++)pixo(F,pk(K.FAI),.95,19.6-k*2.6,0,1.7,r(-.05,.05),{ry:k*.3});F.p('serra',0,21,0,1.1,1.1,1,0x8d9092)}

  
  function portao(l,o){const [t,w]=PORTAO[l],F=no(l,t),H=o.h;
    for(const s of [-1,1]){const X=s*(w/2+2);for(const [a,f] of [[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]])F.v([X+a,-.3,f],[X+a*.8,H+3,f*.8],.34,pk(FER));for(let y=.3;y<H+1;y+=2.4)for(const f of [-1,1]){F.v([X-1.45,y,f*1.45],[X+1.4,y+2.4,f*1.35],.12,pk(FER));F.v([X+f*1.45,y,-1.45],[X+f*1.35,y+2.4,1.4],.12,pk(FER))}
      F.p('conc',X,-.3,0,4,3.2,4,0x9b958a);K.pixo(F,pk(K.SIM),X,1.7,2.05,2.5);for(let j=0;j<4;j++)F.p('ond',X+r(-.3,.3),3+j*1.7,1.5,3.2,1.9,.06,ch(.6)?pk(FER):pk(CHAPA),0,0,r(-.07,.07));for(const q of [1.62])pixo(F,o.mural?pk(['m1','m2','cc']):pk(K.SIM),X,H*.62,q,2.9);
      lancas(F.em(X,0,1.6),3.4,H*.45,0,.5,1.2);faixa(F,X,H+1.6,1.7,1.9);F.p('pir',X,H+3,0,4.2,3.4,4.2,pk(FER));F.estaca([X,H+5.6,0],[X,H+8.6,0],.2,ESC);
      for(let i=0;i<5;i++){const y=1+i*1.6;F.estaca([X-s*1.7,y,1],[X-s*2.6,y+.5,2.1],.12,pk(FER))}
      const g=s*o.abre,D=F.em(s*w/2,0,0,g);const m=-s*w/4;D.b(m,.2,0,w/2-.2,H*.62,.22,0x33302d);for(let i=0;i<4;i++)D.p('ond',m-w/4+(i+.5)*w/8,.35,.14,w/8+.1,H*.6,.05,i%2?pk(FER):pk(CHAPA),0,0,r(-.02,.02));for(const y of [.8,H*.32,H*.56]){D.b(m,y,.2,w/2-.1,.26,.18,ESC);for(let i=0;i<6;i++)D.p('cone',m-w/4+(i+.6)*w/12.5,y+.13,.28,.1,.8,.1,pk(FER),0,Math.PI/2)}for(let i=0;i<8;i++)D.estaca([m-w/4+(i+.5)*w/16,H*.62,0],[m-w/4+(i+.5)*w/16,H*.62+r(.9,1.7),.2],.1,pk(FER));K.pixo(D,s<0?'m1':'a1',m,H*.34,.3,w*.3);
      K.calha(F,s*w*.25,H-.2,.9,w*.32,0,11,1);tambor(F,X-s*.6,0,3.2,0x4a2a20);chamas.push([F.w(X-s*.6,1.05,3.2),1.1]);luz(F,X-s*.6,1.5,3.2,'fogo',13,.95,3.4,.8)}
    
    const L=w+7.4;for(const y of [H,H+1.9])for(const f of [-1,1])F.v([-L/2,y,f],[L/2,y,f],.26,pk(FER));for(let a=-L/2;a<L/2-.5;a+=1.9)for(const f of [-1,1])F.v([a,H,f],[a+1.9,H+1.9,f],.11,pk(FER));F.p('tab',0,H+1.95,0,L,.12,2.4,pk(MAD));lancas(F.em(0,0,.9),w+3,H+2,0,.45,1.35);
    F.b(0,H-.15,1.16,w*.86,2.15,.12,0x1d1b1a);pixo(F,o.txt,0,H+.95,1.27,w*.84,0,{h:w*.84/6.02});rolos(F.em(0,0,-.6),w+2,H+2,0,2);
    for(let i=0;i<Math.round(w/2.2);i++){const a=-w/2+1.1+i*2.2;F.v([a,H,.6],[a,H-r(.7,1.5),.6],.03,ESC);ch(.5)?F.p('ico',a,H-1.6,.6,.2,.26,.2,0xcfc4a6):F.p('cone',a,H-1.4,.6,.13,.7,.13,pk(FER),0,Math.PI)}
    
    for(const s of [-1,1]){ourico(F,s*(w/2-1),3.6,1.25);for(let i=0;i<3;i++)saco(F,s*(w/2+.5),0,-4-i*2.6,4,3);F.p('conc',s*w*.3,-.1,-7-s*2,4,1.2,.9,CONC,r(-.2,.2));lancas(F.em(s*w*.3,0,-7-s*2),3.6,1.1,.2,.5,.8)}
    F.b(0,.01,0,w,.1,3,0x2a2724);return F}
  {const F=portao('s',{h:9.5,abre:.95,txt:'ENTROU, MORREU',mural:1});onibus(0,0,0,0x7a2a24,0x232528,{F:F.em(0,12.6,0,Math.PI/2)});pixo(F,'ANARHIA',0,13.9,1.33,6.4);for(let i=0;i<5;i++)F.p('ond',-4+i*2,13.2,1.29,1.5,1.2,.04,pk(FER),0,0,r(-.1,.1));lancas(F.em(0,0,.6),10,15.7,0,.5,1.4);for(const s of [-1,1])F.v([s*4.4,11.5,0],[s*4.4,13.2,0],.4,pk(FER));luz(F,0,14.6,3,'r',14,.8,4)}
  portao('l',{h:7.5,abre:1.2,txt:'FODA-SE A AMC'});portao('n',{h:7.5,abre:.6,txt:'SAI DAQUI, PORRA'});portao('o',{h:7,abre:.5,txt:'ATIRAMOS PRIMEIRO'});
  return {trechos:nt,torres:TS.length+4,no}};

const montarFabricas=function(K){
  const {R,r,pk,ch,V,PAL,quadro,solto,usar,arteEm,recorte,furo,hAt,LUZ,luz,saco,escada,sag,F0,pixo,risca,cartazes,faixa,varal,vaso,tambor,calha,festao,placa,chamas,fumaca,lampiao,cadeira}=K,{FER,CHAPA,MAD,MADN,TINTA,LONA,ACO,ESC,CONC,TIJ,PANO}=PAL;
  const T1=0xb0988c,BW=6,HT=5.4,HA=8.2,HB=3.6;
  
  const ret=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
  recorte('te_jan',ret(BW,HT),[furo.ret(-1.35,1.5,1.9,2.7),furo.ret(1.35,1.5,1.9,2.7)]);recorte('te_por',ret(BW,HT),[furo.arco(0,.02,4.4,4.8)]);recorte('te_peq',ret(BW,HT),[furo.ret(-1.4,.02,1.5,2.6),furo.ret(1.2,1.5,2.2,2.7)]);recorte('te_ceg',ret(BW,HT),[]);recorte('te_rom',ret(BW,HT),[furo.rombo(.3,2.5,4,3.4)]);
  recorte('al_arc',ret(BW,HA),[furo.arco(0,.7,3.9,6.6)]);recorte('al_ceg',ret(BW,HA),[]);recorte('al_rom',ret(BW,HA),[furo.rombo(-.2,4.1,4.9,5.8)]);recorte('al_dup',ret(BW,HA),[furo.arco(-1.3,.8,1.7,6),furo.arco(1.3,.8,1.7,6)]);
  recorte('at_cir',ret(BW,HB),[furo.circ(0,1.8,1.15)]);
  recorte('dente',[[-.5,0],[.5,0],[.5,1]],[],.55);

  
  const pilastra=(F,a,H,g=1)=>{if(ch(.4))pixo(F,K.da(K.SIM),a,r(1.8,4.2),.62,1.15);if(ch(.22))pixo(F,K.da(K.PIX),a,r(HT+2,HT+5.5),.62,4.6,Math.PI/2,{h:1.05});F.p('tij',a,-.3,.18,1.15*g,H+.3,.8,0xa38b80,0,0,0,.05);F.p('conc',a,-.3,.24,1.45*g,1.2,1.05,0x8f897e);F.p('conc',a,HT-.25,.24,1.35*g,.5,1,0x8f897e);F.p('conc',a,H-.5,.24,1.4*g,.5,1.05,0x8f897e)};
  
  const tapa=(F,a,y,w,h)=>{const t=R();if(t<.4)for(let i=0;i<Math.round(h/.42);i++)F.p('tab',a+r(-.2,.2),y+i*.42,-.1,w*r(.85,1.1),.26,.06,pk(MAD),0,0,r(-.07,.07));else if(t<.75)for(let i=0;i<3;i++)F.p('ond',a-w/2+(i+.5)*w/3,y+r(-.2,.2),-.05+i*.04,w/3+.3,h+r(-.3,.4),.05,ch(.6)?pk(FER):pk(CHAPA),0,0,r(-.06,.06));else F.p('pano',a,y,-.15,w,h,.05,pk(LONA),0,.02,r(-.03,.03))};
  const vergalhoes=(F,a,y,w,h)=>{for(let i=0;i<9;i++){const q=r(0,6.28),x=a+Math.cos(q)*w*.46,z=y+Math.sin(q)*h*.46;F.v([x,z,-.3],[x-Math.cos(q)*r(.3,1)+r(-.2,.2),z-Math.sin(q)*r(.2,.8),r(-.5,.5)],.035,pk(FER))}for(let i=0;i<9;i++)F.p('tij',a+r(-w/2,w/2),-.05,r(.3,2),r(.3,.8),r(.15,.45),r(.3,.6),0xa38b80,r(0,3),r(-.4,.4),r(-.4,.4))};

  
  const TER={j:'te_jan',p:'te_por',d:'te_peq',c:'te_ceg',r:'te_rom'};
  function face(F,Lm,n,o){const w=Lm/n,H=HT+HA+(o.at?HB:0),mur=new Set(),s=w/BW;(o.m||[]).forEach(i=>{mur.add(i);mur.add(i+1)});
    for(let i=0;i<=n;i++)if(!(mur.has(i)&&mur.has(i-1)&&(o.m||[]).includes(i-1)))pilastra(F,-Lm/2+i*w,H);
    for(let i=0;i<n;i++){const a=-Lm/2+(i+.5)*w;let t=(o.t||'')[i]||pk(['j','j','j','c','d','r','j','c']);if(mur.has(i))t='c';if(t==='-')continue;
      F.p(TER[t],a,0,0,s,1,1,T1,0,0,0,.05);
      if(t==='j')for(const q of [-1.35,1.35]){const z=R();if(z<.6)F.p(ch(.3)?'vidA':ch(.5)?'vid0':'vid1',a+q*s,1.5,-.35,1.95,2.7,1,0xffffff,0,0,0,.02);else tapa(F,a+q*s,1.5,1.9,2.6);F.p('conc',a+q*s,1.25,.08,2.2,.25,.3,0x8f897e)}
      if(t==='d'){F.p('ond',a-1.4*s+.5,0,.25,1.4,2.5,.06,pk(FER),-.9);F.p('vid1',a+1.2*s,1.5,-.35,2.25,2.7,1,0xffffff);F.p('lq',a-1.4*s,2.85,.1,.5,.14,.16,0xffffff);luz(F,a-1.4*s,2.7,1.4,'q',7,.75,1.4)}
      if(t==='p'){F.b(a,4.75,-.35,4.7,.5,.5,ESC);if(ch(.55))F.p('ond',a,r(2.6,3.4),-.35,4.4,1.9,.06,pk(FER),0,0,r(-.05,.05));F.p('asf',a,-.12,1.4,4.8,.2,3,0x6d6a64);for(const q of [-1,1]){F.p('conc',a+q*2.55,-.2,.7,.5,1.1,.5,0xc2992c);if(ch(.6))for(let k=0;k<4;k++)F.estaca([a+q*2.5,.8+k*.9,.4],[a+q*3,1.1+k*.9,1.5],.09,pk(FER))}F.p('lf',a,4.9,.35,1.6,.1,.2,0xffffff);luz(F,a,4.6,2.4,pk(['q','q','uv','r']),11,.9,2.4)}
      if(t==='r'){vergalhoes(F,a+.3,2.5,4,3.4);if(ch(.6))tapa(F,a+.3,1.2,3.6,2.4)}
      if(t==='c'&&!mur.has(i))risca(F,a,2.6,.05,w*.78,3.4);if(t!=='p'&&t!=='r'&&!mur.has(i)){if(ch(.6))risca(F,a+r(-.3,.3),.8,.07,w*.76,1.3);if(ch(.5))risca(F,a,4.72,.07,w*.78,1.25)};if(ch(.38)&&!mur.has(i))cartazes(F,a+r(-1,1),1.9,.09,2+Math.floor(R()*2));
      
      const u=mur.has(i)?'al_ceg':ch(.09)?'al_rom':ch(.1)?'al_ceg':ch(.2)?'al_dup':'al_arc';F.p(u,a,HT,0,s,1,1,T1,0,0,0,.05);
      if(u==='al_arc'||u==='al_dup'){const z=R();F.p(z<.36?'vidA':z<.62?'vid0':'vid1',a,HT+.7,-.35,4.1*s,3.3,1,0xffffff,0,0,0,.02);F.p(z<.36?'vidA':z<.6?'vid1':'vid0',a,HT+4,-.35,4.1*s,3.3,1,0xffffff,0,0,0,.02);F.p('conc',a,HT+.42,.14,4.5*s,.28,.5,0x8f897e);if(z<.36&&ch(.6))LUZ.push({p:F.w(a,HT+3,1.6),t:'q',r:7,i:.42,h:.02,hb:0});if(ch(.13))tapa(F,a,HT+r(.7,2),4,r(2,3.4));if(ch(.12))varal(F,a-1.8,a+1.8,HT+2.2,.35);if(ch(.1))F.p('serra',a,HT+7.75,.3,.8,.8,1,0x9a5e42)}
      if(u==='al_rom'){vergalhoes(F,a-.2,HT+4.1,4.9,5.8);tapa(F,a-.2,HT+r(1.6,3),4.4,r(2,3))}if(u==='al_ceg'&&!mur.has(i))ch(.5)?risca(F,a,HT+4,.05,w*.8,5):pixo(F,pk(K.SIM),a,HT+4.4,.05,4);
      if(ch(.55)&&!mur.has(i))risca(F,a,HT+.15,.52,4.4,1.2);if(ch(.3)&&u==='al_arc')risca(F,a+r(-.3,.3),HT+r(1.8,3),.1,5.2,2.2);
      if(o.at){F.p('at_cir',a,HT+HA,0,s,1,1,T1,0,0,0,.05);F.p(ch(.5)?'vidA':'vid1',a,HT+HA+.6,-.3,2.4,2.4,1,0xffffff)}
      if(ch(o.fx??.16))faixa(F,a+(mur.has(i)?w/2:0)*0,H-.2,1.05,r(1.8,2.5))}
    for(const i of o.m||[]){const a=-Lm/2+(i+1)*w;pixo(F,o.mu?o.mu[(o.m).indexOf(i)]:pk(K.MUR),a,(HT+HA)/2+.2,.06,Math.min(2*w-1.75,10.35),0,{h:12.2});}
    
    F.p('conc',0,HT-.12,.12,Lm+1.2,.34,.7,0x8f897e);F.p('conc',0,H-.1,.2,Lm+1.6,.5,1.1,0x8f897e);for(let a=-Lm/2+.5;a<Lm/2;a+=1.3)F.p('tij',a,H-.6,.25,.5,.5,.55,0xa38b80);
    for(let i=0;i<n;i++){const a=-Lm/2+(i+.5)*w,h=ch(.16)?r(.2,.8):1.3;F.p('tij',a,H+.4,-.1,w,h,.55,0xa8928a,0,0,0,.05);if(h>1)F.p('conc',a,H+.4+h,-.1,w+.1,.2,.75,0x8f897e);const y=H+.5+h;const q=(i+Lm)%4|0;if(q===0)F.p('rolo',a,y+.4,0,w/2,1.1,1.1,0x6b6e72,0,r(0,6));if(q===1||q===3)for(let k=0;k<7;k++)F.estaca([a-w/2+k*w/7,y-.5,.1],[a-w/2+k*w/7+r(-.1,.1),y+r(.8,1.6),r(.5,1.2)],.07,ch(.6)?ESC:pk(FER));if(q===2&&ch(.6))F.p('serra',a,y+.25,.1,.9,.9,1,pk(FER),0,0,r(0,6))}
    for(let k=0;k<n/5;k++){const a=-Lm/2+Math.floor(r(1,n-1))*w+.85;F.p('cil',a,0,.35,.12,H,.12,pk(FER));F.p('cone',a,H,.35,.3,.4,.3,pk(FER),0,Math.PI)}
    return H}

  
  function serra(f,H){usar('telhado');arteEm('telhado');const n=12,w=f.w/n,al=5.6,F=solto(f.x,0,f.z,Math.PI),D=f.dp-1.2,m=14,d=D/m,an=Math.atan2(al,w),C=Math.hypot(al,w);
    for(let i=0;i<n;i++){const x0=-f.w/2+i*w,x1=x0+w;for(let j=0;j<m;j++){const z=-D/2+(j+.5)*d;for(let k=0;k<3;k++){const t=(k+.5)/3,q=R();if(q<.055)continue;const c=q<.14?pk(LONA):ch(.4)?pk(FER):pk([0x3d4146,0x4a4d50,0x565350,0x37393d]);F.p(q<.14?'pano':'ond',x0+w*t,H+al*t+(q<.14?.1:0)+r(0,.05),z,C/3+.35,.07,d+.14,c,r(-.01,.01),0,an+r(-.012,.012),.12)}
        const z2=R();F.p(z2<.4?'vidA':z2<.7?'vid0':'vid1',x1-.05,H+.3,z,d,al-.4,1,0xffffff,Math.PI/2,0,0,.02);F.v([x1,H,z-d/2],[x1,H+al+.15,z-d/2],.2,ESC);if(j%2===0){F.v([x0,H+.05,z],[x1,H+al-.1,z],.2,0x3a3633);F.v([x0,H-.2,z],[x1,H-.2,z],.2,0x3a3633);F.v([x0+w/2,H-.2,z],[x0+w/2,H+al/2,z],.12,0x3a3633)}}
      F.b(x1,H+al,0,.4,.3,D+.6,0x2c2a28);F.v([x1,H-.1,-D/2],[x1,H-.1,D/2],.35,0x3a3633);
      for(const s of [-1,1]){F.p('dente',x0+w/2,H-.1,s*(D/2+.6)+(s>0?0:.55),w,al+.2,1,T1,0,0,0,.05);if(ch(.75))pixo(solto(f.x,0,f.z+s*(D/2+.6),s>0?0:Math.PI),pk(K.SIM),-s*(x0+w*.7),H+2.1,.04,2.9)}
      if(i%3===1)for(let k=0;k<9;k++)F.estaca([x1,H+al,-D/2+(k+.5)*D/9],[x1+r(-.3,.6),H+al+r(1.2,2.2),-D/2+(k+.5)*D/9+r(-.3,.3)],.12,pk(FER))}
    usar('fixo');arteEm('fixo')}
  
  const noDente=(f,H,i,id,z,w)=>{const n=12,L=f.w/n,al=5.6,an=Math.atan2(al,L);arteEm('telhado');const Q=quadro(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,0,an)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI/2)).setPosition(-f.w/2+(i+.5)*L,H+al/2+.22,f.z-z).premultiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(f.x,0,f.z)));pixo(Q,id,0,0,0,w,Math.PI/2);arteEm('fixo')};

  
  function torre(x,z,w,H,o={}){const F=solto(x,0,z);F.p('conc',0,-.3,0,w+.9,1.6,w+.9,0x8f897e);F.p('tij',0,0,0,w,H,w,T1);for(const s of [-1,1])for(const q of [-1,1])F.p('tij',s*w/2,0,q*w/2,1.2,H+.8,1.2,0xa38b80);for(const y of [HT-.1,HT+HA,H-.3])F.p('conc',0,y,0,w+1,.45,w+1,0x8f897e);
    for(let i=0;i<4;i++){const Q=solto(x+Math.sin(i*1.5708)*w/2,0,z+Math.cos(i*1.5708)*w/2,i*1.5708);for(let y=HT+1;y<H-5;y+=5.2){Q.b(0,y,.02,1.5,3.6,.06,0x0e0d0d);Q.p(ch(.5)?'vidA':'vid1',0,y,.07,1.5,3.6,1,0xffffff);Q.p('conc',0,y-.25,.1,2,.25,.4,0x8f897e)}risca(Q,0,2.6,.06,w*.9,3.6);if(H>HT+HA+4)pixo(Q,pk(K.SIM),0,H-2.6,.06,w*.55);if(ch(.7))faixa(Q,ch(.5)?-w*.3:w*.3,H-.6,.75,1.8)}
    const T=o.topo||'pir';if(T==='pir'){F.p('pir',0,H+.1,0,w+1.6,w*1.25,w+1.6,pk([0x3a2f2c,0x4a2620,0x2b2d31]));F.estaca([0,H+w*1.1,0],[0,H+w*1.25+4,0],.24,ESC);F.p('serra',0,H+w*1.25+2.4,0,.9,.9,1,0x9a5e42);for(let i=0;i<16;i++){const a=i/16*6.283,q=w*.62;F.estaca([Math.cos(a)*q,H,Math.sin(a)*q],[Math.cos(a)*(q+1.4),H+r(1,2.2),Math.sin(a)*(q+1.4)],.13,pk(FER))}}
    else{for(let i=0;i<18;i++){const a=i/18*6.283,q=w*.6;F.estaca([Math.cos(a)*q,H-.4,Math.sin(a)*q],[Math.cos(a)*(q+1.5),H+r(1.6,3),Math.sin(a)*(q+1.5)],.16,pk(FER))}for(const s of [-1,1])for(const q of [-1,1])F.v([s*w*.36,H,q*w*.36],[s*w*.34,H+3.2,q*w*.34],.16,pk(MAD));for(let i=0;i<4;i++)F.p('ond',-w*.4+i*w*.27,H+3.2,0,w*.3,.06,w*1.05,pk(FER),0,-.1,r(-.04,.04));saco(F,0,H,w*.38,6,3);F.p('lf',0,H+2.6,w*.42,.7,.5,.1,0xffffff);luz(F,0,H+2.4,w*.7,'f',16,.9,4);F.v([w*.3,H+3,0],[w*.3,H+9,0],.12,pk(FER));K.pixo(F,pk(K.FAI),w*.3+1.1,H+7.6,0,2.1,-Math.PI/2)}}

  const FB=K.fab,faces=f=>({S:solto(f.x,-.05,f.z+f.dp/2),N:solto(f.x,-.05,f.z-f.dp/2,Math.PI),L:solto(f.x+f.w/2,-.05,f.z,Math.PI/2),O:solto(f.x-f.w/2,-.05,f.z,-Math.PI/2)});
  const piso=(f,c)=>{const F=solto(f.x,0,f.z);F.p('conc',0,-.3,0,f.w-.8,.45,f.dp-.8,c)};
  const colunas=(f,H,nx,zs)=>{const F=solto(f.x,.1,f.z);for(let i=1;i<nx;i++)for(const z of zs){const x=-f.w/2+i*f.w/nx;for(const s of [-.22,.22])F.b(x+s,0,z,.08,H-.3,.5,0x4a3b34);F.b(x,0,z,.4,H-.3,.08,0x4a3b34);F.p('conc',x,0,z,1.1,.7,1.1,0x8f897e);if(ch(.35))F.b(x,1,z,.56,1.1,.6,pk([0xc79a2c,0x9a2a24,0xb5316f]))}};

  
  {const f=FB[0],Q=faces(f);piso(f,0x67625a);face(Q.S,f.w,25,{t:'jjpjcrjjppjjdjjpjjrjcpjdj',m:[4,17],mu:['mu2','mu3']});face(Q.N,f.w,25,{t:'jrjpjjcjjdjjcjpjjrjjcjpjj',m:[5,19],mu:['mu1','mu0']});face(Q.L,f.dp,12,{t:'jjcpjjjpjrjj',m:[8],mu:['mu1']});const H=face(Q.O,f.dp,12,{t:'jcjjpjjrjjdj',m:[1],mu:['mu0']});serra(f,H+.2);colunas(f,H,12,[-17,0,17]);noDente(f,H+.2,3,'m2',f.z+4,10);noDente(f,H+.2,8,'ANARHIA',f.z,30);noDente(f,H+.2,10,'KAOS',f.z+3,26);
    torre(f.x+f.w/2,f.z+f.dp/2,8,24,{});torre(f.x-f.w/2,f.z+f.dp/2,7,19,{topo:'v'});torre(f.x-f.w/2,f.z-f.dp/2,7,21,{})}
  
  {const f=FB[2],Q=faces(f);piso(f,0x6b645a);face(Q.S,f.w,25,{t:'jdjjpjcjjjrjpjjdjjjcjpjjj',m:[6,18],mu:['mu0','mu1'],fx:.28});face(Q.N,f.w,25,{t:'jjpjjjdrjjjpjjjcjjpjjdjcj',m:[3,14],mu:['mu3','mu2']});face(Q.L,f.dp,12,{t:'jjdjpjjcjjrj',m:[1],mu:['mu3']});const H=face(Q.O,f.dp,12,{t:'jrjjpjdjjcjj',m:[8],mu:['mu2']});serra(f,H+.2);colunas(f,H,12,[-18,0,18]);noDente(f,H+.2,2,'FODA-SE',f.z,30);noDente(f,H+.2,5,'a3',f.z-6,10);noDente(f,H+.2,9,'mk',f.z+8,10);
    torre(f.x+f.w/2,f.z+f.dp/2,8,25,{topo:'v'});torre(f.x-f.w/2,f.z+f.dp/2,8,22,{});torre(f.x+f.w/2,f.z-f.dp/2,6.5,19,{})}

  
  {const f=FB[1],Q=faces(f),F=solto(f.x,0,f.z);piso(f,0x5f5a53);face(Q.S,f.w,28,{at:1,t:'jjpjjcjjdjj------jjdjjjcjpjj',m:[4,23],mu:['mu1','mu2'],fx:.3});face(Q.N,f.w,28,{at:1,t:'jjpjcjjpjjdjjrjcjjpjjjjcjpjj',m:[8,14,21],mu:['mu3','mu0','mu2'],fx:.2});face(Q.L,f.dp,13,{at:1,t:'jpjj-----jjpj',m:[]});face(Q.O,f.dp,13,{at:1,t:'jpjj-----jjpj',m:[]});
    const H=HT+HA+HB,NZ=19,Y1=23,Y2=31,Y3=43,X=f.w/2;
    
    recorte('front',[[-NZ-1,0],[NZ+1,0],[NZ+1,Y2],[NZ+2.4,Y2],[NZ+2.4,Y2+2.6],[NZ-1.6,Y2+2.6],[NZ-1.6,Y2+4.2],[NZ-5.6,Y2+4.2],[NZ-5.6,Y2+7.4],[NZ-9.6,Y2+7.4],[NZ-9.6,Y3-1],[4.6,Y3-1],[4.6,Y3+3],[-4.6,Y3+3],[-4.6,Y3-1],[-NZ+9.6,Y3-1],[-NZ+9.6,Y2+7.4],[-NZ+5.6,Y2+7.4],[-NZ+5.6,Y2+4.2],[-NZ+1.6,Y2+4.2],[-NZ+1.6,Y2+2.6],[-NZ-2.4,Y2+2.6],[-NZ-2.4,Y2],[-NZ-1,Y2]],[furo.arco(0,.02,8,11),furo.arco(-12,1.5,4.4,10),furo.arco(12,1.5,4.4,10),furo.circ(0,24,6.6),furo.arco(-13.4,16,2.6,9),furo.arco(13.4,16,2.6,9),furo.arco(0,34,3,6)],.9);
    recorte('cunha',[[0,0],[NZ+1,0],[0,Y1-H]],[],.6);
    for(const s of [1,-1]){const P=solto(f.x+s*(X+.35),0,f.z,s*Math.PI/2);P.p('front',0,0,0,1,1,1,T1,0,0,0,.03);P.p('rosa',0,17.3,-.5,13.4,13.4,1,0xffffff);LUZ.push({p:P.w(0,24,3),t:'r',r:16,i:.55,h:.02,hb:0});for(const a of [-12,12]){P.p('vidA',a,1.5,-.6,4.6,5,1,0xffffff);P.p('vid0',a,6.5,-.6,4.6,5,1,0xffffff)}for(const a of [-13.4,13.4]){P.p('vid1',a,16,-.6,2.8,4.6,1,0xffffff);P.p('vidA',a,20.6,-.6,2.8,4.6,1,0xffffff)}P.b(0,34,-.7,3.2,6,.1,0x0e0d0d);
      for(const a of [-19.5,-7.6,7.6,19.5]){P.p('tij',a,-.3,.5,1.9,(Math.abs(a)>10?Y2:Y3-4)+.3,1.3,0xa38b80);P.p('conc',a,-.3,.6,2.3,1.7,1.7,0x8f897e);P.p('pir',a,(Math.abs(a)>10?Y2+2.6:Y3-4),.5,2.6,4.4,2.2,0x3a2f2c)}for(const y of [13.6,Y2-.4])P.p('conc',0,y,.3,40,.5,1,0x8f897e);
      P.p('conc',0,Y3+3,-.4,10,.5,1.6,0x8f897e);P.estaca([0,Y3+3,-.4],[0,Y3+11,-.4],.3,ESC);for(let i=0;i<9;i++)P.estaca([-4.4+i*1.1,Y3+3.3,-.3],[-4.4+i*1.1,Y3+r(4.6,6),.2],.14,pk(FER));
      for(const a of [-4.7,4.7])for(let k=0;k<7;k++)P.estaca([a,1.5+k*1.4,.4],[a*1.1,2+k*1.4,2.2],.13,pk(FER));for(const a of [-5.6,5.6])faixa(P,a,16.5,1.4,2.6);pixo(P,s>0?'m1':'a1',-12,13.2,.08,3.6);pixo(P,s>0?'a2':'m3',12,13.2,.08,3.6);pixo(P,'RENEGADO BOM É MORTO',0,15.4,1.05,13.5,0);risca(P,-15.8,3,.08,4,3);risca(P,15.8,3,.08,4,3);
      calha(P,0,11.8,1,4,0,13,1);luz(P,0,9,4,'q',15,.8,.1);
      for(const q of [-1,1]){const C=q*s>0?solto(f.x+s*(X-(s>0?0:0)),H,f.z+q*NZ,0):null;const W2=solto(f.x+s*X,H,f.z+q*NZ,-q*Math.PI/2);usar('telhado');W2.p('cunha',0,-.1,q*s>0?.3:.3,1,1,1,T1);usar('fixo')}}
    
    const nb=14,bw=f.w/nb;for(const q of [-1,1]){for(let i=0;i<=nb;i++){const x=-X+i*bw;F.p('tij',x,0,q*NZ,1.7,H-1,1.7,0xa38b80);F.p('conc',x,0,q*NZ,2.3,1.3,2.3,0x8f897e);F.p('conc',x,H-1.4,q*NZ,2.3,.6,2.3,0x8f897e);if(i%2===0)faixa(solto(f.x+x,0,f.z+q*(NZ-1),q>0?Math.PI:0),0,12.5,.1,2)}
      usar('telhado');arteEm('telhado');const P=solto(f.x,0,f.z+q*(NZ+.4),q>0?0:Math.PI);for(let i=0;i<nb;i++){const a=-X+(i+.5)*bw;P.p('tij',a,H-1,-.4,bw,Y1-H+1.6,.7,T1);P.p('tij',a,Y2-1.1,-.4,bw,1.3,.7,T1);for(const k of [-1.5,1.5]){const z=R();P.p(z<.45?'vidA':z<.7?'vid0':'vid1',a+k,Y1+.6,-.4,2.95,Y2-Y1-1.7,1,0xffffff)}P.p('tij',a-bw/2,H,-.2,1.1,Y2-H,1.2,0xa38b80);
          const o=20;P.v([a-bw/2,H+1.6,o-.6],[a-bw/2,Y2-1.4,.4],.42,0x3a2c27);P.v([a-bw/2,H+1.2,o-7],[a-bw/2,Y1+4,.4],.24,0x3a2c27);for(let k=1;k<4;k++)P.v([a-bw/2,H+1.6+(Y2-3-H)*(1-(o-k*4.5)/o)-.2,o-k*4.5],[a-bw/2,Y1-(o-k*4.5)*.24+.2,o-k*4.5],.14,0x3a2c27);P.p('tij',a-bw/2,H,o,1.5,3.4,1.7,0xa38b80);P.p('pir',a-bw/2,H+3.4,o,1.9,3,2.1,0x3a2f2c);P.estaca([a-bw/2,H+6,o],[a-bw/2,H+7.6,o],.13,ESC)}
        P.p('conc',0,Y2-.1,.1,f.w+1,.5,1.4,0x8f897e);
        const n=34,an=Math.atan2(Y1-H,20),C=Math.hypot(Y1-H,20);for(let i=0;i<n;i++)for(let k=0;k<3;k++){const z=R();if(z<.05)continue;const t=(k+.5)/3;P.p(z<.12?'pano':'ond',-X+(i+.5)*f.w/n,Y1-(Y1-H)*t+r(0,.06)+(z<.12?.08:0),20*t,f.w/n+.14,.07,C/3+.4,z<.12?pk(LONA):ch(.42)?pk(FER):pk([0x3d4146,0x4a4d50,0x565350]),0,an+r(-.01,.01),0,.12)}
        const A=Math.atan2(Y3-Y2,NZ+.6),C2=Math.hypot(Y3-Y2,NZ+.6);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const z=R();if(z<.06)continue;const t=(k+.5)/4;P.p('ond',-X+(i+.5)*f.w/n,Y3-(Y3-Y2)*t+r(0,.07),-NZ-.4+(NZ+.6)*t,f.w/n+.16,.08,C2/4+.4,ch(.24)?pk(FER):pk([0x2e3034,0x383a3e,0x26282b,0x43362f]),0,A+r(-.01,.01),0,.12)}
        for(let i=0;i<=nb;i++)P.v([-X+i*bw,Y2,-.4],[-X+i*bw,Y3-.2,-NZ-.4],.36,0x3a2c27);
        const L=quadro(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(A-Math.PI/2,0,0)).setPosition(0,Y3-(Y3-Y2)*.5+.32,-NZ-.4+(NZ+.6)*.5+.12).premultiply(P.base));pixo(L,q>0?'VÃO TOMAR NO CU':'CAI FORA',q>0?-36:0,0,0,q>0?70:46,0,{h:16});if(q>0){pixo(L,'m1',44,0,0,17);pixo(L,'a2',68,0,0,15)}else{pixo(L,'a1',-52,0,0,16);pixo(L,'cv',50,0,0,15)}
        usar('fixo');arteEm('fixo')}
    
    usar('telhado');for(let i=0;i<44;i++){const x=-X+1+i*(f.w-2)/43,h=1.4+2.2*Math.abs(Math.sin(i*.55));F.estaca([x,Y3-.2,0],[x+.5,Y3+h,r(-.3,.3)],.2,pk([...FER,ESC]))}F.b(0,Y3-.25,0,f.w,.4,1,0x2c2a28);
    for(const [x,z] of [[-52,28],[34,29],[-20,-29]]){const N=solto(f.x+x,20.6,f.z+z);for(const s of [-1,1])for(const q of [-1,1])N.v([s*2,-2,q*1.6],[s*2,4,q*1.6],.14,pk(MAD));for(let i=0;i<6;i++)N.p('tab',-2+i*.8,1,0,.75,.1,3.8,pk(MADN));for(let i=0;i<5;i++)N.p('ond',-2+i,.8,1.7,1.1,r(1.3,1.8),.05,pk(FER),0,0,r(-.05,.05));for(let i=0;i<4;i++)N.p('ond',-1.8+i*1.2,3.9,0,1.4,.06,4.2,pk(FER),0,-.1,r(-.04,.04));saco(N,0,1.1,1.3,5,2);N.p('lf',1.5,2.6,1.9,.5,.4,.1,0xffffff);luz(N,1.5,2.6,3,'f',12,.8,3);K.pixo(N,pk(K.FAI),2.9,5.6,0,1.6,-Math.PI/2);N.v([2,3.8,0],[2,7,0],.1,pk(FER))}
    usar('fixo');
    
    const Z=f.z+f.dp/2,TW=26,TD=11,TH=50,P=solto(8,0,Z+TD),B=solto(8,0,Z+TD/2);
    recorte('portal',ret(TW,TH),[furo.arco(0,.02,10,14),furo.circ(0,27,5.6),furo.arco(-9.4,2,2.6,9),furo.arco(9.4,2,2.6,9),furo.arco(-9.4,18,2.4,14),furo.arco(9.4,18,2.4,14),furo.arco(-5,36.5,3,9.5),furo.arco(0,36.5,3,9.5),furo.arco(5,36.5,3,9.5)],1);
    recorte('portal2',ret(TD,TH),[furo.arco(0,19,2.6,12),furo.arco(-2.3,36.5,2.6,9),furo.arco(2.3,36.5,2.6,9)],.8);
    P.p('portal',0,0,0,1,1,1,T1);solto(8,0,Z-1,Math.PI).p('portal',0,20,0,1,.6,1,T1);for(const s of [-1,1])solto(8+s*TW/2,0,Z+TD/2,s*Math.PI/2).p('portal2',0,0,0,1,1,1,T1);
    P.p('rosa',0,21.3,-.6,11.4,11.4,1,0xffffff);LUZ.push({p:P.w(0,27,3),t:'r',r:18,i:.7,h:.02,hb:0});for(const a of [-9.4,9.4]){P.p('vidA',a,2,-.7,2.8,4.5,1,0xffffff);P.p('vid0',a,6.5,-.7,2.8,4.5,1,0xffffff);for(let k=0;k<3;k++)P.p(ch(.5)?'vidA':'vid1',a,18+k*4.7,-.7,2.6,4.7,1,0xffffff)}
    for(const a of [-13,-6.4,6.4,13]){const h=Math.abs(a)>10?TH:35;P.p('tij',a,-.3,.5,2,h+.3,1.5,0xa38b80);P.p('conc',a,-.3,.6,2.6,2.2,2,0x8f897e);P.p('pir',a,h,.5,2.8,6,2.6,0x3a2f2c);P.estaca([a,h+5,.5],[a,h+8.4,.5],.2,ESC)}for(const y of [15.4,34.8,TH-.5])B.p('conc',0,y,0,TW+1.8,.7,TD+1.8,0x8f897e);
    for(const y of [35.4,TH-.4])B.p('conc',0,y,0,TW-1,.4,TD-1,0x6d685e);for(const a of [-5,0,5]){B.v([a,TH-1,0],[a,43.6,0],.1,ESC);B.p('cil',a,41,0,.9,2.6,.9,pk([0x6b2f26,0x8a6a2c,0x4d5f6b]));B.p('cil',a,40.7,0,1.15,.35,1.15,ESC);luz(B,a,39,0,'r',9,.7,3.2)}
    B.p('pir',0,TH+.2,0,TW+2,17,TD+2,0x2b2a2c);B.estaca([0,TH+15,0],[0,TH+27,0],.4,ESC);for(const [y,s] of [[TH+20,1.8],[TH+23.5,1.1]])B.p('serra',0,y,0,s,s,2,0x9a5e42);for(let i=0;i<34;i++){const t=i/34*4,k=Math.floor(t),u=(t-k)*2-1,[x,z]=k===0?[u*13.6,6.2]:k===1?[13.6,-u*6.2]:k===2?[-u*13.6,-6.2]:[-13.6,u*6.2],n=Math.hypot(x/13.6,z/6.2);B.estaca([x,TH,z],[x*1.13,TH+r(2,4),z*1.24],.2,ch(.5)?pk(FER):ESC)}
    
    for(let i=0;i<3;i++)P.p('conc',0,-.3,1.6-i*.5+1.6,13-i*.8,.25+i*.18+.3,4-i,0x9b958a);for(const s of [-1,1]){for(let k=0;k<9;k++)P.estaca([s*5.3,1.4+k*1.4,.3],[s*6,2+k*1.4,2.8],.16,pk(FER));for(let k=0;k<3;k++)faixa(P,s*(8.4+k*2.1)-(s>0?0:0),14.6,1.5+k*.04,1.9);pixo(P,s<0?'a1':'cc',s*9.6,13.4,.1,3.4);pixo(P,s<0?'mk':'cv',s*9.6,34,1.12-1,2.4);chamas.push([P.w(s*7.4,2,3.4),1.5]);P.p('cil',s*7.4,0,3.4,.55,1.5,.55,0x4a2a20);P.p('cil',s*7.4,1.4,3.4,.8,.3,.8,ESC);luz(P,s*7.4,2.6,3.6,'fogo',17,1,5,.8)}
    P.b(0,15.7,1.25,18,3,.2,0x1a1817);pixo(P,'NINGUÉM MANDA NESSA PORRA',0,17.2,1.38,17,0,{h:2.85});for(let i=0;i<4;i++)P.p('lf',-6.6+i*4.4,18.9,2,.7,.2,.3,0xffffff);luz(P,0,17,4,'q',16,.9,.1);pixo(P,'ANARHIA',0,20.1,.08,9);for(let i=0;i<9;i++)P.v([-4.4+i*1.1,14.2-Math.abs(i-4)*.55,-.4],[-4.4+i*1.1,12.6-Math.abs(i-4)*.7,-.4],.05,ESC);
    for(const s of [-1,1]){const W=solto(8+s*TW/2,0,Z+TD/2,s*Math.PI/2);risca(W,0,3,.06,8.6,4);pixo(W,pk(K.MUR),0,11,.06,8.6);faixa(W,0,35,.8,2.6)}
    
    for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]])torre(f.x+x*X,f.z+z*f.dp/2,8.5,z>0?31:27,{topo:z>0?'pir':'v'})}

  
  {const F=solto(7,-.1,-188.5);F.p('conc',0,-.3,0,11,3,11,0x8f897e);let y=2.6;for(let i=0;i<7;i++){const q=4.1-i*.26;F.p('cilt',0,y,0,q,10.2,q,i%2?T1:0x7a2a22);F.p('cil',0,y+9.9,0,q*.95,.5,q*.95,0x3a2f2c);y+=10.1}
    for(let i=0;i<14;i++){const a=i/14*6.283;F.estaca([Math.cos(a)*2,y-1,Math.sin(a)*2],[Math.cos(a)*4.4,y+r(2,4.6),Math.sin(a)*4.4],.22,pk(FER))}F.p('cil',0,y-.2,0,2.5,.6,2.5,0x232528);fumaca.push(F.w(0,y+1,0),F.w(.6,y+1.6,0));
    for(let k=0;k<4;k++){const a=k*Math.PI/2+.4,q=F.em(Math.sin(a)*3.75,0,Math.cos(a)*3.75,a);pixo(q,['ANARHIA','VÃO TOMAR NO CU','FODA-SE','SEM DONO'][k],0,26,.3,k===1?34:22,-Math.PI/2,{h:k===1?4.4:4.6,rx:-.026});pixo(q,k%2?'m2':'a3',0,50,-.35,3.8,0,{rx:-.026});pixo(q,pk(K.SIM),0,6,.6,4.2)}
    for(let i=0;i<26;i++)F.b(0,3+i*2.4,-4.35+i*.066,.7,.09,.3,ACO);
    for(let i=0;i<12;i++){const a=i/12*6.283,p=[Math.cos(a)*5.4,46,Math.sin(a)*5.4];F.v([Math.cos(a)*2.9,43,Math.sin(a)*2.9],p,.14,pk(FER));F.p('tab',Math.cos(a)*4.1,46,Math.sin(a)*4.1,2.9,.12,2.3,pk(MAD),-a);F.p('ond',Math.cos(a)*5.4,46,Math.sin(a)*5.4,.05,r(1.1,1.6),2.9,pk(FER),-a)}luz(F,0,48,5.6,'f',16,.8,4);luz(F,0,y+2,0,'r',10,.8,6)}
  return {H2:HT+HA+HB,H1:HT+HA}};

const montarMiolo=function(K){
  const {R,r,pk,ch,PAL,quadro,solto,pixo,risca,cartazes,LUZ,luz,saco,varal,vaso,tambor,caixa,pilha,cadeira,mesa,banco,galao,bicicleta,fogueira,moto,barraca,lampiao,placa}=K,{FER,CHAPA,MAD,MADN,TINTA,PANO,ACO,ESC,LONA}=PAL,Y=.14;
  const reg=K.miolo={paredes:[],portas:[],salas:[]},TI=['iglu','canadense','lona'],OL=0x4b5238,VM=0x8f1f1a;
  
  let estante=(F,w=3.2,n=4,tipo=0)=>{for(let j=0;j<n;j++){F.p('tab',0,.25+j*.62,0,w,.06,.7,pk(MADN));const m=Math.floor(w/.42);for(let k=0;k<m;k++)if(ch(.88)){const a=-w/2+(k+.5)*w/m;tipo===1?F.p('cil',a,.31+j*.62,0,.13,r(.2,.4),.13,pk([0xa8302a,0xb8b4a6,0x3f6b8a,0xc2992c,0x4b7a4a])):tipo===2?F.p('pano',a,.31+j*.62,0,.38,r(.12,.36),.55,pk(PANO)):F.b(a,.31+j*.62,r(-.1,.1),r(.2,.38),r(.16,.46),r(.25,.5),pk([...TINTA,...MADN,...CHAPA]),r(-.2,.2))}}for(const s of [-1,1])for(const q of [-.3,.3])F.b(s*w/2,0,q,.06,n*.62+.2,.06,ACO)};
  let bancada=(F,w=3,c)=>{mesa(F,0,0,w,1.1,pk(MAD),.9);for(let k=0;k<w*5;k++)F.b(r(-w/2+.2,w/2-.2),.9,r(-.42,.42),r(.06,.4),r(.04,.24),r(.06,.3),pk([...TINTA,...CHAPA,ESC,0x9a9d9f]),r(0,3));F.b(w/2-.3,.9,-.2,.3,.34,.26,c??0x37506e)};
  let colchao=(F,ry=0)=>{const Q=F.em(0,0,0,ry);Q.p('tab',0,0,0,1.5,.14,2.1,pk(MAD));Q.p('pano',0,.14,0,1.4,.22,2,0xb8b0a0);Q.p('pano',r(-.05,.05),.34,.3,1.5,.08,1.4,pk(PANO),r(-.08,.08));Q.p('pano',.3*pk([-1,1]),.36,-.75,.55,.14,.36,0xd8d2c4,r(-.2,.2))};
  let sofa=F=>{const c=pk(PANO);F.p('pano',0,.1,0,2.1,.36,.95,c);F.p('pano',0,.4,-.4,2.1,.5,.2,c);for(const s of [-1,1])F.p('pano',s*1.05,.1,0,.22,.6,.95,c)};
  let fogao=F=>{F.b(0,0,0,1.7,.9,.85,0x4a4d50);for(const [a,q] of [[-.5,-.2],[.05,-.2],[-.5,.2],[.05,.2]])F.p('cil',a,.9,q,.17,.03,.17,ESC);for(const a of [-.5,.05]){F.p('cil',a,.93,pk([-.2,.2]),.22,.3,.22,0x8d9092)}F.p('brasa',.6,.35,.43,.4,.25,.03,0xffffff);luz(F,0,1,.9,'fogo',5,.5,1)};
  let cunhete=(F,n=2)=>{for(let j=0;j<n;j++)for(let i=0;i<2;i++){F.b(-.6+i*1.2,j*.46,0,1.12,.42,.6,pk([OL,0x5b6142,0x6b5a3a]));for(const s of [-1,1])F.b(-.6+i*1.2+s*.4,j*.46,0,.07,.44,.63,ESC)}};
  let pneus=F=>{for(let k=0;k<3;k++)for(let j=0;j<3+(k&1);j++)F.p('pneu',-1.1+k*1.1,.14+j*.28,r(-.06,.06),1.1,1.05,1.1,0x232427)};
  let cacos=F=>{for(let k=0;k<34;k++)F.b(r(-1.4,1.4),r(0,.7),r(-1,1),r(.2,1.1),r(.08,.4),r(.15,.7),pk([...FER,...CHAPA,ESC]),r(0,3),r(-.5,.5),r(-.5,.5))};
  let armarios=(F,n=4)=>{for(let i=0;i<n;i++){const a=(i-(n-1)/2)*.68,c=pk([0x5a6a62,0x6d7f86,0x4a4d50,0x7a3a32]);F.b(a,0,0,.64,1.95,.55,c);for(const y of [1.5,1.6,1.7])F.b(a,y,.28,.34,.02,.01,ESC);F.b(a,1.95,0,.5,r(.1,.3),.4,pk([...MADN,...PANO]),r(-.2,.2))}};
  let motor=F=>{F.b(0,0,0,1.1,.12,.9,ESC);F.b(0,.12,0,.8,.62,.55,pk([0x5a5e62,0x7a3a32,0x3a5a70]));for(let i=0;i<4;i++)F.p('cil',-.3+i*.2,.74,0,.07,.16,.07,ACO);F.p('cil',.48,.35,0,.22,.08,.22,ESC,0,0,Math.PI/2)};
  const tapete=(F,w,d)=>{F.p('pano',0,.0,0,w,.03,d,pk(PANO));F.p('pano',0,.012,0,w*.8,.03,d*.76,pk(PANO))};
  const roda4=F=>{fogueira(F,0,0,.8);for(let k=0;k<4;k++)cadeira(F,Math.cos(k*1.57)*1.8,0,Math.sin(k*1.57)*1.8,k*-1.57-1.57)};
  let maca=F=>{F.b(0,.55,0,.8,.08,2,0x9a9d9f);for(const a of [-.35,.35])for(const q of [-.9,.9])F.b(a,0,q,.05,.55,.05,ACO);F.p('pano',0,.63,0,.76,.1,1.9,0xcfd2cc);F.p('pano',0,.72,-.7,.5,.1,.35,0xd8d2c4);F.v([.55,0,-.8],[.55,1.8,-.8],.03,ACO);F.p('pano',.55,1.45,-.8,.16,.28,.06,0xc9d8dc)};
  let vasoS=F=>{F.b(0,0,-.25,.45,.8,.2,0xd2d0c6);F.p('cil',0,0,.1,.24,.4,.28,0xd2d0c6)};
  
  {const t=K.troca,q=(n,w,d,k,p)=>F=>({n,F,w,d,k,p});
    estante=t(estante,(F,w=3.2,n=4,tp=0)=>[-1,1].map(s=>({n:'rack',F:F.em(s*w/4,0,0),w:w/2,d:.65,k:[1,n>3?1.3:1.05,1],p:{carga:tp===1?['latas','potes','comida']:tp===2?['tecidos','botas']:['caixas','ferro','galoes']}})));
    bancada=t(bancada,(F,w=3)=>({n:'bancada',F,w,d:.8,k:[1,1.03,1.2],p:{com:'mec'}}));colchao=t(colchao,q('cama',1.4,2.2,null,{cobertor:'?',manta:'?'}));sofa=t(sofa,q('sofa',2.1,.95,null,{cor:'?'}));fogao=t(fogao,q('fogao_ind',1.7,.85));
    cunhete=t(cunhete,F=>[-1,1].map(s=>({n:s<0?'caixas_municao':'caixa_fuzis',F:F.em(s*.65,0,0),w:s<0?1.1:1.4,d:.55,k:s<0?[1,1.2,1.2]:[.85,1.1,1]})));pneus=t(pneus,F=>[-1.1,0,1.1].map(a=>({n:'pneu',F:F.em(a,0,0),w:.8,d:.8,k:[1.35,1.4,1.35]})));
    cacos=t(cacos,q('sucata',3.4,2.6));armarios=t(armarios,(F,n=4)=>({n:'locker',F,w:n*.66,d:.5,k:[1,1.1,1],p:{cor:'?'}}));motor=t(motor,q('motor',1.2,.9));maca=t(maca,q('leito_h',.95,2.05));vasoS=t(vasoS,q('vaso',.45,.7,[1.1,1.05,1.1]))}
  
  const P1=[1.7,.45],T={
    pecas:[[[...P1,F=>estante(F)],[...P1,F=>estante(F)],[1.5,.7,F=>bancada(F)]],[[1.6,.45,F=>estante(F,3)],[1.5,1.1,cacos],[.7,.6,motor]],'f'],
    solda:[[[1.5,.7,F=>bancada(F)],[1.4,.5,F=>armarios(F)],[...P1,F=>estante(F)]],[[1.5,1.1,cacos],[1.3,.9,F=>{F.b(0,0,0,2.4,.85,1.5,ESC);F.b(0,.85,0,2.5,.06,1.6,0x6d7174);for(let i=0;i<9;i++)F.b(r(-1,1),.91,r(-.6,.6),r(.3,1.2),.06,r(.05,.2),pk(FER),r(0,3))}],[.7,.6,motor],[.8,.7,F=>{for(let i=0;i<4;i++)F.p('cil',-.3+(i&1)*.6,0,-.3+(i>>1)*.6,.18,1.5,.18,pk([0x3a5a78,VM,0x4b7a4a]))}]],'q'],
    motos:[[[1.5,.7,F=>bancada(F)],[1.6,.7,pneus]],[[.8,1.3,(F,x,z)=>moto(x,z,r(0,6))],[.8,1.3,(F,x,z)=>moto(x,z,r(0,6))],[.7,.6,motor]],'f'],
    pneus:[[[1.7,.7,pneus],[1.7,.7,pneus],[...P1,F=>estante(F)]],[[1.7,.7,pneus],[1.2,.8,F=>{for(let k=0;k<6;k++)tambor(F,-.7+(k%3)*.7,0,-.35+(k/3|0)*.7)}]],'q'],
    pintura:[[[...P1,F=>estante(F,3.2,4,1)],[...P1,F=>estante(F,3.2,4,1)]],[[1.6,1.1,F=>{for(let i=0;i<3;i++){F.b(-1+i,0,0,.06,1.5,1.8,pk(TINTA),0,0,.25)}for(let i=0;i<9;i++)F.p('cil',r(-1.3,1.3),0,r(-.9,.9),.14,.28,.14,pk([0xb5316f,VM,0xc79a2c,0x1c1c1e]))}],[1.3,1,F=>{for(let i=0;i<16;i++)F.p('pano',r(-1.1,1.1),.01+i*.004,r(-.8,.8),r(.5,1),.01,r(.4,.9),pk([0xd8cfb8,VM,0x1c1c1e,0xb5316f]),r(0,3))}]],'uv'],
    combust:[[[1.4,.8,F=>{for(let k=0;k<8;k++)tambor(F,-1+(k%4)*.68,0,-.33+(k>>2)*.68,pk([VM,0xc2992c]))}],[1.2,.5,F=>{for(let k=0;k<9;k++)galao(F,-1+(k%5)*.5,k>4?.44:0,0)}]],[[1.4,.8,F=>{for(let k=0;k<8;k++)tambor(F,-1+(k%4)*.68,0,-.33+(k>>2)*.68,pk([VM,0xc2992c]))}],[1.3,.9,F=>saco(F,0,0,0,4,3)]],'r'],
    cozinha:[[[1,.55,fogao],[1.5,.7,F=>{mesa(F,0,0,2.8,.9,pk(MADN),.9);for(let i=0;i<8;i++)F.p('cil',r(-1.2,1.2),.9,r(-.3,.3),r(.08,.2),r(.06,.3),r(.08,.2),pk([0x8d9092,0xb8b4a6,VM,0x4b7a4a]))}],[...P1,F=>estante(F,3,4,1)]],[[1.6,.8,F=>{mesa(F,0,0,3,1.2,pk(MADN),.88);for(let i=0;i<9;i++)F.p('ico',r(-1.3,1.3),.94,r(-.4,.4),.09,.09,.09,pk([0xa8302a,0xc99a3a,0x7a9a4a]))}],[1.2,.8,F=>{for(let k=0;k<9;k++)F.b(-.5+(k%3)*.5,Math.floor(k/3)*.26,r(-.05,.05),.48,.28,.7,pk([0xa8845a,0x9a8a6a]),r(-.1,.1))}]],'q','azu'],
    despensa:[[[...P1,F=>estante(F,3.2,4,1)],[...P1,F=>estante(F,3.2,4,1)],[1.4,.8,F=>pilha(F,0,0,6,1)]],[[1.7,.45,F=>estante(F,3.2,4,1)],[1.2,1,F=>pilha(F,0,0,7,.9)]],'q'],
    enferm:[[[.6,1.1,maca],[.6,1.1,maca],[1.4,.5,F=>armarios(F)],[...P1,F=>estante(F,3,4,1)]],[[1.2,.7,F=>{mesa(F,0,0,2.2,1,0xc4c8c0,.86);for(let i=0;i<12;i++)F.b(r(-.9,.9),.86,r(-.4,.4),r(.05,.2),.05,r(.05,.2),pk([0xd2d0c6,0x9a9d9f,VM]),r(0,3))}],[.6,1.1,maca]],'f','azu'],
    cartazes:[[[1.5,.7,F=>{mesa(F,0,0,2.8,1.1,pk(MADN),.88);for(let i=0;i<14;i++)F.p('pano',r(-1.1,1.1),.88+i*.004,r(-.35,.35),.5,.006,.36,pk([0xd8cfb8,VM,0x1c1c1e,0xc79a2c]),r(-.5,.5))}],[...P1,F=>estante(F,3,4,1)]],[[1.1,.9,F=>{F.b(0,0,0,1.7,1,1.2,0x37506e);F.p('cil',0,1,0,.3,1.3,.3,0x8d9092,0,0,Math.PI/2);F.b(0,1,.45,1.4,.03,.3,0xd8cfb8)}],[1.4,1.1,F=>{for(let i=0;i<18;i++)F.p('pano',r(-1.2,1.2),.01+i*.004,r(-.9,.9),r(.4,.7),.008,r(.5,.9),pk([0xd8cfb8,0xd8cfb8,VM,0xb5316f]),r(0,3))}]],'q'],
    saque:[[[1.4,.8,F=>pilha(F,0,0,7,1.1)],[...P1,F=>estante(F)],[1.3,.4,F=>cunhete(F,3)]],[[1.3,.4,F=>cunhete(F,2)],[1.4,1,F=>pilha(F,0,0,8,1.1)],[1,.6,(F,x,z)=>bicicleta(F,0,0,r(0,6))]],'f'],
    bar:[[[1.7,.45,F=>estante(F,3.2,4,1)],[1.2,.6,sofa],[1.6,.6,F=>{F.b(0,0,0,3,1.05,.7,pk(MAD));F.p('tab',0,1.05,0,3.2,.07,.9,pk(MADN));for(let i=0;i<9;i++)F.p('cil',r(-1.4,1.4),1.12,r(-.3,.3),.05,r(.12,.3),.05,pk([0x3f6b4a,0x8a5a2a,0xb8b4a6]))}]],[[1.3,1.3,F=>{F.p('cil',0,0,0,.35,.75,.35,ESC);F.p('cil',0,.75,0,.7,.06,.7,pk(MADN));for(let k=0;k<4;k++)cadeira(F,Math.cos(k*1.57)*1.15,0,Math.sin(k*1.57)*1.15,k*-1.57-1.57);for(let i=0;i<4;i++)F.p('cil',r(-.4,.4),.81,r(-.4,.4),.05,.2,.05,pk([0x3f6b4a,0x8a5a2a]))}],[1.5,.9,F=>{F.b(0,.45,0,2.6,.35,1.4,pk(MAD));F.b(0,.8,0,2.3,.04,1.1,0x2f5a3a);for(let i=0;i<9;i++)F.p('ico',r(-1,1),.87,r(-.45,.45),.05,.05,.05,pk([0xc2992c,VM,0xe0ddd0,0x3a5a78]))}]],'m','tab'],
    quarto:[[[.85,1.15,F=>colchao(F)],[.85,1.15,F=>colchao(F)],[.85,1.15,F=>colchao(F)],[1.4,.5,F=>armarios(F)],[1.2,.6,sofa]],[[1.5,1.2,F=>{tapete(F,2.8,2.2);mesa(F,0,0,1.1,.7,pk(MAD),.42)}],[.85,1.15,F=>colchao(F)],[.8,.6,F=>{F.b(0,0,0,1,.5,.6,OL);F.b(0,.5,0,1.04,.05,.64,ESC)}]],'q','tab'],
    radio:[[[1.5,.7,F=>{mesa(F,0,0,2.8,1,pk(MAD),.86);for(let i=0;i<5;i++){F.b(-1.1+i*.55,.86,-.15,.48,r(.3,.6),.4,pk([0x26282b,0x4a4d50,0x5b6142]));F.p('lq',-1.1+i*.55,1.05,.07,.1,.06,.02,0xffffff)}cadeira(F,0,0,.9,3.1)}],[...P1,F=>estante(F)]],[[1.1,.8,F=>{for(let i=0;i<4;i++)F.b(-.6+(i&1)*1.1,0,-.35+(i>>1)*.7,.9,.7,.55,pk([ESC,0x3a3d40]),r(-.1,.1))}],[1.5,1.1,cacos]],'v'],
    costura:[[[1.5,.7,F=>{mesa(F,0,0,2.7,1,pk(MADN),.8);for(const a of [-.8,.6]){F.b(a,.8,0,.5,.32,.2,0x1f2123);cadeira(F,a,0,.85,3.1)}F.p('pano',0,.8,.2,.6,.12,.5,pk(PANO))}],[...P1,F=>estante(F,3.2,4,2)]],[[1.2,.9,F=>{for(let i=0;i<16;i++)F.p('pano',r(-.8,.8),r(0,.5),r(-.5,.5),.5,.14,.42,pk(PANO),r(0,3),r(-.3,.3))}],[1.6,.5,F=>{for(const s of [-1,1])F.v([s*1.4,0,0],[s*1.4,1.8,0],.06,ACO);F.v([-1.4,1.75,0],[1.4,1.75,0],.05,ACO);for(let i=0;i<9;i++)F.p('pano',-1.2+i*.3,.6,0,.08,1.15,.5,pk(PANO))}]],'q'],
    guarda:[[[1.4,.5,F=>armarios(F)],[1.3,.4,F=>cunhete(F,3)],[.85,1.15,F=>colchao(F)]],[[1.4,1,F=>{mesa(F,0,0,2.2,1.2,pk(MAD));for(let k=0;k<4;k++)cadeira(F,-.7+(k&1)*1.4,0,k>1?1.05:-1.05,k>1?3.14:0);for(let i=0;i<9;i++)F.b(r(-.9,.9),.76,r(-.45,.45),.07,.01,.1,0xe0ddd0,r(0,3))}],[1.4,.6,F=>saco(F,0,0,0,4,3)]],'r'],
    banho:[[[.45,.5,vasoS],[.45,.5,vasoS],[.7,.4,F=>{F.b(0,.55,0,1.2,.3,.5,0xd2d0c6);F.b(0,1.1,-.24,1.1,.7,.03,0x7a9098)}],[.6,.6,F=>{F.b(0,0,0,1.1,.1,1.1,0x9aa8a4);F.v([0,0,-.5],[0,2.2,-.5],.04,ACO);F.p('pano',.56,.1,0,.03,1.9,1.1,pk(PANO))}]],[[.9,.5,F=>{F.b(0,.42,0,1.6,.08,.42,pk(MADN));for(const a of [-.6,.6])F.b(a,0,0,.08,.42,.36,ACO)}],[.5,.5,F=>tambor(F,0,0,0,0x3a5a78)]],'f','azu'],
    lavand:[[[.6,.5,F=>{F.b(0,0,0,.95,1,.8,pk([0xb8b4a6,0x9aa0a0]));F.p('cil',0,.52,.4,.32,.05,.32,0x2a3a44,0,Math.PI/2)}],[...P1,F=>estante(F,3,4,2)]],[[2,.4,F=>{for(const s of [-1,1])F.v([s*1.8,0,0],[s*1.8,2.3,0],.08,pk(MAD));varal(F,-1.7,1.7,2.2,0)}],[.9,.9,F=>{F.p('cil',0,0,0,.6,.6,.6,0x6d7f86);F.p('cil',0,.5,0,.52,.04,.52,0x6fa0b0)}]],'f','azu'],
    oficio:[[[1.5,.7,F=>bancada(F)],[1.5,.7,F=>bancada(F,3,VM)],[...P1,F=>estante(F)]],[[1.6,.8,F=>{mesa(F,0,0,3,1.3,pk(MAD),.9);for(let i=0;i<22;i++)F.b(r(-1.3,1.3),.9,r(-.5,.5),r(.05,.5),r(.03,.2),r(.05,.2),pk([ESC,ACO,...FER]),r(0,3))}],[.7,.6,motor]],'q']};
  const PISO={azu:0x9fa8a2,tab:0};
  
  function fabrica(f,S,vaos,extra){const E=2,X0=f.x-f.w/2,Z0=f.z-f.dp/2,NX=Math.ceil(f.w*E),NZ=Math.ceil(f.dp*E),oc=new Uint8Array(NX*NZ);
    const marca=(x0,z0,x1,z1)=>{for(let j=Math.max(0,Math.floor((z0-Z0)*E));j<=Math.min(NZ-1,Math.floor((z1-Z0)*E));j++)for(let i=Math.max(0,Math.floor((x0-X0)*E));i<=Math.min(NX-1,Math.floor((x1-X0)*E));i++)oc[j*NX+i]=1};
    const RD=new Set(['cil','cone','ico','pneu','serra']);
    const varre=()=>{for(const k in K.TODAS.fixo){const g=RD.has(k)?1:.5;for(const [m] of K.TODAS.fixo[k]){const e=m.elements;if(Math.abs(e[12]-f.x)>f.w/2+2||Math.abs(e[14]-f.z)>f.dp/2+2)continue;const hx=(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))*g,hz=(Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10]))*g,hy=Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]);if(e[13]>2.4||e[13]+hy<Y+.16||hx>9&&hz>9)continue;marca(e[12]-hx,e[14]-hz,e[12]+hx,e[14]+hz)}}};
    const livre=(x,z,a,b)=>{for(let j=Math.floor((z-b-Z0)*E);j<=Math.floor((z+b-Z0)*E);j++)for(let i=Math.floor((x-a-X0)*E);i<=Math.floor((x+a-X0)*E);i++)if(i<0||j<0||i>=NX||j>=NZ||oc[j*NX+i])return false;return true};
    varre();for(const [x,z,h,v] of vaos)marca(f.x+x-h,f.z+z-v,f.x+x+h,f.z+z+v);
    const linhas=new Set();
    
    const parede=(x0,z0,x1,z1,porta,tipo)=>{const id=[x0,z0,x1,z1].join();if(linhas.has(id))return;linhas.add(id);const L=Math.hypot(x1-x0,z1-z0),F=solto(f.x+(x0+x1)/2,Y,f.z+(z0+z1)/2,-Math.atan2(z1-z0,x1-x0)),H=2.7,q=porta==null?null:[porta-L/2-.95,porta-L/2+.95];
      const trecho=(a,b)=>{if(b-a<.05)return;reg.paredes.push([...F.w(a,0,0).toArray(),...F.w(b,0,0).toArray()]);if(tipo==='tij'){F.p('tij',(a+b)/2,-.05,0,b-a,H,.24,0x9a8478,0,0,0,.05);F.p('conc',(a+b)/2,H-.05,0,b-a,.1,.3,0x8f897e)}
        else{const n=Math.max(1,Math.round((b-a)/1.25)),s=(b-a)/n;for(let i=0;i<n;i++){const u=a+(i+.5)*s;tipo==='tab'?F.p('tab',u,-.05,r(-.02,.02),s+.03,H+r(-.12,.12),.09,pk([...MAD,...MADN]),0,0,r(-.012,.012)):F.p('ond',u,-.05,r(-.02,.02),s+.08,H+r(-.15,.15),.07,ch(.5)?pk(FER):pk(CHAPA),0,0,r(-.012,.012))}for(let u=a;u<=b+.01;u+=Math.max(1.2,(b-a)/Math.ceil((b-a)/3)))F.b(u,-.05,0,.14,H+.15,.16,pk(MAD));F.b((a+b)/2,H-.02,0,b-a,.09,.14,pk(MADN))}
        for(const s of [0,Math.PI])for(let u=-(b-a)/2+2.4;u<(b-a)/2-1.6;u+=5){const Q=F.em((a+b)/2,0,0,s);ch(.6)?risca(Q,u,1.5,.14,4.2,1.9):cartazes(Q,u,1.6,.15,3)}};
      if(!q)trecho(-L/2,L/2);else{trecho(-L/2,q[0]);trecho(q[1],L/2);reg.portas.push([...F.w(q[0],0,0).toArray(),...F.w(q[1],0,0).toArray()]);for(const u of q)F.b(u,0,0,.16,2.5,.3,ESC);F.b((q[0]+q[1])/2,2.4,0,2.1,.2,.3,ESC);const D=F.em(q[0],0,.1,-1.15);D.p(ch(.6)?'ond':'tab',.88,.04,0,1.7,2.3,.07,ch(.5)?pk(FER):pk(TINTA));const c=F.w((q[0]+q[1])/2,0,0);marca(c.x-1.5,c.z-1.5,c.x+1.5,c.z+1.5)}
      const A=F.w(-L/2,0,0),B=F.w(L/2,0,0);marca(Math.min(A.x,B.x)-.2,Math.min(A.z,B.z)-.2,Math.max(A.x,B.x)+.2,Math.max(A.z,B.z)+.2)};
    for(const [nome,te,x0,z0,x1,z1,lado,tp] of S){const [enc,meio,lz,piso]=T[te],tipo=tp||pk(['ond','ond','tab','tij']),cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0,d=z1-z0;reg.salas.push({nome,x:f.x+cx,z:f.z+cz,w,d});
      if(piso==='tab')for(let z=z0+.3;z<z1;z+=.6)for(let x=x0;x<x1;x+=5)solto(f.x+Math.min(x1-2.5,x+2.5),Y,f.z+z).p('tab',0,-.02,0,5,.05,.58,pk(MAD),0,0,0,.12);else if(piso)solto(f.x+cx,Y,f.z+cz).p(piso,0,-.02,0,w,.05,d,PISO[piso]);
      const po=r(2,w-2);
      if(lado==='s')parede(x0,z1,x1,z1,po,tipo);else if(lado==='n')parede(x0,z0,x1,z0,po,tipo);parede(x0,z0,x0,z1,null,tipo);parede(x1,z0,x1,z1,null,tipo);
      const L=solto(f.x+cx,Y,f.z+cz);for(const a of w>13?[-w/4,w/4]:[0]){L.v([a,6.4,0],[a,4.6,0],.03,ESC);L.p('cone',a,4.5,0,.4,.28,.4,pk([0x3f5a48,0x7a2a22,0x4a4d50]));luz(L,a,3,0,lz,w>13?8.5:10,.8,1.6)}
      placa(solto(f.x+cx,Y,f.z+(lado==='s'?z1+.2:z0-.2),lado==='s'?0:Math.PI),0,3.05,0,Math.min(5,w*.5),nome.toUpperCase(),pk(['#8f1f1a','#1b1b1d','#c2902c']),'#e9e2cf',{rz:0});
      
      for(const [px,pz,ux,uz,g,L2] of [[cx,z0,1,0,0,w],[cx,z1,1,0,Math.PI,w],[x0,cz,0,1,Math.PI/2,d],[x1,cz,0,1,-Math.PI/2,d]]){let u=-L2/2+.6,k=0;while(u<L2/2-1&&k<60){k++;const [a,b,fn]=pk(enc);if(u+a*2>L2/2-.4){u+=.6;continue}const af=b+.56,x=f.x+px+ux*(u+a)+Math.sin(g)*af,z=f.z+pz+uz*(u+a)+Math.cos(g)*af,[hx,hz]=ux?[a,b]:[b,a];if(livre(x,z,hx,hz)){fn(solto(x,Y,z,g),x,z);marca(x-hx,z-hz,x+hx,z+hz);u+=a*2+r(.15,1.1)}else u+=.5}}
      solta(meio,x0,z0,x1,z1,Math.round(w*d/14))}
    function solta(l,x0,z0,x1,z1,meta,folga=.6){let n=0;for(let t=0;t<meta*30&&n<meta;t++){const [a,b,fn]=l[(n+Math.floor(t/12))%l.length],g=ch(.5)?0:Math.PI/2,[hx,hz]=g?[b,a]:[a,b],x=f.x+r(x0+hx+.5,x1-hx-.5),z=f.z+r(z0+hz+.5,z1-hz-.5);if(!livre(x,z,hx+folga,hz+folga))continue;fn(solto(x,Y,z,g+(ch(.5)?Math.PI:0)),x,z);marca(x-hx,z-hz,x+hx,z+hz);n++}}
    
    const W=f.w/2-1.5,D=f.dp/2-1.5;solta(extra,-W,-D,W,D,Math.round(f.w*f.dp/64),1.1);
    for(let i=0;i<34;i++){const x=f.x+r(-W+2,W-2),z=f.z+r(-D+2,D-2);if(!livre(x,z,2,2))continue;pixo(quadro(new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(x,.185,z)),K.da(ch(.55)?K.SIM:K.PIX),0,0,0,r(3.4,5.4),r(0,6))}
    for(let i=0;i<f.w*f.dp/16;i++){const x=f.x+r(-W,W),z=f.z+r(-D,D);if(!livre(x,z,.3,.3))continue;solto(x,Y,z).b(0,.0,0,r(.08,.5),.025,r(.08,.4),pk([0xb8b09a,0x3a332c,0xb08a3c,0x6b2420,0x8d9092,0x6e4a3a]),r(0,3))}}
  const B=(x,z,h=3.4,v=5)=>[x,z,h,v],GERAL=[[1.7,.5,F=>estante(F)],[1.5,1.2,F=>pilha(F,0,0,9,1.2)],[1.4,.8,F=>{for(let k=0;k<7;k++)tambor(F,-1+(k%4)*.7,0,-.35+(k>>2)*.7)}],[1.5,1.1,cacos],[2.2,2.2,roda4],[1.7,.8,pneus],[1.4,.7,F=>saco(F,0,0,0,4,3)],[1.3,.4,F=>cunhete(F,2)]],
    BAR=[1.8,1.8,(F,x,z)=>barraca(x,z,r(0,6.28),pk(TI),{luz:ch(.35)})];
  const [A,C,M]=K.fab,p=(i,w,n,s=1)=>s*(-w/2+(i+.5)*w/n);
  fabrica(A,[['Combustível','combust',-74,-34,-64,-19,'s','tij'],['Peças','pecas',-56,-34,-41,-19,'s'],['Solda','solda',-41,-34,-26,-19,'s'],['Pneus','pneus',-26,-34,-10,-19,'s'],['Motos','motos',-2,-34,14,-19,'s'],['Elétrica','radio',14,-34,32,-19,'s'],['Pintura','pintura',32,-34,50,-19,'s'],['Ferramentas','oficio',58,-34,74,-19,'s'],['Guarda','guarda',-74,20,-62,34,'n'],['Dormitório da oficina','quarto',-31,21,-20,34,'n']],
    [B(-60,-28,3.4,8),B(-6,-28,3.4,8),B(54,-28,3.4,8),...[2,8,15,21].map(i=>B(p(i,150,25),32)),B(72,0,5,3.4),B(-72,0,5,3.4)],[...GERAL,[.8,.7,motor],[1.5,.8,F=>bancada(F)]]);
  fabrica(C,[['Cozinha','cozinha',-65,-38,-48,-24,'s'],['Despensa','despensa',-48,-38,-32,-24,'s','tij'],['Cartazes','cartazes',-22,-38,-4,-24,'s'],['Costura','costura',-4,-38,14,-24,'s'],['Banheiros','banho',14,-38,34,-24,'s','tij'],['Rádio pirata','radio',45,-38,64,-24,'s'],['Bar da nave','bar',-65,24,-46,38,'n'],['Enfermaria','enferm',-46,24,-32,38,'n','tij'],['Saque','saque',-32,24,-17,38,'n'],['Guarda','guarda',17,24,32,38,'n'],['Quarto coletivo','quarto',32,24,48,38,'n'],['Oficina de faixas','costura',48,24,64,38,'n']],
    [B(-69.8,-32,3,8),B(-27.3,-32,3.4,8),B(39.5,-32,4,8),B(69.8,-32,3,8),B(-69.8,32,3,8),B(69.8,32,3,8),B(0,30,8,14),B(-80,0,8,7),B(80,0,6,7),B(0,0,26,8)],[...GERAL,BAR,BAR,[2.4,.8,F=>{mesa(F,0,0,4.4,1,pk(MADN));for(const q of [-.9,.9])banco(F,0,q,4.2)}],[1.2,.6,sofa]]);
  fabrica(M,[['Cozinha','cozinha',-58,-35,-46.5,-22,'s'],['Banhos','banho',-18,-35,-6,-22,'s','tij'],['Lavanderia','lavand',22,-35,34,-22,'s','tij'],['Despensa','despensa',42,-35,54,-22,'s'],['Barzinho','bar',-34,22,-22,35,'n'],['Quarto','quarto',-14,22,-3.2,35,'n'],['Costura','costura',7,22,18,35,'n'],['Guarda','guarda',26,22,38,35,'n']],
    [B(-36,-30,3,7),B(6,-30,3,7),B(60,-32,3,5),B(-48,30,3,7),B(0,30,3,7),B(54,30,3,7),B(72,0,5,3.4),B(-72,0,5,3.4)],[...GERAL,BAR,BAR,[1.5,1.2,F=>{tapete(F,2.8,2.2);mesa(F,0,0,1.1,.7,pk(MAD),.42)}],[1.2,.6,sofa],[1.4,.5,F=>armarios(F)]]);
};

const montarQuintal=function(K){
  const {R,r,pk,ch,V,PAL,quadro,solto,usar,hAt,LUZ,luz,saco,escada,sag,F0,pixo,risca,cartazes,faixa,varal,vaso,tambor,caixa,pilha,calha,festao,placa,chamas,fumaca,solda,lampiao,cadeira,mesa,banco,galao,bicicleta,fogueira,tronco,poste,carro,caminhao,moto,onibus,trailer,casaC,barraca,acampamento,pilhaLenha,galpao,tabuas,lugar,rua,chao}=K,{FER,CHAPA,MAD,MADN,TINTA,LONA,ACO,ESC,CONC,TIJ,PANO}=PAL,VERN=K.VERN;
  const TI=['canadense','canadense','iglu','militar','lona'];

  
  
  function estrada(P,w){for(let i=1;i<P.length;i++){const [x0,z0]=P[i-1],[x1,z1]=P[i],L=Math.hypot(x1-x0,z1-z0),a=-Math.atan2(z1-z0,x1-x0),n=Math.max(1,Math.round(L/5)),ux=(x1-x0)/L,uz=(z1-z0)/L;
      for(let k=0;k<n;k++){const t=(k+.5)*L/n,F=lugar(x0+ux*t,z0+uz*t,a);F.p('asf',0,-.12+(k%2)*.012,r(-.12,.12),L/n+.7,.2,w+r(-.5,.5),pk([0x625f5a,0x57544f,0x6b6761]),r(-.02,.02));if(ch(.16))F.p('terra',r(-1,1),.02,r(-w/3,w/3),r(1.2,3),.09,r(1,2.4),0x4c4034,r(0,3));if(ch(.14))F.b(r(-1,1),.1,r(-w/3,w/3),r(1,2.4),.012,r(.7,1.5),0x2c3236,r(0,3));if(k%2===0)F.b(0,.095,0,1.9,.012,.16,0xc7bfa8,r(-.05,.05),0,0,.2);
        for(const s of [-1,1]){const q=R(),f=s*(w/2+.35);if(q<.2)for(let j=0;j<2;j++)F.p('pneu',r(-1.6,1.6),.13,f,1.05,1,1.05,pk([0x232427,0xb8b3a5,0x9a2a24]),r(0,3));else if(q<.4)F.p('conc',r(-1,1),-.1,f,r(.8,2),r(.35,.6),.4,CONC,r(-.2,.2));else if(q<.7)F.p('tufo',r(-2,2),.02,f,r(.9,1.5),r(.8,1.5),r(.9,1.5),pk([0x9aa678,0x8a8f60]),r(0,3));else if(q<.75)tambor(F,r(-1,1),0,f)}}
      F0.p('asf',x1,hAt(x1,z1)-.135,z1,w+.4,.2,w+.4,0x5e5b56)}}
  estrada([[10,246],[10,206],[82,200],[82,54],[82,-84],[82,-206],[40,-214],[40,-246]],8);estrada([[106,190],[82,190]],7);estrada([[-106,60],[-72,60]],7);estrada([[-48,56],[-12,54],[82,54]],7);estrada([[82,-82],[-80,-82]],7);estrada([[10,206],[-97,200],[-97,60]],6);estrada([[-97,60],[-97,-84],[-97,-206],[-70,-206],[40,-206]],5.5);estrada([[-97,-84],[-80,-82]],5.5);
  rua(10,175,10,157,5);rua(-50,196,-50,158,4);rua(60,40,60,26,4);tabuas(-30,34,-30,25,2.6);tabuas(58,-60,58,-55,2.4);tabuas(-60,-104,-60,-109,2.6);tabuas(24,-104,24,-109,2.6);
  
  chao(-44,72,34,50,0x5f564b,4);chao(-66,70,-104,-88,0x574f46,4);chao(-92,0,164,196,0x635646,4);chao(24,76,162,194,0x4f4a44,4);

  
  {const F=solto(-61,0,61),L=22,D=5.6,an=Math.atan2(D,L);F.p('asf',0,-D/2-.35,0,9,.4,Math.hypot(L,D)+.3,0x55524d,0,-an);for(const s of [-1,1]){F.p('conc',s*5,-D-.6,0,1,D+2,L+1,0x9b958a);F.p('conc',s*5,1.35,0,1.4,.25,L+1.6,0x8f897e);const W=F.em(s*4.49,0,0,-s*Math.PI/2);for(let i=0;i<3;i++)risca(W,-6+i*5,-.9-(s>0?1:1)*(1+(-6+i*5)*(s>0?1:-1)*-.12),.03,4,1.8);for(let i=0;i<9;i++)F.estaca([s*5,1.5,-10+i*2.5],[s*r(4.6,5.6),r(2.6,3.6),-10+i*2.5],.13,pk(FER));const E=F.em(s*5.52,0,0,s*Math.PI/2);risca(E,-5,.7,.03,8,1.2);risca(E,5,.7,.03,7,1.2)}
    F.p('conc',0,-1,-11.4,11.2,2.6,1.1,0x9b958a);F.b(0,-D-.6,-11.3,9,D+.4,.3,0x070707);F.p('asf',0,-D-.75,-8,9,.3,7,0x3a3835);for(const s of [-1.3,1.3])F.b(s,-D/2+.05,0,.14,.1,Math.hypot(L,D),0x8d9092,0,-an);const B=F.em(0,0,-10.8);B.b(0,1.7,-.4,11.4,1.7,.3,0x1d1b1a);pixo(B,'SAI DAQUI, PORRA',0,2.55,-.22,10.6,0,{h:1.6});calha(B,-2.4,-.7,.2,3,0,9,1);calha(B,2.4,-.7,.2,3,0,9,1);for(let i=0;i<10;i++)B.estaca([-5+i*1.1,3.3,-.4],[-5+i*1.1,r(4.2,5.2),.2],.13,pk(FER));for(const s of [-1,1]){F.v([s*5.2,1.5,-11],[s*5.2,5.6,-11],.24,pk(FER));pixo(B,s>0?'m1':'cv',s*3.3,.2,.16,1.5)}luz(F,0,-3,-8,'uv',11,.8,.1);
    for(const s of [-1,1]){saco(F,s*3.2,0,13.2,5,4);F.p('conc',s*6.4,-.2,12,2,1.3,.9,CONC,.3*s)}for(let i=0;i<3;i++)F.v([-5+i*.1,1.1+i*.02,12.2],[-1,1.2,12.2],.14,i?0x9a2a24:0xd8d4c4)}

  
  {const x=40,z=57,F=solto(x,hAt(x,z),z,0);for(let j=0;j<3;j++)F.p('conc',0,j*.8-.2,0,11-j*2,.9,9-j*1.8,j%2?0x8f897e:0x9f998d,j*.05);for(let i=0;i<4;i++){const Q=F.em([0,5.5,0,-5.5][i],0,[4.5,0,-4.5,0][i],i*Math.PI/2);risca(Q,0,.35,.03,6,.8)}
    const bloco=(A,B,w,d)=>{const a=new V(...A),b=new V(...B),n=b.clone().sub(a),L=n.length(),Q=quadro(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),n.normalize())).setPosition(a).premultiply(F.base));Q.b(0,0,0,w*.82,L,d*.82,0x2a2523);const m=Math.max(1,Math.round(L/1.3));for(let i=0;i<m;i++)for(let k=0;k<4;k++){const g=k*Math.PI/2,W=k%2?d:w,D=k%2?w:d,q=Q.em(Math.sin(g)*D/2,0,Math.cos(g)*D/2,g);const c=pk(VERN);q.p(ch(.5)?'ond':'box',r(-.1,.1),i*L/m+r(-.1,.1),0,W*r(.8,1.05),L/m+.12,.08,ch(.5)?pk(FER):c,0,r(-.05,.05),r(-.06,.06));if(ch(.3))q.b(r(-W/3,W/3),(i+.3)*L/m,.08,.4,.5,.1,ESC,0,0,r(-.3,.3))}for(const s of [-1,1])for(const k of [-1,1])Q.v([s*w/2,-.2,k*d/2],[s*w/2,L+.2,k*d/2],.16,pk(FER))};
    bloco([0,2,0],[0,7,0],3.4,2.6);bloco([0,6.8,0],[0,12,0],5.8,2.5);for(const [a,b,h,c] of [[-.75,-.75,20.5,1.5]]){const m=(12+h)/2;bloco([a,11.8,0],[(a+b)/2,m,.1],c,1.4);bloco([(a+b)/2,m-.1,.1],[b,h,-.1],c*.9,1.25)}for(const a of [-2.3,.85,2.35]){bloco([a,11.4,.3],[a,13.4,1.1],1.35,1.6);bloco([a,13.1,1.3],[a,10.6,2],1.3,1.2)}bloco([-3.2,8.4,1.2],[1.4,9.9,2.4],1.4,1.3);
    for(let i=0;i<10;i++){const t=i/10*6.283;F.estaca([Math.cos(t)*3.8,2,Math.sin(t)*3],[Math.cos(t)*5.4,3.6,Math.sin(t)*4.4],.14,pk(FER))}for(const s of [-1,1]){F.p('lf',s*4.6,1.5,4.6,.8,.6,.2,0xffffff,0,-.7);luz(F,s*3,4,3.6,s>0?'r':'q',15,.95,.1);luz(F,s*2,13,3.4,s>0?'r':'q',12,.7,.1)}pixo(F,'a1',0,5,1.45,2.6);pixo(F,'a1',0,9.4,-1.45,3.4,0,{ry:Math.PI});
    for(const [X,Y,Z] of [[-4,24,34],[84,17,23],[14,13,84],[21,30,35]]){const A=[x,12,z],B=[X,Y,Z];sag(F0,A,B,.035,ESC,3,14);for(let i=1;i<16;i++){const t=i/16,p=[0,1,2].map(j=>A[j]+(B[j]-A[j])*t);p[1]-=12*t*(1-t)+.55;F0.p('pano',p[0],p[1],p[2],.7,.55,.03,pk([0x9a1f1a,0x1c1c1e,0xb5316f,0xd8cfb8]),r(0,3),0,r(-.2,.2))}}}

  
  {const F=lugar(8,41,0,0,true);for(let i=0;i<12;i++)F.p('tab',-5.5+i,.9,0,.95,.12,5,pk(MADN));for(const a of [-5.8,0,5.8])for(const f of [-2.2,2.2])F.b(a,-.1,f,.3,1,.3,pk(MAD));for(let i=0;i<9;i++)F.p('ond',-5.3+i*1.33,-.1,2.55,1.35,1,.05,pk(FER));risca(F,0,.45,2.62,9,.9);for(let i=0;i<3;i++)F.p('tab',-7-i*.4,.6-i*.3,0,.45,.1,2,pk(MADN));F.b(0,1,1.6,.7,1.1,.5,0x26282b);pixo(F,'m2',0,1.6,1.87,.8);F.v([0,2.1,1.7],[0,2.6,1.5],.04,ACO);
    for(const s of [-1,1]){F.b(s*4.6,1,0,1.1,2.6,.9,ESC);for(const y of [1.3,2.2,3])F.p('cil',s*4.6,y,.46,.34,.05,.34,0x4a4d50,0,Math.PI/2);F.p('cone',s*4.6,3.9,.2,.5,.9,.5,0x8d9092,0,-Math.PI/2)}
    F.v([-3.4,1,-2.3],[-3.4,5.6,-2.3],.18,pk(MAD));F.v([3.4,1,-2.3],[3.4,5.6,-2.3],.18,pk(MAD));F.b(0,2.4,-2.3,7,3,.12,0x20302a);for(let c=0;c<3;c++){F.b(-2.3+c*2.3,4.9,-2.22,1.5,.12,.02,0xe6e1d4);for(let i=0;i<7+c*5;i++)F.b(-3.1+c*2.3+(i%10)*.17,4.1-Math.floor(i/10)*.6,-2.22,.03,.4,.02,0xe6e1d4,0,0,i%5===4?1:0)}pixo(F,'CALA A BOCA',0,5.9,-2.2,4.6);luz(F,0,5,0,'q',12,.9,2);F.p('lf',0,5.7,-1.8,1.6,.1,.2,0xffffff);
    for(let q=0;q<3;q++)for(let i=0;i<9;i++){const t=.5+i/8*2.14,d=7.5+q*2.4,a=Math.cos(t)*d,f=2+Math.sin(t)*d*.75;if(Math.abs(a)<1.1)continue;const g=Math.atan2(-a,-f),S=F.em(a,0,f,g),z=R();if(z<.4){const c=pk(PANO);S.p('pano',0,.05,0,1.9,.42,.8,c);S.p('pano',0,.4,-.35,1.9,.5,.2,c);for(const s of [-1,1])S.p('pano',s*.9,.1,0,.2,.6,.8,c)}else if(z<.75)banco(S,0,0,1.8);else for(let k=0;k<2;k++)S.p('pneu',k*.8-.4,.13,0,1.1,1.2,1.1,0x232427)}}
  fogueira(lugar(-22,42),0,0,1.5,true);fogueira(lugar(22,44),0,0,1.3);for(const [x,z] of [[-22,42],[22,44]]){const F=lugar(x,z);for(let i=0;i<5;i++){const t=i*1.257+.3;tronco(F,Math.cos(t)*2.9,Math.sin(t)*2.9,Math.PI/2-t)}}
  for(const [x0,z0,x1,z1] of [[-60,30,-24,52],[-24,52,-8,36],[24,36,34,52],[46,60,70,32],[-24,52,-20,80],[34,60,20,82],[56,78,82,62]])festao([x0,6.5,z0],[x1,6.5,z1],14,1.2);for(const [x,z] of [[-24,52],[34,52],[70,32],[56,78],[82,62]]){const F=lugar(x,z,0,0,true);F.v([0,-.3,0],[r(-.2,.2),7,0],.22,pk(MAD));faixa(F,.75,6.6,.1,1.3)}

  
  const tenda=(x,z,a,nome)=>{const F=lugar(x,z,a),c=pk(LONA),c2=pk(PANO);for(const s of [-1,1])for(const q of [-1,1])F.v([s*1.7,-.1,q*1.3],[s*1.7,2.3+(q<0?.4:0),q*1.3],.09,pk(MAD));for(let i=0;i<4;i++)F.p('pano',-1.4+i*.93,2.5,.1,.94,.05,3.3,i%2?c:c2,0,.15);mesa(F,0,.7,3.2,.9);F.p('pano',0,.0,1.17,3.2,.72,.03,pk(PANO));for(let i=0;i<14;i++)F.b(r(-1.4,1.4),.76,r(.4,1),r(.12,.4),r(.1,.35),r(.12,.35),pk([...TINTA,...MADN,...PANO,ACO]),r(0,3));pilha(F,0,-1,5,1);F.p('lq',0,2.2,.4,.13,.16,.13,0xffffff);luz(F,0,2.1,.6,'q',7,.8,1.4);if(nome)placa(F,0,2.75,1.85,2.8,nome,pk(['#1b1b1d','#8f1f1c','#d9d0b8']),pk(['#e0a92e','#e9e2cf']),{rz:r(-.05,.05)})};
  [[64,44,Math.PI,'TROCA'],[69,44,Math.PI,'PEÇAS'],[74,44,Math.PI,'SOPA'],[63,66,0,'ROUPA'],[68.5,66.5,0,null],[73.5,66,0,'RÁDIO'],[64,72,.1,'FERRO'],[70,73,-.1,null]].forEach(a=>tenda(...a));
  {const F=lugar(-34,72,0,0,true);galpao(F,14,7,3.4,{lona:.4});for(let i=0;i<9;i++){F.p('conc',-4.8+i*1.2,-.05,-1.4,1.15,1.05,.7,pk([0x8f897e,0x7a2a22,0x26282b]))}F.p('tab',0,1.02,-1.4,11.4,.1,1,pk(MADN));risca(F,0,.5,-1.77,8,.9);for(let i=0;i<30;i++)F.p('cil',r(-5,5),1.12,-1.4+r(-.3,.3),.05,r(.18,.34),.05,pk([0x3f6b4a,0x8a5a2a,0xb8b3a5]));for(let i=0;i<7;i++){F.p('cil',-5+i*1.6,0,-2.7,.05,.7,.05,ACO);F.p('pneu',-5+i*1.6,.75,-2.7,.6,.9,.6,0x232427)}for(let i=0;i<5;i++)tambor(F,-4+i*2,0,1.6);for(const a of [-4,0,4]){F.p('lq',a,2.9,-1.6,.3,.2,.3,0xffffff);luz(F,a,2.8,-1.8,pk(['q','m']),9,.85,1.7)}placa(F,0,3.5,-3.75,6,'BAR DO NINGUÉM','#1b1b1d','#d23a86',{ry:Math.PI,rz:0})}
  
  {const F=lugar(-14,71,0,0,true);for(const s of [-1,1])for(let i=0;i<6;i++){const t=i/5*1.25;for(let k=0;k<4;k++)F.p('ond',s*(4+Math.sin(t)*3.2),(1-Math.cos(t))*3.2,-3.3+k*2.2,.95,.07,2.25,pk(CHAPA),0,0,s*t)}for(const s of [-1,1]){F.p('tab',s*7.9,2.25,0,1.4,.12,9,pk(MADN));for(const q of [-4,0,4])F.v([s*8.4,-.1,q],[s*8.4,3.3,q],.13,pk(FER));const W=F.em(s*8.65,0,0,s*Math.PI/2);for(let i=0;i<4;i++)W.p('ond',-3.3+i*2.2,-.05,-.08,2.2,2.3,.05,pk(FER));risca(W,0,1.2,.02,8,2.2)}}

  
  acampamento(-76,180,9,9.5,TI,{az:.85});acampamento(-52,178,8,8.4,TI,{g:.3});acampamento(-28,180,9,9,TI,{az:.85,g:.2});acampamento(-6,178,6,7,TI,{g:.5});acampamento(-78,222,8,8.6,TI,{g:.1});acampamento(-48,224,9,9,TI,{az:.85});acampamento(-20,224,7,7.6,TI,{g:.4});
  for(const [x,z,a,c,c2] of [[-93,176,0,0x7a2a24,0xb8b3a5],[-64,203,1.57,0x3f4a4d,0xa3823f],[-30,203,1.6,0x5a2348,0x26282b]]){const F=onibus(x,z,a,c,c2,{toldo:pk(LONA),teto:1});for(const s of [-1,1])pixo(F,pk([...K.PIX,...K.LON]),s*1.26,1.1,-.8,6.5,0,{ry:s*Math.PI/2,h:1.3})}
  for(const [x,z,a] of [[-90,212,.4],[-66,238,2.9],[-4,236,3.3],[-32,239,3.1]])trailer(x,z,a,pk(TINTA));casaC(-90,190,1.57,0x5b1f45,0x34474d);casaC(-14,196,3.14,0x57502f,0x5a231e);placa(lugar(2,199),0,2.6,0,4.4,'BATE ANTES, CACETE','#1b1b1d','#e9e2cf',{pe:1});
  for(let i=0;i<9;i++){const x=-88+i*10.5;varal(lugar(x,166,r(-.2,.2)),-3.4,3.4,2.4,0);for(const s of [-3.4,3.4])lugar(x,166).v([s,-.1,0],[s,2.5,0],.09,pk(MAD))}for(let i=0;i<4;i++){const F=lugar(-88+i*6,234);F.b(0,.1,0,1.7,.5,.8,0xb9b5a6);F.p('terra',0,.55,0,1.5,.08,.62,0x4a3626);for(let k=0;k<4;k++)F.p('couve',-.55+k*.37,.62,0,.7,.8,.7,0xffffff,r(0,6))}

  
  {const E=[{t:'pickup',blind:1},{t:'van',blind:1,teto:1},{blind:1,alto:.2},{t:'pickup',blind:1,alto:.15},{blind:1,teto:1},{t:'van',blind:1},{blind:1}];E.forEach((o,i)=>{const F=carro(27+i*5.6,168,Math.PI+r(-.06,.06),{...o,c:pk([0x2b2d30,0x7a2a24,0x5a2348,0x55604a,0xa3823f])});for(const s of [-1,1])pixo(F,pk(K.PIX),s*.99,.62,.1,2.6,0,{ry:s*Math.PI/2,h:.8});for(let k=0;k<7;k++)F.estaca([-.8+k*.27,.55,2.2],[-.8+k*.27,.5,3],.06,pk(FER));F.v([.7,1.3,-1.4],[.7,4,-1.5],.035,ESC);F.p('pano',.7,3.1,-1.8,.03,.7,.9,pk([0x9a1f1a,0x1c1c1e,0xb5316f]))});
    caminhao(66,182,Math.PI/2+.1,{c:0x2b2d30,lona:0x5a231e});caminhao(66,188,Math.PI/2,{c:0x7a2a24,bau:0x3f4246});for(let i=0;i<8;i++)moto(28+i*1.7,177,r(.2,.5));
    for(const [x,z,a,o] of [[28,188,.4,{sucata:1}],[34,190,1.8,{sucata:1}],[41,187,-.4,{sucata:1,t:'van'}],[48,190.5,2.5,{sucata:1}],[24,216,.8,{sucata:1}],[90,214,.3,{sucata:1}],[92,170,1.4,{sucata:1,t:'van'}],[93,120,.2,{sucata:1}],[92,98,2.8,{}],[91,8,.1,{t:'pickup'}],[100,-40,1.5,{sucata:1}],[92,-120,.2,{blind:1,t:'van'}],[-90,120,.1,{sucata:1}],[-91,20,3,{t:'van'}],[-88,-60,1,{sucata:1}]])carro(x,z,a,o);placa(lugar(25,160.5),0,2.4,0,4,'ENCOSTOU, PERDEU A MÃO','#8f1f1c','#e9e2cf',{pe:1})}
  
  {const F=lugar(56,222);for(let i=0;i<34;i++){const t=i/34*6.283;if(Math.abs(t-4.7)<.22)continue;for(let j=0;j<3;j++)F.p('pneu',Math.cos(t)*9.5,.14+j*.27,Math.sin(t)*9.5,1.2,1.05,1.2,j===1&&i%2?0x9a2a24:i%2?0x232427:0xb8b3a5,r(0,3))}F.p('terra',0,-.08,0,15,.16,15,0x6d5a42,.4);F.p('terra',0,-.07,0,15,.16,15,0x6d5a42,1.18);pixo(quadro(new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(56,hAt(56,222)+.12,222)),'a1',0,0,0,9);for(let q=0;q<3;q++)for(let i=0;i<8;i++)F.p('tab',-7+i*2,.4+q*.55,12.4+q*1,1.95,.1,.7,pk(MADN));for(let i=0;i<5;i++)for(let q=0;q<3;q++)F.b(-7+i*3.5,-.1,12.4+q,.15,.5+q*.55,.5,pk(MAD));for(const s of [-1,1]){F.v([s*11,-.2,0],[s*11,6,0],.2,pk(FER));F.p('lf',s*10.8,5.6,0,.2,.6,.9,0xffffff);luz(F,s*8,5,0,'f',15,.85,3)}}
  
  for(const [x,z,a] of [[4,228,.2],[17,222,-.3],[3,214,.1]]){const F=lugar(x,z,a);for(let i=0;i<3;i++)F.p('conc',-2.6+i*2.5,-.1,0,2.4,1.5,.9,CONC,r(-.08,.08));for(let i=0;i<9;i++)F.estaca([-3.4+i*.85,1.2,.2],[-3.4+i*.85,r(1.9,2.6),1.2],.09,pk(FER));risca(F,0,.7,.48,6,1.2);if(ch(.7))F.p('rolo',0,1.8,0,2,1,1,0x6b6e72)}

  
  {const F=lugar(-30,-97,0,0,true);galpao(F,30,10,4.6,{lona:.1});for(let i=0;i<5;i++){carro(-42+i*6.6,-97,r(-.2,.2)+(i%2?3.14:0),{capo:1,blind:i%2,alto:.3,c:pk(VERN)});F.p('lf',-12+i*6,4.4,0,1.8,.06,.16,0xffffff);luz(F,-12+i*6,4.2,0,'f',9,.75,1.9)}solda.push(F.w(4,1,2));for(let j=0;j<4;j++)for(let i=0;i<10;i++)F.p('pneu',16.5+(i%5)*.85,.13+j*.27,-3+Math.floor(i/5)*.9,1.1,1,1.1,0x232427);placa(F,0,4.9,5.3,7,'NÃO ENCHE O SACO','#c2902c','#1b1b1d',{rz:0})}
  {const F=lugar(32,-97,0,0,true);F.b(0,-.2,0,8,3,4.6,0x3f4246);risca(F,-1.6,1.4,2.33,4,2.2);F.p('ond',0,2.8,0,9,.06,5.8,pk(FER),0,.07);for(const a of [-2,0,2]){F.p('cil',a,2.8,-.8,.16,2,.16,0x3a3633);fumaca.push(F.w(a,5,-.8))}for(let i=0;i<14;i++)tambor(F,5.6+(i%7)*.72,0,-1.4+Math.floor(i/7)*.8,pk([0x9a2a24,0xa3823f,0x26282b]));for(const q of [-14,-4,12,24])sag(F,[0,3,1],[q,q>0?9:12,q%4?-12:14],.05,ESC,1.6,9);placa(F,1.8,2.3,2.4,2.8,'MEXEU, MORREU','#c2902c','#1b1b1d');luz(F,0,2.6,3.2,'q',9,.9,1.6)}
  caminhao(56,-94,.1,{c:0x5a2348,bau:0x26282b});caminhao(63,-95,-.05,{c:0x55604a,lona:0x5a231e});acampamento(-62,-69,5,6.4,TI,{az:.75});acampamento(38,-68,6,7,TI,{az:.7,g:.3});
  
  const passa=(x,z0,z1,y0,y1)=>{const n=Math.round(Math.abs(z1-z0)/.5);for(let i=0;i<n;i++){if(ch(.04))continue;const t=(i+.5)/n;F0.p('tab',x+r(-.08,.08),y0+(y1-y0)*t-Math.sin(t*Math.PI)*1.1,z0+(z1-z0)*t,2.6*r(.9,1.1),.1,.46,pk(ch(.6)?MAD:MADN),r(-.05,.05),0,r(-.03,.03))}
    for(const s of [-1.3,1.3]){for(const k of [0,1.1]){sag(F0,[x+s,y0+k,z0],[x+s,y1+k,z1],.08,k?ESC:pk(FER),1.1,12)}for(let i=1;i<12;i++){const t=i/12,y=y0+(y1-y0)*t-4.4*t*(1-t)*1;F0.v([x+s,y,z0+(z1-z0)*t],[x+s,y+1.1,z0+(z1-z0)*t],.06,ACO);if(ch(.35))F0.p('ond',x+s*1.03,y,z0+(z1-z0)*t,.05,r(.8,1.2),2.4,pk(FER))}}
    for(let i=1;i<4;i++){const t=i/4,z=z0+(z1-z0)*t,y=y0+(y1-y0)*t-4.4*t*(1-t);for(const s of [-1,1]){F0.v([x+s*2.4,-.2,z],[x+s*1.2,y,z],.26,pk(FER));F0.v([x+s*2.2,1,z],[x-s*1.5,y*.6,z],.12,pk(FER))}}for(let i=1;i<6;i++){const t=i/6;K.faixa(solto(x+1.4,0,z0+(z1-z0)*t,Math.PI/2),0,y0+(y1-y0)*t-4.4*t*(1-t),.05,1.5);LUZ.push({p:new V(x,y0+(y1-y0)*t+1,z0+(z1-z0)*t),t:'q',r:6,i:.45,h:1.1})}};
  passa(-48,-109.5,-54.5,13.8,17.2);passa(40,-109.5,-54.5,13.8,17.2);passa(-24,24.5,83.5,17.2,13.8);

  
  {const F=solto(39,-.05,-209);for(const s of [-1,1])for(const q of [-1,1])F.v([s*4,-.2,q*4],[s*2.4,20,q*2.4],.42,pk(FER));for(let y=0;y<18;y+=3.4)for(let k=0;k<4;k++){const Q=F.em(0,0,0,k*Math.PI/2),w=4-y*.08;Q.v([-w,y,w],[w-.27,y+3.4,w-.27],.16,pk(FER));Q.v([w,y,w],[-w+.27,y+3.4,w-.27],.16,pk(FER))}F.p('tab',0,20,0,6.4,.3,6.4,pk(MAD));for(const s of [-1,1]){F.p('serra',s*.7,22,0,1.9,1.9,2,0x6e4a3a,Math.PI/2);F.v([s*.7,22,1.6],[s*.7,.4,.8],.05,ESC)}F.p('ond',0,24.4,0,7,.08,7.4,pk(FER),0,.12);for(const s of [-1,1])for(const q of [-1,1])F.v([s*2.8,20,q*2.8],[s*2.8,24.6,q*2.8],.18,pk(FER));F.b(0,.05,0,4.6,.1,4.6,0x0a0a0a);for(let i=0;i<4;i++){const Q=F.em(0,0,0,i*Math.PI/2);Q.p('ond',-1.6,0,2.5,1.8,2.4,.06,pk(FER));Q.p('ond',1.6,0,2.5,1.8,2.4,.06,pk(CHAPA));lancasM(Q);faixa(Q,0,19.8,3.3,2.4)}pixo(F.em(0,0,0,0),'m1',0,17,2.95,3.6);placa(F,0,3.1,4,3.4,'DESCEU, FODEU','#c2902c','#1b1b1d');luz(F,0,4,4.4,'q',12,.9,2);luz(F,0,23,0,'r',10,.8,4)}
  function lancasM(Q){for(let i=0;i<5;i++)Q.estaca([-2+i,2.3,2.5],[-2+i,3.3,2.9],.09,pk(FER))}
  for(const [x,z,q,m] of [[-24,-226,9,2.2],[8,-222,6,1.6],[72,-232,7,2]]){const F=lugar(x,z);for(let i=0;i<q*13;i++){const t=r(0,6.28),d=Math.sqrt(R())*q*.62;F.b(Math.cos(t)*d,Math.max(0,m*1.7-d*.75)*r(.3,1),Math.sin(t)*d*.8,r(.4,2.6),r(.1,1),r(.4,1.9),pk([...FER,...CHAPA,ESC,...TINTA]),r(0,3),r(-.7,.7),r(-.7,.7))}for(let i=0;i<9;i++)F.v([r(-q/3,q/3),0,r(-q/3,q/3)],[r(-q/2,q/2),r(2,m*2.6),r(-q/2,q/2)],r(.1,.24),pk(FER))}
  casaC(-80,-236,0,0x5a231e,0x34474d);casaC(-70,-228,.1,0x57502f);casaC(-58,-236,0,0x26282b,0x5b1f45);casaC(-44,-237,-.05,0x34474d,0x5a231e);for(const x of [-80,-58,-44]){const F=lugar(x,-236,0,0,true);risca(F.em(0,0,-1.25,Math.PI),0,1.6,.06,5.6,2.2)}acampamento(-52,-220,5,6,TI,{az:.8});trailer(66,-212,2,0x9a2a24);barraca(60,-222,.4,'militar');barraca(76,-218,-.3,'militar',{cruz:1});onibus(94,-226,.05,0x26282b,0x9a2a24,{teto:1});

  
  for(let i=0;i<16;i++){const F=lugar(-90+r(-.5,.5)+(i%2)*3,96+i*3.8,r(-.2,.2));F.b(0,0,0,1.8,.55,.85,pk([0xb9b5a6,0x4d5f6b,0x7a3a2a]));F.p('terra',0,.5,0,1.6,.08,.68,0x4a3626);for(let k=0;k<4;k++)F.p(ch(.6)?'couve':'rama',-.6+k*.4,.56,0,.75,.85,.75,0xffffff,r(0,6))}
  {const L=lugar(74,120);for(let i=0;i<5;i++){const a=-3.6+i*1.6;for(const s of [-.75,.75])L.p('ond',a+s,0,0,.04,2.1,1.5,pk(FER));L.p('pano',a,.25,.75,1.35,1.75,.03,pk(PANO))}L.p('tab',-.4,2.5,0,9,.1,2,pk(MADN));for(let i=0;i<5;i++)L.p('cil',-3.6+i*1.6,2.6,0,.55,1.1,.55,pk([0x37506e,0x26282b]));for(const a of [-4.6,4])for(const q of [-.9,.9])L.v([a,0,q],[a,2.6,q],.13,pk(MAD));varal(L,-4,4,2,3)}
  acampamento(74,142,5,5.6,TI,{az:.9});acampamento(74,98,4,5,TI,{az:.8});casaC(96,68,-1.57,0x5b1f45,0x57502f);casaC(97,-8,-1.57,0x34474d);casaC(97,-60,-1.57,0x5a231e,0x26282b);trailer(-88,-20,1.57,0xb5316f);casaC(-88,-130,1.57,0x57502f,0x5a231e);trailer(-88,-160,1.6,0xa3823f);for(let i=0;i<7;i++)bicicleta(lugar(66,30+i*.6),0,0,.1);
  
  [[4,238,0,0],[17,212,3.1,1],[74,206,.4,0],[88,176,3,0],[76,158,0,1],[88,134,3,0],[76,112,0,0],[88,90,3,1],[88,34,3,0],[76,16,0,1],[88,-10,3,0],[88,-44,3,1],[76,-66,0,0],[88,-110,3,0],[74,-134,0,1],[88,-158,3,0],[74,-184,0,0],[88,-206,3,1],[20,-201,1.6,0],[-10,-211,-1.6,1],[-40,-201,1.6,0],[-66,-211,-1.6,0],[-91,-190,0,1],[-91,-150,0,0],[-91,-110,0,1],[-91,-40,0,0],[-91,0,0,1],[-91,40,0,0],[-91,84,0,1],[-91,124,0,0],[-91,160,0,1],[-60,-77,-1.6,0],[-20,-77,-1.6,1],[14,-87,1.6,0],[-40,193,1.6,0],[-12,206,-1.6,1],[-70,-88,1.6,2],[50,48,0,2],[0,190,0,2]].forEach(a=>poste(...a));
  for(const [x,z,t,f,c] of [[88,58,'PRAÇA','#1b1b1d','#e9e2cf'],[-91,66,'TÚNEIS','#c2902c','#1b1b1d'],[88,-76,'OFICINA','#8f1f1c','#e9e2cf'],[88,184,'CORRE, OTÁRIO','#1b1b1d','#d23a86'],[48,-200,'SUCATA','#8f1f1c','#e9e2cf']])placa(lugar(x,z,x>0?-Math.PI/2:Math.PI/2),0,2.4,0,3.4,t,f,c,{pe:1});

  
  
  {const F=solto(-15,.14,-145);for(let i=0;i<9;i++){const x=-60+i*13;for(const z of [-8,8]){const a=z>0?Math.PI:0;const o=pk([{t:'pickup',blind:1},{t:'van',blind:1,capo:0},{capo:1},{sucata:1},{blind:1,alto:.2}]);carro(-15+x,-145+z,a+r(-.1,.1),{...o,F:F.em(x,0,z,a+r(-.08,.08))});if(ch(.6))F.p('lf',x,6.6,z,2.4,.1,.3,0xffffff);luz(F,x,4.6,z,pk(['f','q','q']),10,.7,1.6)}}
    for(let i=0;i<0;i++){const x=-66+i*10;mesa(F,x,-30,5,1.2,pk(MAD),.95);for(let k=0;k<12;k++)F.b(x+r(-2.2,2.2),.95,-30+r(-.4,.4),r(.1,.5),r(.05,.4),r(.1,.4),pk([...TINTA,...CHAPA,ESC]),r(0,3));if(i%2)pilha(F,x+4,-26,6,1.6)}
    for(let i=0;i<4;i++){const x=-40+i*26;F.p('tij',x,0,27,3.4,2.4,3,T(0));F.b(x,.9,25.45,1.6,1,.1,0x120a06);F.p('brasa',x,1,25.7,1.4,.4,.8,0xffffff);F.p('cil',x,2.4,27,.5,11,.5,0x3a3633);luz(F,x,1.6,24.6,'fogo',10,.9,2.6,.8);F.b(x+3,0,25,.6,.8,.5,ESC);F.b(x+3,.8,25,1.2,.3,.4,0x55585a)}for(let i=0;i<8;i++)for(let j=0;j<3;j++)for(let k=0;k<2;k++)caixa(F,58+i*1.6,j*1.05,22+k*1.8,1.3)}
  function T(){return 0x9a8478}
  
  {const F=solto(8,.14,-15);pixo(quadro(new THREE.Matrix4().makeRotationX(-Math.PI/2).setPosition(8,.19,-15)),'mu2',0,0,0,24,0);for(const s of [-1,1])for(let q=0;q<5;q++)for(let i=0;i<9;i++){F.p('tab',-20+i*5,.5+q*.62,s*(9+q*1.35),4.9,.12,1.1,pk(MADN));F.b(-20+i*5,0,s*(9+q*1.35),.2,.5+q*.62,.9,pk(MAD))}
    const S=F.em(-64,0,0,Math.PI/2);for(let i=0;i<14;i++)S.p('tab',-6.5+i,1.2,0,.96,.14,9,pk(MADN));for(let i=0;i<12;i++)S.p('ond',-6.4+i*1.17,0,4.5,1.2,1.25,.05,pk(FER));risca(S,0,.6,4.56,11,1.1);for(const s of [-1,1])for(let j=0;j<3;j++)for(let k=0;k<2;k++){S.b(s*(5+k*1.3),1.34+j*1.3,-1,1.25,1.25,1,ESC);S.p('cil',s*(5+k*1.3),1.95+j*1.3,-.5,.45,.05,.45,0x4a4d50,0,Math.PI/2)}S.p('cil',0,1.34,-1.6,.55,.7,.55,0x9a2a24,0,Math.PI/2);for(const s of [-1,1])S.p('cil',s*.8,1.7,-1.2,.3,.35,.3,0xb8b3a5);pixo(S,'mu3',0,8,-3.4,9);S.b(0,3.4,-3.5,9.6,9.2,.1,0x1c1c1e);luz(S,0,5,2,'m',18,1,.1);luz(S,-5,4,3,'r',14,.9,2.4);luz(S,5,4,3,'m',14,.9,2.4);
    {const C=F.em(56,0,0,0);for(let i=0;i<4;i++){mesa(C,-9+i*6,-4,5,1.2);banco(C,-9+i*6,-5.2,4.8);banco(C,-9+i*6,-2.8,4.8);mesa(C,-9+i*6,4,5,1.2);banco(C,-9+i*6,5.2,4.8);banco(C,-9+i*6,2.8,4.8)}for(let i=0;i<4;i++){C.p('cil',16,.0,-4.5+i*3,.7,1,.7,0x3a3633);C.p('cil',16,1,-4.5+i*3,.62,.5,.62,0x8d9092);luz(C,15,1,-4.5+i*3,'fogo',6,.7,1.6,.8)}placa(C,12,4,0,5,'COMEU, LAVA, PORRA','#d9d0b8','#8f1f1c',{ry:-Math.PI/2,rz:0})}
    for(let i=0;i<6;i++)festao([8-70+i*24,10,-33],[8-58+i*24,10,3],12,2.4);for(let i=0;i<6;i++)luz(F,-65+i*26,7,0,'q',15,.7,.1)}
  
  {const F=solto(-12,.14,120);for(let i=0;i<7;i++){const x=-62+i*20;casaC(-12+x,120-26,Math.PI,pk([0x5a231e,0x34474d,0x57502f,0x5b1f45]),i%2?pk([0x26282b,0x57502f]):0);casaC(-12+x+4,120+27,0,pk([0x5a231e,0x34474d,0x26282b]),i%2?0:pk([0x5b1f45,0x34474d]))}
    for(let i=0;i<16;i++)for(const z of [-9,9]){const x=-66+i*8.8;for(const y of [.3,1.5]){F.p('tab',x,y,z,1,.1,2.1,pk(MAD));F.p('pano',x,y+.1,z,.95,.18,2,pk(PANO))}for(const s of [-1,1])for(const q of [-1,1])F.b(x+s*.5,0,z+q*1.05,.08,2.3,.08,pk(MAD));if(ch(.5))F.p('pano',x+1.7,.0,z,.04,2.1,2.3,pk(PANO));if(i%2===0)lampiao(F,x+1.1,.0,z);if(ch(.4))cadeira(F,x+2.4,0,z+r(-1,1),r(0,6))}
    for(let i=0;i<7;i++){fogueira(F,-60+i*20,0,.85);barraca(-12-52+i*20,120+r(-2,2),r(0,6),pk(['iglu','canadense','lona']),{luz:1})}for(let i=0;i<9;i++)festao([-12-68+i*16,9.4,102],[-12-60+i*16,9.4,138],10,1.8)}

  
  montarMiolo(K);

  
  const DENTRO=(x,z)=>K.fab.some(f=>Math.abs(x-f.x)<f.w/2+2.5&&Math.abs(z-f.z)<f.dp/2+2.5)||(Math.abs(x+61)<7&&Math.abs(z-61)<14)||(Math.abs(x-8)<15&&z>20&&z<50);
  for(let i=0;i<620;i++){const x=r(-101,101),z=r(-241,241);if(DENTRO(x,z)||Math.abs(x-82)<4.5||Math.abs(x+97)<3.2)continue;const F=lugar(x,z);if(i%5<3)F.p('tufo',0,0,0,r(.9,1.8),r(.8,1.7),r(.9,1.8),pk([0x9aa678,0xb0a873,0x7f8f5a]),r(0,3));else if(i%5===3)for(let k=0;k<3;k++)F.p('ico',r(-1,1),.04,r(-1,1),r(.1,.4),r(.08,.25),r(.1,.4),0x857f74,r(0,3));else F.b(0,.02,0,r(.3,1.2),r(.04,.3),r(.2,.8),pk([...FER,...TINTA,...MADN]),r(0,3),0,r(-.2,.2))}
  for(const f of K.fab)for(let i=0;i<46;i++){const s=i%4,u=r(-.5,.5),[x,z]=s<2?[f.x+u*f.w,f.z+(s?1:-1)*(f.dp/2+1.6)]:[f.x+(s===2?1:-1)*(f.w/2+1.6),f.z+u*f.dp],F=lugar(x,z);if(Math.abs(x-8)<15&&Math.abs(z-30)<8)continue;const q=R();if(q<.4)F.p('rama',0,0,0,r(1.4,2.4),r(1.2,2.4),r(1.4,2.4),pk([0xb8c49a,0x9ab07a]),r(0,3));else if(q<.6)pilha(F,0,0,3,.8);else if(q<.75)tambor(F,0,0,0);else if(q<.88)for(let k=0;k<3;k++)F.p('pneu',r(-.1,.1),.13+k*.27,r(-.1,.1),1.05,1,1.05,0x232427);else saco(F,0,0,0,3,2)}
};

const ORG=new THREE.Vector3(1849,4.4,-321.5),BAIRRO=3,W2=140,D2=284,PERTO=C.compact?640:950,LONGE=PERTO*1.25,SOL=330,YS=-5.7;
const {scene,camera,renderer,sun}=C,leve=C.compact,FABR=[{x:-15,z:-145,w:150,dp:70},{x:8,z:-15,w:170,dp:78},{x:-12,z:120,w:150,dp:72}];
let modelo=null,estado=0,ativa=false,focado=false,falhou=0,luzAnt=-1;
const espera=()=>new Promise(k=>setTimeout(k,20)),hAt=(x,z)=>C.H(x+ORG.x,z+ORG.z)-ORG.y;
const CLARO=1.75,clareia=(g,k)=>{const v=new Set();g.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!m||!m.isMeshStandardMaterial||v.has(m))return;v.add(m);m.color.multiplyScalar(m.map&&m.transparent?1+(k-1)*.6:k)})};
async function fontes(){try{await Promise.race([Promise.all([['Permanent Marker','permanent-marker'],['Bungee','bungee']].map(async([n,f])=>{const x=new FontFace(n,`url(base-anarquicos/${f}.woff2)`);await x.load();document.fonts.add(x)})),new Promise(k=>setTimeout(k,6000))])}catch(e){}}

async function carrega(){
  estado=1;C.toast('Montando a base dos Anárquicos');
  try{await fontes();await espera();modelo=await monta();estado=2;C.redesenha()}
  catch(e){console.error(e);estado=0;falhou=performance.now()}
}
async function monta(){
  const novo=new THREE.Group();novo.name='v11-anarquicos';novo.position.copy(ORG);novo.updateMatrixWorld(true);
  const grupos={fixo:new THREE.Group(),telhado:new THREE.Group()},LUZ=[],nivel={y:null};novo.add(grupos.fixo,grupos.telhado);
  const K=montarKit({hAt:(x,z)=>nivel.y===null?hAt(x,z):nivel.y,novo,LUZ});K.fab=FABR;const arte=montarArte(K,leve);await espera();
  montarMuros(K);await espera();montarFabricas(K);await espera();montarQuintal(K);await espera();
  const vida=K.fecha(grupos,novo);arte.fecha(grupos);await espera();
  const luzes=montarLuzes({THREE,scene:novo,novo,lista:[...LUZ],predios:FABR.map(f=>({u:f.x,v:f.z,w:f.w,dp:f.dp})),W2,D2,origem:ORG});luzes.hm.uniforms.teto.value=leve?220:400;
  novo.traverse(o=>{if(o.isMesh||o.isGroup)return;o.frustumCulled=false});
  
  clareia(novo,CLARO);
  for(const k of ['terra','asf','lama'])if(K.G[k])Object.assign(K.G[k][1],{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
  novo.position.y+=.05;novo.updateMatrixWorld(true);
  
  const DENTRO=(x,z)=>Math.abs(x-ORG.x)<112.5&&Math.abs(z-ORG.z)<254,trocas=[],zero=new Float32Array(16);zero[15]=1;
  for(const im of new Set([...C.instMeshes,...C.facadeMeshes])){if(!im.isInstancedMesh)continue;const A=im.instanceMatrix.array,mp=new Map();for(let i=0;i<A.length;i+=16)if(DENTRO(A[i+12],A[i+14]))mp.set(i/16,A.slice(i,i+16));if(mp.size)trocas.push([im,mp])}
  const spr=C.night.children.filter(o=>o.isSprite&&DENTRO(o.position.x,o.position.z)&&o.scale.x<60),pts=[];
  for(const o of C.night.children)if(o.isPoints){const p=o.geometry.attributes.position,l=[];for(let i=0;i<p.count;i++)if(DENTRO(p.getX(i),p.getZ(i)))l.push([i,p.getY(i)]);if(l.length)pts.push([p,l])}
  const troca=on=>{for(const [im,mp] of trocas){const A=im.instanceMatrix.array;for(const [i,a] of mp)A.set(on?zero:a,i*16);im.instanceMatrix.needsUpdate=true;if(on)im.userData.escondidas=mp;else if(im.userData.escondidas===mp)im.userData.escondidas=null}
    for(const s of spr)s.visible=!on;for(const [p,l] of pts){for(const [i,y] of l)p.setY(i,on?-9999:y);p.needsUpdate=true}furo.value.z=on?1:0};
  novo.visible=false;scene.add(novo);
  return {novo,grupos,K,arte,LUZ,nivel,vida,luzes,troca,pecas:trocas.reduce((n,t)=>n+t[1].size,0)}
}

const furo={value:new THREE.Vector3(ORG.x-61,ORG.z+61,0)};
{const fura=m=>{const ant=m.__obc,k=m.customProgramCacheKey;m.onBeforeCompile=function(s,r){if(ant)ant.call(this,s,r);s.uniforms.uFuA=furo;s.vertexShader='varying vec2 vFuA;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvFuA=(modelMatrix*vec4(transformed,1.)).xz;');
      s.fragmentShader='uniform vec3 uFuA;varying vec2 vFuA;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','if(uFuA.z>.5&&abs(vFuA.x-uFuA.x)<4.6&&abs(vFuA.y-uFuA.y)<11.4)discard;\n#include <clipping_planes_fragment>')};m.customProgramCacheKey=function(){return k.call(this)+'|fuA'};m.needsUpdate=true};
  const cx=new THREE.Box3(),p=new THREE.Vector3(ORG.x-61,0,ORG.z+61);
  const alvos=new Set([C.chao]);scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry||!o.material||o.material===C.chao||!o.material.isMeshStandardMaterial)return;cx.setFromObject(o);if(cx.min.x<p.x-5&&cx.max.x>p.x+5&&cx.min.z<p.z-12&&cx.max.z>p.z+12&&cx.max.y<9&&cx.max.x-cx.min.x>300)alvos.add(o.material)});
  api0(alvos,fura)}
function api0(alvos,fura){for(const m of alvos)if(m)fura(m)}


const pode=()=>C.st.mode===0&&(!C.pview()||!!C.DATA.distritos[BAIRRO].descoberto)&&!C.V9.subOn;
function liga(on){if(on===ativa)return;ativa=on;modelo.novo.visible=on;modelo.troca(on);if(!on)foca(false);renderer.shadowMap.needsUpdate=true;C.redesenha()}
const larga=sun.shadow.camera.right,vies=sun.shadow.normalBias;
function foca(on){if(on===focado)return;focado=on;const c=sun.shadow.camera,k=on?SOL:larga;Object.assign(c,{left:-k,right:k,top:k,bottom:-k});c.updateProjectionMatrix();sun.shadow.normalBias=on?.3:vies;sun.target.position.set(on?ORG.x:0,0,on?ORG.z:0);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
function lotes(){Lotes.limite=leve?3:1.5;Lotes.longe=leve?60:26;Lotes.sombraMin=leve?.3:.12}

function quadro(now,dn,dnl){
  const t=now/1000,h=renderer.domElement.height;
  if(sub&&C.V9.subOn){if(ativa)liga(false);sub.luzes.anima(t,h*1.207,calmo);sub.vida.anima(calmo?2:t,true,h*1.207);lotes();camera.updateMatrixWorld();const g=sub.grupo;Lotes.ajusta(camera,innerHeight,g);return}
  const d=camera.position.distanceTo(ORG),quer=pode()&&d<(ativa?LONGE:PERTO);
  if(estado===0&&quer&&(!falhou||now-falhou>20000)){carrega();return}
  if(estado!==2)return;
  liga(quer);if(!ativa)return;
  foca(d<620);if(focado){sun.position.x+=ORG.x;sun.position.z+=ORG.z}
  const {novo,luzes,vida}=modelo;if(Math.abs(dnl-luzAnt)>.004){luzAnt=dnl;luzes.intensidade(dnl*.8);vida.acende(dnl)}
  vida.anima(calmo?2:t,dn>.5,h*1.207);luzes.anima(t,h*1.207,calmo);lotes();
  camera.updateMatrixWorld();if(renderer.shadowMap.needsUpdate)Lotes.sombra();else Lotes.ajusta(camera,innerHeight,novo);
}


let sub=null,montando=null;
async function subsolo(){
  if(sub)return sub;if(montando)return montando;
  return montando=(async()=>{while(estado!==2){if(estado===0)await carrega();else await espera();if(estado===0)throw new Error('não deu para montar')}
    C.toast('Descendo para os túneis');await espera();
    if(!window.CidadeAnaSub)await new Promise((k,x)=>{const s=document.createElement('script');s.src='cidade-anarquicos-sub.js?v='+VER;s.onload=k;s.onerror=()=>x(new Error('sem conexão'));document.head.appendChild(s)});
    const {K,arte,LUZ,nivel}=modelo,grupo=new THREE.Group();grupo.name='v11-anarquicos-sub';grupo.position.copy(ORG);grupo.updateMatrixWorld(true);
    LUZ.length=0;nivel.y=YS;K.usar('sub');K.arteEm('sub');const porao=window.CidadeAnaSub(THREE)(K),vs=new THREE.Group();grupo.add(vs);const vida=K.fecha({sub:grupo},vs);arte.fecha({sub:grupo});K.usar('fixo');K.arteEm('fixo');nivel.y=null;
    {const v=new Set();grupo.traverse(o=>{const m=o.isMesh&&o.material;if(m&&m.isMeshStandardMaterial&&!v.has(m)&&m.color.r>1.2){v.add(m);m.color.multiplyScalar(1/CLARO)}})}
    const luzes=montarLuzes({THREE,scene:grupo,novo:grupo,lista:[...LUZ],predios:porao.RET,W2:80,D2:214,semCeu:true,det:leve?3:5,origem:ORG});luzes.intensidade(1);luzes.hm.uniforms.teto.value=leve?160:260;
    grupo.traverse(o=>o.layers.set(1));scene.add(grupo);sub={grupo,vida,luzes,porao};renderer.shadowMap.needsUpdate=true;C.redesenha();return sub})().catch(e=>{console.error(e);montando=null;C.toast('Não deu para montar o subsolo. Tente de novo.')})
}
return {quadro,subsolo,noMuro:(x,z)=>Math.abs(x-ORG.x)<112&&Math.abs(z-ORG.z)<253,carrega,get estado(){return estado},get ativa(){return ativa},get modelo(){return modelo},get sub(){return sub},
  
  malhas(){if(!ativa)return [];const l=[],lg=new Set(Lotes.todos.map(L=>L.lg).filter(Boolean));modelo.novo.traverse(o=>{if(o.isMesh&&!lg.has(o))l.push(o)});return l},Lotes};
}};
