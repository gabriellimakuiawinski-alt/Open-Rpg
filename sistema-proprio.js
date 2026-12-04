/* sistema-proprio.js — "Sistema próprio": o mestre monta o sistema e a ficha segue (Fase 4, 04/12/2026)
   A definição fica em campanhas.config.proprio (só o mestre grava a campanha):
     {nome, atributos:[{id,n,pad,min,max}], recursos:[{id,n,max:'fórmula',cor}], derivados:[{id,n,f:'fórmula'}],
      rolagens:[{n,f:'rolagem',g:'grupo'}], campos:[{n}]}
   Na ficha: f.pro = {attr:{ID:n}, rec:{ID:atual}, txt:{nome:texto}}.
   Fórmulas pelo FORMULA (formula.js): nada de eval. Variáveis: siglas dos atributos, dos derivados,
   de cada recurso (valor atual) e ID_MAX (máximo do recurso). */
(function(){
'use strict';
if(!window.FORMULA)return;
const F=window.FORMULA;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sigla=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9_]/g,'').replace(/^[0-9_]+/,'').slice(0,12);
const txt=(v,m)=>String(v??'').slice(0,m);
const num=(v,d)=>{v=+v;return isFinite(v)?v:d};
const COR=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#6dd36d';

const MODELOS={
  d20:{nome:'d20 clássico',atributos:[['FOR','Força'],['DES','Destreza'],['CON','Constituição'],['INT','Inteligência'],['SAB','Sabedoria'],['CAR','Carisma']].map(([id,n])=>({id,n,pad:10,min:1,max:30})).concat([{id:'NIVEL',n:'Nível',pad:1,min:1,max:20}]),
    derivados:[{id:'MFOR',n:'Mod. Força',f:'piso((FOR-10)/2)'},{id:'MDES',n:'Mod. Destreza',f:'piso((DES-10)/2)'},{id:'MCON',n:'Mod. Constituição',f:'piso((CON-10)/2)'},{id:'PROF',n:'Proficiência',f:'2+piso((NIVEL-1)/4)'},{id:'CA',n:'Classe de armadura',f:'10+MDES'}],
    recursos:[{id:'PV',n:'Pontos de vida',max:'8+MCON+(NIVEL-1)*(5+MCON)',cor:'#e44444'}],
    rolagens:[{n:'Ataque corpo a corpo',f:'1d20+MFOR+PROF',g:'Combate'},{n:'Ataque à distância',f:'1d20+MDES+PROF',g:'Combate'},{n:'Iniciativa',f:'1d20+MDES',g:'Combate'},{n:'Teste de Força',f:'1d20+MFOR',g:'Testes'},{n:'Teste de Destreza',f:'1d20+MDES',g:'Testes'}],
    campos:[{n:'Classe'},{n:'Raça / origem'},{n:'Antecedente'}]},
  pbta:{nome:'2d6 narrativo',atributos:[['FRIO','Frio'],['DURO','Duro'],['QUENTE','Quente'],['ESTRANHO','Estranho'],['SAGAZ','Sagaz']].map(([id,n])=>({id,n,pad:0,min:-3,max:3})),
    derivados:[],recursos:[{id:'DANO',n:'Dano',max:'6',cor:'#e44444'},{id:'XP',n:'Experiência',max:'5',cor:'#ffd23f'}],
    rolagens:[{n:'Agir sob pressão',f:'2d6+FRIO',g:'Movimentos'},{n:'Partir pra cima',f:'2d6+DURO',g:'Movimentos'},{n:'Seduzir ou manipular',f:'2d6+QUENTE',g:'Movimentos'},{n:'Abrir a mente',f:'2d6+ESTRANHO',g:'Movimentos'},{n:'Ler a situação',f:'2d6+SAGAZ',g:'Movimentos'}],
    campos:[{n:'Cartilha'},{n:'Visual'},{n:'Laços'}]},
  d100:{nome:'Porcentagem (d100)',atributos:[['FOR','Força'],['CON','Constituição'],['DES','Destreza'],['INT','Inteligência'],['POD','Poder'],['EDU','Educação']].map(([id,n])=>({id,n,pad:50,min:1,max:99})),
    derivados:[{id:'SORTE',n:'Sorte',f:'POD'}],recursos:[{id:'PV',n:'Pontos de vida',max:'piso((CON+FOR)/10)',cor:'#e44444'},{id:'SAN',n:'Sanidade',max:'POD',cor:'#44aaff'},{id:'PM',n:'Pontos de magia',max:'piso(POD/5)',cor:'#b980ff'}],
    rolagens:[{n:'Teste de Força (role menor ou igual)',f:'1d100',g:'Testes'},{n:'Teste de Sanidade',f:'1d100',g:'Testes'},{n:'Dano desarmado',f:'1d3',g:'Combate'}],
    campos:[{n:'Ocupação'},{n:'Idade'},{n:'Residência'}]}};

