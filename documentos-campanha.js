/* Bridge Arquivo/OpenRPG. Same-origin host, no tokens passed to the editor.
   UI is convenience only: SQL RLS is the authorization boundary. */
(() => {
'use strict';
const $=s=>document.querySelector(s),CID=(new URLSearchParams(location.search).get('camp')||'').toLowerCase();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SAFE_ID=/^[a-zA-Z0-9_-]{1,100}$/,SAFE_IMG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const DRAFTS='campanha_documentos_rascunhos',PUBLISHED='campanha_documentos_publicados';
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let db,me,camp,master=false,members=[],published=[],api=null,busy=false,publishing=null;
const status=s=>$('#doc-status').textContent=s;
function checked(r){if(r.error)throw Error(r.error.message||'Falha no banco');return r.data}
const fail=e=>{status('Não consegui carregar os documentos: '+(e.message||e));};
function masterOnly(){if(!master)throw Error('Somente o mestre pode usar o Arquivo da campanha.')}
async function save(kind,item){masterOnly();if(!SAFE_ID.test(item.id))throw Error('ID inválido');checked(await db.from(DRAFTS).upsert({campanha_id:CID,tipo:kind,arquivo_id:item.id,dados:item},{onConflict:'campanha_id,tipo,arquivo_id'}))}
const adapter={
  async load(){masterOnly();const rows=checked(await db.from(DRAFTS).select('tipo,dados').eq('campanha_id',CID))||[];return {format:'arquivo-rpg',version:3,templates:rows.filter(r=>r.tipo==='template').map(r=>r.dados),docs:rows.filter(r=>r.tipo==='doc').map(r=>r.dados)}},
  saveDocument:doc=>save('doc',doc),
  saveTemplate:tpl=>save('template',tpl),
  async deleteDocument(id){masterOnly();if(!SAFE_ID.test(id))throw Error('ID inválido');checked(await db.from(DRAFTS).delete().eq('campanha_id',CID).eq('tipo','doc').eq('arquivo_id',id))},
  async publish(doc,blob){masterOnly();return publishDialog(doc,blob)}
};
async function loadPublished(silent=false){
  if(!camp||busy)return;busy=true;
  try{published=checked(await db.from(PUBLISHED).select('arquivo_id,titulo,categoria,audiencia,destinatarios,publicado_em').eq('campanha_id',CID).order('publicado_em',{ascending:false}))||[];draw();if(!silent)status(master?'As publicações são cópias independentes dos seus rascunhos.':'Documentos disponibilizados pelo mestre.')}
  catch(e){if(!silent)fail(e)}finally{busy=false}
}
function draw(){
 const list=$('#doc-list'),category=$('#doc-category'),old=category.value;
 const cats=[...new Set(published.map(p=>p.categoria).filter(Boolean))].sort();category.innerHTML='<option value="">Todas</option>'+cats.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('');category.value=cats.includes(old)?old:'';
 const q=norm($('#doc-search').value),items=published.filter(p=>(!category.value||p.categoria===category.value)&&norm(p.titulo+' '+p.categoria).includes(q));
 list.innerHTML=items.length?items.map(p=>'<article class="doc-entry"><small>'+esc(p.categoria||'Documento')+'</small><b>'+esc(p.titulo)+'</b><small>'+esc(new Date(p.publicado_em).toLocaleString('pt-BR'))+(master?' · '+(p.audiencia==='todos'?'Todos':'Selecionados ('+(p.destinatarios||[]).length+')'):'')+'</small><div class="doc-row"><button data-view="'+esc(p.arquivo_id)+'">Abrir documento</button>'+(master?'<button data-draft="'+esc(p.arquivo_id)+'">Editar rascunho</button><button data-revoke="'+esc(p.arquivo_id)+'">Retirar</button>':'')+'</div></article>').join(''):'<p class="doc-empty">'+(master?'Nenhum documento publicado com estes filtros. Abra o Arquivo para criar uma pista.':'Nenhum documento disponibilizado com estes filtros.')+'</p>';
}
async function view(id){if(!SAFE_ID.test(id))return;try{const row=checked(await db.from(PUBLISHED).select('titulo,imagem').eq('campanha_id',CID).eq('arquivo_id',id).maybeSingle());if(!row||!SAFE_IMG.test(row.imagem))throw Error('Documento não está mais disponível.');$('#doc-view-title').textContent=row.titulo;$('#doc-image').src=row.imagem;const a=$('#doc-download');a.href=row.imagem;a.download=(row.titulo.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,80)||'documento')+'.'+(row.imagem.startsWith('data:image/webp')?'webp':row.imagem.startsWith('data:image/jpeg')?'jpg':'png');$('#doc-view').showModal()}catch(e){fail(e);await loadPublished(true)}}
async function openEditor(id){
 masterOnly();$('#doc-library').hidden=true;$('#doc-editor').hidden=false;document.body.classList.add('doc-edit');
 if(!api){
   status('Conectando ao Arquivo…');const frame=$('#doc-frame'),url=new URL('../Documentos-/index.html',location.href);
   url.searchParams.set('embed','1');url.searchParams.set('openrpg','1');
   try{await new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('O Arquivo não respondeu. Confirme a publicação do GitHub Pages.')),30000);frame.onload=async()=>{try{const candidate=frame.contentWindow.Arquivo;if(!candidate?.connectCampaign)throw Error('Atualize o Arquivo para a versão com integração de campanha.');await candidate.ready;await candidate.connectCampaign(adapter);api=candidate;clearTimeout(timer);frame.onload=null;resolve()}catch(e){clearTimeout(timer);frame.onload=null;reject(e)}};frame.src=url.href});status('Arquivo conectado à campanha.')}
   catch(e){frame.onload=null;frame.removeAttribute('src');api=null;document.body.classList.remove('doc-edit');$('#doc-editor').hidden=true;$('#doc-library').hidden=false;fail(e);return}
 }
 if(id){try{await api.open(id)}catch(e){status('O rascunho original não existe mais. A publicação continua independente.')}}
}
async function closeEditor(){try{if(api)await api.flushCampaign();document.body.classList.remove('doc-edit');$('#doc-editor').hidden=true;$('#doc-library').hidden=false;await loadPublished()}catch(e){status('Rascunho ainda não salvo: '+e.message)}}
async function dataUrl(blob){
 // Preserve transparency. Keep original PNG when small, otherwise produce a high-quality WebP.
 const asUrl=b=>new Promise((res,rej)=>{const rd=new FileReader();rd.onload=()=>res(rd.result);rd.onerror=rej;rd.readAsDataURL(b)});
 if(blob.size<2900000)return asUrl(blob);
 const im=await createImageBitmap(blob);try{let scale=Math.min(1,2000/Math.max(im.width,im.height));const cv=document.createElement('canvas');for(let i=0;i<6;i++){cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);const val=cv.toDataURL('image/webp',.90);if(val.length<3900000&&SAFE_IMG.test(val))return val;scale*=.8}throw Error('A imagem é muito grande. Reduza o tamanho.') }finally{im.close()}
}
async function publishDialog(doc,blob){
 masterOnly();if(publishing)throw Error('Já há uma publicação em andamento.');if(!SAFE_ID.test(doc.id))throw Error('Documento inválido.');
 const img=await dataUrl(blob);if(!SAFE_IMG.test(img)||img.length>=4194304)throw Error('Imagem inválida ou grande demais.');
 const template=(await api.listTemplates()).find(t=>t.id===doc.tid);
 const modal=$('#doc-publish');$('#doc-publish-preview').src=img;$('#doc-publish-name').value=doc.name.slice(0,160);$('#doc-publish-form').querySelector('[value="selecionados"]').checked=true;
 $('#doc-targets').innerHTML=members.filter(m=>m.user_id!==me.id).map(m=>'<label><input type="checkbox" value="'+esc(m.user_id)+'">'+esc(m.nome||'Jogador')+'</label>').join('')||'<p>Não há outros membros na campanha.</p>';
 $('#doc-targets').hidden=false;$('#doc-publish-status').textContent='';$('#doc-publish-confirm').disabled=false;
 return new Promise((resolve,reject)=>{publishing={doc,img,category:template?.category||'Documento',resolve,reject,success:false};modal.showModal()})
}
$('#doc-publish-form').addEventListener('change',()=>{$('#doc-targets').hidden=$('#doc-publish-form').querySelector('[name=audiencia]:checked').value==='todos'});
$('#doc-publish-form').addEventListener('submit',async e=>{
 e.preventDefault();if(!publishing)return;masterOnly();const p=publishing,btn=$('#doc-publish-confirm'),audiencia=e.target.querySelector('[name=audiencia]:checked').value;
 const targets=audiencia==='todos'?[]:[...$('#doc-targets').querySelectorAll('input:checked')].map(x=>x.value);
 if(audiencia==='selecionados'&&!targets.length){$('#doc-publish-status').textContent='Escolha pelo menos um jogador, ou todos da campanha.';return}
 btn.disabled=true;$('#doc-publish-status').textContent='Salvando publicação…';
 try{checked(await db.from(PUBLISHED).upsert({campanha_id:CID,arquivo_id:p.doc.id,titulo:$('#doc-publish-name').value.trim(),categoria:p.category,imagem:p.img,audiencia,destinatarios:targets},{onConflict:'campanha_id,arquivo_id'}));p.success=true;$('#doc-publish').close();status('Documento disponibilizado.');await loadPublished(true)}
 catch(err){$('#doc-publish-status').textContent=err.message||'Falha na publicação.'}finally{btn.disabled=false}
});
$('#doc-publish').addEventListener('close',()=>{if(publishing){publishing.resolve(publishing.success);publishing=null}$('#doc-publish-preview').removeAttribute('src')});
$('#doc-publish').addEventListener('cancel',e=>{if($('#doc-publish-confirm').disabled)e.preventDefault()});
$('#doc-view').addEventListener('close',()=>{$('#doc-image').removeAttribute('src');$('#doc-download').removeAttribute('href')});
document.addEventListener('click',async e=>{const close=e.target.closest('[data-close]');if(close){if(close.dataset.close==='doc-publish'&&$('#doc-publish-confirm').disabled)return;$('#'+close.dataset.close).close();return}
 const v=e.target.closest('[data-view]');if(v)return view(v.dataset.view);
 const d=e.target.closest('[data-draft]');if(d&&master)return openEditor(d.dataset.draft);
 const b=e.target.closest('[data-revoke]');if(b&&master&&SAFE_ID.test(b.dataset.revoke)){if(!await pergunta({titulo:'Retirar documento?',texto:'Os jogadores não terão mais acesso pela campanha. Cópias já baixadas não podem ser recolhidas.',sim:'Retirar',perigo:true}))return;try{checked(await db.from(PUBLISHED).delete().eq('campanha_id',CID).eq('arquivo_id',b.dataset.revoke));await loadPublished()}catch(err){fail(err)}}});
