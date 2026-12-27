/* mesa-ambiente.js — ambientação da mesa (Fase 3, 04/12/2026, etapa 26)
   - clima com partículas (chuva, tempestade, neve, névoa, brasas, poeira), com nível de qualidade por aparelho
   - hora do dia (filtro de cor sobre a mesa)
   - sons de ambiente: até 4 faixas em laço ao mesmo tempo, cada uma com volume, entrando e saindo suave
   - presets prontos e presets do mestre
   O que vale fica em mesas.ambiente (só o mestre grava; os jogadores recebem pelo tempo real da mesa).
   - áudio espacial (Fase 4): fontes de som presas num ponto do mapa (cachoeira, fogueira, rádio…); cada um ouve
     mais alto quanto mais perto o seu token estiver (o mestre ouve pelo centro da tela). Ferramenta "Som no mapa".
   Usa só os ganchos do NUCLEO (mesa-nucleo.js). */
(function(){
'use strict';
if(typeof NUCLEO!='object'||typeof sb=='undefined')return;
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuidOk=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v||'');
const CLIMAS=[['','Nenhum'],['chuva','Chuva'],['tempestade','Tempestade'],['neve','Neve'],['nevoa','Névoa'],['brasas','Brasas e cinzas'],['poeira','Poeira']];
const HORAS=[['','Sem filtro',''],['amanhecer','Amanhecer','rgba(255,196,150,.35)'],['dia','Dia','rgba(255,250,235,.10)'],['entardecer','Entardecer','rgba(255,140,70,.38)'],['noite','Noite','rgba(40,60,130,.62)'],['madrugada','Madrugada','rgba(20,25,60,.75)'],['fogo','Luz de fogo','rgba(255,90,30,.35)']];
const PRESETS=[
  {n:'Céu limpo',clima:'',int:.5,hora:''},
  {n:'Chuva à noite',clima:'chuva',int:.6,hora:'noite'},
  {n:'Tempestade',clima:'tempestade',int:.9,hora:'noite'},
  {n:'Nevasca',clima:'neve',int:.9,hora:'madrugada'},
  {n:'Nevoeiro',clima:'nevoa',int:.7,hora:'amanhecer'},
  {n:'Incêndio',clima:'brasas',int:.8,hora:'fogo'},
  {n:'Poeira no deserto',clima:'poeira',int:.6,hora:'dia'}];
const QUAL=[['0','Desligado'],['1','Baixa'],['2','Média'],['3','Alta']];
const reduz=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
let qual=ls.get('mesa_clima_qual');if(qual==null)qual=(window.LEVE||reduz())?'0':'2';
let volAmb=+(ls.get('mesa_vol_ambiente')??.7);if(!(volAmb>=0&&volAmb<=1))volAmb=.7;

/* ---------- estado (vindo do banco) ---------- */
function limpa(a){a=a&&typeof a=='object'&&!Array.isArray(a)?a:{};
  const num=(v,d)=>typeof v=='number'&&isFinite(v)?Math.max(0,Math.min(1,v)):d;
  const ok=(v,L)=>L.some(x=>x[0]===v)?v:'';
  const sons=(Array.isArray(a.sons)?a.sons:[]).filter(x=>x&&uuidOk(x.id)).slice(0,4).map(x=>({id:x.id,vol:num(x.vol,.6)}));
  const pres=(Array.isArray(a.presets)?a.presets:[]).slice(0,20).map(p=>({n:String(p&&p.n||'').slice(0,40),clima:ok(p&&p.clima,CLIMAS),int:num(p&&p.int,.5),hora:ok(p&&p.hora,HORAS),
    sons:(Array.isArray(p&&p.sons)?p.sons:[]).filter(x=>x&&uuidOk(x.id)).slice(0,4).map(x=>({id:x.id,vol:num(x.vol,.6)}))})).filter(p=>p.n);
  const nn=(v,d)=>typeof v=='number'&&isFinite(v)?v:d;
  const fontes=(Array.isArray(a.fontes)?a.fontes:[]).filter(x=>x&&uuidOk(x.id)&&uuidOk(x.som)&&uuidOk(x.cena)).slice(0,12)
    .map(x=>({id:x.id,som:x.som,cena:x.cena,x:Math.max(-1e6,Math.min(1e6,nn(x.x,0))),y:Math.max(-1e6,Math.min(1e6,nn(x.y,0))),r:Math.max(1,Math.min(60,nn(x.r,8))),vol:num(x.vol,.8)}));
  return{clima:ok(a.clima,CLIMAS),int:num(a.int,.5),hora:ok(a.hora,HORAS),sons,presets:pres,fade:a.fade===false?false:true,fontes,...(window.YOUTUBE&&YOUTUBE.limpa(a.yt)?{yt:YOUTUBE.limpa(a.yt)}:{})}} // yt: música do YouTube (mesa-youtube.js)
let A=limpa(null);
function aplica(novo){const ant=A;A=limpa(novo);if(window.YOUTUBE)YOUTUBE.aplica(A.yt||null);if(A.clima!==ant.clima||A.int!==ant.int)reinicia();tinta();sons();fontes();painel();pilula()}

/* ---------- gravar (só o mestre da mesa) ---------- */
let gt=0;
function grava(){if(!DONO)return;clearTimeout(gt);gt=setTimeout(async()=>{
  const{error}=await sb.from('mesas').update({ambiente:A}).eq('id',MESA.id).select('id');
  if(error){if(/ambiente/.test(error.message||''))toast('A ambientação precisa do SQL da etapa 26 no Supabase.');else toast('Não salvei a ambientação: '+error.message)}
  else{MESA.ambiente=JSON.parse(JSON.stringify(A));NUCLEO.envia('ambiente',{v:Date.now()})}},250)}
function muda(f){f(A);A=limpa(A);reinicia();tinta();sons();fontes();painel();pilula();grava()}

/* ---------- tela: filtro de hora e partículas ---------- */
let tint=null,cvp=null,ctx=null,P=[],raf=0,ult=0,flash=0;
function camadas(){
  if(tint)return true;const base=typeof cv!='undefined'&&cv;if(!base||!base.parentNode)return false;
  tint=document.createElement('div');tint.id='mx-hora';tint.setAttribute('aria-hidden','true');
  tint.style.cssText='position:fixed;inset:0;pointer-events:none;mix-blend-mode:multiply;transition:background-color 1.2s';
  cvp=document.createElement('canvas');cvp.id='mx-clima';cvp.setAttribute('aria-hidden','true');
  cvp.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
  /* logo depois do quadro, sem z-index: por cima do mapa e por baixo dos painéis */base.after(tint,cvp);ctx=cvp.getContext('2d');return true}
function tinta(){if(!camadas())return;const h=HORAS.find(x=>x[0]===A.hora);tint.style.backgroundColor=h&&h[2]?h[2]:'transparent'}
function quantos(){const q=+qual;if(!q||!A.clima)return 0;
  const base={chuva:140,tempestade:220,neve:110,nevoa:10,brasas:70,poeira:90}[A.clima]||0;
  return Math.round(base*[0,.35,1,2][q]*(.3+A.int*1.2))}
function nova(w,h,ini){const c=A.clima,r=Math.random;
  if(c=='chuva'||c=='tempestade'){const v=c=='tempestade'?1.6:1;return{x:r()*w*1.2-w*.1,y:ini?r()*h:-20,l:10+r()*14,vy:(13+r()*7)*v,vx:-2.5*v,a:.25+r()*.3}}
  if(c=='neve')return{x:r()*w,y:ini?r()*h:-10,s:1+r()*2.6,vy:.6+r()*1.1,f:r()*6.3,a:.55+r()*.4};
  if(c=='nevoa')return{x:r()*w,y:r()*h,s:180+r()*260,vx:(r()-.5)*.35,vy:(r()-.5)*.12,a:.05+r()*.07};
  if(c=='brasas')return{x:r()*w,y:ini?r()*h:h+10,s:1+r()*2.2,vy:-(.6+r()*1.4),vx:(r()-.5)*.6,f:r()*6.3,a:.5+r()*.5,v:180+r()*120};
  if(c=='poeira')return{x:ini?r()*w:-5,y:r()*h,s:.8+r()*1.6,vx:.7+r()*1.3,vy:(r()-.5)*.3,f:r()*6.3,a:.25+r()*.35};
  return null}
function reinicia(){if(!camadas())return;cancelAnimationFrame(raf);raf=0;P=[];flash=0;
  const n=quantos();ajusta();if(!n){ctx.clearRect(0,0,cvp.width,cvp.height);return}
  for(let i=0;i<n;i++){const p=nova(innerWidth,innerHeight,true);if(p)P.push(p)}
  ult=0;raf=requestAnimationFrame(passo)}
function ajusta(){const k=Math.min(window.devicePixelRatio||1,+qual>=3?2:1),w=Math.round(innerWidth*k),h=Math.round(innerHeight*k);if(cvp.width!==w||cvp.height!==h){cvp.width=w;cvp.height=h}ctx.setTransform(k,0,0,k,0,0)}
function passo(t){raf=requestAnimationFrame(passo);
  if(document.hidden)return;const minDt=+qual<=1?66:+qual==2?33:16;if(ult&&t-ult<minDt)return;const dt=ult?Math.min(3,(t-ult)/16.7):1;ult=t;
  const w=innerWidth,h=innerHeight,c=A.clima;ctx.clearRect(0,0,w,h);
  if(c=='nevoa'){for(const p of P){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<-p.s)p.x=w+p.s;if(p.x>w+p.s)p.x=-p.s;if(p.y<-p.s)p.y=h+p.s;if(p.y>h+p.s)p.y=-p.s;
      const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s);g.addColorStop(0,`rgba(225,230,235,${p.a*(.6+A.int*.8)})`);g.addColorStop(1,'rgba(225,230,235,0)');ctx.fillStyle=g;ctx.fillRect(p.x-p.s,p.y-p.s,p.s*2,p.s*2)}return}
  if(c=='chuva'||c=='tempestade'){ctx.lineCap='round';ctx.lineWidth=c=='tempestade'?1.4:1.1;ctx.strokeStyle='rgba(185,205,255,.55)';ctx.beginPath();
    for(const p of P){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y>h+20){Object.assign(p,nova(w,h,false))}ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+p.vx*.9,p.y+p.l)}ctx.stroke();
    // relâmpago: raro, curto e fraco; nunca com "menos movimento"
    if(c=='tempestade'&&!reduz()&&!window.LEVE){if(flash>0){ctx.fillStyle=`rgba(220,230,255,${flash})`;ctx.fillRect(0,0,w,h);flash-=.03*dt}else if(Math.random()<.0018*dt)flash=.22}
    return}
  for(const p of P){
    if(c=='neve'){p.f+=.02*dt;p.y+=p.vy*dt;p.x+=Math.sin(p.f)*.6*dt;if(p.y>h+10)Object.assign(p,nova(w,h,false));ctx.fillStyle=`rgba(255,255,255,${p.a})`}
    else if(c=='brasas'){p.f+=.08*dt;p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(p.f)*.4)*dt;if(p.y<-10)Object.assign(p,nova(w,h,false));const fl=.6+.4*Math.sin(p.f*2.3);ctx.fillStyle=`rgba(255,${p.v|0},60,${p.a*fl})`}
    else if(c=='poeira'){p.f+=.015*dt;p.x+=p.vx*dt;p.y+=(p.vy+Math.sin(p.f)*.2)*dt;if(p.x>w+5)Object.assign(p,nova(w,h,false));ctx.fillStyle=`rgba(225,200,150,${p.a})`}
    ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,6.283);ctx.fill()}}