/* ---------- limpar e conferir a definição ---------- */
function limpa(d){d=d&&typeof d=='object'?d:{};const usados=new Set,id=(v,i,p)=>{let s=sigla(v)||(p+(i+1));while(usados.has(s))s=s.slice(0,10)+'_'+(i+1);usados.add(s);return s};
  const A=(Array.isArray(d.atributos)?d.atributos:[]).slice(0,30).map((a,i)=>{const min=num(a&&a.min,-1000),max=num(a&&a.max,1000);return{id:id(a&&a.id,i,'A'),n:txt(a&&a.n,40)||'Atributo',min:Math.min(min,max),max:Math.max(min,max),pad:Math.max(Math.min(min,max),Math.min(Math.max(min,max),num(a&&a.pad,0)))}});
  const D=(Array.isArray(d.derivados)?d.derivados:[]).slice(0,30).map((x,i)=>({id:id(x&&x.id,i,'D'),n:txt(x&&x.n,40)||'Valor',f:txt(x&&x.f,200)||'0'}));
  const R=(Array.isArray(d.recursos)?d.recursos:[]).slice(0,12).map((x,i)=>({id:id(x&&x.id,i,'R'),n:txt(x&&x.n,40)||'Recurso',max:txt(x&&x.max,200)||'0',cor:COR(x&&x.cor)}));
  const L=(Array.isArray(d.rolagens)?d.rolagens:[]).slice(0,60).map(x=>({n:txt(x&&x.n,60)||'Rolagem',f:txt(x&&x.f,200)||'1d20',g:txt(x&&x.g,30)}));
  const C=(Array.isArray(d.campos)?d.campos:[]).slice(0,20).map(x=>({n:txt(x&&x.n,40)||'Campo'}));
  return{nome:txt(d.nome,60)||'Sistema próprio',atributos:A,derivados:D,recursos:R,rolagens:L,campos:C}}
function varsPadrao(def){const v={};def.atributos.forEach(a=>v[a.id]=a.pad);def.recursos.forEach(r=>{v[r.id]=0;v[r.id+'_MAX']=0});def.derivados.forEach(d=>v[d.id]=0);return v}
function confere(def){const e=[],v=varsPadrao(def);
  def.derivados.forEach(d=>{const r=F.confere(d.f,v);if(!r.ok)e.push(`Valor "${d.n}": ${r.erro}`)});
  def.recursos.forEach(r=>{const c=F.confere(r.max,v);if(!c.ok)e.push(`Máximo de "${r.n}": ${c.erro}`)});
  def.rolagens.forEach(r=>{const c=F.confere(r.f,v,true);if(!c.ok)e.push(`Rolagem "${r.n}": ${c.erro}`)});
  return e}

/* ---------- calcular a ficha ---------- */
function calc(def,f){const p=f.pro=f.pro&&typeof f.pro=='object'?f.pro:{};p.attr=p.attr||{};p.rec=p.rec||{};p.txt=p.txt||{};
  const v={};def.atributos.forEach(a=>{let x=num(p.attr[a.id],a.pad);x=Math.max(a.min,Math.min(a.max,x));v[a.id]=x});
  def.recursos.forEach(r=>{v[r.id]=num(p.rec[r.id],0);v[r.id+'_MAX']=0});
  // derivados podem depender uns dos outros: calcula em passadas (até 5)
  const D={},err={};for(let k=0;k<5;k++){def.derivados.forEach(d=>{try{D[d.id]=F.calcula(d.f,v);v[d.id]=D[d.id];delete err[d.id]}catch(e){v[d.id]=0;err[d.id]=e.message}})}
  const R={};def.recursos.forEach(r=>{let m=0;try{m=F.calcula(r.max,v)}catch(e){err[r.id]=e.message}v[r.id+'_MAX']=m;
    if(p.rec[r.id]===undefined)p.rec[r.id]=m;R[r.id]={cur:num(p.rec[r.id],0),max:m};v[r.id]=R[r.id].cur});
  return{v,D,R,err}}

