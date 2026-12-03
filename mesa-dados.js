/* mesa-dados.js — rolagens compartilhadas: todos veem o que cada um rolou (o mestre pode rolar em segredo) */
(function(){
if(typeof sb==='undefined')return;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let nome=null;
async function meuNome(){
  if(nome)return nome;
  try{const{data}=await sb.from('profiles').select('nome').eq('id',ME.id).maybeSingle();nome=(data&&data.nome)||(ME.email||'').split('@')[0]||'Alguém'}catch(e){nome='Alguém'}
  return nome}
const secreto=()=>{const c=document.getElementById('dsec');return !!(c&&c.checked)};
/* A rolagem viaja como pedaços de texto [texto, negrito], nunca como HTML.
   Quem recebe monta o HTML escapando tudo: uma "rolagem" com <img onerror=…> vira texto.
   pedacos(): lê HTML num documento inerte (DOMParser não roda script nem carrega imagem)
   e guarda só o texto e o negrito. Serve para o que eu envio e para o formato antigo {h}. */
const LIM_TXT=300,LIM_PED=40,LIM_NOME=40;
function pedacos(html){
  const out=[];
  try{
    const d=new DOMParser().parseFromString('<body>'+String(html??'')+'</body>','text/html');
    const vai=(no,b)=>{for(const c of no.childNodes){
      if(out.length>=LIM_PED)return;
      if(c.nodeType===3){if(c.data)out.push([c.data,b?1:0])}
      else if(c.nodeType===1){const t=c.tagName;if(t==='SCRIPT'||t==='STYLE'||t==='TEMPLATE')continue;vai(c,b||t==='B'||t==='STRONG')}}};
    vai(d.body,false)}catch(e){}
  return out}
function monta(ps){
  let n=0,h='';
  for(const p of (Array.isArray(ps)?ps.slice(0,LIM_PED):[])){
    if(!Array.isArray(p))continue;
    let t=String(p[0]??'');if(n+t.length>LIM_TXT)t=t.slice(0,LIM_TXT-n);n+=t.length;
    if(t)h+=p[1]?'<b>'+esc(t)+'</b>':esc(t);
    if(n>=LIM_TXT)break}
  return h}
window.DadoHook=async function(html){
  if(!window.CHM||secreto())return;
  const p=pedacos(html);if(!p.length)return;
  // h: o mesmo conteúdo já escapado, para quem ainda está com a versão antiga em cache
  try{window.CHM.send({type:'broadcast',event:'dado',payload:{n:await meuNome(),p,h:monta(p)}})}catch(e){}};
window.DadoRx=function(p){
  if(!p||typeof logm!=='function')return;
  const h=monta(Array.isArray(p.p)?p.p:pedacos(p.h));if(!h)return;
  logm(`<span class="dn">${esc(String(p.n||'Alguém').slice(0,LIM_NOME))}</span> ${h}`,1)};
window.DadoSeguro={pedacos,monta};
// interruptor "rolagem secreta" (só quem gerencia a mesa)
const t=setInterval(()=>{
  if(typeof MESA==='undefined'||!MESA||typeof GER==='undefined')return;
  clearInterval(t);
  if(!GER)return;
  const dc=document.getElementById('dc'),log=document.getElementById('log');if(!dc||!log||document.getElementById('dsec'))return;
  const l=document.createElement('label');l.className='mrow dsec';l.innerHTML='<input type="checkbox" id="dsec"> <span>Rolagem secreta: só eu vejo</span>';
  log.before(l)},300);
})();
