/* Zumbi aleatório (30/12/2026): cada zumbi posto na mesa sai com uma imagem diferente.
   As imagens vêm da biblioteca: pasta "Zumbis" (aba Personagens) e tudo o que estiver dentro dela, inclusive subpastas.
   O cartão aparece com essa pasta ou em campanha SFL; sem imagens ele se chama "Importar zumbis" e abre a escolha do pacote. Só mestre/admin.
   - Cartão "Zumbi aleatório" no começo da aba Personagens: arrastar põe um; tocar liga a ferramenta (cada toque no mapa põe um).
   - Sorteio sem repetir: sai sempre uma das imagens menos usadas na cena, e nunca a mesma duas vezes seguidas.
   - "Importar pacote": arquivo .json {formato:'openrpg-tokens',v:1,itens:[{n,g,t,d}]} (nome, subpasta, mime, base64).
     Entra pelo cartão, pela ferramenta ou pelo botão Adicionar da janela Tokens. Serve para levar imagens de um repositório privado à biblioteca sem publicá-las. O que já existe não entra de novo. */
(function(){
'use strict';
const PASTA='zumbis',norm=s=>String(s||'').trim().toLowerCase(),
  TIPOS=new Set(['image/webp','image/png','image/jpeg']),MAX_ITENS=300,MAX_ARQ=60e6,CAMPO='zumbi-aleatorio';
let grupo='',oculto=false,ultima=null,importando=false,desceu=null;
const gere=()=>typeof GER!='undefined'&&GER&&!(typeof VIEW!='undefined'&&VIEW);
const raiz=()=>S.fl.find(f=>f.k=='chr'&&!f.p&&norm(f.n)==PASTA)||null;
const subs=()=>{const r=raiz();return r?S.fl.filter(f=>f.p==r.id).sort((a,b)=>a.n.localeCompare(b.n)):[]};
/* a pasta e tudo abaixo dela */
function abaixo(id){const ids=new Set([id]);let n;do{n=ids.size;for(const f of S.fl)if(f.p&&ids.has(f.p))ids.add(f.id)}while(ids.size>n);return ids}
function imagens(g){const r=raiz();if(!r)return[];const ids=abaixo(g&&S.fl.some(f=>f.id==g)?g:r.id);return[...LIB.values()].filter(i=>i.k=='chr'&&i.fid&&ids.has(i.fid))}
function sorteia(){
  let L=imagens(grupo);if(!L.length)return null;
  const uso=new Map;for(const t of S.tok){const i=t.base||t.i;uso.set(i,(uso.get(i)||0)+1)}
  if(L.length>1)L=L.filter(i=>i.id!=ultima);
  const min=Math.min(...L.map(i=>uso.get(i.id)||0));L=L.filter(i=>(uso.get(i.id)||0)==min);
  return L[Math.floor(Math.random()*L.length)]}
const numero=()=>S.tok.reduce((m,t)=>{const r=/^Zumbi (\d+)$/.exec(t.n||'');return r?Math.max(m,+r[1]):m},0)+1;
function poe(x,y){
  if(!gere())return null;const i=sorteia();
  if(!i){toast('Nenhuma imagem de zumbi aqui. Use Importar pacote ou ponha imagens na pasta Zumbis.');return null}
  const n=numero(),antes=S.tok.length;ultima=i.id;addTok(i.id,x,y);if(S.tok.length==antes)return null;
  /* mesma volta do código: vai para o banco já com o nome certo e, se pedido, escondido */
  const t=S.tok[S.tok.length-1];t.n='Zumbi '+n;if(oculto)t.hid=1;ui();save();draw();return t}

/* ---------- ferramenta: um toque no mapa = um zumbi ---------- */
NUCLEO.ferramenta('zumbi',{soMestre:1,opts,
  /* só no soltar: abrir dois dedos para dar zoom não põe zumbi */
  down(p){desceu=p;drag={k:'zumbi'}},
  move(p){if(desceu&&Math.hypot(p.x-desceu.x,p.y-desceu.y)>14/S.v.z)desceu=null},
  up(){const p=desceu;desceu=null;if(!p)return;poe(p.x,p.y);refaz()}});
function opts(){
  const n=imagens(grupo).length,L=subs();
  return`<h5>Zumbi aleatório</h5><p class="m">Toque no mapa: cada toque põe um zumbi diferente. ${n} image${n==1?'m':'ns'} no sorteio.</p>
${L.length?`<label>De onde <select data-zb="grupo"><option value="">Todos misturados</option>${L.map(f=>`<option value="${esc(f.id)}" ${f.id==grupo?'selected':''}>${esc(f.n)} (${imagens(f.id).length})</option>`).join('')}</select></label>`:''}
<label><input type="checkbox" data-zb="oculto" ${oculto?'checked':''}> Nascer escondido dos jogadores</label>
<div class="q"><button data-zb="ok">Concluir</button><button data-zb="imp" ${importando?'disabled':''}>${importando?'Importando…':'Importar pacote'}</button></div>`}
const refaz=()=>{if(tool=='zumbi')try{window.opts()}catch(e){}};

/* ---------- cartão na biblioteca (parte p14_zumbi.py chama) ---------- */
const CARA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.2 4 2.5 5v3.5h9V15c1.3-1 2.5-2.4 2.5-5a7 7 0 0 0-7-7z"/><circle cx="9.2" cy="10.5" r="1.5"/><path d="M13.5 9l2.5 3M16 9l-2.5 3M9.5 15.5h5M11 14.5v2M13 14.5v2"/></svg>';
function cartao(k,grande,busca){
  if(k!='chr'||!gere()||!(raiz()||SISM==='sfl')||(busca&&!'zumbi aleatório aleatorio'.includes(norm(busca))))return'';
  const nome=imagens().length?'Zumbi aleatório':'Importar zumbis';/* sem imagens o cartão já abre a escolha do pacote */
  return`<div class="${grande?'cd':'th sc'} zb-c" draggable="true" data-zumbi="1" title="${nome}">${CARA}<span>${nome}</span></div>`}
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('[data-zumbi]');if(c)e.dataTransfer.setData('text',CAMPO)});
cv.addEventListener('drop',e=>{if(e.dataTransfer.getData('text')!==CAMPO)return;e.preventDefault();const p=w(e);poe(p.x,p.y)});