addEventListener('resize',()=>{if(cvp){ajusta();if(A.clima&&+qual)reinicia()}});

/* ---------- sons de ambiente: laço com entrada e saída suaves ---------- */
const TOC=new Map; // id -> {a:Audio, alvo}
const urls=new Map;
async function urlDe(id){const c=urls.get(id);if(c&&c.exp>Date.now())return c.url;
  const{data,error}=await sb.from('arquivos').select('id,path').eq('id',id).maybeSingle();if(error||!data)throw new Error('sem acesso');
  const s=await sb.storage.from('mesa-arquivos').createSignedUrl(data.path,3600);if(s.error||!s.data)throw new Error('sem link');
  const u=s.data.signedUrl||s.data.signedURL;urls.set(id,{url:u,exp:Date.now()+50*60*1000});return u}
function rampa(a,alvo,ms,fim){clearInterval(a._r);const de=a.volume,t0=performance.now();
  if(!ms||reduz()){a.volume=Math.max(0,Math.min(1,alvo));fim&&fim();return}
  a._r=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/ms);a.volume=Math.max(0,Math.min(1,de+(alvo-de)*k));if(k>=1){clearInterval(a._r);fim&&fim()}},40)}
const mudoGeral=()=>ls.get('mesa_mudo')==='1';
let bloqueado=false;
async function sons(){
  if(typeof VIEW!='undefined'&&VIEW)return;
  const quer=new Map(A.sons.map(s=>[s.id,s.vol]));
  for(const[id,o]of TOC)if(!quer.has(id)){TOC.delete(id);rampa(o.a,0,A.fade?1500:0,()=>{try{o.a.pause()}catch(e){}})}
  for(const[id,v]of quer){const alvo=mudoGeral()?0:v*volAmb;let o=TOC.get(id);
    if(o){rampa(o.a,alvo,A.fade?600:0);continue}
    o={a:new Audio()};o.a.loop=true;o.a.preload='auto';o.a.volume=0;TOC.set(id,o);
    try{o.a.src=await urlDe(id);if(TOC.get(id)!==o)continue;await o.a.play();bloqueado=false;rampa(o.a,alvo,A.fade?2000:0)}
    catch(e){if(e&&e.name=='NotAllowedError')bloqueado=true;else console.warn('ambiente',e&&e.message)}}
  pilula()}
