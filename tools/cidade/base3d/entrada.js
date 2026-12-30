/* ============================================================
   A Base no mapa da cidade. A cidade já nasce com a Base simples (v9); esta versão detalhada
   só é baixada quando a câmera chega perto, e a simples volta quando se afasta, no modo de
   facções/perigo e para o jogador que ainda não explorou o bairro.
   C = AREA_CTX do cidade.html. Medidas locais: centro da área em (0,0,0) = (-952, 14, 202.5).
   ============================================================ */
const ORG=new THREE.Vector3(-952,14,202.5),BAIRRO=5,W2=200,D2=118,PERTO=C.compact?620:900,LONGE=PERTO*1.25,SOL=520;
const {scene,camera,controls,renderer,sun}=C,$=s=>document.querySelector(s),leve=C.compact;
let modelo=null,estado=0,ativa=false,falhou=0,dentro=null,focado=false,abrindo=false,simples=false;

async function carrega(){
  estado=1;C.toast('Carregando a Base em detalhe');
  try{
    const [r,p]=await Promise.all([fetch(PASTA+'base.json'+VER),fetch(PASTA+'andares.json'+VER)]);if(!r.ok||!p.ok)throw new Error('sem arquivo');
    const D=await r.json(),PL=await p.json();await new Promise(k=>setTimeout(k,30));modelo=monta(D,PL);estado=2;C.redesenha();
  }catch(e){console.error(e);estado=0;falhou=performance.now()}
}

