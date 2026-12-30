/* mesa-andares.js (30/12/2026, etapa 47) — andares na mesa. Cada andar é uma cena (s.az = cenas.andar: {g,gn,p,pn,n,t,lig}).
   Mestre: painel com os prédios e andares, o que os jogadores veem (todos no mesmo andar ou cada um no seu) e trazer os personagens.
   Escada e ponte: com um token em cima, aparece a barra para subir, descer ou atravessar. Quem confere é o banco (mudar_andar).
   No miolo (parte p15_andares.py): cenaMinha(), tiraTok(), meuTok(). Pacote de andares: andares-pacote.js. */
(function(){
'use strict';
if(typeof VIEW!='undefined'&&VIEW)return;
const curta=s=>PacoteAndares.rotulo(s.az),grupo=g=>S.scenes.filter(s=>s.az&&s.az.g===g).sort((a,b)=>a.az.p-b.az.p||a.az.n-b.az.n),atual=()=>{const s=scene(S.cur);return s&&s.az?s:null};
const cada=()=>MESA.andares_modo==='cada',dePessoa=t=>{const p=t.pj&&PERS.get(t.pj);return!!p&&!p.npc};
let aberto=false,predio=null,html='',htmlL='',vai=false,importando=false,pUlt=null;

/* ---------- lista de cenas: um cartão por lugar ---------- */
function cenas(q){if(q)return S.scenes;const v=new Set,r=[];
  for(const s of S.scenes){if(!s.az){r.push(s);continue}if(v.has(s.az.g))continue;v.add(s.az.g);const L=grupo(s.az.g);r.push(L.find(x=>x.id==S.cur)||L.find(x=>x.id==MESA.cena_ativa)||L[0])}
  return r}
let cEA=null,cEK='';
const eAndar=(i,cena)=>{const k=S.scenes.length+'|'+WV;if(k!==cEK){cEK=k;cEA=new Map;S.scenes.forEach(s=>s.az&&s.maps.forEach(m=>cEA.set(m.i,s.id)))}return cEA.has(i)&&cEA.get(i)!==cena};

/* ---------- trocar de andar (a câmera fica no mesmo ponto: as plantas batem) ---------- */
function abre(id){const s=scene(id);if(!s||s.id==S.cur)return;const a=atual();
  if(!a||!s.az||a.az.g!==s.az.g||a.gs!==s.gs)return loadScene(id);
  applyScene(s);sel=selM=null;predio=s.az.p;try{if(GER)localStorage['mesa_cena_'+MESA.id]=id}catch(e){}HS=[snapJ()];RD=[];upd();ui();draw();dock();if(GER){save();if(window.LAD)LAD.depoisLib()}pinta()}

/* ---------- mover token entre andares ---------- */
async function leva(t,de,para,x,y){
  await cloudFlush();const{data,error}=await sb.rpc('mudar_andar',{p_token:t.id,p_cena:para,p_x:x==null?null:x,p_y:y==null?null:y});
  if(error)throw error;const r=typeof data=='string'?JSON.parse(data):data,d=scene(para);
  if(GER&&d){tiraTok(t.id,null);t.x=+r.x;t.y=+r.y;if(!d.tok.some(q=>q.id==t.id))d.tok.push(t);LAST.t.set(t.id,tkSnap(t,d.id));if(de===S.cur||para===S.cur){HS=[snapJ()];RD=[];upd()}WV++}
  return r}
const foca=i=>{const t=S.tok.find(q=>q.id==i),g=S.gs;if(!t)return;const z=Math.max(S.v.z,Math.min(1,56/g));autoFit=false;FITQ=false;S.v={z,x:cv.clientWidth/2-(t.x+g*(t.z||1)/2)*z,y:cv.clientHeight/2-(t.y+g*(t.z||1)/2)*z};draw()};/* outro tamanho de mapa: a câmera vai para o personagem */
async function usa(l){const t=alvo();if(!t||vai)return;vai=true;pintaL();
  try{const de=S.cur;await leva(t,de,l.para);if(GER){sel=null;ui();draw();sync();toast(`${t.n||'Token'} foi para: ${l.r}.`)}else{toast(l.r);const g=S.gs;await carregarAtiva(l.para);if(S.gs!==g)foca(t.id)}}
  catch(e){toast(e.message||'Não consegui mudar de andar.')}finally{vai=false;pinta();pintaL()}}
/* traz os personagens dos jogadores (deste lugar e da cena que eles veem agora) para a escada mais perto do centro da tela */
async function traz(){const s=atual();if(!s||vai)return;const L=[];S.scenes.forEach(c=>{if(c.id!=s.id&&((c.az&&c.az.g===s.az.g)||c.id==MESA.cena_ativa))c.tok.forEach(t=>dePessoa(t)&&L.push([t,c.id]))});
  if(!L.length)return toast('Nenhum personagem de jogador em outro andar nem na cena ativa. O token precisa ter a ficha vinculada.');
  const v=S.v,cx=(innerWidth/2-v.x)/v.z,cy=(innerHeight/2-v.y)/v.z,g=S.gs,e=(s.az.lig||[]).filter(l=>l.t!='ponte'&&l.t!='sai').map(l=>[l.x+l.w/2,l.y+l.h+g]).sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy))[0]||[cx,cy];
  vai=true;pinta();let n=0;
  try{for(const[t,de]of L){const z=+t.z||1,col=n%5,lin=Math.floor(n/5);await leva(t,de,s.id,e[0]-g*z/2+(col-2)*g*z,e[1]-g*z/2+lin*g*z);n++}toast(`${n} ${n==1?'personagem veio':'personagens vieram'} para cá.`)}
  catch(x){toast('Não consegui trazer todos: '+(x.message||x))}finally{vai=false;ui();draw();sync();pinta()}}
