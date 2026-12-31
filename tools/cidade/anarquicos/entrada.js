/* ============================================================
   A base dos Anárquicos no mapa da cidade. Igual à Base dos Sobreviventes: de longe fica a base
   simples (v9); de perto esta versão é montada no próprio aparelho (não baixa malha) e esconde a simples.
   O subsolo só é montado quando alguém que pode vê-lo liga "Subsolo".
   C = AREA_CTX do cidade.html. Medidas locais: centro em (0,0,0) = (1849, 4.4, -321.5).
   ============================================================ */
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
  /* a luz do mapa da cidade é mais fraca que a do modelo: clareia os materiais */
  clareia(novo,CLARO);
  for(const k of ['terra','asf','lama'])if(K.G[k])Object.assign(K.G[k][1],{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
  novo.position.y+=.05;novo.updateMatrixWorld(true);
  /* esconde a base simples dentro do muro: guarda a matriz de cada peça para devolver depois */
  const DENTRO=(x,z)=>Math.abs(x-ORG.x)<112.5&&Math.abs(z-ORG.z)<254,trocas=[],zero=new Float32Array(16);zero[15]=1;
  for(const im of new Set([...C.instMeshes,...C.facadeMeshes])){if(!im.isInstancedMesh)continue;const A=im.instanceMatrix.array,mp=new Map();for(let i=0;i<A.length;i+=16)if(DENTRO(A[i+12],A[i+14]))mp.set(i/16,A.slice(i,i+16));if(mp.size)trocas.push([im,mp])}
  const spr=C.night.children.filter(o=>o.isSprite&&DENTRO(o.position.x,o.position.z)&&o.scale.x<60),pts=[];
  for(const o of C.night.children)if(o.isPoints){const p=o.geometry.attributes.position,l=[];for(let i=0;i<p.count;i++)if(DENTRO(p.getX(i),p.getZ(i)))l.push([i,p.getY(i)]);if(l.length)pts.push([p,l])}
  const troca=on=>{for(const [im,mp] of trocas){const A=im.instanceMatrix.array;for(const [i,a] of mp)A.set(on?zero:a,i*16);im.instanceMatrix.needsUpdate=true;if(on)im.userData.escondidas=mp;else if(im.userData.escondidas===mp)im.userData.escondidas=null}
    for(const s of spr)s.visible=!on;for(const [p,l] of pts){for(const [i,y] of l)p.setY(i,on?-9999:y);p.needsUpdate=true}furo.value.z=on?1:0};
  novo.visible=false;scene.add(novo);
  return {novo,grupos,K,arte,LUZ,nivel,vida,luzes,troca,pecas:trocas.reduce((n,t)=>n+t[1].size,0)}
}
/* a rampa dos túneis desce no chão: o terreno e a água abrem um buraco nela */
const furo={value:new THREE.Vector3(ORG.x-61,ORG.z+61,0)};
{const fura=m=>{const ant=m.__obc,k=m.customProgramCacheKey;m.onBeforeCompile=function(s,r){if(ant)ant.call(this,s,r);s.uniforms.uFuA=furo;s.vertexShader='varying vec2 vFuA;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvFuA=(modelMatrix*vec4(transformed,1.)).xz;');
      s.fragmentShader='uniform vec3 uFuA;varying vec2 vFuA;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','if(uFuA.z>.5&&abs(vFuA.x-uFuA.x)<4.6&&abs(vFuA.y-uFuA.y)<11.4)discard;\n#include <clipping_planes_fragment>')};m.customProgramCacheKey=function(){return k.call(this)+'|fuA'};m.needsUpdate=true};
  const cx=new THREE.Box3(),p=new THREE.Vector3(ORG.x-61,0,ORG.z+61);
  const alvos=new Set([C.chao]);scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry||!o.material||o.material===C.chao||!o.material.isMeshStandardMaterial)return;cx.setFromObject(o);if(cx.min.x<p.x-5&&cx.max.x>p.x+5&&cx.min.z<p.z-12&&cx.max.z>p.z+12&&cx.max.y<9&&cx.max.x-cx.min.x>300)alvos.add(o.material)});
  api0(alvos,fura)}
function api0(alvos,fura){for(const m of alvos)if(m)fura(m)}

/* ---------- quando aparece ---------- */
const pode=()=>C.st.mode===0&&(!C.pview()||!!C.DATA.distritos[BAIRRO].descoberto)&&!C.V9.subOn;
function liga(on){if(on===ativa)return;ativa=on;modelo.novo.visible=on;modelo.troca(on);if(!on)foca(false);renderer.shadowMap.needsUpdate=true;C.redesenha()}
const larga=sun.shadow.camera.right,vies=sun.shadow.normalBias;
function foca(on){if(on===focado)return;focado=on;const c=sun.shadow.camera,k=on?SOL:larga;Object.assign(c,{left:-k,right:k,top:k,bottom:-k});c.updateProjectionMatrix();sun.shadow.normalBias=on?.3:vies;sun.target.position.set(on?ORG.x:0,0,on?ORG.z:0);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
function lotes(){Lotes.limite=leve?3:1.5;Lotes.longe=leve?60:26;Lotes.sombraMin=leve?.3:.12}
/* chamado pelo cidade.html a cada quadro, antes de desenhar */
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

/* ---------- subsolo ---------- */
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
  /* área em detalhe na mesa: todas as malhas em tamanho completo */
  malhas(){if(!ativa)return [];const l=[],lg=new Set(Lotes.todos.map(L=>L.lg).filter(Boolean));modelo.novo.traverse(o=>{if(o.isMesh&&!lg.has(o))l.push(o)});return l},Lotes};