function monta(D,PL){
  const attr=(g,o)=>{for(const [k,n] of [['position',3],['normal',3],['uv',2],['color',3]])if(o[k]&&o[k].length)g.setAttribute(k,new THREE.Float32BufferAttribute(o[k],n));if(o.ix)g.setIndex(o.ix);return g};
  const mats=D.mats.map(m=>new THREE.MeshStandardMaterial({color:m.color,roughness:m.rough,metalness:m.metal,vertexColors:m.vc,flatShading:m.flat,side:m.side}));
  const novo=new THREE.Group();novo.name='v11-base';novo.position.copy(ORG);novo.updateMatrixWorld(true);
  const m4=new THREE.Matrix4();
  /* peças da Base simples: servem de molde para os módulos (altura do muro, o que sai e o que fica) */
  for(const o of D.inst){const n=o.m.length/12,im=new THREE.InstancedMesh(attr(new THREE.BufferGeometry(),D.geos[o.g]),mats[o.mat],n);
    for(let i=0;i<n;i++){const a=o.m,q=i*12;m4.set(a[q],a[q+3],a[q+6],a[q+9],a[q+1],a[q+4],a[q+7],a[q+10],a[q+2],a[q+5],a[q+8],a[q+11],0,0,0,1);im.setMatrixAt(i,m4)}
    if(o.c.length)im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(o.c),3);o.im=im}
  const [nx,nz]=D.hgt.n,hAt=(x,z)=>{const i=Math.min(nx-1,Math.max(0,Math.floor((x+W2)/(2*W2)*nx))),j=Math.min(nz-1,Math.max(0,Math.floor((z+D2)/(2*D2)*nz))),fx=(x+W2)/(2*W2)*nx-i,fz=(z+D2)/(2*D2)*nz-j,h=(a,b)=>D.hgt.h[b*(nx+1)+a];
    return (h(i,j)*(1-fx)+h(i+1,j)*fx)*(1-fz)+(h(i,j+1)*(1-fx)+h(i+1,j+1)*fx)*fz};

  /* muro fechado ao lado dos portões: [lado, início, fim] */
  const caixas=[],cx=(x,y,z,w,h,p,a,c,t=0)=>caixas.push([x,y,z,w,h,p,a,c,t]);
  const CONC=0xc2beb4,CONC2=0xb4b1a8,ACO=0x7d8084,ESC=0x3f4246,CHAPA=[0x8c5a42,0x6c8790,0x8d8a7c,0x9a7f4c];
  const VAOS=[['s',-16.7,-6.7],['s',6.7,7.7],['n',99.05,104.3],['n',115.7,116.7],['l',-41.2,-37.7],['o',7.55,13.3],['o',22.7,23.7]],FRESTAS=[['s',-121.5],['s',63.25],['n',25.5]];
  const lado=(l,t,f=0)=>l==='s'?[t,72+f,0]:l==='n'?[t,-72-f,0]:l==='l'?[146+f,t,Math.PI/2]:[-146-f,t,Math.PI/2];
  VAOS.forEach(([l,a,b],vi)=>{const n=Math.max(1,Math.round((b-a)/2.6)),s=(b-a)/n;
    for(let k=0;k<n;k++){const t=a+(k+.5)*s,[x,z,g]=lado(l,t),y=Math.min(...[0,.5,1].map(q=>{const p=lado(l,a+(k+q)*s);return hAt(p[0],p[1])}))-.4;
      cx(x,y,z,s+.04,3.7,.4,g,k%2?CONC2:CONC);cx(x,y+3.7,z,s+.06,.14,.56,g,ESC);
      if(n>1&&k%2===0){const [px,pz]=lado(l,t,.25);cx(px,y+.9,pz,s*.86,1.9,.07,g,CHAPA[(vi+k)%4],k%4?.03:-.03)}
      if(n>1){const [ex,ez]=lado(l,t,-.75);cx(ex,y+.3,ez,.16,2.7,.16,g,ACO)}}
    if(n>1){for(let k=0;k<=n;k++){const [x,z,g]=lado(l,a+k*s);cx(x,hAt(x,z)-.4,z,.22,4,.6,g,ACO)}
      for(const q of [.35,.6]){const [x,z,g]=lado(l,(a+b)/2);cx(x,hAt(x,z)+3.3+q,z,b-a,.05,.05,g,ESC)}}});
  FRESTAS.forEach(([l,t])=>{const [x,z,g]=lado(l,t);cx(x,hAt(x,z)-.3,z,.9,3.2,.5,g,ACO)});
  {const q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),c=new THREE.Color();
    Lotes.cria([D.inst[0].im.geometry,mats[1]],caixas.map(([x,y,z,w,h,p,a,col,t])=>{e.set(0,a,t);c.set(col);return [new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q.setFromEuler(e),new THREE.Vector3(w,h,p)),c.r,c.g,c.b]}),novo)}

  const gc=document.createElement('canvas');gc.width=gc.height=64;{const x=gc.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}
  const glowT=new THREE.CanvasTexture(gc),LUZ=[];
  const muro=montarMuro({D,hAt,novo,mat:mats[1],vaos:VAOS,glowT});
  const predios=montarPredios({D,hAt,novo,kit:muro.kit,glowT,LUZ,andares:PL,uvAntigas:D.spr.filter(s=>s[4]===0x8b5cff).map(s=>new THREE.Vector3(s[0],s[1]-.2,s[2]))});
  /* o que continua da Base simples, só dentro do muro (o resto do quarteirão é da cidade) */
  const some=new Map(),sai=new Set(),ch=(x,y,z)=>`${Math.round(x*20)},${Math.round(y*20)},${Math.round(z*20)}`,MURO=(x,z)=>Math.abs(x)<150&&Math.abs(z)<77;
  for(const [im,i,a] of predios.velho){if(!some.has(im))some.set(im,new Set());some.get(im).add(i);sai.add(ch(a[12],a[13],a[14]))}
  for(const o of D.inst){if(Object.keys(o.ex).length)continue;const a=o.im,s=some.get(a)||new Set(),l=[];
    for(let i=0;i<a.count;i++){if(s.has(i))continue;const m=new THREE.Matrix4();a.getMatrixAt(i,m);if(!MURO(m.elements[12],m.elements[14]))continue;const c=a.instanceColor?a.instanceColor.array:[1,1,1],q=a.instanceColor?i*3:0;l.push([m,c[q],c[q+1],c[q+2]])}
    if(l.length)Lotes.cria([a.geometry,a.material],l,novo,{sombra:o.cast,ordem:o.ro})}
  for(const [p,s,c] of muro.luzes)LUZ.push({p,t:c===0x8b5cff?'uv':'q',r:8,i:.8,h:1.8});
  for(const s of D.spr)if(s[4]===0xff2a2a)LUZ.push({p:new THREE.Vector3(s[0],s[1],s[2]),t:'r',r:5,i:.6,h:5});
  const luzes=montarLuzes({THREE,scene:novo,novo,lista:LUZ,predios:D.B,W2,D2,origem:ORG});
  const brilho=predios.noite.children[0].material;
  brilho.onBeforeCompile=s=>{Object.assign(s.uniforms,{uCx:luzes.U.uCx,uCy:luzes.U.uCy,uOrig:luzes.U.uOrig});s.vertexShader='uniform vec3 uOrig;varying vec3 vLW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvLW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz-uOrig;');s.fragmentShader='varying vec3 vLW;\n'+luzes.CORTE_V+s.fragmentShader.replace('#include <clipping_planes_fragment>',luzes.CORTE_F+'#include <clipping_planes_fragment>')};
  muro.noite.visible=false;
  Lotes.limite=leve?3:1.5;Lotes.longe=leve?60:26;Lotes.sombraMin=leve?.3:.08;luzes.hm.uniforms.teto.value=leve?240:420;

  /* esconde a Base simples da cidade: guarda a matriz de cada peça para devolver depois */
  const trocas=[],zero=new Float32Array(16);zero[15]=1;
  for(const im of C.instMeshes.concat(C.facadeMeshes.filter(m=>!C.instMeshes.includes(m)))){if(!im.isInstancedMesh)continue;const A=im.instanceMatrix.array,mp=new Map(),fach=C.facadeMeshes.includes(im);
    for(let i=0;i<A.length;i+=16){const x=A[i+12]-ORG.x,y=A[i+13]-ORG.y,z=A[i+14]-ORG.z;if(!MURO(x,z)&&!(Math.abs(x)<W2&&Math.abs(z)<D2&&sai.has(ch(x,y,z))))continue;if(fach&&!sai.has(ch(x,y,z)))continue;mp.set(i/16,A.slice(i,i+16))}
    if(mp.size)trocas.push([im,mp])}
  const spr=C.night.children.filter(o=>o.isSprite&&MURO(o.position.x-ORG.x,o.position.z-ORG.z)&&o.scale.x<60),pts=[];
  for(const o of C.night.children)if(o.isPoints){const p=o.geometry.attributes.position,l=[];for(let i=0;i<p.count;i++)if(MURO(p.getX(i)-ORG.x,p.getZ(i)-ORG.z))l.push([i,p.getY(i)]);if(l.length)pts.push([p,l])}
  const troca=on=>{for(const [im,mp] of trocas){const A=im.instanceMatrix.array;for(const [i,a] of mp)A.set(on?zero:a,i*16);im.instanceMatrix.needsUpdate=true;im.userData.escondidas=on?mp:null}
    for(const s of spr)s.visible=!on;for(const [p,l] of pts){for(const [i,y] of l)p.setY(i,on?-9999:y);p.needsUpdate=true}};
  novo.visible=false;scene.add(novo);novo.updateMatrixWorld(true);
  const nomes=PL.length;return {novo,predios,luzes,muro,brilho,troca,LUZ,nomes,INT:predios.interior,pecas:[...trocas].reduce((n,t)=>n+t[1].size,0)}}