// o navegador só deixa tocar depois de um toque: tenta de novo no primeiro toque
addEventListener('pointerdown',()=>{if(bloqueado){bloqueado=false;for(const[,o]of TOC)if(o.a.paused)o.a.play().catch(()=>{bloqueado=true});setTimeout(sons,50)}},true);

/* ---------- painel do mestre (dentro do painel de música) ---------- */
function audios(){return[...(typeof LIB!='undefined'?LIB.values():[])].filter(i=>i.k=='aud').sort((a,b)=>String(a.n).localeCompare(String(b.n),'pt'))}
let aberto=ls.get('mesa_amb_aberto')==='1';
function painel(){
  if(!DONO)return;const mp=document.getElementById('mp');if(!mp)return;
  let el=document.getElementById('mx-amb');
  if(!el){el=document.createElement('details');el.id='mx-amb';el.className='mx-amb';mp.append(el);
    el.addEventListener('toggle',()=>{aberto=el.open;ls.set('mesa_amb_aberto',aberto?'1':'0')});
    el.addEventListener('click',clique);el.addEventListener('change',troca);el.addEventListener('input',desliza)}
  const AU_=audios(),nomeA=id=>(AU_.find(x=>x.id===id)||{}).n||'Som';
  el.open=aberto;
  el.innerHTML=`<summary>Ambientação</summary>
<div class="amb-sec"><b>Prontos</b><div class="amb-pres">${PRESETS.map((p,i)=>`<button data-amb-pre="${i}">${esc(p.n)}</button>`).join('')}</div>
${A.presets.length?`<b>Seus</b><div class="amb-pres">${A.presets.map((p,i)=>`<span class="amb-meu"><button data-amb-meu="${i}">${esc(p.n)}</button><button data-amb-del="${i}" title="Apagar ${esc(p.n)}" aria-label="Apagar ${esc(p.n)}">x</button></span>`).join('')}</div>`:''}
<button data-amb-salvar>Salvar como preset</button></div>
<div class="amb-sec"><label>Clima <select data-amb="clima">${CLIMAS.map(([k,n])=>`<option value="${k}" ${A.clima===k?'selected':''}>${n}</option>`).join('')}</select></label>
<label>Intensidade <input type="range" min="0" max="1" step="0.05" value="${A.int}" data-amb="int"></label>
<label>Hora do dia <select data-amb="hora">${HORAS.map(([k,n])=>`<option value="${k}" ${A.hora===k?'selected':''}>${n}</option>`).join('')}</select></label></div>
<div class="amb-sec"><b>Sons de ambiente</b> <small class="m">tocam juntos, em laço</small>
${A.sons.map((s,i)=>`<div class="amb-som"><span>${esc(nomeA(s.id))}</span><input type="range" min="0" max="1" step="0.05" value="${s.vol}" data-amb-vol="${i}" aria-label="Volume de ${esc(nomeA(s.id))}"><button data-amb-tira="${i}">Tirar</button></div>`).join('')}
${A.sons.length<4?(AU_.length?`<label>Adicionar <select data-amb="som"><option value="">Escolha um áudio…</option>${AU_.filter(x=>!A.sons.some(s=>s.id===x.id)).map(x=>`<option value="${esc(x.id)}">${esc(x.n)}</option>`).join('')}</select></label>`:'<small class="m">Envie áudios na aba de música para usar como ambiente.</small>'):'<small class="m">Máximo de 4 sons ao mesmo tempo.</small>'}
<label class="mrow"><input type="checkbox" data-amb="fade" ${A.fade?'checked':''}> Transição suave (músicas e sons)</label></div>
<div class="amb-sec"><label>Qualidade dos efeitos neste aparelho <select data-amb="qual">${QUAL.map(([k,n])=>`<option value="${k}" ${qual===k?'selected':''}>${n}</option>`).join('')}</select></label></div>`}
function clique(e){const b=e.target.closest('button');if(!b)return;e.stopPropagation();const d=b.dataset;
  if(d.ambPre!=null){const p=PRESETS[+d.ambPre];if(p)muda(a=>{a.clima=p.clima;a.int=p.int;a.hora=p.hora})}
  else if(d.ambMeu!=null){const p=A.presets[+d.ambMeu];if(p)muda(a=>{a.clima=p.clima;a.int=p.int;a.hora=p.hora;a.sons=p.sons.map(x=>({...x}))})}
  else if(d.ambDel!=null){muda(a=>a.presets.splice(+d.ambDel,1))}
  else if(d.ambTira!=null){muda(a=>a.sons.splice(+d.ambTira,1))}
  else if('ambSalvar' in d){const n=(prompt('Nome do preset:','')||'').trim().slice(0,40);if(!n)return;
    muda(a=>{a.presets=a.presets.filter(p=>p.n!==n);a.presets.push({n,clima:a.clima,int:a.int,hora:a.hora,sons:a.sons.map(x=>({...x}))});if(a.presets.length>20)a.presets.shift()});toast('Preset salvo: '+esc(n))}}
