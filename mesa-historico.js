/* mesa-historico.js — "Histórico da mesa" no menu (03/12/2026, Fase 2; etapa 24).
   Lista o que mudou na mesa (anotado pelo próprio banco): cena mostrada, cenas criadas/apagadas, tokens postos,
   tirados, revelados ou escondidos, quem entrou/saiu, arquivos enviados. O jogador só recebe o que não é segredo
   (o RLS filtra). Atualiza ao vivo pelo canal da mesa (postgres_changes em mesa_historico). Tudo é texto: esc(). */
(function(){
if(typeof sb==='undefined')return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let L=[],aberto=false,ok=null;
function quando(t){const d=new Date(t),s=(Date.now()-d)/1000;
  if(s<60)return'agora';if(s<3600)return`há ${Math.floor(s/60)} min`;if(s<86400)return`há ${Math.floor(s/3600)} h`;
  return d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
async function carrega(){
  const r=await sb.from('mesa_historico').select('*').eq('mesa_id',MESA.id).order('id',{ascending:false}).limit(100);
  if(r.error){ok=false;return}ok=true;L=r.data||[]}
function desenha(){
  const o=document.getElementById('mx-hist');if(!o)return;
  const corpo=ok===false?'<p style="color:#9aa0bd">O histórico ainda não está pronto no banco (falta rodar o SQL da etapa 24).</p>':
    !L.length?'<p style="color:#9aa0bd">Nada anotado ainda.</p>':
    `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px">${L.map(h=>`<li style="background:#343954;border-radius:10px;padding:8px 10px"><small style="color:#9aa0bd">${esc(quando(h.quando))}${h.so_gerir?' · <span title="Os jogadores não veem esta linha" style="color:#ffd23f">só mestre</span>':''}</small><br><b style="font-weight:600">${esc(h.quem||'Alguém')}</b> ${esc(h.texto)}</li>`).join('')}</ul>`;
  o.querySelector('[data-corpo]').innerHTML=corpo}
async function abre(){
  let o=document.getElementById('mx-hist');
  if(!o){o=document.createElement('div');o.id='mx-hist';o.setAttribute('role','dialog');o.setAttribute('aria-label','Histórico da mesa');
    o.style.cssText='position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center;padding:14px';
    o.innerHTML='<div style="background:#2a2e44;border-radius:18px;padding:18px;width:min(460px,100%);max-height:86vh;display:flex;flex-direction:column;gap:10px;color:#fff"><div style="display:flex;align-items:center;gap:8px"><b style="font-size:18px;flex:1">Histórico da mesa</b><button data-fechar="1">Fechar</button></div><div data-corpo style="overflow:auto"><p style="color:#9aa0bd">Carregando…</p></div></div>';
    o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-fechar]'))fecha()});
    document.body.append(o)}
  aberto=true;await carrega();desenha()}
function fecha(){aberto=false;const o=document.getElementById('mx-hist');if(o)o.remove()}
addEventListener('keydown',e=>{if(e.key=='Escape'&&aberto)fecha()});
window.Historico={
  rx(p){const r=p&&p.new;if(!r||!r.id||(typeof MESA!=='undefined'&&r.mesa_id!==MESA.id))return;
    if(L.some(x=>x.id==r.id))return;L.unshift(r);if(L.length>100)L.pop();if(aberto)desenha()},
  abre,lista:()=>L};
const t=setInterval(()=>{
  if(typeof MESA==='undefined'||!MESA||typeof GER==='undefined')return;
  const mm=document.getElementById('mm');if(!mm)return;clearInterval(t);
  if(typeof VIEW!=='undefined'&&VIEW)return;
  if(!mm.querySelector('[data-mx-hist]')){const b=document.createElement('button');b.setAttribute('data-mx-hist','1');b.textContent='Histórico da mesa';b.onclick=()=>{mm.classList.add('hid');abre()};mm.append(b)}},300);
})();