async function modo(v){if(!DONO||v===MESA.andares_modo)return;const{data,error}=await sb.from('mesas').update({andares_modo:v}).eq('id',MESA.id).select('id');
  if(error||!data||!data.length)return nerr(error||'sem permissão','Não consegui mudar');MESA.andares_modo=v;toast(v==='cada'?'Cada jogador vê o andar do personagem dele.':'Todos veem o mesmo andar.');pinta();pintaL()}

/* ---------- painel ---------- */
const st=document.createElement('style');st.textContent=`
#az{left:calc(8px + env(safe-area-inset-left));top:72px;z-index:3;padding:4px;max-width:min(330px,calc(100vw - 90px))}
#az>button{min-height:40px;width:100%;justify-content:flex-start;text-align:left}#az .cx{padding:4px 6px 6px;max-height:calc(100dvh - 270px);overflow:auto}
#az .pr{display:flex;gap:4px;margin-bottom:6px}#az .pr button{flex:1;justify-content:center;min-height:40px;padding:6px 4px}#az button.on{background:var(--a,#dcc66a);color:#15120a}
#az .an{display:grid;gap:2px;max-height:min(30dvh,380px);overflow:auto}#az .an button{display:flex;gap:10px;align-items:center;justify-content:flex-start;text-align:left;min-height:40px;width:100%;padding:6px 8px}
#az .an b{flex:none;width:2.2em;text-align:right;font-variant-numeric:tabular-nums}#az .an span{flex:1;min-width:0;line-height:1.2}#az .an i{flex:none;font-style:normal;font-size:12px;opacity:.85}
#az p{margin:12px 0 6px;font-size:13px}#az .mo{display:grid;gap:4px}#az .mo button:not(.on),#az .pr button:not(.on){background:#ffffff12}#az .mo button{width:100%;min-height:40px;justify-content:center}
#azl{left:50%;transform:translateX(-50%);bottom:calc(var(--dkh,60px) + 20px + env(safe-area-inset-bottom));z-index:4;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:6px;width:max-content;max-width:calc(100vw - 16px);animation:none}
#azl button{min-height:44px;padding:8px 14px}`;document.head.append(st);
const el=document.createElement('div');el.id='az';el.className='fl hid';const bl=document.createElement('div');bl.id='azl';bl.className='fl hid';document.body.append(el,bl);
const fi=document.createElement('input');fi.type='file';fi.id='azfi';fi.accept='.zip,application/zip';fi.hidden=true;document.body.append(fi);
const tit=s=>(s.az.t||'').replace(/^(térreo|\d+º andar):\s*/i,'')||curta(s);
function pinta(){
  const s=MESA&&atual();if(!s){if(html!==''){html='';el.classList.add('hid')}return}
  const meus=GER?[]:S.scenes.filter(c=>c.az&&c.id!=s.id&&c.tok.some(meuTok)),abrivel=GER||meus.length;let h=`<button data-az="abre" ${abrivel?`aria-expanded="${aberto}"`:'disabled'}>${GER?'Mudar de andar':esc(s.az.rot===s.az.pn?s.az.pn:s.az.pn+' · '+curta(s))}</button>`;
  if(aberto&&GER){const G=grupo(s.az.g),P=[...new Map(G.map(c=>[c.az.p,c.az.pn]))];if(!P.some(p=>p[0]===predio))predio=s.az.p;
    const ativa=scene(MESA.cena_ativa),dentro=!!(ativa&&ativa.az&&ativa.az.g===s.az.g);
    h+=`<div class="cx">${P.length>1?`<div class="pr">${P.map(([p,n])=>`<button data-azp="${p}" class="${p===predio?'on':''}">${esc(n)}</button>`).join('')}</div>`:''}<div class="an">${G.filter(c=>c.az.p===predio).reverse().map(c=>{const n=c.tok.filter(dePessoa).length;return`<button data-azc="${c.id}" class="${c.id==S.cur?'on':''}"><b>${c.az.rot?'':c.az.n===0?'T':c.az.n<0?'S'+-c.az.n:c.az.n+'º'}</b><span>${esc(tit(c))}</span>${n||(!cada()&&c.id==MESA.cena_ativa)?`<i>${!cada()&&c.id==MESA.cena_ativa?'jogadores veem':n+(n==1?' personagem':' personagens')}</i>`:''}</button>`}).join('')}</div>
${DONO?`<p>Os jogadores veem</p><div class="mo"><button data-azm="junto" class="${cada()?'':'on'}">Todos o mesmo andar</button><button data-azm="cada" class="${cada()?'on':''}">Cada um o andar do seu personagem</button></div>`:''}
<div class="mo" style="margin-top:8px">${s.id!=MESA.cena_ativa&&(!cada()||!dentro)?`<button data-az="mostra">${cada()?'Levar os jogadores para este lugar':'Mostrar este andar aos jogadores'}</button>`:''}<button data-az="traz" ${vai?'disabled':''}>Trazer os personagens para cá</button><button data-az="escuro">${G.every(c=>c.nt)?'Acender todos os andares':'Escurecer todos os andares'}</button></div></div>`}
  else if(aberto&&meus.length)h+=`<div class="cx"><div class="an">${meus.map(c=>`<button data-azc="${c.id}"><b>${c.az.rot?'':c.az.n===0?'T':c.az.n+'º'}</b><span>${esc(c.az.pn)}: ${esc((c.tok.find(meuTok)||{}).n||'')}</span></button>`).join('')}</div></div>`;
  if(h!==html){html=h;const k=el.querySelector('.an'),y=k?k.scrollTop:-1,c=el.querySelector('.cx'),yc=c?c.scrollTop:0,mesmo=pUlt===predio;pUlt=predio;el.innerHTML=h;const n=el.querySelector('.an'),o=n&&n.querySelector('.on');if(n){if(y>=0&&mesmo)n.scrollTop=y;else if(o)n.scrollTop=o.offsetTop-n.offsetTop-n.clientHeight/2;el.querySelector('.cx').scrollTop=yc}}
  el.classList.remove('hid');const r=($('pl').classList.contains('hid')?$('rm'):$('rmb')).getBoundingClientRect();if(r.bottom)el.style.top=Math.round(r.bottom+8)+'px'}