function troca(e){const t=e.target,k=t.dataset.amb;if(!k)return;e.stopPropagation();
  if(k=='qual'){qual=t.value;ls.set('mesa_clima_qual',qual);reinicia();return}
  if(k=='som'){if(uuidOk(t.value))muda(a=>{if(a.sons.length<4&&!a.sons.some(s=>s.id===t.value))a.sons.push({id:t.value,vol:.6})});return}
  if(k=='clima'||k=='hora')muda(a=>{a[k]=t.value});
  else if(k=='fade')muda(a=>{a.fade=t.checked});
  else if(k=='int')muda(a=>{a.int=+t.value})}
function desliza(e){const t=e.target;if(t.dataset.ambVol!=null){e.stopPropagation();const i=+t.dataset.ambVol;if(A.sons[i]){A.sons[i].vol=+t.value;sons();grava()}}
  else if(t.dataset.amb=='int'){e.stopPropagation();A.int=+t.value;reinicia();grava()}}

/* ---------- pílula do jogador: o que está valendo + volume e qualidade ---------- */
let pil=null;
function pilula(){
  if(DONO||(typeof VIEW!='undefined'&&VIEW))return;
  const tem=!!(A.clima||A.hora||A.sons.length||A.fontes.some(x=>x.cena===S.cur));
  if(!pil){pil=document.createElement('div');pil.id='mx-ambp';pil.className='hid';document.body.append(pil);
    pil.addEventListener('input',e=>{if(e.target.dataset.v!=null){volAmb=+e.target.value;ls.set('mesa_vol_ambiente',volAmb);sons()}});
    pil.addEventListener('change',e=>{if(e.target.dataset.q!=null){qual=e.target.value;ls.set('mesa_clima_qual',qual);reinicia()}})}
  pil.classList.toggle('hid',!tem);if(!tem)return;
  const c=(CLIMAS.find(x=>x[0]===A.clima)||[])[1],h=(HORAS.find(x=>x[0]===A.hora)||[])[1];
  pil.innerHTML=`<span class="nm">${esc([A.clima?c:'',A.hora?h:'',A.sons.length||A.fontes.some(x=>x.cena===S.cur)?'sons de ambiente':''].filter(Boolean).join(' · '))}</span>`
    +(A.sons.length||A.fontes.length?`<input type="range" min="0" max="1" step="0.05" value="${volAmb}" data-v aria-label="Volume do ambiente">`:'')
    +(A.clima?`<select data-q aria-label="Qualidade dos efeitos">${QUAL.map(([k,n])=>`<option value="${k}" ${qual===k?'selected':''}>Efeitos: ${n}</option>`).join('')}</select>`:'')
    +(bloqueado?'<small>toque na tela para ouvir</small>':'')}

