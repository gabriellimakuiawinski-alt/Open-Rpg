/* mesa-cinema.js — direção cinematográfica (Fase 3, 04/12/2026, etapa 27)
   O mestre monta sequências de passos e toca só para si (prévia) ou para todos:
     texto (narração com faixas pretas), imagem (tela cheia, zoom lento opcional), câmera (vai até uma visão do mapa),
     tremor, escurecer/clarear, som (efeito sonoro), esperar e mostrar cena aos jogadores.
   Guardadas em mesa_cinematicas (só o mestre lê). Tocando agora: mesas.cinema (só o mestre grava; todos leem
   pelo tempo real da mesa; quem entra no meio pula o que já passou).
   Quem assiste pode Pular a qualquer hora e ligar "Reduzir movimento e brilho" (sem tremor, sem zoom,
   câmera instantânea, escurecer mais lento). Com "menos movimento" no aparelho isso já vem ligado.
   Tudo que aparece na tela é texto (textContent); imagem só por id da biblioteca. */
(function(){
'use strict';
if(typeof NUCLEO!='object'||typeof sb=='undefined')return;
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuidOk=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v||'');
const TIPOS=[['texto','Narração'],['imagem','Imagem'],['camera','Câmera'],['tremor','Tremor'],['escuro','Escurecer / clarear'],['som','Som'],['esperar','Esperar'],['cena','Mostrar cena']];
const NOME=Object.fromEntries(TIPOS);
const reduzSO=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const suave=()=>ls.get('mesa_cine_suave')==='1'||reduzSO();
const n=(v,a,b,d)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):d};
const txt=(v,m)=>String(v??'').slice(0,m);

/* ---------- limpar passos (vale para o que vem do banco e do editor) ---------- */
function limpaPasso(p){if(!p||typeof p!='object')return null;const t=p.t;if(!NOME[t])return null;
  const o={t,dur:n(p.dur,0,30,t=='som'||t=='cena'?0:3)};
  if(t=='texto'){o.titulo=txt(p.titulo,120);o.texto=txt(p.texto,1000);o.faixas=p.faixas!==false}
  else if(t=='imagem'){if(!uuidOk(p.img))return null;o.img=p.img;o.legenda=txt(p.legenda,200);o.zoom=p.zoom!==false}
  else if(t=='camera'){o.x=n(p.x,-1e6,1e6,0);o.y=n(p.y,-1e6,1e6,0);o.z=n(p.z,.05,8,1)}
  else if(t=='tremor'){o.forca=n(p.forca,1,3,2)}
  else if(t=='escuro'){o.ate=p.ate=='claro'?'claro':'preto'}
  else if(t=='som'){if(!uuidOk(p.fx))return null;o.fx=p.fx}
  else if(t=='cena'){if(!uuidOk(p.cena))return null;o.cena=p.cena}
  return o}
const limpa=L=>(Array.isArray(L)?L:[]).map(limpaPasso).filter(Boolean).slice(0,40);
const total=L=>L.reduce((s,p)=>s+(p.dur||0),0);

/* ---------- palco (tela por cima de tudo) ---------- */
let palco=null,rodando=null;
function montaPalco(){
  if(palco)return palco;palco=document.createElement('div');palco.id='mx-cine';palco.setAttribute('role','dialog');palco.setAttribute('aria-label','Cena cinematográfica');palco.className='hid';
  palco.innerHTML='<div class="cn-img"><img alt=""></div><div class="cn-faixa cn-cima"></div><div class="cn-faixa cn-baixo"></div><div class="cn-txt"><b></b><p></p></div><div class="cn-leg"></div><div class="cn-escuro"></div>'
    +'<div class="cn-bt"><label><input type="checkbox" class="cn-suave"> Reduzir movimento e brilho</label><button class="cn-pular">Pular</button><button class="cn-parar">Parar para todos</button></div>';
  document.body.append(palco);
  const cs=palco.querySelector('.cn-suave');cs.checked=suave();cs.onchange=()=>{ls.set('mesa_cine_suave',cs.checked?'1':'0');palco.classList.toggle('suave',suave())};
  palco.querySelector('.cn-pular').onclick=()=>para(false);
  palco.querySelector('.cn-parar').onclick=()=>pararTodos();
  return palco}
