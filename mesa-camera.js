/* mesa-camera.js — câmera suave e atalhos de teclado personalizáveis (03/12/2026, Fase 2).
   Câmera: CAMERA.ir(cx,cy,z) anima a visão até o ponto (meio segundo; instantâneo com "menos movimento"/modo Leve).
     Tecla C (padrão): centraliza no token selecionado. Tecla 0: ajusta o mapa à tela, com animação.
     Mestre/admin: no menu, "Levar a câmera de todos para cá" manda a visão atual pelo canal privado (evento 'camera');
     quem recebe (na mesma cena) desliza até lá. Valores recebidos são conferidos.
   Atalhos: menu "Atalhos do teclado" lista as ações; tocar numa ação e apertar a tecla nova troca o atalho.
     Fica salvo neste aparelho (localStorage 'atalhos'). O tabletop lê ATALHOS.mapa() no lugar das teclas fixas. */
(function(){
if(typeof S==='undefined')return;
const ACOES=[['sel','Mover','v'],['laco','Laço','s'],['fog','Névoa','f'],['rul','Régua e áreas','r'],['wall','Luz e paredes','w'],['int','Interiores','i'],['lz','Luzes fixas','l'],['anot','Anotações do mestre','n'],['centro','Centralizar no token','c'],['ajustar','Ajustar à tela','0']];
const FERR=new Set(['sel','laco','fog','rul','wall','int','lz','anot']),SO_GER=new Set(['fog','wall','int','lz','anot']);
const RESERV=new Set(['escape','enter','delete','backspace','tab',' ','shift','control','alt','meta']);
let teclas={};
function carrega(){teclas={};for(const[a,,k]of ACOES)teclas[a]=k;try{const s=JSON.parse(localStorage.getItem('atalhos')||'{}');for(const a in s)if(teclas[a]!==undefined&&typeof s[a]=='string'&&s[a].length<=12)teclas[a]=s[a].toLowerCase()}catch(e){}}
carrega();
const guarda=()=>{try{localStorage.setItem('atalhos',JSON.stringify(teclas))}catch(e){}};
const nomeTecla=k=>k==' '?'Espaço':k.length==1?k.toUpperCase():k[0].toUpperCase()+k.slice(1);
const menosMov=()=>(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)||(S.q=='l')||document.documentElement.classList.contains('leve');

// ---------- câmera ----------
let anim=0;
function alvoPara(cx,cy,z){const w=cv.clientWidth,h=cv.clientHeight;return{x:w/2-cx*z,y:h/2-cy*z,z}}
function vaiPara(alvo,ms){
  cancelAnimationFrame(anim);if(typeof FITQ!=='undefined')FITQ=false;
  if(menosMov()||!ms){S.v={...alvo};draw();return}
  const a={...S.v},t0=performance.now(),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  // interpola o zoom em escala log e o ponto central em linha reta (não "balança" no caminho)
  const w=cv.clientWidth,h=cv.clientHeight,ca={x:(w/2-a.x)/a.z,y:(h/2-a.y)/a.z},cb={x:(w/2-alvo.x)/alvo.z,y:(h/2-alvo.y)/alvo.z};
  const passo=ag=>{const t=Math.min(1,(ag-t0)/ms),e=ease(t),z=Math.exp(Math.log(a.z)+(Math.log(alvo.z)-Math.log(a.z))*e),cx=ca.x+(cb.x-ca.x)*e,cy=ca.y+(cb.y-ca.y)*e;
    S.v={x:w/2-cx*z,y:h/2-cy*z,z};draw();if(t<1)anim=requestAnimationFrame(passo)};
  anim=requestAnimationFrame(passo)}
function centroTok(t){const g=S.gs||50,z=t.z||1;return{x:t.x+z*g/2,y:t.y+z*g/2}}
window.CAMERA={
  ir(cx,cy,z,ms){vaiPara(alvoPara(cx,cy,z||S.v.z),ms==null?520:ms)},
  centralizar(){const o=sel||selM;if(!o){if(typeof toast=='function')toast('Selecione um token ou mapa para centralizar.');return false}
    let c;try{const r=RC(o);c={x:r.x+r.w/2,y:r.y+r.h/2}}catch(e){c=centroTok(o)}CAMERA.ir(c.x,c.y,Math.max(S.v.z,.8));return true},
  ajustar(){const v0={...S.v};fit();const alvo={...S.v};S.v=v0;vaiPara(alvo,520)},
  levarTodos(){
    if(typeof GER=='undefined'||!GER||!window.CHM)return;
    const w=cv.clientWidth,h=cv.clientHeight,v=S.v,r=n=>Math.round(n*100)/100;
    try{CHM.send({type:'broadcast',event:'camera',payload:{c:S.cur,x:r((w/2-v.x)/v.z),y:r((h/2-v.y)/v.z),z:r(v.z)}})}catch(e){}
    if(typeof toast=='function')toast('Câmera de todos levada para cá.')},
  rx(p){
    if(!p||typeof p!=='object'||(typeof GER!=='undefined'&&GER)||(typeof VIEW!=='undefined'&&VIEW))return;
    const ok=n=>typeof n=='number'&&isFinite(n)&&Math.abs(n)<1e7;
    if(String(p.c||'')!==String(S.cur)||!ok(p.x)||!ok(p.y)||!ok(p.z))return;
    const z=Math.min(8,Math.max(.05,p.z));
    // tela menor que a do mestre: mantém o mesmo pedaço do mapa à mostra
    CAMERA.ir(p.x,p.y,z,700)}};

// ---------- atalhos ----------
window.ATALHOS={
  mapa(){const m={};for(const a of FERR)if(teclas[a])m[teclas[a]]=a;return m},
  tecla:a=>teclas[a],
  acoes:()=>ACOES.map(([a,n])=>({a,n,k:teclas[a]})),
  definir(a,k){k=String(k||'').toLowerCase();if(teclas[a]===undefined||!k||RESERV.has(k)||k.length>12)return false;
    for(const b in teclas)if(b!==a&&teclas[b]===k)teclas[b]='';teclas[a]=k;guarda();return true},
  padrao(){try{localStorage.removeItem('atalhos')}catch(e){}carrega();titulos()}};
// títulos dos botões da barra ("Régua (R)") acompanham a tecla escolhida
function titulos(){for(const[a,n]of ACOES)if(FERR.has(a))document.querySelectorAll(`[data-t="${a}"]`).forEach(b=>{const base=(b.title||n).replace(/\s*\([^)]*\)\s*$/,'');b.title=teclas[a]?`${base} (${nomeTecla(teclas[a])})`:base})}
let esperando=null;
function painel(){
  let o=document.getElementById('mx-atalhos');
  if(!o){o=document.createElement('div');o.id='mx-atalhos';o.setAttribute('role','dialog');o.setAttribute('aria-label','Atalhos do teclado');
    o.style.cssText='position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center;padding:14px';
    document.body.append(o);
    o.addEventListener('click',e=>{if(e.target===o){esperando=null;o.remove();return}const b=e.target.closest('button');if(!b)return;
      if(b.dataset.fechar){esperando=null;o.remove()}else if(b.dataset.padrao){ATALHOS.padrao();esperando=null;painel()}else if(b.dataset.at){esperando=b.dataset.at;painel()}})}
  const fx=[...(typeof LIB!=='undefined'?LIB.values():[])].filter(i=>i.k=='aud'&&i.fx&&i.ky).map(i=>i.ky);
  o.innerHTML=`<div style="background:#2a2e44;border-radius:18px;padding:18px;width:min(420px,100%);max-height:88vh;overflow:auto;display:flex;flex-direction:column;gap:8px;color:#fff">
<b style="font-size:18px">Atalhos do teclado</b><small style="color:#9aa0bd">Toque numa ação e aperte a tecla nova. Vale só neste aparelho.</small>
${ATALHOS.acoes().filter(x=>!SO_GER.has(x.a)||(typeof GER!=='undefined'&&GER)).map(x=>`<button data-at="${x.a}" style="display:flex;justify-content:space-between;gap:10px;padding:10px 12px;background:${esperando==x.a?'#bb99ff33':'#343954'};border-radius:10px;color:#fff;border:0;font:inherit"><span>${x.n}</span><b>${esperando==x.a?'aperte uma tecla…':x.k?nomeTecla(x.k):'—'}</b></button>`).join('')}
${fx.length?`<small style="color:#9aa0bd">Teclas usadas por efeitos sonoros: ${fx.map(nomeTecla).join(', ')} (apertar uma delas toca o efeito e também faz o atalho).</small>`:''}
<small style="color:#9aa0bd">Fixos: Ctrl+C copia o token, Ctrl+X recorta, Ctrl+V cola (também cola imagens).</small>
<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:4px"><button data-padrao="1">Voltar ao padrão</button><button data-fechar="1">Fechar</button></div></div>`}
addEventListener('keydown',e=>{
  if(esperando){e.preventDefault();e.stopPropagation();const k=e.key.toLowerCase();
    if(k=='escape'){esperando=null;painel();return}
    if(!ATALHOS.definir(esperando,k)){if(typeof toast=='function')toast('Essa tecla não pode ser atalho.');return}
    esperando=null;titulos();painel();return}
  if(typeof VIEW!=='undefined'&&VIEW)return;
  if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(document.activeElement&&document.activeElement.tagName))return;
  if(document.getElementById('mx-atalhos'))return;
  const k=e.key.toLowerCase();
  if(teclas.centro&&k==teclas.centro){if(CAMERA.centralizar())e.preventDefault()}
  else if(teclas.ajustar&&k==teclas.ajustar){CAMERA.ajustar();e.preventDefault()}},true);

// itens no menu (⋯)
const t=setInterval(()=>{
  if(typeof MESA==='undefined'||!MESA||typeof GER==='undefined')return;
  const mm=document.getElementById('mm');if(!mm)return;clearInterval(t);titulos();
  if(!mm.querySelector('[data-mx-atalhos]')){const b=document.createElement('button');b.setAttribute('data-mx-atalhos','1');b.textContent='Atalhos do teclado';b.onclick=()=>{mm.classList.add('hid');painel()};mm.append(b)}
  if(GER&&!mm.querySelector('[data-mx-cam]')){const b=document.createElement('button');b.setAttribute('data-mx-cam','1');b.textContent='Levar a câmera de todos para cá';b.onclick=()=>{mm.classList.add('hid');CAMERA.levarTodos()};mm.append(b)}},300);
})();