/* ---------- áudio espacial: fontes de som no mapa ---------- */
const FT=new Map; // id -> {a:Audio, som}
function ouvinte(){
  const g=S.gs||50,meu=typeof ME!='undefined'&&ME?ME.id:null;
  if(!(typeof GER!='undefined'&&GER)&&meu){ // o token do jogador: o da ficha dele, senão um que ele pôs
    const t=S.tok.find(t=>t.pj&&typeof PERS!='undefined'&&PERS.get&&(PERS.get(t.pj)||{}).user_id===meu)||S.tok.find(t=>t.cb===meu&&!t.hid);
    if(t){const z=(t.z||1)*g;return{x:t.x+z/2,y:t.y+z/2}}}
  const v=S.v,w=(typeof cv!='undefined'&&cv.clientWidth)||innerWidth,h=(typeof cv!='undefined'&&cv.clientHeight)||innerHeight;
  return{x:(w/2-v.x)/v.z,y:(h/2-v.y)/v.z}}
function volFonte(f,o){const g=S.gs||50,d=Math.hypot(f.x-o.x,f.y-o.y)/g,k=Math.max(0,1-d/f.r);return mudoGeral()?0:f.vol*volAmb*Math.pow(k,1.5)}
async function fontes(){
  if(typeof VIEW!='undefined'&&VIEW)return;
  const aqui=A.fontes.filter(f=>f.cena===S.cur),ids=new Set(aqui.map(f=>f.id));
  for(const[id,o]of FT)if(!ids.has(id)||o.som!==(aqui.find(f=>f.id===id)||{}).som){FT.delete(id);rampa(o.a,0,800,()=>{try{o.a.pause()}catch(e){}})}
  for(const f of aqui){if(FT.has(f.id))continue;const o={a:new Audio(),som:f.som};o.a.loop=true;o.a.volume=0;FT.set(f.id,o);
    try{o.a.src=await urlDe(f.som);if(FT.get(f.id)!==o)continue;await o.a.play()}catch(e){if(e&&e.name=='NotAllowedError')bloqueado=true}}
  espacial()}