const dorme=(ms,r)=>new Promise(ok=>{const t=setTimeout(ok,ms);r.timers.push(t);r.acordar.push(ok)});
function limpaTela(){const P=palco;P.classList.remove('faixas','tem-img','tem-txt','zoom');P.querySelector('.cn-txt b').textContent='';P.querySelector('.cn-txt p').textContent='';P.querySelector('.cn-leg').textContent=''}
let tremT=0;
function treme(forca,ms){if(suave()||!palco)return;const el=document.body,f=[0,3,6,10][forca|0]||6,t0=performance.now();cancelAnimationFrame(tremT);
  const q=()=>{const k=(performance.now()-t0)/ms;if(k>=1||!rodando){el.style.transform='';return}const a=f*(1-k);el.style.transform=`translate(${(Math.random()*2-1)*a}px,${(Math.random()*2-1)*a}px)`;tremT=requestAnimationFrame(q)};q()}
async function urlImg(id){const i=typeof LIB!='undefined'&&LIB.get(id);if(i&&(i.url||i.th))return i.url||i.th;
  const{data,error}=await sb.from('arquivos').select('path').eq('id',id).maybeSingle();if(error||!data)throw new Error('sem acesso à imagem');
  const s=await sb.storage.from('mesa-arquivos').createSignedUrl(data.path,3600);if(s.error||!s.data)throw new Error('sem link');return s.data.signedUrl||s.data.signedURL}
/* toca uma lista de passos; de = segundos já passados (quem entra no meio) */
async function toca(L,{de=0,todos=false,id=null}={}){
  para(false);L=limpa(L);if(!L.length)return;
  const P=montaPalco(),r={timers:[],acordar:[],vivo:true,id,todos};rodando=r;
  P.classList.remove('hid');P.classList.toggle('suave',suave());P.querySelector('.cn-parar').style.display=(todos&&DONO)?'':'none';const ed=document.getElementById('mx-cined');if(ed)ed.style.display='none';limpaTela();
  let t=0;
  for(const p of L){if(!r.vivo)return;const fim=t+(p.dur||0);
    if(fim<=de&&p.t!=='escuro'&&p.t!=='cena'){t=fim;continue} // já passou
    const ms=Math.max(0,(fim-Math.max(t,de))*1000);t=fim;
    try{await passo(p,ms,r)}catch(e){console.warn('cinema',e&&e.message)}}
  if(r.vivo){await dorme(400,r);if(rodando===r)para(false)}}
async function passo(p,ms,r){const P=palco;
  if(p.t=='texto'){P.classList.remove('tem-img');P.classList.toggle('faixas',p.faixas);P.querySelector('.cn-txt b').textContent=p.titulo;P.querySelector('.cn-txt p').textContent=p.texto;P.classList.add('tem-txt');await dorme(ms,r);P.classList.remove('tem-txt')}
  else if(p.t=='imagem'){const im=P.querySelector('.cn-img img');try{im.src=await urlImg(p.img)}catch(e){im.removeAttribute('src')}
    P.querySelector('.cn-leg').textContent=p.legenda;P.classList.remove('zoom');void im.offsetWidth;P.style.setProperty('--cn-dur',Math.max(1,ms/1000)+'s');
    P.classList.add('tem-img');if(p.zoom&&!suave())P.classList.add('zoom');await dorme(ms,r)}
  else if(p.t=='camera'){P.classList.remove('tem-img','tem-txt');P.querySelector('.cn-leg').textContent='';
    if(window.CAMERA)CAMERA.ir(p.x,p.y,p.z,suave()?0:Math.min(ms,4000));await dorme(ms,r)}
  else if(p.t=='tremor'){treme(p.forca,ms||600);await dorme(ms,r)}
  else if(p.t=='escuro'){const e=P.querySelector('.cn-escuro'),lento=suave()?Math.max(ms,1500):ms;e.style.transition=`opacity ${lento}ms`;e.style.opacity=p.ate=='preto'?(suave()?.85:1):0;await dorme(ms,r)}
  else if(p.t=='som'){/* cada um toca no próprio aparelho (não usa fx(), que mandaria de novo pelo canal) */
    try{const a=new Audio(await urlImg(p.fx));a.volume=ls.get('mesa_mudo')==='1'?0:+(ls.get('mesa_vol_musica')??.8);a.play().catch(()=>{})}catch(e){}
    await dorme(ms,r)}
  else if(p.t=='cena'){if(DONO&&r.todos&&typeof ativarCena=='function')await ativarCena(p.cena);await dorme(ms,r)}
  else await dorme(ms,r)}
