/* mesa-anotacoes.js — anotações do mestre em token, objeto ou local (31/12/2026, etapa 48). window.ANOT.
   Só o mestre da mesa (DONO): o banco não entrega nada a jogador nem a admin (tabela mesa_anotacoes, RLS eh_mestre).
   - Dois cliques com Mover: token ou local anotado abre a anotação. Token sem anotação abre as configurações, como antes.
   - Criar: botão "Criar anotação" no menu do token e no menu do mapa (vale para o ponto dos dois cliques) ou ferramenta Anotações (N):
     toque num token, toque num ponto (um quadrado) ou arraste uma área.
   - A de token acompanha o token, inclusive de andar; a de local fica na cena, em pixels do mapa (x,y,w,h).
   O Claude lê e grava as mesmas linhas pelo conector (listar_anotacoes, salvar_anotacoes); chega aqui pelo tempo real.
   Ganchos no miolo (p16_anotacoes.py): ANOT.duplo(p,e) no clique, ANOT.botao(mapa) nos menus e ANOT.rx no canal. Texto sempre com esc() ou value. */
(function(){
'use strict';
if(typeof NUCLEO!='object'||typeof S=='undefined'||(typeof VIEW!='undefined'&&VIEW))return;
const T='mesa_anotacoes',N=new Map,mestre=()=>typeof DONO!='undefined'&&DONO&&!!MESA;
let ab=null,edita=false,sujo=false,salvando=null,selL=null,ato=null,pt=null,mostra=true,pronto=false;
/* ab = anotação aberta ({...linha} ou nova, sem id) ; selL = id do local selecionado na ferramenta ; pt = ponto dos últimos dois cliques */
try{mostra=localStorage.mesa_anot!=='0'}catch(e){}
const num=r=>{for(const k of['x','y','w','h'])if(r[k]!=null)r[k]=+r[k];return r};
const doTok=id=>{for(const n of N.values())if(n.token_id===id)return n;return null};
const locais=()=>[...N.values()].filter(n=>n.cena_id===S.cur);
/* o menor por cima: um baú anotado dentro de uma sala anotada */
const noPonto=p=>locais().filter(n=>p.x>=n.x&&p.y>=n.y&&p.x<=n.x+n.w&&p.y<=n.y+n.h).sort((a,b)=>a.w*a.h-b.w*b.h)[0]||null;
const achaTok=id=>{for(const s of S.scenes){const t=s.tok.find(q=>q.id===id);if(t)return{t,s}}return null};
const titulo=n=>n.titulo||(n.texto||'').split('\n')[0].slice(0,60)||'Sem título';
const alvoTx=n=>{if(!n.token_id)return'Local em '+((scene(n.cena_id)||{}).n||'outra cena');const a=achaTok(n.token_id);return a?(a.t.n||'Token'):'Token excluído'};
const repinta=()=>{draw();if(tool=='anot')try{opts()}catch(e){}if(tmOpen)ui()};

async function carrega(){
  if(!mestre())return;
  const{data,error}=await sb.from(T).select('*').eq('mesa_id',MESA.id);
  if(error){console.error('[anotações]',error.message);return}
  N.clear();data.forEach(r=>N.set(r.id,num(r)));pronto=true;segue();repinta()}
/* a aberta acompanha o banco, sem pisar no que está sendo escrito */
function segue(){if(!ab||!ab.id)return;const n=N.get(ab.id);if(!n){if(!sujo)fecha(true);return}if(!edita){ab={...n};pinta()}}

/* ---------- janela ---------- */
const st=document.createElement('style');st.textContent=`
body:not(.an-m) [data-t="anot"]{display:none!important}
#anw{position:fixed;z-index:11;width:min(380px,calc(100vw - 24px));max-height:min(560px,calc(100dvh - 24px));display:flex;flex-direction:column;gap:10px;padding:14px;box-sizing:border-box;background:var(--p,#1f2826);color:#fff;border:1px solid #ffffff24;border-radius:8px;box-shadow:0 18px 40px #000a}
#anw[hidden]{display:none}
#anw header{display:flex;gap:10px;align-items:flex-start}#anw header div{flex:1;min-width:0}
#anw h4{margin:0;font-size:18px;line-height:1.25;overflow-wrap:anywhere}#anw small{color:var(--m,#b8b09b);font-size:13px}
#anw .tx{white-space:pre-wrap;overflow-wrap:anywhere;overflow:auto;line-height:1.5;font-size:15px;user-select:text;-webkit-user-select:text}
#anw input,#anw textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;color:#fff;background:#0005;border:1px solid #ffffff2e;border-radius:6px;padding:9px 10px}
#anw textarea{flex:1 1 200px;min-height:70px;resize:none;line-height:1.5}
#anw footer{display:flex;flex-wrap:wrap;gap:8px}#anw button{min-height:40px;width:auto;padding:8px 12px;background:#ffffff14}#anw button.pri{background:var(--a,#dcc66a);color:#15120a}
#opt .anl{display:grid;gap:4px;max-height:34dvh;overflow:auto}#opt .anl button{text-align:left;justify-content:flex-start;width:100%;display:block}#opt .anl small{display:block;opacity:.75}
@media(max-width:700px){#anw{left:12px!important;right:12px;top:auto!important;bottom:calc(12px + env(safe-area-inset-bottom));width:auto;max-height:72dvh}}`;
document.head.append(st);
const w=document.createElement('div');w.id='anw';w.hidden=true;w.setAttribute('role','dialog');w.setAttribute('aria-label','Anotação do mestre');document.body.append(w);
function pinta(){
  if(!ab){w.hidden=true;return}
  const t=ab.token_id&&achaTok(ab.token_id),b=(k,l,c)=>`<button type="button" data-anw="${k}" class="${c||''}">${l}</button>`;
  w.innerHTML=edita
    ?`<header><div><small>${esc(alvoTx(ab))} · só você vê</small></div></header><input id="an-ti" maxlength="200" placeholder="Título" aria-label="Título"><textarea id="an-tx" maxlength="10000" placeholder="O que tem aqui, segredos, testes, falas…" aria-label="Texto"></textarea><footer>${b('salva','Salvar','pri')}${b('cancela','Cancelar')}</footer>`
    :`<header><div><h4>${esc(titulo(ab))}</h4><small>${esc(alvoTx(ab))} · só você vê</small></div>${b('fecha','Fechar')}</header>${ab.texto?`<div class="tx">${esc(ab.texto)}</div>`:''}<footer>${b('edita','Editar')}${t&&t.s.id===S.cur?b('conf','Configurações do token'):''}${b('apaga','Apagar')}</footer>`;
  if(edita){w.querySelector('#an-ti').value=ab.titulo||'';w.querySelector('#an-tx').value=ab.texto||''}
  w.hidden=false;prende()}
/* mudou de tamanho (ler/editar, girar o celular): continua inteira na tela */
function prende(){if(w.hidden||!w.style.top)return;w.style.left=Math.max(12,Math.min(innerWidth-w.offsetWidth-12,parseFloat(w.style.left)))+'px';w.style.top=Math.max(12,Math.min(innerHeight-w.offsetHeight-12,parseFloat(w.style.top)))+'px'}
addEventListener('resize',prende);
function lugar(e){if(!e)return;/* ao lado do clique, sem sair da tela (no celular o CSS prende embaixo) */
  const L=w.offsetWidth,A=w.offsetHeight;let x=e.clientX+28;if(x+L>innerWidth-12)x=e.clientX-L-28;
  w.style.left=Math.max(12,Math.min(innerWidth-L-12,x))+'px';w.style.top=Math.max(12,Math.min(innerHeight-A-12,e.clientY-60))+'px'}
function abre(n,ed,e){
  if(!mestre())return;
  if(ab&&edita&&sujo){salva().then(ok=>{if(ok)abre(n,ed,e)});return}/* não perde o que estava escrito */
  ab={...n};edita=!!ed;sujo=false;tmOpen=false;place();pinta();lugar(e||{clientX:innerWidth/2-220,clientY:innerHeight/3});
  if(edita&&innerWidth>700)w.querySelector(ab.titulo?'#an-tx':'#an-ti').focus()}
function fecha(ja){if(!ja&&edita&&sujo){salva().then(ok=>{if(ok)fecha(true)});return}ab=null;edita=sujo=false;w.hidden=true}
function salva(){
  if(salvando)return salvando;
  return salvando=(async()=>{
    const c={titulo:w.querySelector('#an-ti').value.trim(),texto:w.querySelector('#an-tx').value.trimEnd()},a=ab;
    if(!c.titulo&&!c.texto){toast('Escreva um título ou um texto.');return false}
    try{
      let r;
      if(a.id)r=await sb.from(T).update(c).eq('id',a.id).select('*');
      else{
        await cloudFlush();/* o token ou a cena pode ter acabado de nascer */
        const{x,y,w:l,h,cena_id,token_id}=a;
        r=await sb.from(T).insert({id:uid(),mesa_id:MESA.id,...(token_id?{token_id}:{cena_id,x,y,w:l,h}),...c}).select('*')}
      if(r.error)throw r.error;
      if(!r.data||!r.data.length)throw new Error('a anotação não existe mais');
      const n=num(r.data[0]);N.set(n.id,n);if(ab===a){ab={...n};edita=sujo=false;pinta()}repinta();return true
    }catch(e){toast('Não salvei a anotação: '+(e.message||e));return false}
  })().finally(()=>{salvando=null})}
async function apaga(){
  const a=ab;if(!a||!a.id)return;
  if(!await pergunta({titulo:'Anotação',texto:`Apagar "${titulo(a)}"? Não dá para desfazer.`,sim:'Apagar'}))return;
  const{data,error}=await sb.from(T).delete().eq('id',a.id).select('id');
  if(error||!data||!data.length){toast('Não consegui apagar'+(error?': '+error.message:'.'));return}
  N.delete(a.id);if(ab&&ab.id===a.id)fecha(true);repinta()}
w.addEventListener('input',()=>{sujo=true});
w.addEventListener('click',e=>{
  const b=e.target.closest('[data-anw]');if(!b||!ab)return;const k=b.dataset.anw;
  if(k=='fecha')fecha();
  else if(k=='edita'){edita=true;pinta();if(innerWidth>700)w.querySelector('#an-tx').focus()}
  else if(k=='salva')salva();
  else if(k=='cancela'){if(ab.id&&N.has(ab.id)){ab={...N.get(ab.id)};edita=sujo=false;pinta()}else fecha(true)}
  else if(k=='apaga')apaga();
  else if(k=='conf'){const a=achaTok(ab.token_id);if(!a||a.s.id!==S.cur)return;fecha(true);if(tool!='sel')setTool('sel');sel=a.t;selM=null;tmTab='g';tmOpen=true;ui();draw()}});
addEventListener('keydown',e=>{
  if(!ab||document.querySelector('#pg-fundo'))return;
  if(e.key=='Escape'){e.preventDefault();e.stopImmediatePropagation();fecha()}
  else if(e.key=='Enter'&&(e.ctrlKey||e.metaKey)&&edita){e.preventDefault();e.stopImmediatePropagation();salva()}},true);

/* ---------- criar ---------- */
const quadro=p=>{const g=S.gs||50;return{x:Math.floor(p.x/g)*g,y:Math.floor(p.y/g)*g,w:g,h:g}};
const deTok=(t,e)=>{const n=doTok(t.id);abre(n||{token_id:t.id,titulo:'',texto:''},!n,e)};
const deLocal=(r,e)=>abre({cena_id:S.cur,...r,titulo:'',texto:''},true,e);

/* dois cliques com Mover; true = já tratei */
function duplo(p,e){
  if(!mestre())return false;pt=p;
  const t=NUCLEO.travada('tokens')||!NUCLEO.visivel('tokens')?null:TOQUE.token(p,e.pointerType),n=t?doTok(t.id):noPonto(p);
  if(!n)return false;
  sel=t;selM=null;drag=null;tmOpen=false;ui();abre(n,false,e);return true}
/* botão nos menus do token e do mapa */
function botao(mapa){if(!mestre())return'';const tem=mapa?pt&&noPonto(pt):sel&&doTok(sel.id);if(mapa&&!pt)return'';
  return`<button type="button" data-anb="${mapa?'m':'t'}">${tem?'Ver anotação':mapa?'Criar anotação neste ponto':'Criar anotação'}</button>`}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#tm [data-anb]');if(!b)return;e.stopPropagation();
  if(b.dataset.anb=='t'){if(sel)deTok(sel,e)}else if(pt){const n=noPonto(pt);n?abre(n,false,e):deLocal(quadro(pt),e)}},true);

