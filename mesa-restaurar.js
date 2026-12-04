/* mesa-restaurar.js — "Restaurar cenas de um backup" no menu (03/12/2026, Fase 2). Só o dono da mesa.
   Lê um arquivo do "Exportar mesa" (tipo 'mesa') ou do "Exportar campanha" (tipo 'campanha', escolhe a mesa)
   e devolve as cenas marcadas como CENAS NOVAS ("… (restaurada)"), com névoa, paredes, luzes, interiores,
   mapas e tokens. Nunca apaga nem sobrescreve nada. Mapa/imagem que não existe mais nesta mesa fica de fora
   (o token volta sem imagem) e a ficha ligada só volta se ainda for desta campanha. */
(function(){
if(typeof sb==='undefined')return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C_CENA=['nome','ordem','escuro','escuridao','grade_px','grade_m','grade_visivel','nevoa','nevoa_cor','nevoa_opacidade','paredes','interiores','luzes'];
const C_TOK=['nome','categoria','imagem_id','imagem_caido_id','alts','x','y','tam','rot','travado','oculto','caido','personagem_id','rol','dados'];
const C_MAPA=['arquivo_id','x','y','escala','travado','ordem'];
const uuid=()=>(crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16)));
const pega=(o,ks)=>{const r={};for(const k of ks)if(o&&o[k]!==undefined)r[k]=o[k];return r};
let ARQ=null;

function mesasDoArquivo(j){
  if(!j||typeof j!=='object'||j.formato!=='open-rpg')return null;
  if(j.tipo==='mesa'&&Array.isArray(j.cenas))return[{nome:(j.mesa&&j.mesa.nome)||'Mesa',cenas:j.cenas}];
  if(j.tipo==='campanha'&&Array.isArray(j.mesas))return j.mesas.filter(m=>Array.isArray(m.cenas)).map(m=>({nome:m.nome||'Mesa',cenas:m.cenas}));
  return null}
function janela(html){
  let o=document.getElementById('mx-rest');
  if(!o){o=document.createElement('div');o.id='mx-rest';o.setAttribute('role','dialog');o.setAttribute('aria-label','Restaurar cenas');
    o.style.cssText='position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center;padding:14px';
    o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-fechar]'))o.remove()});document.body.append(o)}
  o.innerHTML=`<div style="background:#2a2e44;border-radius:18px;padding:18px;width:min(480px,100%);max-height:88vh;overflow:auto;display:flex;flex-direction:column;gap:10px;color:#fff">${html}</div>`;return o}
function escolheMesa(ms){
  if(ms.length==1)return mostraCenas(ms[0]);
  const o=janela(`<b style="font-size:18px">Qual mesa do backup?</b>${ms.map((m,i)=>`<button data-m="${i}" style="text-align:left;padding:10px 12px;background:#343954;border-radius:10px;color:#fff;border:0">${esc(m.nome)} <small style="color:#9aa0bd">· ${m.cenas.length} cena(s)</small></button>`).join('')}<button data-fechar="1">Cancelar</button>`);
  o.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>mostraCenas(ms[+b.dataset.m]))}
function mostraCenas(m){
  ARQ=m;
  const o=janela(`<b style="font-size:18px">Restaurar cenas</b><small style="color:#9aa0bd">As cenas marcadas voltam como cenas novas, com "(restaurada)" no nome. Nada desta mesa é apagado nem trocado.</small>
${m.cenas.length?m.cenas.map((c,i)=>`<label style="display:flex;gap:8px;align-items:center;background:#343954;border-radius:10px;padding:10px 12px"><input type="checkbox" data-c="${i}" checked><span>${esc(c.nome||'Cena')} <small style="color:#9aa0bd">· ${(c.tokens||[]).length} token(s), ${(c.mapas||[]).length} mapa(s)</small></span></label>`).join(''):'<p>Este backup não tem cenas.</p>'}
<div style="display:flex;gap:8px;justify-content:flex-end"><button data-fechar="1">Cancelar</button>${m.cenas.length?'<button data-ok="1" style="background:#bb99ff;color:#1d2133">Restaurar</button>':''}</div>`);
  const ok=o.querySelector('[data-ok]');if(ok)ok.onclick=()=>{const sel=[...o.querySelectorAll('[data-c]:checked')].map(x=>m.cenas[+x.dataset.c]);if(!sel.length)return toast('Marque pelo menos uma cena.');restaura(sel)}}