function para(avisa){const r=rodando;rodando=null;if(r){r.vivo=false;r.timers.forEach(clearTimeout);r.acordar.forEach(f=>f())}
  cancelAnimationFrame(tremT);document.body.style.transform='';
  const ed=document.getElementById('mx-cined');if(ed)ed.style.display='';
  if(palco){palco.classList.add('hid');limpaTela();const e=palco.querySelector('.cn-escuro');e.style.transition='';e.style.opacity=0}}

/* ---------- para todos ---------- */
let ultimoId=null;
async function tocaTodos(seq){
  if(!DONO)return;const passos=limpa(seq.passos);if(!passos.length)return toast('A sequência está vazia.');
  const c={id:(crypto.randomUUID?crypto.randomUUID():String(Date.now())),nome:txt(seq.nome,80),passos,em:Date.now()};
  const{error}=await sb.from('mesas').update({cinema:c}).eq('id',MESA.id).select('id');
  if(error)return toast(/cinema/.test(error.message||'')?'A direção cinematográfica precisa do SQL da etapa 27.':'Não consegui tocar para todos: '+esc(error.message));
  MESA.cinema=c;ultimoId=c.id;NUCLEO.envia('cinema',{v:c.id});toca(passos,{todos:true,id:c.id})}
async function pararTodos(){para(false);if(!DONO)return;await sb.from('mesas').update({cinema:{}}).eq('id',MESA.id);MESA.cinema={};NUCLEO.envia('cinema',{v:0})}
function doBanco(c){
  if(DONO||(typeof VIEW!='undefined'&&VIEW&&false))return;
  c=c&&typeof c=='object'?c:{};
  if(!c.id){if(rodando&&rodando.todos)para(false);ultimoId=null;return}
  if(c.id===ultimoId)return;ultimoId=c.id;
  const L=limpa(c.passos),pass=Math.max(0,(Date.now()-(+c.em||Date.now()))/1000);
  if(pass>total(L)+2)return; // já acabou
  toca(L,{de:pass>1.5?pass:0,todos:true,id:c.id})}
NUCLEO.aoMudarMesa(m=>{if(m&&'cinema' in m)doBanco(m.cinema)});
NUCLEO.recebe('cinema',async()=>{if(DONO||!MESA)return;const r=await sb.from('mesas').select('cinema').eq('id',MESA.id).maybeSingle();if(r&&r.data)doBanco(r.data.cinema)});
NUCLEO.aoConectar(()=>{if(MESA)doBanco(MESA.cinema)});

/* ---------- editor do mestre ---------- */
let SEQ=[],atual=null,ok=null;
async function carrega(){const r=await sb.from('mesa_cinematicas').select('*').eq('mesa_id',MESA.id).order('criado_em');
  if(r.error){ok=false;SEQ=[];return}ok=true;SEQ=(r.data||[]).map(s=>({...s,passos:limpa(s.passos)}))}
