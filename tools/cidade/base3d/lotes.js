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
