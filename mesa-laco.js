/* mesa-laco.js — laço: seleciona vários tokens de uma vez (30/12/2026). window.LACO.
   Ferramenta "Laço" (tecla S), para mestre, admin e jogadores (o jogador só pega o que pode mover).
   - Arrastar no mapa desenha o laço; ao soltar, entram os tokens cujo centro ficou dentro. Shift junta com o que já estava.
   - Toque num token põe ou tira da seleção; toque no vazio limpa.
   - Arrastar um token selecionado leva todos. Dois dedos continuam dando zoom.
   - Painel: esconder, travar e agrupar (mestre/admin); excluir (o que a pessoa pode excluir).
   Quem está num grupo (mesa-camadas.js) entra com o grupo inteiro. A seleção é só deste aparelho e guarda ids:
   desfazer e tempo real trocam os objetos dos tokens. */
(function(){
'use strict';
if(typeof NUCLEO!='object'||typeof S=='undefined')return;
let SEL=new Set,ato=null;/* ato: {k:'laco',p:[[x,y]],a:pontoInicial,mais} ou {k:'move',u:ultimoPonto,mv} */
const ger=()=>typeof GER!='undefined'&&GER;
const livre=()=>!NUCLEO.travada('tokens')&&NUCLEO.visivel('tokens');
const pega=t=>canMove(t);
const lista=()=>S.tok.filter(t=>SEL.has(t.id)&&pega(t));
const centro=t=>{const m=(t.z||1)*S.gs/2;return[t.x+m,t.y+m]};
function dentro(P,x,y){let d=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[c,e]=P[j];if((b>y)!=(e>y)&&x<(c-a)*(y-b)/(e-b)+a)d=!d}return d}
/* o grupo entra e sai inteiro */
const comGrupo=t=>t.g?S.tok.filter(u=>u.g===t.g&&pega(u)):[t];
const refaz=()=>{if(tool=='laco')try{window.opts()}catch(e){}};
function fecha(){if(ato&&ato.k=='move'&&ato.mv)save();ato=null}

NUCLEO.ferramenta('laco',{opts,
  down(p){
    sel=selM=null;tmOpen=false;ui();
    const t=livre()?TOQUE.token(p):null;
    ato=t&&SEL.has(t.id)&&pega(t)?{k:'move',t,a:p,u:p}:{k:'laco',t,a:p,p:[[p.x,p.y]]};drag={k:'laco'}},
  move(p){
    if(!ato)return;
    if(!ato.mv){if(Math.hypot(p.x-ato.a.x,p.y-ato.a.y)<6/S.v.z)return;ato.mv=1}
    if(ato.k=='move'){const dx=p.x-ato.u.x,dy=p.y-ato.u.y;ato.u=p;for(const t of lista()){t.x+=dx;t.y+=dy}sync();return}
    const u=ato.p[ato.p.length-1];if(Math.hypot(p.x-u[0],p.y-u[1])>=3/S.v.z)ato.p.push([p.x,p.y])},
  up(){
    const a=ato;if(!a)return;
    if(a.k=='move'&&a.mv){fecha();draw();return}
    ato=null;
    if(!a.mv){
      if(!a.t)SEL.clear();
      else if(!pega(a.t))toast(a.t.lk?'Token travado pelo mestre.':'O mestre travou o movimento dos jogadores.');
      else{const tira=SEL.has(a.t.id);for(const t of comGrupo(a.t))tira?SEL.delete(t.id):SEL.add(t.id)}
    }else{
      if(!shift)SEL.clear();
      if(livre())for(const t of S.tok)if(pega(t)&&dentro(a.p,...centro(t)))for(const u of comGrupo(t))SEL.add(u.id)}
    draw();refaz()}});
let shift=false;
for(const n of['pointerdown','pointerup','keydown','keyup'])addEventListener(n,e=>{shift=!!e.shiftKey},true);

function opts(){
  const L=lista(),n=L.length,b=(k,t)=>`<button data-lc="${k}">${t}</button>`;
  return`<h5>Laço</h5><p class="m">${n?`<b>${n}</b> token${n==1?' selecionado':'s selecionados'}. Arraste um deles para mover ${n==1?'':'todos'}.`:'Desenhe em volta dos tokens. Toque num token para pôr ou tirar.'}</p>
<div class="g2">${n?(ger()?b('hid',L.every(t=>t.hid)?'Mostrar':'Esconder')+b('lk',L.every(t=>t.lk)?'Destravar':'Travar')+(n>1?b('g',umGrupo(L)?'Desagrupar':'Agrupar'):''):'')+(L.some(canDelTok)?b('del','Excluir'):'')+b('limpa','Limpar'):''}${b('ok','Concluir')}</div>`}
const umGrupo=L=>!!L[0].g&&L.every(t=>t.g===L[0].g);
function acao(k){
  const L=lista();
  if(k=='ok'){setTool('sel');return}
  if(k=='limpa'){SEL.clear();draw();refaz();return}
  if(!L.length)return refaz();
  if(k=='del'){
    const D=L.filter(canDelTok),n=D.length;if(!n)return;
    const ids=new Set(D.map(t=>t.id)),cena=S.cur;
    pergunta({titulo:'Laço',texto:`Excluir ${n} token${n==1?'':'s'} desta cena?`,sim:'Excluir'}).then(ok=>{if(!ok||S.cur!==cena)return;S.tok=S.tok.filter(t=>!ids.has(t.id));ids.forEach(i=>SEL.delete(i));ui();save();draw();refaz()});return}
  if(!ger())return;
  if(k=='hid'||k=='lk'){const v=L.every(t=>t[k])?0:1;L.forEach(t=>t[k]=v)}
  else if(k=='g'){if(umGrupo(L))L.forEach(t=>delete t.g);else{const g='g'+Math.random().toString(36).slice(2,9);L.forEach(t=>t.g=g)}}
  ui();save();draw();refaz()}
document.addEventListener('click',e=>{const b=e.target.closest('#opt [data-lc]');if(!b)return;e.stopPropagation();acao(b.dataset.lc)},true);
addEventListener('keydown',e=>{
  if(tool!='laco'||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||document.querySelector('#pg-fundo'))return;
  if(e.key=='Delete'&&SEL.size){e.stopImmediatePropagation();e.preventDefault();acao('del')}
  else if(e.key=='Escape'&&SEL.size&&!M){e.stopImmediatePropagation();SEL.clear();draw();refaz()}},true);

/* contorno dos selecionados e o laço sendo desenhado */
NUCLEO.camada('marcas',(x,v)=>{
  if(typeof VIEW!='undefined'&&VIEW)return;
  if(ato&&(!drag||drag.k!='laco'))fecha();/* o segundo dedo virou zoom no meio do gesto */
  if(tool!='laco'){SEL.clear();return}
  const g=S.gs;x.lineWidth=2.5/v.z;x.strokeStyle='#ffd23f';x.fillStyle='#ffd23f26';
  for(const t of lista()){const w=(t.z||1)*g,f=3/v.z;x.fillRect(t.x-f,t.y-f,w+2*f,w+2*f);x.strokeRect(t.x-f,t.y-f,w+2*f,w+2*f)}
  if(ato&&ato.k=='laco'&&ato.mv){x.beginPath();ato.p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill();x.stroke()}});

NUCLEO.botao('laco',{titulo:'Laço (S)',svg:'<path d="M12 4c5 0 9 2.500 9 6s-4 6-9 6-9-2.500-9-6 4-6 9-6z" stroke-dasharray="3.500 3"/><path d="M7 15c-2 1-2 3.500 0 4s2.500 2 1 3"/>'.replace(/500/g,'5')});
/* logo abaixo de Mover */
const arruma=()=>{const b=document.querySelector('#tb [data-t="laco"]'),s=document.querySelector('#tb [data-t="sel"]');if(b&&s)s.after(b)};
document.readyState=='loading'?addEventListener('DOMContentLoaded',arruma):arruma();
/* tela baixa (celular deitado, notebook pequeno): a barra não cabia numa coluna e os botões de cima e de baixo saíam da tela */
const st=document.createElement('style');
st.textContent=`@media(max-height:740px){#tb{display:grid;grid-template-columns:1fr 1fr}#tb hr{display:none}}
@media(max-height:740px) and (min-width:701px){#opt,#mp{right:128px}}
@media(max-height:480px) and (min-width:701px){#tb{top:72px;transform:none;padding:4px}#tb button{width:36px;height:36px;min-height:0}#opt{top:72px;transform:none;max-height:calc(100vh - 150px)}#opt,#mp{right:100px}}
@media(max-height:380px) and (min-width:701px){#tb{top:66px;grid-template-columns:1fr 1fr 1fr}#tb button{width:32px;height:32px}#opt,#mp{right:132px}}`;
document.head.append(st);
window.LACO={ids:()=>lista().map(t=>t.id),limpa(){SEL.clear();draw();refaz()}};
})();
