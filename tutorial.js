/* tutorial.js — tutorial interativo (Fase 4, 04/12/2026)
   TUTORIAL.inicia(chave, passos, {forcar}) mostra um balão de cada vez, apontando para um elemento da tela
   (passo = {sel, titulo, texto}). Passo cujo elemento não está na tela é pulado. Botões Voltar, Próximo e Pular.
   Abre sozinho só uma vez por aparelho (localStorage 'tutorial_<chave>'); "forcar" abre de novo.
   Esc fecha; setas mudam de passo. Respeita "menos movimento". Texto sempre como texto. */
(function(){
'use strict';
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
let atual=null;
function visivel(el){if(!el)return false;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.display!='none'&&s.visibility!='hidden'}
function fecha(fim){if(!atual)return;const a=atual;atual=null;a.o.remove();removeEventListener('keydown',a.tecla,true);removeEventListener('resize',a.pos);ls.set('tutorial_'+a.chave,'1');if(a.foco&&a.foco.focus)try{a.foco.focus()}catch(e){}}
function mostra(i,dir){const a=atual;if(!a)return;
  while(i>=0&&i<a.P.length&&!visivel(document.querySelector(a.P[i].sel)))i+=dir||1;
  if(i<0)i=a.P.findIndex(p=>visivel(document.querySelector(p.sel)));
  if(i<0||i>=a.P.length){fecha(true);return}
  a.i=i;const p=a.P[i],el=document.querySelector(p.sel),o=a.o;
  o.querySelector('.tu-t').textContent=p.titulo||'';o.querySelector('.tu-x').textContent=p.texto||'';
  const vis=a.P.map((q,j)=>visivel(document.querySelector(q.sel))?j:-1).filter(j=>j>=0);
  o.querySelector('.tu-n').textContent=(vis.indexOf(i)+1)+' de '+vis.length;
  o.querySelector('[data-tu=volta]').disabled=vis.indexOf(i)<=0;
  o.querySelector('[data-tu=prox]').textContent=vis.indexOf(i)==vis.length-1?'Terminar':'Próximo';
  try{el.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}catch(e){}
  a.el=el;a.pos();o.querySelector('[data-tu=prox]').focus()}
function posiciona(){const a=atual;if(!a||!a.el)return;const r=a.el.getBoundingClientRect(),o=a.o,b=o.querySelector('.tu-b'),f=o.querySelector('.tu-f'),m=6;
  f.style.left=(r.left-m)+'px';f.style.top=(r.top-m)+'px';f.style.width=(r.width+m*2)+'px';f.style.height=(r.height+m*2)+'px';
  const bw=Math.min(320,innerWidth-24);b.style.width=bw+'px';const bh=b.offsetHeight;
  let top=r.bottom+14;if(top+bh>innerHeight-10)top=r.top-bh-14;if(top<10)top=Math.max(10,Math.min(innerHeight-bh-10,r.top+r.height/2-bh/2));
  let left=r.left+r.width/2-bw/2;left=Math.max(12,Math.min(innerWidth-bw-12,left));b.style.top=top+'px';b.style.left=left+'px'}
window.TUTORIAL={
  inicia(chave,P,opc){opc=opc||{};if(!opc.forcar&&ls.get('tutorial_'+chave)==='1')return false;if(atual)fecha();
    const o=document.createElement('div');o.className='tu';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Tutorial');
    o.innerHTML='<div class="tu-f"></div><div class="tu-b"><b class="tu-t"></b><p class="tu-x"></p><div class="tu-r"><small class="tu-n"></small><span class="tu-sp"></span><button data-tu="pula">Pular</button><button data-tu="volta">Voltar</button><button data-tu="prox" class="on">Próximo</button></div></div>';
    document.body.append(o);
    atual={chave,P:(P||[]).filter(p=>p&&p.sel),o,i:0,el:null,pos:posiciona,foco:document.activeElement,
      tecla:e=>{if(!atual)return;if(e.key=='Escape'){e.preventDefault();fecha()}else if(e.key=='ArrowRight'){e.preventDefault();mostra(atual.i+1,1)}else if(e.key=='ArrowLeft'){e.preventDefault();mostra(atual.i-1,-1)}}};
    o.addEventListener('click',e=>{const b=e.target.closest('[data-tu]');if(!b)return;const k=b.dataset.tu;if(k=='pula')fecha();else if(k=='volta')mostra(atual.i-1,-1);else mostra(atual.i+1,1)});
    addEventListener('keydown',atual.tecla,true);addEventListener('resize',atual.pos);mostra(0,1);return true},
  fecha,aberto:()=>!!atual,passo:()=>atual?atual.i:-1,
  jaViu:chave=>ls.get('tutorial_'+chave)==='1'};
const st=document.createElement('style');st.textContent=`.tu{position:fixed;inset:0;z-index:200}
.tu-f{position:fixed;border-radius:8px;box-shadow:0 0 0 4px #ffd23f,0 0 0 100vmax #000a;transition:all .25s;pointer-events:none}
.tu-b{position:fixed;background:#f3ecd8;color:#1f1b16;border-radius:6px;padding:14px;box-shadow:0 14px 30px -8px #000;font:15px/1.45 var(--corpo,system-ui);display:flex;flex-direction:column;gap:6px}
.tu-b .tu-t{font:400 18px var(--maq,serif)}.tu-b p{margin:0}.tu-r{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.tu-sp{flex:1}
.tu-b button{background:#d6caa8;color:#1f1b16;border:0;border-radius:4px;padding:8px 12px;font:400 14px var(--maq,serif);cursor:pointer}.tu-b button.on{background:#b3261e;color:#fff}.tu-b button:disabled{opacity:.4}
@media (prefers-reduced-motion: reduce){.tu-f{transition:none}}`;
document.head.append(st);
})();