/* ---------- importar pacote ---------- */
const fi=document.createElement('input');fi.type='file';fi.id='zbfi';fi.accept='.json,application/json';fi.style.display='none';document.body.append(fi);
/* o pacote também entra pelo botão Adicionar comum da biblioteca */
$('fi').accept+=',.json,application/json';
document.addEventListener('change',e=>{if(e.target.id!='fi')return;const f=[...e.target.files].find(x=>/\.json$/i.test(x.name)||x.type=='application/json');if(!f||!gere())return;e.stopPropagation();e.target.value='';importa(f)},true);
fi.onchange=async()=>{const f=fi.files[0];fi.value='';if(f)await importa(f)};
function leBytes(b64){const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
async function importa(f){
  if(!gere()||importando)return 0;
  let P=null;try{if(f.size<=MAX_ARQ)P=JSON.parse(await f.text())}catch(e){}
  if(!P||P.formato!=='openrpg-tokens'||!Array.isArray(P.itens)||!P.itens.length||P.itens.length>MAX_ITENS){toast('Este arquivo não é um pacote de tokens.');return 0}
  importando=true;refaz();toast('Importando os zumbis. Deixe a mesa aberta.');let ruins=0;const novos=[];
  try{
    const pasta=(n,p)=>{let x=S.fl.find(q=>q.k=='chr'&&(q.p||null)==p&&norm(q.n)==norm(n));if(!x){x={id:uid(),n,k:'chr',p};S.fl.push(x)}return x.id};
    const r=pasta('Zumbis',null),tem=new Set([...LIB.values()].filter(i=>i.k=='chr').map(i=>i.fid+'|'+norm(i.n)));
    for(const i of P.itens){
      const n=typeof i?.n=='string'?i.n.trim().slice(0,100):'',g=typeof i?.g=='string'?i.g.trim().slice(0,60):'';
      if(!n||!TIPOS.has(i.t)||typeof i.d!='string'){ruins++;continue}
      const fid=g?pasta(g,r):r,k=fid+'|'+norm(n);if(tem.has(k))continue;
      try{novos.push({id:uid(),k:'chr',n,fid,b:new Blob([leBytes(i.d)],{type:i.t}),_pend:1});tem.add(k)}catch(e){ruins++}}
    save();await cloudFlush();/* as pastas entram no banco antes das imagens */
    novos.forEach(addLib);mgrid2();
    await Promise.all(novos.map(enviar));
    const ok=novos.filter(x=>LIB.has(x.id)&&!x._pend).length;
    toast(novos.length?`${ok} de ${novos.length} zumbis importados.${ruins||ok<novos.length?' Importe de novo para completar.':''}`:'Todos os zumbis deste pacote já estavam na biblioteca.');
    return ok
  }finally{importando=false;mgrid2();refaz()}}

/* ---------- cliques ---------- */
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-zumbi]');
  if(c){e.stopPropagation();if(!gere())return;if(!imagens().length){if(!importando)fi.click();return}M=null;mrender();if(innerWidth<700||innerHeight<560)dkx=false;dock();setTool('zumbi');return}
  const b=e.target.closest('#opt button[data-zb]');if(!b)return;e.stopPropagation();
  if(b.dataset.zb=='ok')setTool('sel');else if(b.dataset.zb=='imp')fi.click()
},true);
document.addEventListener('input',e=>{const t=e.target,z=t.dataset&&t.dataset.zb;if(!z)return;e.stopPropagation();
  if(z=='grupo'){grupo=t.value;refaz()}else if(z=='oculto')oculto=t.checked},true);

const st=document.createElement('style');
st.textContent='.cd.zb-c span{padding-right:4px}.zb-c svg{display:block;color:var(--a)}.cd.zb-c svg{width:56%;height:100%;margin:auto}#dr .zb-c svg{width:34px;height:34px;margin-bottom:16px}';
document.head.append(st);
window.ZUMBI={cartao,poe,importa,imagens,sorteia};
NUCLEO.aoConectar(()=>{try{dock()}catch(e){}});
})();