let espT=0;
function espacial(){clearTimeout(espT);if(!FT.size)return;const o=ouvinte();
  for(const f of A.fontes){const t=FT.get(f.id);if(t)rampa(t.a,volFonte(f,o),300)}
  espT=setTimeout(espacial,350)}
let fsel=null;
NUCLEO.ferramenta('som3d',{soMestre:1,
  opts(){const AU_=audios(),f=fsel&&A.fontes.find(x=>x.id===fsel);
    return`<h5>Som no mapa</h5><p class="m">Toque no mapa para pôr uma fonte de som. Quem está perto ouve mais alto (o jogador ouve pelo token dele).</p>
${f?`<label>Som <select data-f3="som">${AU_.map(x=>`<option value="${esc(x.id)}" ${x.id===f.som?'selected':''}>${esc(x.n)}</option>`).join('')}</select></label>
<label>Alcance (quadrados) <input type="number" min="1" max="60" step="1" value="${f.r}" data-f3="r"></label>
<label>Volume <input type="range" min="0" max="1" step="0.05" value="${f.vol}" data-f3="vol"></label>
<div class="q"><button data-f3a="tira">Tirar esta fonte</button></div>`:AU_.length?'':'<p class="m">Envie um áudio na aba de música primeiro.</p>'}
<p class="m">${A.fontes.filter(x=>x.cena===S.cur).length} fonte(s) nesta cena (máximo 12 na mesa).</p>`},
  down(p){const g=S.gs||50,perto=A.fontes.find(f=>f.cena===S.cur&&Math.hypot(f.x-p.x,f.y-p.y)<g*.6);
    if(perto){fsel=perto.id;drag={k:'som3d',id:perto.id};refazOpt();return}
    const AU_=audios();if(!AU_.length){toast('Envie um áudio na aba de música primeiro.');return}if(A.fontes.length>=12){toast('Máximo de 12 fontes de som na mesa.');return}
    const id=crypto.randomUUID?crypto.randomUUID():null;if(!id)return;
    muda(a=>{a.fontes.push({id,som:AU_[0].id,cena:S.cur,x:p.x,y:p.y,r:8,vol:.8})});fsel=id;drag={k:'som3d',id};refazOpt()},
  move(p){const f=drag&&A.fontes.find(x=>x.id===drag.id);if(f){f.x=p.x;f.y=p.y;draw()}},
  up(d){if(d&&d.id){A=limpa(A);grava();espacial()}}});
