/* mesa-voz.js — integração da chamada com a mesa (etapa F, 11/12/2026). Quando a mesa está aberta dentro da
   tela da campanha (campanha.html), a casca manda o evento 'voz-fala' com os ids das contas que estão falando.
   O token ligado à ficha dessa conta (ou o token que ela pôs, se não tiver ficha) ganha um anel verde.
   Fora da casca nada acontece. Ids que não são uuid são ignorados. */
(function(){
if(typeof NUCLEO=='undefined')return;
let fala=new Set();
const UUID=/^[0-9a-f-]{36}$/i;
addEventListener('voz-fala',e=>{
  const L=Array.isArray(e.detail)?e.detail.filter(u=>typeof u=='string'&&UUID.test(u)).slice(0,20):[];
  const novo=new Set(L);
  if(novo.size===fala.size&&[...novo].every(u=>fala.has(u)))return;
  fala=novo;try{if(typeof draw=='function')draw()}catch(x){}});
function dono(t){
  if(t.pj&&typeof PERS!='undefined'&&PERS.get){const p=PERS.get(t.pj);if(p&&p.user_id)return p.user_id}
  return null}
NUCLEO.camada('marcas',(x,v)=>{
  if(!fala.size||typeof S=='undefined'||!S.tok)return;
  const g=S.gs||50,ger=typeof GER!='undefined'&&GER;
  // token da ficha do jogador; se ele não tiver ficha na cena, o token que ele pôs
  const com=new Set();for(const t of S.tok){const d=dono(t);if(d)com.add(d)}
  x.lineWidth=4/v.z;x.strokeStyle='#3f9a4a';x.shadowColor='#3f9a4a';x.shadowBlur=12;
  for(const t of S.tok){
    if(t.hid&&!ger)continue;
    const d=dono(t)||(!com.has(t.cb)?t.cb:null);if(!d||!fala.has(d))continue;
    const w=(t.z||1)*g;x.beginPath();x.arc(t.x+w/2,t.y+w/2,w/2+5/v.z,0,Math.PI*2);x.stroke()}
  x.shadowBlur=0});
window.MESA_VOZ={falando:()=>[...fala]};
})();
