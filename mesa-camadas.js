/* mesa-camadas.js — camadas independentes e grupos de tokens (Fase 3, 04/12/2026)
   Camadas (mestre/admin, só neste aparelho): mostrar/esconder mapas, interiores, grade, tokens e névoa;
     travar mapas e tokens (não dá para tocar/arrastar sem querer). Guardado por mesa no localStorage.
   Grupos (ferramenta "Grupos", mestre/admin): toque nos tokens para pôr ou tirar do grupo. Arrastar um token do
     grupo leva os outros junto (para o jogador, só os que ele pode mover). O grupo fica no próprio token (campo g),
     então vai para o banco com o resto do token (sem SQL novo).
   Usa só os ganchos do NUCLEO. */
(function(){
'use strict';
if(typeof NUCLEO!='object'||typeof S=='undefined')return;
const CAMADAS=[['mapas','Mapas',true],['interiores','Interiores',false],['grade','Grade',false],['tokens','Tokens',true],['nevoa','Névoa (só para você)',false]];
const chave=()=>'mesa_camadas_'+(typeof MESA!='undefined'&&MESA?MESA.id:'x');
let EST={};
function carrega(){try{EST=JSON.parse(localStorage.getItem(chave())||'{}')||{}}catch(e){EST={}}aplica()}
function guarda(){try{localStorage.setItem(chave(),JSON.stringify(EST))}catch(e){}}
function aplica(){for(const[k]of CAMADAS){const e=EST[k]||{};NUCLEO.defineCamada(k,{visivel:!(typeof GER!='undefined'&&GER)||e.oculta!==true,travada:!!(typeof GER!='undefined'&&GER&&e.travada)})}}
function painelCamadas(){
  const ger=typeof GER!='undefined'&&GER;
  return`<h5>Camadas (só neste aparelho)</h5>${CAMADAS.map(([k,n,trava])=>{const e=EST[k]||{};
    return`<div class="cm-l"><span>${n}</span><button data-cm-ver="${k}" class="${e.oculta?'':'on'}" aria-pressed="${!e.oculta}">${e.oculta?'Escondida':'Visível'}</button>${trava?`<button data-cm-trava="${k}" class="${e.travada?'on':''}" aria-pressed="${!!e.travada}">${e.travada?'Travada':'Livre'}</button>`:''}</div>`}).join('')}
${ger?'':'<p class="m">Só o mestre e o admin usam as camadas.</p>'}`}

/* ---------- grupos ---------- */
let G=null; // grupo sendo montado
const novoId=()=>'g'+Math.random().toString(36).slice(2,9);
const membros=g=>S.tok.filter(t=>t.g===g);
function tokEm(p){try{return ordT().reverse().find(t=>hit(RCT(t),p))}catch(e){return null}}
function opts(){const n=G?membros(G).length:0,grupos=new Set(S.tok.map(t=>t.g).filter(Boolean));
  return`<h5>Grupos de tokens</h5><p class="m">Toque nos tokens para pôr ou tirar do grupo. Arrastar um token do grupo leva os outros junto.</p>
<p>Grupo atual: <b>${n}</b> token${n==1?'':'s'}</p>
<div class="q"><button data-gr="novo">Novo grupo</button>${n?'<button data-gr="desfaz">Desfazer este grupo</button>':''}</div>
<p class="m">${grupos.size} grupo${grupos.size==1?'':'s'} nesta cena.</p>${grupos.size?'<div class="q"><button data-gr="todos">Desfazer todos os grupos</button></div>':''}
${painelCamadas()}
<div class="q"><button data-gr="ok">Concluir</button></div>`}
NUCLEO.ferramenta('grp',{soMestre:1,opts,
  down(p){const t=tokEm(p);if(!t)return;if(!G)G=novoId();
    if(t.g===G)delete t.g;else t.g=G;
    if(G&&!membros(G).length)G=null;save();draw();refaz()},
  move(){},up(){}});
NUCLEO.botao('grp',{titulo:'Grupos e camadas',soMestre:1,svg:'<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><path d="M11 7h4a2 2 0 0 1 2 2v4"/>'});
/* refaz o painel #opt do tabletop (a função global opts(), não a deste módulo) */
const refaz=()=>{try{if(typeof window.opts=='function')window.opts()}catch(e){}};
// marcas: contorno tracejado nos tokens agrupados (só mestre/admin, fora da prévia)
NUCLEO.camada('marcas',(x,v)=>{if(typeof GER=='undefined'||!GER||(typeof VIEW!='undefined'&&VIEW))return;
  const g=S.gs||50;x.lineWidth=2/v.z;
  for(const t of S.tok){if(!t.g)continue;const w=(t.z||1)*g;x.setLineDash([6/v.z,4/v.z]);x.strokeStyle=t.g===G?'#ffd23f':'#9fd0ff';x.strokeRect(t.x-3/v.z,t.y-3/v.z,w+6/v.z,w+6/v.z)}
  x.setLineDash([])});
// arrastar um token do grupo leva os outros
NUCLEO.aoMoverToken((t,dx,dy)=>{if(!t||!t.g)return;const ger=typeof GER!='undefined'&&GER;
  for(const u of S.tok){if(u===t||u.g!==t.g)continue;if(!ger&&(typeof canMove!='function'||!canMove(u)))continue;u.x+=dx;u.y+=dy}});

/* ---------- cliques no painel ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('#opt [data-gr],#opt [data-cm-ver],#opt [data-cm-trava]');if(!b)return;e.stopPropagation();
  const d=b.dataset;
  if(d.cmVer){const e2=EST[d.cmVer]=EST[d.cmVer]||{};e2.oculta=!e2.oculta;guarda();aplica()}
  else if(d.cmTrava){const e2=EST[d.cmTrava]=EST[d.cmTrava]||{};e2.travada=!e2.travada;guarda();aplica()}
  else if(d.gr=='novo')G=novoId();
  else if(d.gr=='desfaz'){if(G)membros(G).forEach(t=>delete t.g);G=null;save()}
  else if(d.gr=='todos'){pergunta({titulo:'Grupos',texto:'Desfazer todos os grupos desta cena?',sim:'Desfazer'}).then(ok=>{if(!ok)return;S.tok.forEach(t=>delete t.g);G=null;save();draw();refaz()});return}
  else if(d.gr=='ok'){G=null;setTool('sel');return}
  draw();refaz()
},true);

const st=document.createElement('style');st.textContent=`#opt .cm-l{display:grid;grid-template-columns:1fr auto auto;gap:6px;align-items:center;margin:4px 0}#opt .cm-l button{padding:6px 10px;font-size:12px}#opt .m{color:#9aa0bd;font-size:12px}`;
document.head.append(st);
NUCLEO.aoConectar(carrega);
setTimeout(carrega,0);
window.CAMADAS={estado:()=>JSON.parse(JSON.stringify(EST)),carrega,grupoAtual:()=>G,membros};
})();
