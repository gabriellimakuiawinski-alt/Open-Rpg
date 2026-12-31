/* mesa-copiar.js — copiar, recortar e colar tokens, e colar imagem na mesa (31/12/2026). window.COPIA.
   Ctrl+C / Ctrl+X no token selecionado (ou nos do laço); Ctrl+V põe onde está o mouse, também em outra cena da mesma mesa.
   - Usa os eventos copy/cut/paste do navegador: a área de transferência diz o que foi copiado por último (token ou imagem).
     Nela vai só uma marca em texto; os dados do token ficam na memória desta aba, então texto colado de fora nunca vira token.
   - Copiar = token novo (ficha: só o mestre leva). Recortar tira na hora; o primeiro colar devolve tudo, com dono e anotação do mestre.
   - Imagem copiada (print, site, arquivo): o mestre escolhe token ou mapa; jogador cola token, se o mestre deixa adicionar. */
(function(){
'use strict';
if(typeof S=='undefined'||typeof NUCLEO!='object')return;
let CLIP=null,cli=null,ult='',rep=0;/* CLIP: {marca,itens,corte}; cli: último ponto do mouse na tela */
const olhando=()=>typeof VIEW!='undefined'&&VIEW;
const pode=()=>GER||!!(MESA&&MESA.jogadores_adicionam);
const ocupado=()=>{const a=document.activeElement;return olhando()||!ME||!MESA||(a&&(/INPUT|TEXTAREA|SELECT/.test(a.tagName)||a.isContentEditable))||!!document.querySelector('#pg-fundo,#mx-atalhos,#mx-colar')||!!M};
const textoMarcado=()=>{const s=window.getSelection&&getSelection();return !!s&&!s.isCollapsed&&!!String(s).trim()};
const escolhidos=()=>{const L=tool=='laco'&&window.LACO?LACO.ids().map(i=>S.tok.find(t=>t.id==i)):[sel];return L.filter(t=>t&&canEditTok(t))};
const nome=n=>n==1?'Token':n+' tokens';

function leva(e,corte){
  if(ocupado()||textoMarcado())return;
  const L=escolhidos();if(!L.length||!e.clipboardData)return;
  e.preventDefault();
  if(!pode())return toast('O mestre não permitiu adicionar tokens.');
  if(corte&&!L.every(canDelTok))return toast('Você só pode recortar tokens que são seus.');
  if(corte&&!GER&&L.some(t=>t.pj))return toast('Este token é de uma ficha: só o mestre pode recortar.');
  const marca='Open RPG: '+nome(L.length)+' #'+uid();
  CLIP={marca,corte,itens:JSON.parse(JSON.stringify(L))};e.clipboardData.setData('text/plain',marca);
  if(corte){const ids=new Set(L.map(t=>t.id));S.tok=S.tok.filter(t=>!ids.has(t.id));sel=null;tmOpen=false;ui();save();draw();if(tool=='laco')LACO.limpa()}
  toast(nome(L.length)+(corte?(L.length==1?' recortado':' recortados'):(L.length==1?' copiado':' copiados'))+'. Ctrl+V para colar.')}

/* onde colar: no mouse; sem mouse no mapa, no meio da tela. Repetir no mesmo ponto anda meio quadrado para não empilhar */
function ponto(){
  const r=cv.getBoundingClientRect(),dentro=cli&&cli.mapa,X=dentro?cli.x:r.left+cv.clientWidth/2,Y=dentro?cli.y:r.top+cv.clientHeight/2,k=[X,Y,S.cur,S.v.x,S.v.y,S.v.z].join();
  rep=k===ult?rep+1:0;ult=k;const d=rep*S.gs/2;
  return{x:(X-r.left-S.v.x)/S.v.z+d,y:(Y-r.top-S.v.y)/S.v.z+d}}
/* "Zumbi 1" copiado vira o próximo número livre na cena */
function outroNome(n){const m=/^(.*?)(\d+)\s*$/.exec(n||'');if(!m)return n;const usados=new Set(S.tok.map(t=>t.n));let i=+m[2];do i++;while(usados.has(m[1]+i));return m[1]+i}

async function colaTokens(){
  if(!pode())return toast('O mestre não permitiu adicionar tokens.');
  if(!scene(S.cur))return;
  const C=CLIP,corte=C.corte,p=ponto(),g=S.gs,G={},pares=[];C.corte=false;
  let x0=1e12,y0=1e12,x1=-1e12,y1=-1e12;for(const t of C.itens){const b=t.z*g;x0=Math.min(x0,t.x);y0=Math.min(y0,t.y);x1=Math.max(x1,t.x+b);y1=Math.max(y1,t.y+b)}
  const dx=p.x-(x0+x1)/2,dy=p.y-(y0+y1)/2,novos=[];
  for(const o of C.itens){
    const t=JSON.parse(JSON.stringify(o));t.id=uid();t.cb=ME.id;t.x+=dx;t.y+=dy;
    if(!GER){t.pj=null;t.lk=0;t.hid=0}
    if(!corte)t.n=outroNome(t.n);
    if(t.g){if(C.itens.filter(q=>q.g===t.g).length>1)t.g=G[t.g]=G[t.g]||'g'+Math.random().toString(36).slice(2,9);else if(!corte)delete t.g}
    S.tok.push(t);novos.push(t);pares.push([o,t])}
  tmOpen=false;selM=null;
  if(novos.length>1&&window.LACO){sel=null;setTool('laco');LACO.marca(novos.map(t=>t.id))}else{setTool('sel');sel=novos[0]}
  ui();save();draw();
  if(corte&&CLOUD)await devolve(pares)}
/* recortado e colado é o mesmo token: volta o dono (o banco só deixa criar no próprio nome) e a anotação do mestre */
async function devolve(pares){
  try{await cloudFlush();
    for(const[o,t]of pares){
      if(!LAST.t.has(t.id))continue;
      if(GER&&o.cb&&o.cb!==ME.id){const{error}=await sb.from('tokens').update({criado_por:o.cb}).eq('id',t.id);if(!error){const v=S.scenes.flatMap(s=>s.tok.map(q=>[s.id,q])).find(q=>q[1].id==t.id);if(v){v[1].cb=o.cb;LAST.t.set(t.id,tkSnap(v[1],v[0]))}}}
      if(DONO)await sb.from('mesa_anotacoes').update({token_id:t.id}).eq('mesa_id',MESA.id).eq('token_id',o.id)}
  }catch(e){console.error(e)}}

/* ---------- imagens ---------- */
function escolhe(n){return new Promise(ok=>{
  const o=document.createElement('div');o.id='mx-colar';o.setAttribute('role','dialog');o.setAttribute('aria-label','Colar imagem');
  o.style.cssText='position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center;padding:14px';
  o.innerHTML=`<div style="background:#2a2e44;border-radius:18px;padding:18px;width:min(340px,100%);display:flex;flex-direction:column;gap:10px;color:#fff"><b style="font-size:18px">${n==1?'Colar imagem como':'Colar '+n+' imagens como'}</b><button data-c="chr">Token</button><button data-c="map">Mapa</button><button data-c="">Cancelar</button></div>`;
  const fim=v=>{removeEventListener('keydown',tecla,true);o.remove();ok(v)},tecla=e=>{if(e.key=='Escape'){e.stopImmediatePropagation();fim('')}};
  addEventListener('keydown',tecla,true);o.onclick=e=>{if(e.target===o)return fim('');const b=e.target.closest('button');if(b)fim(b.dataset.c)};
  document.body.append(o);o.querySelector('button').focus()})}
async function colaImagens(F){
  if(!pode())return toast('O mestre não permitiu enviar imagens.');
  if(!scene(S.cur))return;
  F=F.slice(0,20);const p=ponto(),cena=S.cur,k=GER?await escolhe(F.length):'chr';if(!k||S.cur!==cena)return;
  setTool('sel');let i=0;
  for(const f of F){
    let b=await paraImagemOk(f);if(!b){toast('Formato não aceito: '+(f.name||'imagem'));continue}
    if(k!='map')b=await reduzTok(b);if(S.cur!==cena)return;
    const n=(f.name||'').replace(/\.[^.]+$/,''),r={id:uid(),k,n:!n||/^image$/i.test(n)?'Imagem colada':n.slice(0,100),fid:null,b,_pend:1};
    addLib(r);
    if(k=='map'){try{await r.img.decode()}catch(e){}enviar(r);if(S.maps.length)addMap(r.id,p.x-(r.img.width||0)/2,p.y-(r.img.height||0)/2);else addMap(r.id)}
    else{enviar(r);addTok(r.id,p.x+i*S.gs,p.y)}
    i++}}

addEventListener('pointermove',e=>{cli={x:e.clientX,y:e.clientY,mapa:e.target===cv}},true);
document.addEventListener('copy',e=>leva(e,false));
document.addEventListener('cut',e=>leva(e,true));
document.addEventListener('paste',e=>{
  if(ocupado()||!e.clipboardData)return;
  const F=[...e.clipboardData.files].filter(f=>/^image\//.test(f.type)),tx=e.clipboardData.getData('text/plain').trim();
  if(CLIP&&tx===CLIP.marca){e.preventDefault();colaTokens()}
  else if(F.length){e.preventDefault();colaImagens(F)}
  else if(/^Open RPG: .+ #[0-9a-f-]{36}$/.test(tx))toast('Este token foi copiado em outra aba. Copie de novo nesta mesa.')});
window.COPIA={ponto};
})();