/* ---------- quando aparece ---------- */
const pode=()=>C.st.mode===0&&!simples&&(!C.pview()||!!C.DATA.distritos[BAIRRO].descoberto)&&!C.V9.subOn;
function liga(on){if(on===ativa)return;ativa=on;modelo.novo.visible=on;modelo.troca(on);if(!on)foca(false);renderer.shadowMap.needsUpdate=true;C.redesenha()}
/* sombra: de perto, o mapa de sombras inteiro cobre só os arredores da Base */
const larga=sun.shadow.camera.right,vies=sun.shadow.normalBias;
function foca(on){if(on===focado)return;focado=on;const c=sun.shadow.camera,k=on?SOL:larga;Object.assign(c,{left:-k,right:k,top:k,bottom:-k});c.updateProjectionMatrix();sun.shadow.normalBias=on?.25:vies;sun.target.position.set(on?ORG.x:0,0,on?ORG.z:0);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}
let luzAnt=-1,foraAnt=0;
/* chamado pelo cidade.html a cada quadro, antes de desenhar */
function quadro(now,dn,dnl){
  const d=camera.position.distanceTo(ORG),quer=pode()&&d<(ativa?LONGE:PERTO);
  if(estado===0&&quer&&(!falhou||now-falhou>20000)){carrega();return}
  if(estado!==2)return;
  liga(quer||!!dentro);if(!ativa)return;
  foca(d<620||!!dentro);if(focado){sun.position.x+=ORG.x;sun.position.z+=ORG.z}
  const {novo,predios,luzes,INT}=modelo;if(Math.abs(dnl-luzAnt)>.004){luzAnt=dnl;luzes.intensidade(dnl*.8);predios.pat.acende(dnl);predios.noite.visible=dnl>.02;INT.luz(dn>.5?1:dnl>.3?2:0)}
  const h=renderer.domElement.height,t=now/1000,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
  predios.anima(t,dn>.5,h*1.539);luzes.anima(t,h*1.275,calmo);
  camera.updateMatrixWorld();if(renderer.shadowMap.needsUpdate)Lotes.sombra();else Lotes.ajusta(camera,innerHeight,novo);
}