const imgs=()=>[...LIB.values()].filter(i=>['map','chr','prop','mnt'].includes(i.k)).sort((a,b)=>String(a.n).localeCompare(String(b.n),'pt'));
const efeitos=()=>[...LIB.values()].filter(i=>i.k=='aud'&&i.fx).sort((a,b)=>String(a.n).localeCompare(String(b.n),'pt'));
function campos(p,i){const o=(L,v,k)=>L.map(x=>`<option value="${esc(x.id)}" ${x.id===v?'selected':''}>${esc(x.n)}</option>`).join('');
  const d=`<label>Duração (s)<input type="number" min="0" max="30" step="0.5" value="${p.dur}" data-cf="dur" data-i="${i}"></label>`;
  if(p.t=='texto')return`<label>Título<input maxlength="120" value="${esc(p.titulo)}" data-cf="titulo" data-i="${i}"></label><label>Texto<textarea maxlength="1000" data-cf="texto" data-i="${i}">${esc(p.texto)}</textarea></label><label class="cn-ln"><input type="checkbox" ${p.faixas?'checked':''} data-cf="faixas" data-i="${i}"> Faixas pretas de cinema</label>${d}`;
  if(p.t=='imagem')return`<label>Imagem<select data-cf="img" data-i="${i}"><option value="">Escolha…</option>${o(imgs(),p.img)}</select></label><label>Legenda<input maxlength="200" value="${esc(p.legenda)}" data-cf="legenda" data-i="${i}"></label><label class="cn-ln"><input type="checkbox" ${p.zoom?'checked':''} data-cf="zoom" data-i="${i}"> Zoom lento</label>${d}`;
  if(p.t=='camera')return`<p class="m">Vai até x ${Math.round(p.x)}, y ${Math.round(p.y)}, zoom ${(+p.z).toFixed(2)}</p><button data-cn="visao" data-i="${i}">Usar a visão atual do mapa</button>${d}`;
  if(p.t=='tremor')return`<label>Força<select data-cf="forca" data-i="${i}">${[[1,'Fraco'],[2,'Médio'],[3,'Forte']].map(([v,t])=>`<option value="${v}" ${p.forca==v?'selected':''}>${t}</option>`).join('')}</select></label>${d}`;
  if(p.t=='escuro')return`<label>Para<select data-cf="ate" data-i="${i}"><option value="preto" ${p.ate=='preto'?'selected':''}>Escurecer</option><option value="claro" ${p.ate=='claro'?'selected':''}>Clarear</option></select></label>${d}`;
  if(p.t=='som')return efeitos().length?`<label>Efeito sonoro<select data-cf="fx" data-i="${i}"><option value="">Escolha…</option>${o(efeitos(),p.fx)}</select></label>${d}`:'<p class="m">Marque um áudio como efeito na aba Efeitos da música.</p>';
  if(p.t=='cena')return`<label>Cena<select data-cf="cena" data-i="${i}"><option value="">Escolha…</option>${(S.scenes||[]).map(s=>`<option value="${esc(s.id)}" ${s.id===p.cena?'selected':''}>${esc(s.n||'Cena')}</option>`).join('')}</select></label><p class="m">Os jogadores passam a ver esta cena (só ao tocar para todos).</p>${d}`;
  return d}