$('#doc-search').addEventListener('input',draw);$('#doc-category').addEventListener('change',draw);$('#doc-refresh').addEventListener('click',()=>loadPublished());$('#doc-studio').addEventListener('click',()=>openEditor());$('#doc-close').addEventListener('click',closeEditor);
addEventListener('beforeunload',e=>{if(api?.campaignPending()){e.preventDefault();e.returnValue=''}});
(async()=>{try{
 if(!UUID.test(CID))throw Error('Campanha inválida.');if(!window.Mesa?.db)throw Error('Login indisponível.');db=Mesa.db;me=await Mesa.exigirLogin();
 camp=checked(await db.from('campanhas').select('id,nome,mestre_id').eq('id',CID).maybeSingle());if(!camp)throw Error('Você não participa desta campanha.');
 master=camp.mestre_id===me.id;$('#doc-camp').textContent=camp.nome;$('#doc-back').href='index.html#/c/'+CID;
 if(master){const ms=checked(await db.from('campanha_membros').select('user_id,apelido,papel').eq('campanha_id',CID))||[];const ids=ms.map(m=>m.user_id);const profiles=ids.length?checked(await db.from('profiles').select('id,nome').in('id',ids))||[]:[];members=ms.map(m=>({...m,nome:m.apelido||profiles.find(p=>p.id===m.user_id)?.nome||'Jogador'}));$('#doc-studio').hidden=false}
 $('#doc-refresh').hidden=false;$('#doc-library').hidden=false;await loadPublished();
 setInterval(()=>{if(!document.hidden&&!$('#doc-library').hidden)loadPublished(true)},12000);
 }catch(e){fail(e)}})();
})();