/* ---------- por dentro: só o mestre ---------- */
let antes=null;
const css=document.createElement('style');css.textContent=`#bd-bar{position:fixed;left:0;right:0;bottom:0;z-index:60;display:none;flex-direction:column;gap:6px;padding:8px 10px calc(10px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(8,10,12,.86) 34%)}
body.bd-dentro #bd-bar{display:flex}#bd-tit{font-weight:600;font-size:14px;text-shadow:0 1px 3px #000}.bd-l{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.bd-l::-webkit-scrollbar{display:none}.bd-l .btn{flex:none;min-height:40px;white-space:nowrap}
#bd-bar select,#bd-sel{min-height:40px;max-width:100%}body.bd-dentro #btnLimpo{display:none!important}#bd-nomes{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:5;display:none}body.bd-dentro #bd-nomes{display:block}
#bd-nomes span{position:absolute;left:0;top:0;white-space:nowrap;font-size:12px;font-weight:600;padding:2px 7px;border-radius:6px;background:rgba(12,15,18,.82);color:#eef1f3}`;document.head.append(css);
const bar=document.createElement('div');bar.id='bd-bar';bar.innerHTML='<div id="bd-tit" role="status"></div><div class="bd-l" id="bd-com"></div><div class="bd-l"><button class="btn acc" id="bd-sai">Voltar para fora</button><select id="bd-outro" aria-label="Trocar de andar"></select></div>';
const nom=document.createElement('div');nom.id='bd-nomes';document.body.append(nom,bar);
const espera=async()=>{for(let i=0;i<600;i++){if(estado===2)return;if(estado===0)await carrega();else await new Promise(k=>setTimeout(k,100));if(estado===0)throw new Error('falhou')}};
const opcoes=l=>['Prédio 1','Prédio 2','Prédio 3'].map((t,b)=>`<optgroup label="${t}">`+l.filter(a=>a.b===b).map(a=>`<option value="${C.esc(a.id)}">${t} · ${C.esc(a.titulo)}</option>`).join('')+'</optgroup>').join('');
function olha(p,t,dur=900){const V=THREE.Vector3;C.voaPara(new V(...t).add(ORG),new V(...p).sub(new V(...t)),dur)}
function comodo(id){const c=dentro.salas.find(q=>q.id===id),{x,y,z}=dentro.O;
  if(!c){if(camera.aspect<.85)olha([x+66,y+54,z+.1],[x+3,y,z]);else{const k=Math.max(1,1.9/camera.aspect);olha([x,y+52*k,z+46*k],[x,y,z+2])}}
  else{const k=Math.max(1,.95/camera.aspect)*Math.max(1,c.w/7,c.d/7)*1.25;olha([c.p.x+.01,c.p.y+11.5*k,c.p.z+5.5*k],[c.p.x,c.p.y,c.p.z])}
  for(const b of $('#bd-com').children)b.classList.toggle('acc',b.dataset.c===(id||''))}
async function entra(id){if(abrindo)return;abrindo=true;
  try{C.toast('Baixando o andar');await espera();const {INT,luzes,predios,brilho}=modelo,a=INT.lista.find(q=>q.id===id);if(!a||a===dentro)return;
    await INT.carrega(a);simples=false;if(dentro){dentro.grupo.visible=false;INT.solta(dentro)}
    else{antes={limpo:C.limpoOn,min:controls.minDistance,max:controls.maxDistance,t:controls.target.clone(),p:camera.position.clone()};if(!C.limpoOn)C.limpo(true);controls.minDistance=5;controls.maxDistance=170;document.body.classList.add('bd-dentro');luzes.cortar(true);brilho.defines={ANDAR:1};brilho.needsUpdate=true;predios.vivo.visible=false}
    dentro=a;fura(a);api.y=ORG.y+a.O.y;a.grupo.visible=true;luzes.U.uCx.value.set(a.O.x,a.O.z,50,12);luzes.U.uCy.value.set(a.O.y-.3,a.O.y+INT.CORTE);luzes.hm.uniforms.corte.value=a.O.y-.3;luzAnt=-1;
    $('#bd-tit').textContent=['Prédio 1','Prédio 2','Prédio 3'][a.b]+' · '+a.titulo;$('#bd-outro').innerHTML=opcoes(INT.lista);$('#bd-outro').value=a.id;
    const s=a.salas.filter(c=>!/^(esc|corr|var|ponte|elev)/.test(c.id));$('#bd-com').innerHTML='<button class="btn acc" data-c="">Andar inteiro</button>'+s.map(c=>`<button class="btn" data-c="${C.esc(c.id)}">${C.esc(c.nome)}</button>`).join('');
    nom.innerHTML=s.map(c=>`<span>${C.esc(c.nome)}</span>`).join('');nomesEl=s.map((c,i)=>({e:nom.children[i],p:new THREE.Vector3(c.p.x,c.p.y+2.2,c.p.z).add(ORG),w:0}));nomesEl.forEach(n=>n.w=n.e.offsetWidth);comodo('');renderer.shadowMap.needsUpdate=true}
  catch(e){console.error(e);C.toast('Não deu para baixar o andar. Tente de novo.')}
  finally{abrindo=false;if(dentro)$('#bd-outro').value=dentro.id}}