/* ---------- ficha (ficha.html) ---------- */
let defAtual=null;
const PRO={MODELOS,limpa,confere,calc,varsPadrao,
  TABS:[['g','Ficha'],['p','Rolagens'],['i','Inventário'],['n','Notas']],
  def(camp){const d=camp&&camp.config&&camp.config.proprio;return d?limpa(d):null},
  usar(d){defAtual=d},
  views:{
    g(f){const def=defAtual;if(!def)return semDef();const c=calc(def,f);
      return`<section class="card"><div class="carimbo-mod">${esc(def.nome)}</div><h2>Identificação</h2><label class=fld>Nome do personagem<input data-p="nome" value="${esc(f.nome)}"></label>
${def.campos.map((x,i)=>`<label class=fld>${esc(x.n)}<input data-p="pro.txt.c${i}" value="${esc((f.pro.txt||{})['c'+i]||'')}"></label>`).join('')}</section>
${def.recursos.length?`<section class="card"><h2>Recursos</h2>${def.recursos.map(r=>{const o=c.R[r.id];return`<div class="pro-rec"><b>${esc(r.n)}</b><div class="pro-bar"><i id="pro-b-${esc(r.id)}" style="width:${o.max>0?Math.max(0,Math.min(100,o.cur/o.max*100)):0}%;background:${r.cor}"></i></div><span><input type="number" data-p="pro.rec.${esc(r.id)}" data-n value="${o.cur}" aria-label="${esc(r.n)} atual"> / <span id="pro-m-${esc(r.id)}">${o.max}</span></span>${c.err[r.id]?`<small class="pro-err">${esc(c.err[r.id])}</small>`:''}</div>`}).join('')}</section>`:''}
${def.atributos.length?`<section class="card"><h2>Atributos</h2><div class="pro-attrs">${def.atributos.map(a=>`<label class="pro-at"><span>${esc(a.n)}</span><input type="number" min="${a.min}" max="${a.max}" data-p="pro.attr.${esc(a.id)}" data-n value="${c.v[a.id]}"><small>${esc(a.id)}</small></label>`).join('')}</div></section>`:''}
${def.derivados.length?`<section class="card"><h2>Valores calculados</h2><div class="pro-attrs">${def.derivados.map(d=>`<div class="pro-at"><span>${esc(d.n)}</span><b id="pro-d-${esc(d.id)}">${c.err[d.id]?'?':esc(c.D[d.id])}</b><small>${esc(d.id)}</small></div>`).join('')}</div></section>`:''}`},
    p(f){const def=defAtual;if(!def)return semDef();const gr=[...new Set(def.rolagens.map(r=>r.g||''))];
      return`<section class="card"><h2>Rolagens</h2>${def.rolagens.length?gr.map(g=>`${g?`<h3 class="pro-g">${esc(g)}</h3>`:''}${def.rolagens.map((r,i)=>r.g===g?`<div class="pro-rol"><button data-act="pro-rolar" data-i="${i}">Rolar</button><b>${esc(r.n)}</b><small>${esc(r.f)}</small></div>`:'').join('')}`).join(''):'<p class=m>O mestre ainda não criou rolagens.</p>'}</section>`},
    i:null,n:null},
  derive(f){const def=defAtual;if(!def)return;const c=calc(def,f);
    def.recursos.forEach(r=>{const o=c.R[r.id],b=document.getElementById('pro-b-'+r.id),m=document.getElementById('pro-m-'+r.id);if(b)b.style.width=(o.max>0?Math.max(0,Math.min(100,o.cur/o.max*100)):0)+'%';if(m)m.textContent=o.max});
    def.derivados.forEach(d=>{const e=document.getElementById('pro-d-'+d.id);if(e)e.textContent=c.err[d.id]?'?':c.D[d.id]})},
  rolar(f,i){const def=defAtual;if(!def)return null;const r=def.rolagens[+i];if(!r)return null;const c=calc(def,f);
    try{const x=F.rola(r.f,c.v);return{ok:true,n:r.n,total:x.total,texto:x.texto}}catch(e){return{ok:false,n:r.n,erro:e.message}}}};
function semDef(){return`<section class="card"><h2>Sistema próprio</h2><p class=m>O mestre ainda não montou o sistema desta campanha. Ele monta em <b>Sistema próprio</b>, na página da campanha.</p></section>`}
const st=document.createElement('style');st.textContent=`.pro-attrs{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.pro-at{display:flex;flex-direction:column;align-items:center;gap:2px;border:2px dashed var(--lapis,#8888);padding:8px;text-align:center}
.pro-at input{width:70px;text-align:center;font-size:20px}.pro-at b{font-size:22px}.pro-at small{opacity:.6;font-size:11px}
.pro-rec{display:grid;grid-template-columns:1fr;gap:4px;margin:8px 0}.pro-bar{height:10px;background:#0002;border-radius:5px;overflow:hidden}.pro-bar i{display:block;height:100%}
.pro-rec input{width:70px}.pro-err{color:#b3261e}.pro-rol{display:flex;gap:10px;align-items:center;margin:6px 0;flex-wrap:wrap}.pro-rol small{opacity:.65}.pro-g{margin:12px 0 4px;font-size:15px}`;
document.head.append(st);
window.PRO=PRO;
/* aparece como opção só para campanhas (a definição fica na campanha) */
if(window.SIS&&SIS.SISTEMAS&&!SIS.SISTEMAS.proprio)SIS.SISTEMAS.proprio={n:'Sistema próprio',d:'O mestre monta atributos, recursos, valores e rolagens; a ficha segue.',soCampanha:true};
})();