NUCLEO.botao('som3d',{titulo:'Som no mapa',soMestre:1,svg:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'});
const refazOpt=()=>{try{if(typeof window.opts=='function')window.opts()}catch(e){}};
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.f3||!t.closest('#opt'))return;e.stopPropagation();const f=A.fontes.find(x=>x.id===fsel);if(!f)return;
  const k=t.dataset.f3;muda(a=>{const g=a.fontes.find(x=>x.id===fsel);if(g)g[k]=k=='som'?t.value:+t.value});refazOpt()},true);
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.f3=='vol'&&t.closest('#opt')){const f=A.fontes.find(x=>x.id===fsel);if(f){f.vol=+t.value;espacial();grava()}}},true);
document.addEventListener('click',e=>{const b=e.target.closest('#opt [data-f3a]');if(!b)return;e.stopPropagation();if(b.dataset.f3a=='tira'){muda(a=>{a.fontes=a.fontes.filter(x=>x.id!==fsel)});fsel=null;refazOpt()}},true);
NUCLEO.camada('marcas',(x,v)=>{if(typeof GER=='undefined'||!GER||(typeof VIEW!='undefined'&&VIEW))return;const g=S.gs||50;
  for(const f of A.fontes){if(f.cena!==S.cur)continue;x.beginPath();x.arc(f.x,f.y,f.r*g,0,6.283);x.fillStyle=f.id===fsel?'rgba(255,210,63,.08)':'rgba(120,200,255,.06)';x.fill();x.setLineDash([8/v.z,6/v.z]);x.lineWidth=1.5/v.z;x.strokeStyle=f.id===fsel?'#ffd23f':'#78c8ff';x.stroke();x.setLineDash([]);
    x.beginPath();x.arc(f.x,f.y,9/v.z,0,6.283);x.fillStyle=f.id===fsel?'#ffd23f':'#78c8ff';x.fill()}});