function sai(){if(!dentro)return;const {INT,luzes,predios,brilho}=modelo;dentro.grupo.visible=false;INT.solta(dentro);dentro=null;buraco.value.set(0,0,0,0);api.y=0;luzes.cortar(false);brilho.defines={};brilho.needsUpdate=true;predios.vivo.visible=true;luzes.hm.uniforms.corte.value=1e6;luzAnt=-1;
  document.body.classList.remove('bd-dentro');nomesEl=[];nom.innerHTML='';controls.minDistance=antes.min;controls.maxDistance=antes.max;if(!antes.limpo)C.limpo(false);C.voaPara(antes.t.setY(0),antes.p.sub(antes.t),900);renderer.shadowMap.needsUpdate=true;C.redesenha()}
/* o chão da cidade passa por cima do piso do térreo em alguns pontos: some debaixo do prédio aberto */
const buraco={value:new THREE.Vector4(0,0,0,0)};let furado=false;
function fura(a){buraco.value.set(ORG.x+a.O.x,ORG.z+a.O.z,32.8,7.3);if(furado)return;furado=true;const m=C.chao,ant=m.__obc,k=m.customProgramCacheKey;
  m.onBeforeCompile=function(s,r){if(ant)ant.call(this,s,r);s.uniforms.uBura=buraco;s.vertexShader='varying vec2 vBura;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvBura=(modelMatrix*vec4(transformed,1.)).xz;');
    s.fragmentShader='uniform vec4 uBura;varying vec2 vBura;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','{vec2 q=abs(vBura-uBura.xy);if(q.x<uBura.z&&q.y<uBura.w)discard;}\n#include <clipping_planes_fragment>')};
  m.customProgramCacheKey=function(){return k.call(this)+'|bura'};m.needsUpdate=true}
let nomesEl=[];const pv=new THREE.Vector3();
function nomes(){if(!dentro)return;const w=innerWidth,h=innerHeight,us=[];for(const n of nomesEl){pv.copy(n.p).project(camera);const x=(pv.x+1)/2*w-n.w/2,y=(1-pv.y)/2*h-11,ok=pv.z<1&&x>-n.w&&x<w&&y>0&&y<h-120&&!us.some(u=>x<u[0]+u[2]+4&&x+n.w+4>u[0]&&Math.abs(y-u[1])<24);n.e.style.visibility=ok?'':'hidden';if(ok){us.push([x,y,n.w]);n.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}}}
$('#bd-sai').onclick=sai;$('#bd-outro').onchange=e=>entra(e.target.value);$('#bd-com').onclick=e=>{const b=e.target.closest('button');if(b&&dentro)comodo(b.dataset.c)};
/* seletor no painel do mapa: a lista de andares é curta e vem só para o mestre */
const sel=$('#bd-sel');if(sel&&C.OR.ger){fetch(PASTA+'andares.json'+VER).then(r=>r.json()).then(l=>{sel.innerHTML='<option value="">Escolha um andar</option>'+opcoes(l)}).catch(()=>{});sel.onchange=()=>{const v=sel.value;sel.value='';if(!v||!C.masterNow())return;$('#side').classList.remove('open');entra(v)}}
const api={y:0,noMuro:(x,z)=>Math.abs(x-ORG.x)<150&&Math.abs(z-ORG.z)<77,quadro,nomes,entra,sai,comodo,get dentro(){return dentro},get estado(){return estado},get ativa(){return ativa},get modelo(){return modelo},carrega,
  /* área em detalhe na mesa: todas as malhas em tamanho completo, sem a versão simplificada nem os andares */
  malhas(){if(!ativa)return [];const l=[],fora=new Set([modelo.predios.noite,modelo.muro.noite,modelo.luzes.noite,...modelo.INT.lista.map(a=>a.grupo)]);const anda=o=>{if(fora.has(o))return;if(o.isMesh&&!(o.isInstancedMesh&&!o.userData.lote&&Lotes.todos.some(L=>L.lg===o)))l.push(o);for(const f of o.children)anda(f)};anda(modelo.novo);return l},Lotes};
return api;
