/* mesa-presenca.js — quem está conectado na mesa agora (Presence do canal privado mesa:<id>).
   Cada aba entra com {u: id da conta, n: nome, p: papel}; a chave da presença é o id da conta,
   então duas abas da mesma pessoa contam uma vez só. Mostra a linha "Conectados" no painel da sala
   e avisa mestre/admin quando alguém entra ou sai. Tudo que vem do canal é texto: sempre esc(). */
(function(){
if(typeof sb==='undefined')return;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PAP={mestre:'mestre',admin:'admin',jogador:'jogador'};
let nome=null,foto=null,antes=null,css=0,eu=null;
async function meuNome(){
  if(nome)return nome;
  try{const{data}=await sb.from('profiles').select('*').eq('id',ME.id).maybeSingle();nome=(data&&data.nome)||(ME.email||'').split('@')[0]||'Alguém';foto=(data&&data.foto)||null}catch(e){nome='Alguém'}
  return nome}
function lista(){
  let st={};try{st=(window.CHM&&CHM.presenceState&&CHM.presenceState())||{}}catch(e){}
  const out=[];
  for(const k of Object.keys(st).slice(0,60)){
    const p=(st[k]||[])[0];if(!p||typeof p!=='object')continue;
    out.push({id:String(p.u||k).slice(0,40),n:String(p.n||'Alguém').slice(0,40),p:PAP[p.p]||'',f:typeof p.f=='string'?p.f.slice(0,130):null})}
  // eu sempre apareço (antes da primeira sincronização a lista do canal ainda vem vazia)
  if(eu&&!out.some(x=>x.id==eu.id))out.push(eu);
  // eu primeiro, depois mestre, admin e jogadores, por nome
  const ordem={mestre:0,admin:1,jogador:2,'':3};
  return out.sort((a,b)=>(b.id==String(ME.id))-(a.id==String(ME.id))||ordem[a.p]-ordem[b.p]||a.n.localeCompare(b.n))}
function estilo(){
  if(css)return;css=1;const st=document.createElement('style');
  // uma linha só (o cabeçalho do painel fica sempre à mostra por cima do mapa): o resto cortado com "…", lista inteira no title
  st.textContent='#mx-online{font-size:11px;padding:0 10px 4px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}#mx-online b{font-weight:600}#mx-online i{width:7px;height:7px;border-radius:50%;background:#6dd36d;display:inline-block;margin-right:5px;vertical-align:middle}#mx-online .on small{opacity:.65}#mx-online img.pf{width:16px;height:16px;border-radius:50%;object-fit:cover;vertical-align:-3px;margin-right:3px}';
  document.head.append(st)}
function desenha(doSync){
  const rm=document.getElementById('rm');if(!rm)return;estilo();
  let el=document.getElementById('mx-online');
  if(!el){el=document.createElement('div');el.id='mx-online';el.className='m';el.setAttribute('aria-live','polite');
    const cs=document.getElementById('cs');if(cs&&cs.parentNode===rm)cs.after(el);else rm.prepend(el)}
  const L=lista();
  const rot=x=>x.n+(x.id==String(ME.id)?' (você)':x.p?' ('+x.p+')':'');
  el.title=L.map(rot).join('\n');
  el.innerHTML=`<i></i><b>Conectados (${L.length})</b>: `+L.map(x=>`<span class="on">${x.f&&window.Mesa&&Mesa.fotoUrl&&Mesa.fotoUrl(x.f)?Mesa.avatar(x.n,x.f,'pf'):''}${esc(x.n)}${x.id==String(ME.id)?' <small>(você)</small>':x.p?` <small>${esc(x.p)}</small>`:''}</span>`).join(', ');
  // aviso de quem entrou/saiu (só para quem gerencia a mesa; não avisa na primeira vez)
  if(!doSync)return;
  const agora=new Map(L.map(x=>[x.id,x.n]));
  if(antes&&typeof GER!=='undefined'&&GER&&typeof toast==='function'){
    for(const[id,n]of agora)if(!antes.has(id)&&id!=String(ME.id))toast(n+' entrou na mesa.');
    for(const[id,n]of antes)if(!agora.has(id)&&id!=String(ME.id))toast(n+' saiu da mesa.')}
  antes=agora}
window.Presenca={
  async entrou(){
    if(typeof VIEW!=='undefined'&&VIEW)return; // janela de espectador não conta como pessoa
    const p=typeof ROLE!=='undefined'?ROLE:'';eu={id:String(ME.id),n:String(await meuNome()).slice(0,40),p:PAP[p]||'',f:foto};
    try{await CHM.track({u:eu.id,n:eu.n,p,f:foto})}catch(e){}
    desenha(false)},
  sync:()=>desenha(true),lista};
})();
