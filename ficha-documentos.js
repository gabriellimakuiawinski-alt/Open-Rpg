/* O inventário de pistas é privado por jogador, separado dos dados editáveis da ficha. */
(() => {
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SAFE_IMG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
let current=null,modal=null;
async function render(container,db,camp,owner,silent=false){
 if(!container||!camp||!owner)return;
 const key=camp+':'+owner;current={key,container,db,camp,owner};
 if(!silent)container.innerHTML='<p class="m">Carregando documentos…</p>';
 try{
 const r=await db.from('campanha_documentos_publicados').select('arquivo_id,titulo,categoria').eq('campanha_id',camp).eq('estado','inventario').eq('portador_id',owner).order('publicado_em',{ascending:false});
 if(current?.container!==container||!container.isConnected)return;
 if(r.error)throw r.error;
 const rows=r.data||[];
 container.innerHTML=rows.length?rows.map(p=>`<div class="itr" style="justify-content:space-between;align-items:center;margin:8px 0"><span><b>${esc(p.titulo)}</b><small class="m" style="display:block">${esc(p.categoria||'Documento')} · 0 espaços</small></span><button type="button" data-pista-ver="${esc(p.arquivo_id)}">Abrir</button></div>`).join(''):'<p class="m">Nenhuma pista guardada. Recolha documentos encontrados na mesa.</p>';
 container.onclick=async e=>{const b=e.target.closest('[data-pista-ver]');if(!b)return;b.disabled=true;try{
   const r=await db.from('campanha_documentos_publicados').select('titulo,imagem').eq('campanha_id',camp).eq('arquivo_id',b.dataset.pistaVer).eq('estado','inventario').eq('portador_id',owner).maybeSingle();
   if(r.error)throw r.error;if(!r.data||!SAFE_IMG.test(r.data.imagem))throw Error('Este documento não está mais no inventário.');
   open(r.data);
 }catch(e){container.innerHTML='<p class="m">'+esc(e.message||e)+'</p>'}finally{b.disabled=false}};
 }catch(e){if(container.isConnected)container.innerHTML='<p class="m">Não consegui carregar as pistas: '+esc(e.message||e)+'</p>'}
}
function open(p){
 if(!modal){modal=document.createElement('dialog');modal.id='ficha-pista-modal';modal.setAttribute('aria-label','Documento do inventário');modal.style.cssText='width:min(920px,96vw);max-height:92dvh;border:1px solid #777;border-radius:10px;background:var(--papel2,#f4ecd9);color:var(--tinta,#222);padding:16px;overflow:auto';modal.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px;align-items:center"><h3></h3><button type="button">Fechar</button></div><img alt="Documento do inventário" style="display:block;width:100%;height:auto;object-fit:contain">';modal.querySelector('button').onclick=()=>modal.close();modal.addEventListener('close',()=>modal.querySelector('img').removeAttribute('src'));document.body.append(modal)}
 modal.querySelector('h3').textContent=p.titulo;modal.querySelector('img').src=p.imagem;modal.showModal();
}
setInterval(()=>{if(current?.container.isConnected&&!document.hidden&&!modal?.open)render(current.container,current.db,current.camp,current.owner,true)},8000);
window.FichaDocumentos={render};
})();