let desenhando=false;
function editor(){if(desenhando)return;desenhando=true;try{editor0()}finally{desenhando=false}}
function editor0(){
  let o=document.getElementById('mx-cined');
  if(!o){o=document.createElement('div');o.id='mx-cined';o.setAttribute('role','dialog');o.setAttribute('aria-label','Direção cinematográfica');document.body.append(o);
    o.addEventListener('click',cliqueEd);o.addEventListener('change',trocaEd);o.addEventListener('input',e=>{if(e.target.matches('input:not([type=checkbox]),textarea'))trocaEd(e,true)})}
  const s=atual&&SEQ.find(x=>x.id===atual.id)?atual:null;
  o.innerHTML=`<div class="cn-box"><div class="cn-top"><b>Direção cinematográfica</b><span class="sp"></span><button data-cn="fechar">Fechar</button></div>
${ok===false?'<p class="m">Falta rodar o SQL da etapa 27 no Supabase.</p>':''}
<div class="cn-lista">${SEQ.map(x=>`<button data-cn="abrir" data-id="${esc(x.id)}" class="${s&&s.id===x.id?'on':''}">${esc(x.nome)} <small>${x.passos.length} passos · ${Math.round(total(x.passos))} s</small></button>`).join('')}<button data-cn="nova">Nova sequência</button></div>
${s?`<div class="cn-ed"><label>Nome<input maxlength="80" value="${esc(s.nome)}" data-cn-nome></label>
<ol class="cn-passos">${s.passos.map((p,i)=>`<li><div class="cn-ph"><b>${i+1}. ${esc(NOME[p.t])}</b><span class="sp"></span><button data-cn="sobe" data-i="${i}" ${i?'':'disabled'} aria-label="Subir">Subir</button><button data-cn="desce" data-i="${i}" ${i<s.passos.length-1?'':'disabled'} aria-label="Descer">Descer</button><button data-cn="tira" data-i="${i}">Tirar</button></div>${campos(p,i)}</li>`).join('')}</ol>
${s.passos.length<40?`<label>Adicionar passo <select data-cn-add><option value="">Escolha…</option>${TIPOS.map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></label>`:''}
<p class="m">Duração total: ${Math.round(total(s.passos))} s</p>
<div class="cn-acoes"><button data-cn="previa">Prévia (só você)</button><button data-cn="todos" class="on">Mostrar a todos</button><button data-cn="apagar" class="perigo">Apagar sequência</button></div></div>`:'<p class="m">Escolha ou crie uma sequência.</p>'}
${MESA.cinema&&MESA.cinema.id?'<p class="m">Tocando para todos agora. <button data-cn="parar">Parar para todos</button></p>':''}</div>`}
let gt=0;
function salva(){clearTimeout(gt);gt=setTimeout(async()=>{if(!atual)return;const{error}=await sb.from('mesa_cinematicas').update({nome:atual.nome,passos:limpa(atual.passos)}).eq('id',atual.id).select('id');if(error)toast('Não salvei a sequência: '+esc(error.message))},400)}
async function cliqueEd(e){const b=e.target.closest('button');if(!b)return;const a=b.dataset.cn,i=+b.dataset.i;
  if(a=='fechar'){document.getElementById('mx-cined').remove();return}
  if(a=='nova'){const r=await sb.from('mesa_cinematicas').insert({mesa_id:MESA.id,nome:'Sequência '+(SEQ.length+1),passos:[]}).select('*');
    if(r.error)return toast(/mesa_cinematicas/.test(r.error.message||'')?'Falta rodar o SQL da etapa 27.':'Erro: '+esc(r.error.message));SEQ.push({...r.data[0],passos:[]});atual=SEQ[SEQ.length-1];return editor()}
  if(a=='abrir'){atual=SEQ.find(x=>x.id===b.dataset.id)||null;return editor()}
  if(a=='parar'){await pararTodos();return editor()}
  if(!atual)return;
  if(a=='sobe'&&i>0){[atual.passos[i-1],atual.passos[i]]=[atual.passos[i],atual.passos[i-1]]}
  else if(a=='desce'&&i<atual.passos.length-1){[atual.passos[i+1],atual.passos[i]]=[atual.passos[i],atual.passos[i+1]]}
  else if(a=='tira')atual.passos.splice(i,1);
  else if(a=='visao'){const v=S.v,w=cv.clientWidth,h=cv.clientHeight;Object.assign(atual.passos[i],{x:(w/2-v.x)/v.z,y:(h/2-v.y)/v.z,z:v.z})}
  else if(a=='previa'){toca(atual.passos,{todos:false});return}
  else if(a=='todos'){await tocaTodos(atual);return}
  else if(a=='apagar'){if(!await pergunta({titulo:'Direção cinematográfica',texto:'Apagar a sequência "'+atual.nome+'"?',sim:'Apagar'}))return;await sb.from('mesa_cinematicas').delete().eq('id',atual.id);SEQ=SEQ.filter(x=>x.id!==atual.id);atual=null;return editor()}
  else return;
  salva();editor()}
function trocaEd(e,digitando){const t=e.target;if(!atual||desenhando)return;
  if('cnNome' in t.dataset){atual.nome=txt(t.value,80);salva();return}
  if('cnAdd' in t.dataset){if(!t.value)return;const novo={t:t.value,dur:t.value=='som'||t.value=='cena'?0:3};
    if(novo.t=='camera'){const v=S.v,w=cv.clientWidth,h=cv.clientHeight;Object.assign(novo,{x:(w/2-v.x)/v.z,y:(h/2-v.y)/v.z,z:v.z})}
    if(novo.t=='texto')Object.assign(novo,{titulo:'',texto:'',faixas:true});if(novo.t=='imagem')Object.assign(novo,{img:'',legenda:'',zoom:true});if(novo.t=='tremor')novo.forca=2;if(novo.t=='escuro')novo.ate='preto';
    atual.passos.push(novo);salva();editor();return}
  const k=t.dataset.cf,i=+t.dataset.i,p=atual.passos[i];if(!k||!p)return;
  p[k]=t.type=='checkbox'?t.checked:(k=='dur'||k=='forca')?+t.value:t.value;salva();if(!digitando&&(k=='img'||k=='fx'||k=='cena'||k=='dur'))editor()}
async function abreEditor(){await carrega();editor()}