async function restaura(cenas){
  const o=document.getElementById('mx-rest');if(o)o.innerHTML='<div style="background:#2a2e44;border-radius:18px;padding:18px;color:#fff">Restaurando…</div>';
  try{
    const arq=await sb.from('arquivos').select('id').eq('mesa_id',MESA.id);if(arq.error)throw arq.error;
    const tem=new Set((arq.data||[]).map(a=>a.id));
    let fichas=new Set();
    if(MESA.campanha_id){const f=await sb.from('personagens').select('id').eq('campanha_id',MESA.campanha_id);if(!f.error)fichas=new Set((f.data||[]).map(x=>x.id))}
    const n0=(S.scenes||[]).length;let faltou=0,nc=0,nt=0,nm=0;
    for(const[i,c]of cenas.entries()){
      const id=uuid(),row={...pega(c,C_CENA),id,mesa_id:MESA.id};
      row.nome=String(row.nome||'Cena').slice(0,280)+' (restaurada)';row.ordem=n0+i;
      if(Array.isArray(row.interiores))row.interiores=row.interiores.filter(x=>{const ok=x&&tem.has(x.i);if(!ok)faltou++;return ok});
      const rc=await sb.from('cenas').insert(row).select('id');if(rc.error||!(rc.data||[]).length)throw rc.error||new Error('sem permissão para criar cena');nc++;
      const mapas=(c.mapas||[]).filter(mp=>{const ok=tem.has(mp.arquivo_id);if(!ok)faltou++;return ok}).map(mp=>({...pega(mp,C_MAPA),id:uuid(),cena_id:id}));
      if(mapas.length){const r=await sb.from('mapas_cena').insert(mapas);if(r.error)throw r.error;nm+=mapas.length}
      const toks=(c.tokens||[]).map(t=>{const r={...pega(t,C_TOK),id:uuid(),cena_id:id,criado_por:ME.id};
        if(r.imagem_id&&!tem.has(r.imagem_id)){r.imagem_id=null;faltou++}
        if(r.imagem_caido_id&&!tem.has(r.imagem_caido_id))r.imagem_caido_id=null;
        if(Array.isArray(r.alts))r.alts=r.alts.filter(a=>tem.has(a));
        if(r.personagem_id&&!fichas.has(r.personagem_id))r.personagem_id=null;
        return r});
      for(let k=0;k<toks.length;k+=200){const r=await sb.from('tokens').insert(toks.slice(k,k+200));if(r.error)throw r.error}
      nt+=toks.length}
    if(document.getElementById('mx-rest'))document.getElementById('mx-rest').remove();
    toast(`Restaurei ${nc} cena(s), ${nm} mapa(s) e ${nt} token(s).`+(faltou?` ${faltou} imagem(ns) não existem mais nesta mesa e ficaram de fora.`:''));
    if(typeof resync=='function')await resync()
  }catch(e){if(document.getElementById('mx-rest'))document.getElementById('mx-rest').remove();toast('Não consegui restaurar: '+(e&&e.message||e)+'. O que já voltou ficou na mesa.');if(typeof resync=='function')resync()}}
function abre(){
  let i=document.getElementById('mx-rest-arq');
  if(!i){i=document.createElement('input');i.type='file';i.id='mx-rest-arq';i.accept='.json,application/json';i.hidden=true;document.body.append(i);
    i.onchange=async()=>{const f=i.files&&i.files[0];i.value='';if(!f)return;
      if(f.size>60*1024*1024)return toast('Arquivo grande demais para ser um backup daqui.');
      let j=null;try{j=JSON.parse(await f.text())}catch(e){}
      const ms=mesasDoArquivo(j);if(!ms||!ms.length)return toast('Esse arquivo não é um backup de mesa ou de campanha do Open RPG.');
      escolheMesa(ms)}}
  i.click()}
window.Restaurar={abre,mesasDoArquivo,restaura,_mostra:mostraCenas};
const t=setInterval(()=>{
  if(typeof MESA==='undefined'||!MESA||typeof DONO==='undefined')return;
  clearInterval(t);if(!DONO||(typeof VIEW!=='undefined'&&VIEW))return;
  const mm=document.getElementById('mm');if(!mm||mm.querySelector('[data-mx-rest]'))return;
  const b=document.createElement('button');b.setAttribute('data-mx-rest','1');b.textContent='Restaurar cenas de um backup';
  b.onclick=()=>{mm.classList.add('hid');abre()};
  const alvo=mm.querySelector('[data-a=m_vw]');alvo?alvo.before(b):mm.append(b)},300);
})();