/* token que está na escada: o selecionado; o jogador nem precisa selecionar */
const podeEu=t=>GER||(meuTok(t)&&!t.lk&&cada()&&MESA.jogadores_movem);
const naZona=t=>{const s=atual();if(!s)return[];const g=S.gs,x=t.x+g*(t.z||1)/2,y=t.y+g*(t.z||1)/2;return(s.az.lig||[]).filter(l=>x>=l.x-g/2&&x<=l.x+l.w+g/2&&y>=l.y-g/2&&y<=l.y+l.h+g/2)};
const alvo=()=>{if(sel&&podeEu(sel)&&S.tok.includes(sel))return sel;return GER?null:S.tok.find(t=>podeEu(t)&&naZona(t).length)||null};
function pintaL(){const t=MESA&&atual()&&!(drag&&drag.k=='tok'&&drag.mv)&&!pvJog()?alvo():null,L=t?naZona(t):[];
  const h=L.map((l,i)=>`<button data-azl="${i}" ${vai?'disabled':''}>${l.t=='sobe'?'Subir: ':l.t=='desce'?'Descer: ':l.t=='entra'?'Entrar: ':l.t=='sai'?'Sair: ':'Atravessar: '}${esc(l.r||'')}</button>`).join('');
  if(h!==htmlL){htmlL=h;bl.innerHTML=h}bl.classList.toggle('hid',!h)}
