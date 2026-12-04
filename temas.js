/* temas.js — aparência escolhível (Fase 4, 04/12/2026). Carregado no <head> de todas as páginas.
   Guarda neste aparelho: tema (dossie, sepia, azul, contraste) e "letras maiores".
   O tema só troca as cores do visual dossiê (variáveis do tema.css / tema-mesa.css); nada muda de lugar.
   "Letras maiores" não vale no tabletop (o mapa usa coordenadas de tela). */
(function(){
'use strict';
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const TEMAS=[
  ['dossie','Dossiê (padrão)',''],
  ['sepia','Sépia quente',':root{--tabua:#2a2018;--tabua2:#33281e;--tabua3:#3d3024;--papel:#efe0c0;--papel2:#f8ecd2;--papel3:#e2cfa6;--pasta:#d9b778;--tinta:#2a1d10;--tinta2:#5a4630;--carimbo:#a4471c;--carimbo2:#c25a28;--fita:#e8c66a;--bg:#1d1610;--p:#2a2018}body{background:#1d1610}'],
  ['azul','Azul noturno',':root{--tabua:#121a26;--tabua2:#18222f;--tabua3:#202c3c;--papel:#dfe6ee;--papel2:#eef3f8;--papel3:#c9d5e2;--pasta:#9fb5cc;--pasta2:#87a0bb;--tinta:#101a28;--tinta2:#3a4a5e;--lapis:#5d6d80;--giz:#a9b6c6;--giz2:#d5dde8;--carimbo:#2f5fa8;--carimbo2:#3d73c4;--carimbo-sombra:#1b3866;--fita:#8fc1ff;--bg:#0f1621;--p:#16202d;--a:#8fc1ff}body{background:#0f1621}'],
  ['contraste','Contraste alto',':root{--tabua:#000;--tabua2:#0a0a0a;--tabua3:#141414;--papel:#fffdf6;--papel2:#ffffff;--papel3:#efe7cf;--tinta:#000;--tinta2:#1a1a1a;--lapis:#222;--giz:#fff;--giz2:#fff;--carimbo:#c00000;--carimbo-sombra:#600;--caneta:#0033aa;--fita:#ffe14d;--bg:#000;--p:#0a0a0a;--m:#fff;--a:#ffe14d}body{background:#000}input,select,textarea{border-bottom-color:currentColor!important}:focus-visible{outline:3px solid #ffe14d!important;outline-offset:2px}']];
const mesa=/mesa\.html/.test(location.pathname);
let st=null;
function aplica(){const t=ls.get('tema')||'dossie',big=ls.get('letras_maiores')==='1',def=TEMAS.find(x=>x[0]===t)||TEMAS[0];
  if(!st){st=document.createElement('style');st.id='tema-escolhido';(document.head||document.documentElement).append(st)}
  st.textContent=def[2]+(big&&!mesa?'body{zoom:1.12}':'');
  document.documentElement.dataset.tema=def[0]}
aplica();
// o tema da página carrega depois deste arquivo: põe a escolha no fim do <head> quando ele terminar
document.addEventListener('DOMContentLoaded',()=>{if(st&&st.parentNode)document.head.append(st)});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.APARENCIA={lista:TEMAS.map(([id,n])=>({id,n})),atual:()=>ls.get('tema')||'dossie',letras:()=>ls.get('letras_maiores')==='1',
  escolhe(id){if(!TEMAS.some(x=>x[0]===id))return false;ls.set('tema',id);aplica();return true},
  letrasMaiores(on){ls.set('letras_maiores',on?'1':'0');aplica()},
  painel(){const a=this.atual();return`<div class="temas-p"><b>Aparência neste aparelho</b><div class="temas-l">${TEMAS.map(([id,n])=>`<button type="button" data-tema="${esc(id)}" aria-pressed="${id===a}" class="${id===a?'on':''}">${esc(n)}</button>`).join('')}</div>
<label class="temas-c"><input type="checkbox" data-letras ${this.letras()?'checked':''}> Letras maiores (fora da mesa)</label></div>`}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tema]');if(!b)return;APARENCIA.escolhe(b.dataset.tema);
  const p=b.closest('.temas-p');if(p)p.outerHTML=APARENCIA.painel()});
document.addEventListener('change',e=>{if(e.target&&e.target.matches&&e.target.matches('[data-letras]'))APARENCIA.letrasMaiores(e.target.checked)});
const css=document.createElement('style');css.textContent='.temas-p{display:flex;flex-direction:column;gap:8px;margin:10px 0;text-align:left}.temas-l{display:flex;flex-wrap:wrap;gap:6px}.temas-l button.on{outline:3px solid currentColor}.temas-c{display:flex;gap:8px;align-items:center}';
(document.head||document.documentElement).append(css);
})();