// trocar de cena muda o que se ouve
let cenaVista=null;setInterval(()=>{if(typeof S=='undefined')return;if(S.cur!==cenaVista){cenaVista=S.cur;fontes();pilula()}},700);

/* ---------- estilo ---------- */
const st=document.createElement('style');st.textContent=`
.mx-amb{margin-top:10px;border-top:1px solid #ffffff22;padding-top:8px}.mx-amb summary{cursor:pointer;font-weight:600}
.mx-amb .amb-sec{display:flex;flex-direction:column;gap:6px;margin:8px 0}.mx-amb label{display:flex;flex-direction:column;gap:2px;font-size:13px}
.mx-amb .mrow{flex-direction:row;align-items:center;gap:6px}.amb-pres{display:flex;flex-wrap:wrap;gap:6px}.amb-pres button{padding:6px 10px;font-size:13px}
.amb-meu{display:inline-flex;gap:2px}.amb-som{display:grid;grid-template-columns:1fr 90px auto;gap:6px;align-items:center;font-size:13px}.amb-som span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#mx-ambp{position:fixed;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;background:#1d2133ee;color:#fff;border-radius:18px;padding:6px 12px;display:flex;gap:8px;align-items:center;font-size:13px;max-width:94vw;box-shadow:0 6px 18px #0008}
#mx-ambp.hid{display:none}#mx-ambp .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}#mx-ambp input{width:80px}#mx-ambp select{font-size:12px;max-width:130px}`;
document.head.append(st);

/* ---------- ligações com o tabletop ---------- */
function doBanco(){aplica(MESA&&MESA.ambiente)}
NUCLEO.aoMudarMesa(n=>{if(DONO)return;if(n&&'ambiente' in n)aplica(n.ambiente)});
NUCLEO.recebe('ambiente',async()=>{ // só um aviso: o que vale é o banco
  if(DONO||!MESA)return;const r=await sb.from('mesas').select('ambiente').eq('id',MESA.id).maybeSingle();if(r&&r.data)aplica(r.data.ambiente)});
let jaConectou=false;
NUCLEO.aoConectar(async()=>{if(!jaConectou){jaConectou=true;doBanco();return}
  // voltou de uma queda: o que está na memória pode estar velho
  if(DONO||!MESA)return;const r=await sb.from('mesas').select('ambiente').eq('id',MESA.id).maybeSingle();if(r&&r.data)aplica(r.data.ambiente)});
// o painel de música é refeito pelo tabletop: recoloca o bloco quando ele some
setInterval(()=>{if(DONO&&document.getElementById('mp')&&!document.getElementById('mx-amb'))painel()},1500);
window.AMBIENTE={poeYt:y=>{if(y)A.yt=y;else delete A.yt;A=limpa(A);grava()},silencia:s=>{for(const o of TOC.values())o.a.muted=!!s;for(const o of FT.values())o.a.muted=!!s},fontesTocando:()=>[...FT.keys()],volFonte:id=>{const o=FT.get(id);return o?o.a.volume:null},ouvinte,estado:()=>JSON.parse(JSON.stringify(A)),particulas:()=>P.length,qualidade:()=>qual,tocando:()=>[...TOC.keys()],aplica,
  volume:id=>{const o=TOC.get(id);return o?o.a.volume:null},PRESETS,HORAS,CLIMAS};
if(typeof MESA!='undefined'&&MESA)doBanco();
})();
