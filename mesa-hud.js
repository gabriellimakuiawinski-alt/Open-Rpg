/* mesa-hud.js — esconder o menu (28/12/2026). Menu (⋯) > "Esconder menu": some toda a interface da mesa e fica só o mapa,
   com um botão pequeno "Mostrar menu" no canto. Vale só neste aparelho e só até recarregar (a mesa sempre abre com o menu).
   Dentro da campanha (campanha.html), avisa a casca para esconder também a lateral e o topo; a chamada continua.
   Elemento novo da interface: use a classe .fl com id, ou ponha o id na lista do CSS abaixo.
   Continuam aparecendo: avisos curtos (toast), dados rolados, cutscene, narração e o botão "Tocar" quando o navegador bloqueia a música. */
(function(){
'use strict';
let on=false,bt=null;
function muda(v){
  v=!!v;if(v===on)return;on=v;
  document.getElementById('mm').classList.add('hid');
  if(on){tmOpen=false;setTool('sel')} // sem painel aberto nem ferramenta de desenho ligada sem dar para ver
  document.documentElement.classList.toggle('mx-semhud',on);
  bt.hidden=!on;
  try{window.parent!==window&&window.parent.postMessage({tipo:'openrpg-hud',esconde:on},location.origin==='null'||location.protocol==='file:'?'*':location.origin)}catch(e){}
  draw()}
const st=document.createElement('style');st.textContent=`
html.mx-semhud .fl[id],html.mx-semhud #mx-musica:not(.bloq),html.mx-semhud #mx-ambp,html.mx-semhud #mx-cutb{display:none!important}
#mx-hud{position:fixed;right:calc(10px + env(safe-area-inset-right));bottom:calc(10px + env(safe-area-inset-bottom));z-index:12;min-height:44px;padding:10px 14px;border:1px solid #fff3;border-radius:12px;background:#0d1110;color:#fff;font:400 14px var(--corpo,system-ui);opacity:.6;cursor:pointer}
#mx-hud[hidden]{display:none}#mx-hud:hover,#mx-hud:focus-visible{opacity:1}`;document.head.append(st);
const t=setInterval(()=>{
  if(typeof MESA==='undefined'||!MESA||typeof GER==='undefined')return;
  const mm=document.getElementById('mm');if(!mm)return;clearInterval(t);
  if(typeof VIEW!='undefined'&&VIEW)return;
  bt=document.createElement('button');bt.id='mx-hud';bt.type='button';bt.hidden=true;bt.textContent='Mostrar menu';bt.onclick=()=>muda(false);document.body.append(bt);
  const b=document.createElement('button');b.setAttribute('data-mx-hud','1');b.textContent='Esconder menu';b.onclick=()=>muda(true);
  const ref=mm.querySelector('[data-a=m_fit]');ref?ref.after(b):mm.append(b);
  window.HUD={esconde:()=>muda(true),mostra:()=>muda(false),escondido:()=>on}},300);
})();