/* ---------- ferramenta ---------- */
const canto=(n,p)=>Math.abs(p.x-n.x-n.w)<14/S.v.z&&Math.abs(p.y-n.y-n.h)<14/S.v.z;
let ult=null;addEventListener('pointerdown',e=>{ult=e},true);
async function gravaPos(n,antes){
  const{x,y,w:l,h}=n,r=await sb.from(T).update({x,y,w:l,h}).eq('id',n.id).select('id');
  if(r.error||!r.data||!r.data.length){Object.assign(n,antes);draw();toast('Não consegui mover a anotação'+(r.error?': '+r.error.message:'.'))}}
NUCLEO.ferramenta('anot',{soMestre:1,opts:painel,
  down(p){
    if(!mestre())return;sel=selM=null;ui();
    const s=N.get(selL);
    if(s&&s.cena_id===S.cur&&canto(s,p))ato={k:'rs',n:s,a:p,o:{...s}};
    else{const t=NUCLEO.visivel('tokens')?TOQUE.token(p,ult&&ult.pointerType):null,n=t?null:noPonto(p);
      ato=t?{k:'tok',t,a:p}:n?{k:'mv',n,a:p,o:{...n}}:{k:'novo',a:p,b:p}}
    ato.e=ult;drag={k:'anot'}},
  move(p){
    const a=ato;if(!a)return;if(!a.mv){if(Math.hypot(p.x-a.a.x,p.y-a.a.y)<8/S.v.z)return;a.mv=1}
    const q=S.gs/2,s=v=>Math.round(v/q)*q;
    if(a.k=='mv'){a.n.x=s(a.o.x+p.x-a.a.x);a.n.y=s(a.o.y+p.y-a.a.y)}
    else if(a.k=='rs'){a.n.w=Math.max(q,s(p.x-a.n.x));a.n.h=Math.max(q,s(p.y-a.n.y))}
    else if(a.k=='novo')a.b=p},
  up(){
    const a=ato;ato=null;if(!a)return;
    if(a.k=='tok'){if(!a.mv)deTok(a.t,a.e)}
    else if(a.k=='novo'){
      if(!a.mv)deLocal(quadro(a.a),a.e);
      else{const q=S.gs/2,s=v=>Math.round(v/q)*q,x=s(Math.min(a.a.x,a.b.x)),y=s(Math.min(a.a.y,a.b.y));deLocal({x,y,w:Math.max(q,s(Math.max(a.a.x,a.b.x))-x),h:Math.max(q,s(Math.max(a.a.y,a.b.y))-y)},a.e)}}
    else{selL=a.n.id;if(a.mv)gravaPos(a.n,a.o);else if(a.k=='mv')abre(a.n,false,a.e)}
    draw();opts()}});