const pvJog=()=>GER&&typeof pv!='undefined'&&pv;

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#az button,#azl button');if(!b)return;e.stopPropagation();const d=b.dataset;
  if(d.azl!==undefined){const t=alvo(),l=t&&naZona(t)[+d.azl];if(l)usa(l)}
  else if(d.azp!==undefined){predio=+d.azp;pinta()}
  else if(d.azc){if(innerWidth<700)aberto=false;abre(d.azc);pinta()}
  else if(d.azm)modo(d.azm);
  else if(d.az=='abre'){aberto=!aberto;predio=null;pinta()}
  else if(d.az=='mostra')ativarCena(S.cur).then(pinta);
  else if(d.az=='escuro'){const G=grupo(atual().az.g),v=G.every(c=>c.nt)?0:1;G.forEach(c=>{c.nt=v});applyScene(scene(S.cur));ui();try{window.opts()}catch(x){}draw();sync();cloudQ();pinta();toast(v?'Modo escuro ligado em todos os andares. As luzes de cada cômodo já estão no lugar.':'Modo escuro desligado em todos os andares.')}
  else if(d.az=='traz')traz()},true);

/* ---------- importar pacote (menu do mestre) ---------- */
async function importa(f){if(!DONO||importando)return;importando=true;
  try{const P=await PacoteAndares.le(f);await cloudFlush();await PacoteAndares.importa(P,{db:sb,mesa:MESA.id,uid:ME.id,aviso:toast});await resync();
    const L=grupo(P.id);if(L.length)loadScene(L[0].id);aberto=true;pinta();toast(`${P.nome}: ${P.andares.length} andares prontos. Os jogadores ainda não veem.`)}
  catch(e){console.error(e);toast(e.message||'Não consegui importar.')}finally{importando=false}}
fi.onchange=()=>{const f=fi.files[0];fi.value='';if(f)importa(f)};
const iv=setInterval(()=>{if(typeof MESA==='undefined'||!MESA||!S.cur)return;
  const mm=$('mm');if(DONO&&mm&&!mm.querySelector('[data-az-imp]')){const b=document.createElement('button');b.setAttribute('data-az-imp','1');b.textContent='Importar andares';b.onclick=()=>{mm.classList.add('hid');fi.click()};const r=mm.querySelector('[data-a=m_vw]');r?r.before(b):mm.append(b)}
  try{pinta();pintaL()}catch(e){console.error(e);clearInterval(iv)}},300);
window.ANDARES={cenas,eAndar,abre,leva,traz,modo,importa,naZona,pinta};
})();
