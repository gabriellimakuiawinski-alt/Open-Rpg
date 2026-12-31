/* ============================================================
   LUZES da base: comum (quente/fria), UV e fogo
   Cada lâmpada entra num mapa de luz visto de cima, em 3 camadas (chão, pontes, telhados).
   Todos os materiais leem esse mapa: dezenas de luzes pelo custo de uma leitura de textura.
   ============================================================ */
window.montarLuzes=function({THREE,scene,novo,lista,predios,W2,D2,semCeu,det=2,origem}){
  const COR={q:[1,.63,.3],f:[.78,.9,1],uv:[.36,.12,1],v:[.35,1,.5],r:[1,.16,.12],m:[1,.16,.55]},NX=Math.round(W2*2*det),NZ=Math.round(D2*2*det),dados=new Uint8Array(NX*NZ*3*4);
  const c=document.createElement('canvas');c.width=NX;c.height=NZ;const x=c.getContext('2d',{willReadFrequently:true}),t=document.createElement('canvas');t.width=NX;t.height=NZ;const y=t.getContext('2d');
  const E=NX/(2*W2),PX=p=>(p.x+W2)*E,PZ=p=>(p.z+D2)*NZ/(2*D2),camada=p=>p.y<10?0:p.y<26?1:2;
  const pinta=(ctx,l,cor)=>{const a=PX(l.p),b=PZ(l.p),r=l.r*E,g=ctx.createRadialGradient(a,b,0,a,b,r),k=l.i;for(const [s,v] of [[0,1],[.12,.86],[.3,.5],[.55,.19],[.8,.05],[1,0]])g.addColorStop(s,`rgb(${cor.map(q=>Math.round(Math.min(1,q*k*v)*255)).join()})`);
    if(l.i<=0)return;const X=Math.max(0,Math.floor(a-r)),Y=Math.max(0,Math.floor(b-r)),w=Math.min(NX-X,Math.ceil(r*2)+2),h=Math.min(NZ-Y,Math.ceil(r*2)+2);if(w<=0||h<=0)return;y.save();y.beginPath();y.rect(X,Y,w,h);y.clip();y.fillStyle=g;y.fillRect(X,Y,w,h);
    /* sombra das fábricas no chão */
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
      /* tinta clara e tecido fluorescem na luz UV */float uv=clamp((L.b-max(L.r,L.g)*1.15)*1.7,0.,1.),cl=smoothstep(.34,.8,min(diffuseColor.r+.12,min(diffuseColor.g,diffuseColor.b)+.08));totalEmissiveRadiance+=vec3(.2,.3,1.)*cl*uv*w*.5;}}`;
  /* corte do andar aberto: some o que está acima dele e o miolo antigo (só compila quando se entra num andar) */
  Object.assign(U,{uCx:{value:new THREE.Vector4()},uCy:{value:new THREE.Vector2()}});
  const CORTE_V='#ifdef ANDAR\nuniform vec4 uCx;uniform vec2 uCy;\n#endif\n',CORTE_F='#ifdef ANDAR\n{vec2 a=abs(vLW.xz-uCx.xy);if(a.x<uCx.z&&a.y<uCx.w&&vLW.y>uCy.y)discard;if(a.x<32.76&&a.y<7.24&&vLW.y>uCy.x)discard;}\n#endif\n';
  const feito=new Set();
  function ilumina(m){if(!m||!m.isMeshStandardMaterial||feito.has(m))return;feito.add(m);const ant=m.__obc||(()=>{}),kant=m.customProgramCacheKey,ch=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey')?kant.call(m):m.__obc?String(ant):'';
    m.onBeforeCompile=function(s,r){ant.call(this,s,r);Object.assign(s.uniforms,U);s.vertexShader='uniform vec3 uOrig;varying vec3 vLW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 lw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlw=instanceMatrix*lw;\n#endif\nvLW=(modelMatrix*lw).xyz-uOrig;}');
      s.fragmentShader='uniform sampler2D uLuzT;uniform float uLuz,uFogo;uniform vec2 uArea;varying vec3 vLW;\n'+CORTE_V+s.fragmentShader.replace('#include <clipping_planes_fragment>',CORTE_F+'#include <clipping_planes_fragment>').replace('#include <emissivemap_fragment>',FR)};
    m.customProgramCacheKey=()=>ch+'|luzA';m.needsUpdate=true}
  scene.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(ilumina)});

  /* halos: um só desenho para todas as lâmpadas */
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