function painel(){
  if(!mestre())return'<h5>Anotações</h5><p class="m">Só o mestre da mesa usa as anotações.</p>';
  const cena=[...N.values()].filter(n=>n.cena_id===S.cur||(n.token_id&&S.tok.some(t=>t.id===n.token_id))),sem=[...N.values()].filter(n=>n.token_id&&!achaTok(n.token_id)),
    L=(a,x)=>a.length?`${x}<div class="anl">${a.map(n=>`<button type="button" data-ani="${n.id}">${esc(titulo(n))}<small>${n.token_id?esc(alvoTx(n)):'Local'}</small></button>`).join('')}</div>`:'';
  return`<h5>Anotações do mestre</h5><p class="m" style="font-size:13px">Toque num token ou num ponto do mapa, ou arraste uma área. Para ler depois: dois cliques com a ferramenta Mover. Os jogadores não veem.</p>
<label><input type="checkbox" data-anv ${mostra?'checked':''}> Mostrar as marcas no mapa</label>${!pronto?'<p class="m">Carregando…</p>':L(cena,'<h5>Nesta cena</h5>')||'<p class="m">Nenhuma anotação nesta cena.</p>'}${L(sem,'<h5>De tokens excluídos</h5>')}`}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#opt [data-ani]');if(!b)return;e.stopPropagation();const n=N.get(b.dataset.ani);if(!n)return;
  const t=n.token_id&&S.tok.find(q=>q.id===n.token_id),g=S.gs;selL=n.token_id?null:n.id;
  if(t)CAMERA.ir(t.x+g*(t.z||1)/2,t.y+g*(t.z||1)/2,S.v.z);else if(!n.token_id)CAMERA.ir(n.x+n.w/2,n.y+n.h/2,S.v.z);
  abre(n)},true);
