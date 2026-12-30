/* ============================================================
   INTERIORES dos andares da Base. Modelado e iluminado no Blender (Cycles):
   in/ANDAR.bin traz a malha com a luz já calculada em cada vértice (dia e noite);
   in/ANDAR_dia/noite.webp é a luz no chão. Só baixa quando se entra no andar.
   ============================================================ */
const montarInterior=function({andares,origem,W,DP,novo}){
  const S=1.5,CORTE=1.905,V=THREE.Vector3,todos=new THREE.Group();todos.name='interior';novo.add(todos);
  const wx=x=>-W/2+x*S,wz=y=>-DP/2+y*S,dia={value:1},forca={value:1};
  /* brilho: [reflexo, metal] por material */
  const BR={cromo:[.9,1],metal:[.35,.7],ceramica:[.5,0],vidro_cor:[.5,0],vidro:[.6,0],agua:[.6,0],oleo:[.8,0],azulejo:[.16,0],liso:[.1,0],lata:[.13,.1],couro:[.08,0],madeira:[.09,0],tabuas:[.1,0],tabuas_gastas:[.05,0],folha:[.08,0]},IMG={cromo:'metal',ceramica:'liso'},SEM=['emite','emite_uv','emite_fraco','abajur','vidro','vidro_cor','agua','oleo'];
  const vs=`attribute vec4 tinta,ld,ln;uniform vec4 uvE;varying vec2 vU,vP;varying vec3 vT,vD,vN,vNo,vW;
    void main(){vU=uv*uvE.zw+uvE.xy;vec3 p=position*36.;vP=vec2((p.x+33.)/66.,(p.z+7.5)/15.);vT=pow(tinta.rgb,vec3(2.2));vD=ld.rgb*ld.rgb*4.;vN=ln.rgb*ln.rgb*4.;vNo=normal;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const fs=`uniform sampler2D tx,ldT,lnT;uniform float dia,forca,refl,met,alfa,emi;varying vec2 vU,vP;varying vec3 vT,vD,vN,vNo,vW;
    void main(){vec3 c=vT;
    #ifdef TEX
      c*=texture2D(tx,vU).rgb;
    #endif
    #ifdef PISO
      vec3 a=texture2D(ldT,vP).rgb,b=texture2D(lnT,vP).rgb;vec3 l=mix(b*b,a*a,dia)*4.;
    #else
      vec3 l=mix(vN,vD,dia);
    #endif
      vec3 n=normalize(vNo),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;vec3 r=reflect(-v,n);float f=pow(1.-max(dot(n,v),0.),4.),e=.12+.75*smoothstep(-.2,.9,r.y)+1.1*pow(max(dot(r,normalize(vec3(.25,.9,.3))),0.),26.);
      vec3 s=l*e*refl*(met>.5?c*1.6:vec3(.35+.65*f));vec3 o=c*l*(1.-met*.6)+s;
      if(emi>0.)o=mix(o,c*emi*mix(1.25,1.,dia),emi>.95?1.:.6);
      gl_FragColor=vec4(o*forca,alfa+(alfa<1.?f*.4:0.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const pedidos={},texs={},ld=new THREE.TextureLoader(),tex=f=>new Promise((k,e)=>ld.load(f,t=>{t.colorSpace=THREE.NoColorSpace;k(t)},undefined,e));
  const imgT=m=>texs[m]||(texs[m]=tex(PASTA+'i_'+m+'.webp'+VER).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}));
  async function baixa(id,grupo,aviso){
    const r=await fetch(PASTA+'in/'+id+'.bin'+VER);if(!r.ok)throw 0;let b=await r.arrayBuffer();aviso&&aviso('montando os quartos…');
    const q=new Uint8Array(b,0,2);if(q[0]===0x1f&&q[1]===0x8b)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const h=new DataView(b).getUint32(0,true),cab=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,h))),mt={},B=new Uint8Array(b);let z=4+h;
    /* malha gravada como diferença entre vizinhos, um byte de cada vez (tools/cidade/base3d/empacota.py) */
    const le=(T,n,w)=>{const k=T.BYTES_PER_ELEMENT,s=new T(n*w),N=n*w;for(let j=0;j<w;j++){let v=0;for(let i=0;i<n;i++){const p=z+j*n+i;let q=B[p];if(k>1)q|=B[p+N]<<8;if(k>2)q=(q|B[p+2*N]<<16|B[p+3*N]<<24)>>>0;v+=(q>>>1)^-(q&1);s[i*w+j]=v}}z+=N*k;return s};
    const [a,n]=await Promise.all([`${PASTA}in/${id}_dia.webp${VER}`,`${PASTA}in/${id}_noite.webp${VER}`].map(tex));for(const t of [a,n]){t.flipY=true;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.flipY=false;t.needsUpdate=true}
    const imgs={};await Promise.all([...new Set(cab.map(c=>c.m.replace('piso:','')).filter(m=>!SEM.includes(m)).map(m=>IMG[m]||m))].map(async m=>{imgs[m]=await imgT(m)}));
    const tris=[];for(const c of cab){const piso=c.m.startsWith('piso:'),m=c.m.replace('piso:',''),im=imgs[IMG[m]||m],[re,me]=BR[m]||[.03,0],g=new THREE.BufferGeometry(),N=c.n,A=(T,k)=>new THREE.BufferAttribute(le(T,N,k),k,true);
      g.setAttribute('position',A(Int16Array,4));g.setAttribute('normal',A(Int8Array,4));g.setAttribute('uv',A(Uint16Array,2));g.setAttribute('tinta',A(Uint8Array,4));g.setAttribute('ld',A(Uint8Array,4));g.setAttribute('ln',A(Uint8Array,4));g.setIndex(new THREE.BufferAttribute((q=>c.g?q:new Uint16Array(q))(le(Uint32Array,c.i,1)),1));
      g.boundingBox=new THREE.Box3(new V(c.c[0],c.c[1],c.c[2]),new V(c.c[3],c.c[4],c.c[5]));g.boundingSphere=g.boundingBox.getBoundingSphere(new THREE.Sphere());
      const vid=m==='vidro',emi={emite:2.2,emite_uv:2.6,emite_fraco:.8,abajur:.9,tela:1.4}[m]||0,def={};if(im)def.TEX=1;if(piso)def.PISO=1;
      const M=new THREE.ShaderMaterial({defines:def,uniforms:{tx:{value:im||null},ldT:{value:a},lnT:{value:n},dia,forca,refl:{value:re},met:{value:me},alfa:{value:vid?.16:m==='vidro_cor'?.86:1},emi:{value:emi},uvE:{value:new THREE.Vector4(...c.uv)}},vertexShader:vs,fragmentShader:fs,side:THREE.DoubleSide,transparent:vid||m==='vidro_cor',depthWrite:!vid});
      const o=new THREE.Mesh(g,M);o.renderOrder=vid?4:m==='vidro_cor'?3:0;o.matrixAutoUpdate=false;grupo.add(o);tris.push(c.i/3)}
    grupo.updateMatrixWorld(true);return tris.reduce((x,y)=>x+y,0)}
  /* andar = {id, b: prédio (0 a 2), fl, titulo, salas:[[id, nome, dono, x, y, w, h]]} */
  const lista=andares.map(a=>{const O=origem(a.b,a.fl),grupo=new THREE.Group();grupo.position.copy(O);grupo.visible=false;todos.add(grupo);
    return {...a,O,grupo,salas:a.salas.map(([id,nome,dono,x,y,w,h])=>({id,nome,dono,p:new V(O.x+wx(x+w/2),O.y,O.z+wz(y+h/2)),w:w*S,d:h*S,sul:y>5}))}});
  return {CORTE,lista,luz(n){dia.value=n===1?0:n===2?.45:1;forca.value=n===1?1.9:.88},
    carrega(a,aviso){return pedidos[a.id]||(pedidos[a.id]=baixa(a.id,a.grupo,aviso).catch(e=>{delete pedidos[a.id];throw e}))},
    /* só um andar na memória de vídeo por vez */
    solta(a){a.grupo.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const k of ['ldT','lnT'])o.material.uniforms[k].value.dispose();o.material.dispose()}});a.grupo.clear();delete pedidos[a.id]}};
};
