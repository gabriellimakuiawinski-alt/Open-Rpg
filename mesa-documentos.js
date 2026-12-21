/* Painel de pistas dentro do tabletop. O iframe usa a sessão e as políticas do Supabase. */
(function(){
'use strict';
if(typeof sb==='undefined'||typeof VIEW==='undefined'||VIEW)return;
let painel,btn,frame,busy=false;
function abrir(){
 if(!painel){
  painel=document.createElement('dialog');painel.id='mx-documentos';painel.setAttribute('aria-label','Documentos da campanha');
  painel.innerHTML='<div class="mx-doc-top"><b>Documentos da mesa</b><button type="button" data-fechar title="Voltar ao mapa">Voltar ao mapa ×</button></div><iframe title="Biblioteca e pistas da campanha"></iframe>';
  frame=painel.querySelector('iframe');const url=new URL('documentos.html',location.href);url.searchParams.set('camp',MESA.campanha_id);url.searchParams.set('mesa',MESA.id);url.searchParams.set('embed','1');frame.src=url.href;
  painel.querySelector('[data-fechar]').onclick=()=>painel.close();
  painel.addEventListener('close',()=>conta());document.body.append(painel);
 }
 if(!painel.open)painel.showModal();
}
async function conta(){
 if(busy||!btn||document.hidden)return;busy=true;
 try{const r=await sb.from('campanha_documentos_publicados').select('arquivo_id',{count:'exact',head:true}).eq('campanha_id',MESA.campanha_id).eq('mesa_id',MESA.id).eq('estado','mesa');if(!r.error){const n=r.count||0;btn.textContent='Documentos'+(n?' · '+n:'');btn.classList.toggle('doc-pistas',n>0);btn.title=n+' pista(s) disponíveis na mesa'}}
 finally{busy=false}
}
const timer=setInterval(()=>{
 if(typeof MESA==='undefined'||!MESA||!ME)return;clearInterval(timer);if(!MESA.campanha_id)return;
 const rm=document.getElementById('rm'),mm=document.getElementById('mm');if(!rm||!mm)return;
 btn=document.createElement('button');btn.id='mesa-docs-btn';btn.type='button';btn.textContent='Documentos';btn.onclick=e=>{e.stopPropagation();abrir()};rm.append(btn);
 const menu=document.createElement('button');menu.type='button';menu.textContent='Documentos e pistas';menu.onclick=e=>{e.stopPropagation();mm.classList.add('hid');abrir()};mm.prepend(menu);
 const style=document.createElement('style');style.textContent='#mesa-docs-btn{width:100%;margin-top:4px;justify-content:center;font-size:12px;padding:7px 8px}#mesa-docs-btn.doc-pistas{border-color:#e2c782;color:#f9e2a3}#mx-documentos{position:fixed;inset:0;width:min(1120px,calc(100vw - 20px));height:min(850px,calc(100dvh - 20px));max-width:none;max-height:none;padding:0;margin:auto;background:#17201d;border:1px solid #ffffff38;border-radius:12px;color:#eee;overflow:hidden}#mx-documentos::backdrop{background:#000a}#mx-documentos .mx-doc-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;background:#121a18;height:49px}#mx-documentos iframe{width:100%;height:calc(100% - 49px);display:block;border:0;background:#17201d}@media(max-width:600px){#mx-documentos{width:100vw;height:100dvh;border-radius:0}#mesa-docs-btn{font-size:11px;padding:5px}}';document.head.append(style);
 conta();setInterval(conta,5000);
},250);
})();
