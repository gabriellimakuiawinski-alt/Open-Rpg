/* mesa-janelas.js — janelas redimensionáveis, aparência e tutorial no tabletop (Fase 4, 04/12/2026)
   - Painéis da mesa (música, opções da ferramenta, dados, token) ganham alça para mudar o tamanho (computador)
     e botões "menor/maior" (celular, no menu). O tamanho fica salvo neste aparelho.
   - Menu: "Aparência" (temas.js) e "Ver o tutorial" (tutorial.js). O tutorial abre sozinho na primeira vez. */
(function(){
'use strict';
if(typeof NUCLEO!='object')return;
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const JAN=['mp','opt','dc','tm'];
function tamanhos(){try{return JSON.parse(ls.get('mesa_janelas')||'{}')||{}}catch(e){return{}}}
function aplica(){const T=tamanhos();for(const id of JAN){const el=document.getElementById(id);if(!el)continue;el.classList.add('mx-redim');const t=T[id];
  if(t&&t.w>=200&&t.h>=120){el.style.width=Math.min(t.w,innerWidth-16)+'px';el.style.height=Math.min(t.h,innerHeight-80)+'px'}else{el.style.width='';el.style.height=''}}}
let gt=0;const ro=typeof ResizeObserver=='function'?new ResizeObserver(es=>{clearTimeout(gt);gt=setTimeout(()=>{const T=tamanhos();
  for(const e of es){const el=e.target;if(!el.classList.contains('hid')&&el.dataset.mxMexeu){const r=el.getBoundingClientRect();if(r.width>=200&&r.height>=120)T[el.id]={w:Math.round(r.width),h:Math.round(r.height)}}}
  ls.set('mesa_janelas',JSON.stringify(T))},300)}):null;
function liga(){for(const id of JAN){const el=document.getElementById(id);if(!el||el.dataset.mxJan)continue;el.dataset.mxJan='1';
  // só grava depois que a pessoa puxar a alça (o tabletop também muda o tamanho sozinho)
  el.addEventListener('pointerdown',e=>{const r=el.getBoundingClientRect();if(e.clientX>r.right-22&&e.clientY>r.bottom-22)el.dataset.mxMexeu='1'});ro&&ro.observe(el)}aplica()}
function escala(k){const T=tamanhos();for(const id of JAN){const el=document.getElementById(id);if(!el)continue;const r=el.getBoundingClientRect(),w=(T[id]&&T[id].w)||r.width||300,h=(T[id]&&T[id].h)||r.height||300;
  T[id]={w:Math.max(200,Math.round(w*k)),h:Math.max(120,Math.round(h*k))}}ls.set('mesa_janelas',JSON.stringify(T));aplica()}
function restaura(){ls.del('mesa_janelas');aplica()}

/* ---------- tutorial da mesa ---------- */
function passos(){const ger=typeof GER!='undefined'&&GER,dono=typeof DONO!='undefined'&&DONO;
  return[
    {sel:'#rmb',titulo:'A sala',texto:'Aqui fica a cena aberta, quem está conectado e, para o mestre, o botão de mostrar a cena aos jogadores.'},
    {sel:'#tb',titulo:'Ferramentas',texto:ger?'Mover, névoa, régua e áreas, paredes e luz, interiores, luzes fixas, grupos e som no mapa. Passe o dedo ou o mouse para ver o nome de cada uma.':'Mover tokens e medir com a régua. Toque num token seu para arrastar.'},
    {sel:'[data-t="rul"]',titulo:'Régua e áreas',texto:'Arraste no mapa para medir. No painel dá para escolher linha, esfera, cone ou cubo e ver quem é atingido.'},
    {sel:'#dcb',titulo:'Dados',texto:'Role qualquer dado ou uma conta como 2d6+3. Todo mundo vê o resultado (o mestre pode rolar escondido).'},
    dono?{sel:'#mpb',titulo:'Música e ambientação',texto:'Toque músicas para todos (arquivo ou link do YouTube), efeitos sonoros e, em Ambientação, clima, hora do dia e sons de fundo.'}:null,
    {sel:'#dk [data-a="dm"]',titulo:'Menu',texto:'Mapas e cenas, tokens, histórico da mesa, atalhos, aparência e este tutorial de novo.'},
    {sel:'#dk',titulo:'Biblioteca',texto:ger?'Suas imagens e mapas: arraste para a mesa.':'Imagens que você pode usar (se o mestre permitir).'}].filter(Boolean)}
function tutorial(forcar){if(!window.TUTORIAL)return;TUTORIAL.inicia('mesa',passos(),{forcar})}

/* ---------- menu ---------- */
function menu(){const mm=document.getElementById('mm');if(!mm||mm.querySelector('[data-mx-jan]'))return;
  const mk=(t,f)=>{const b=document.createElement('button');b.setAttribute('data-mx-jan','1');b.textContent=t;b.onclick=()=>{mm.classList.add('hid');f()};return b};
  const alvo=mm.querySelector('[data-a=m_vw]');const L=[mk('Aparência e janelas',painel),mk('Ver o tutorial',()=>tutorial(true))];
  L.forEach(b=>alvo?alvo.before(b):mm.append(b))}
function painel(){let o=document.getElementById('mx-apar');if(o)o.remove();o=document.createElement('div');o.id='mx-apar';o.setAttribute('role','dialog');o.setAttribute('aria-label','Aparência e janelas');
  o.innerHTML=`<div class="ap-b">${window.APARENCIA?APARENCIA.painel():''}<b>Janelas da mesa</b><p class="m">No computador, puxe o canto de baixo à direita de um painel para mudar o tamanho.</p>
<div class="q"><button data-ap="menor">Painéis menores</button><button data-ap="maior">Painéis maiores</button><button data-ap="padrao">Tamanho padrão</button></div><div class="q"><button data-ap="fechar">Fechar</button></div></div>`;
  document.body.append(o);o.addEventListener('click',e=>{if(e.target===o){o.remove();return}const b=e.target.closest('[data-ap]');if(!b)return;const k=b.dataset.ap;
    if(k=='fechar')o.remove();else if(k=='menor')escala(.85);else if(k=='maior')escala(1.15);else restaura()})}
const st=document.createElement('style');st.textContent=`.mx-redim{resize:both;overflow:auto;min-width:200px;min-height:120px;max-width:calc(100vw - 16px);max-height:calc(100vh - 80px)}
#mx-apar{position:fixed;inset:0;z-index:70;background:#0009;display:flex;align-items:center;justify-content:center;padding:12px}#mx-apar .ap-b{background:#2a2e44;color:#fff;border-radius:16px;padding:16px;width:min(420px,100%);display:flex;flex-direction:column;gap:8px}
#mx-apar .m{color:#9aa0bd;font-size:13px;margin:0}#mx-apar .q{display:flex;gap:6px;flex-wrap:wrap}`;
document.head.append(st);
const t0=setInterval(()=>{if(typeof MESA=='undefined'||!MESA||typeof GER=='undefined'||(typeof VIEW!='undefined'&&VIEW))return;clearInterval(t0);liga();menu();
  // primeira vez: espera a mesa aparecer
  setTimeout(()=>{if(!document.querySelector('#mx-pick:not(.hid)'))tutorial(false)},1200)},300);
window.JANELAS={aplica,escala,restaura,tutorial,passos};
})();