document.addEventListener('change',e=>{if(!e.target.matches||!e.target.matches('#opt [data-anv]'))return;mostra=e.target.checked;try{localStorage.mesa_anot=mostra?'1':'0'}catch(x){}draw()},true);

/* ---------- marcas (só na tela do mestre, nunca na prévia do jogador) ---------- */
NUCLEO.camada('marcas',(x,v)=>{
  if(!mestre()||(typeof pv!='undefined'&&pv))return;
  if(ato&&(!drag||drag.k!='anot')){if(ato.n)Object.assign(ato.n,ato.o);ato=null}/* o segundo dedo virou zoom */
  const on=tool=='anot',cor='#7fd6ff',z=v.z;if(!mostra&&!on)return;
  x.strokeStyle=x.fillStyle=cor;x.textAlign='left';x.textBaseline='alphabetic';
  const f=13/z;x.font=`600 ${f}px sans-serif`;
  for(const n of locais()){
    x.globalAlpha=on?1:.6;x.lineWidth=(on&&n.id===selL?3:1.5)/z;x.setLineDash([6/z,4/z]);x.strokeRect(n.x,n.y,n.w,n.h);x.setLineDash([]);
    if(on&&n.id===selL)x.fillRect(n.x+n.w-6/z,n.y+n.h-6/z,12/z,12/z);
    if(on||n.w*z>60){const t=titulo(n),m=t.length>28?t.slice(0,27)+'…':t;x.lineWidth=3/z;x.strokeStyle='#000c';x.strokeText(m,n.x+5/z,n.y-5/z);x.strokeStyle=cor;x.fillText(m,n.x+5/z,n.y-5/z)}}
  x.globalAlpha=1;
  const com=new Set([...N.values()].map(n=>n.token_id).filter(Boolean));/* papelzinho no canto do token */
  if(com.size&&NUCLEO.visivel('tokens'))for(const t of S.tok){if(!com.has(t.id))continue;const l=12/z,a=14/z,X=t.x,Y=t.y;
    x.fillStyle=cor;x.fillRect(X,Y,l,a);x.strokeStyle='#0b0f0e';x.lineWidth=1.5/z;x.strokeRect(X,Y,l,a);x.beginPath();for(const k of[.3,.55,.8]){x.moveTo(X+l*.22,Y+a*k);x.lineTo(X+l*.78,Y+a*k)}x.stroke()}
  if(ato&&ato.k=='novo'&&ato.mv){x.strokeStyle=cor;x.fillStyle=cor+'22';x.lineWidth=2/z;const X=Math.min(ato.a.x,ato.b.x),Y=Math.min(ato.a.y,ato.b.y),l=Math.abs(ato.a.x-ato.b.x),a=Math.abs(ato.a.y-ato.b.y);x.fillRect(X,Y,l,a);x.strokeRect(X,Y,l,a)}});

NUCLEO.botao('anot',{titulo:'Anotações (N)',soMestre:1,svg:'<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8.5 11h7M8.5 15h7"/>'});
/* tempo real: o que o Claude (ou outra aba) gravar aparece aqui */
function rx(p){if(!mestre()||!p)return;
  if(p.eventType=='DELETE'){if(!p.old||!N.delete(p.old.id))return}
  else{const r=p.new;if(!r||r.mesa_id!==MESA.id)return;if(ato&&ato.n&&ato.n.id===r.id)return;N.set(r.id,num({...r}))}
  segue();repinta()}
NUCLEO.aoConectar(carrega);
const iv=setInterval(()=>{if(typeof MESA=='undefined'||!MESA||!S.cur)return;clearInterval(iv);if(!DONO)return;document.body.classList.add('an-m');if(!pronto)carrega()},300);
window.ANOT={duplo,botao,rx,carrega,lista:()=>[...N.values()],aberta:()=>ab};
})();