/* ---------- menu e estilo ---------- */
const t0=setInterval(()=>{
  if(typeof MESA==='undefined'||!MESA||typeof DONO==='undefined')return;
  clearInterval(t0);if(!DONO||(typeof VIEW!=='undefined'&&VIEW))return;
  const mm=document.getElementById('mm');if(!mm||mm.querySelector('[data-mx-cine]'))return;
  const b=document.createElement('button');b.setAttribute('data-mx-cine','1');b.textContent='Direção cinematográfica';
  b.onclick=()=>{mm.classList.add('hid');abreEditor()};
  const alvo=mm.querySelector('[data-a=m_vw]');alvo?alvo.before(b):mm.append(b)},300);
const st=document.createElement('style');st.textContent=`
#mx-cine{position:fixed;inset:0;z-index:90;pointer-events:auto;color:#fff;font-family:var(--maq,serif)}#mx-cine.hid{display:none}
#mx-cine .cn-img{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .8s;overflow:hidden;display:flex;align-items:center;justify-content:center}
#mx-cine.tem-img .cn-img{opacity:1}#mx-cine .cn-img img{max-width:100%;max-height:100%;object-fit:contain;transform:scale(1);transition:transform 0s}
#mx-cine.zoom .cn-img img{transform:scale(1.12);transition:transform var(--cn-dur,6s) linear}
#mx-cine .cn-faixa{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s}#mx-cine .cn-cima{top:0}#mx-cine .cn-baixo{bottom:0}
#mx-cine.faixas .cn-faixa{height:12vh}
#mx-cine .cn-txt{position:absolute;left:8%;right:8%;bottom:16vh;text-align:center;opacity:0;transition:opacity .8s;text-shadow:0 2px 8px #000,0 0 2px #000}
#mx-cine.tem-txt .cn-txt{opacity:1}#mx-cine .cn-txt b{display:block;font:400 clamp(22px,4vw,40px)/1.15 var(--maq,serif);letter-spacing:.06em;margin-bottom:8px}
#mx-cine .cn-txt p{margin:0;font:400 clamp(15px,2.2vw,21px)/1.45 var(--corpo,sans-serif);white-space:pre-wrap}
#mx-cine .cn-leg{position:absolute;left:0;right:0;bottom:4vh;text-align:center;font:400 16px var(--corpo,sans-serif);text-shadow:0 1px 4px #000}
#mx-cine.tem-txt:not(.tem-img)::before{content:'';position:absolute;inset:0;background:linear-gradient(transparent 35%,#000b 75%,#000d);pointer-events:none}
#mx-cine .cn-escuro{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}
#mx-cine .cn-bt{position:absolute;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:flex;gap:8px;align-items:center;z-index:2;font-size:13px}
#mx-cine .cn-bt label{display:flex;gap:6px;align-items:center;background:#000a;padding:6px 10px;border-radius:14px}
#mx-cine .cn-bt button{background:#000c;color:#fff;border:1px solid #fff6;border-radius:14px;padding:8px 14px}
#mx-cine:not(.tem-img):not(.faixas):not(.tem-txt){pointer-events:none}#mx-cine:not(.tem-img):not(.faixas):not(.tem-txt) .cn-bt{pointer-events:auto}
#mx-cined{position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center;padding:12px}
#mx-cined .cn-box{background:#2a2e44;color:#fff;border-radius:18px;padding:16px;width:min(560px,100%);max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:10px}
#mx-cined .cn-top,#mx-cined .cn-ph{display:flex;gap:8px;align-items:center}#mx-cined .sp{flex:1}
#mx-cined .cn-lista{display:flex;flex-wrap:wrap;gap:6px}#mx-cined .cn-lista button.on{outline:2px solid #ffd23f}
#mx-cined .cn-passos{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px}
#mx-cined .cn-passos li{background:#343954;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px}
#mx-cined label{display:flex;flex-direction:column;gap:2px;font-size:13px}#mx-cined label.cn-ln{flex-direction:row;align-items:center;gap:6px}
#mx-cined textarea{min-height:70px}#mx-cined .cn-acoes{display:flex;flex-wrap:wrap;gap:8px}#mx-cined .m{color:#9aa0bd;font-size:13px;margin:0}
#mx-cined button.perigo{background:#b3412e;color:#fff}`;
document.head.append(st);
window.CINEMA={toca,para,tocaTodos,pararTodos,limpa,total,rodando:()=>!!rodando,abreEditor,_seq:()=>SEQ,_atual:()=>atual};
})();
