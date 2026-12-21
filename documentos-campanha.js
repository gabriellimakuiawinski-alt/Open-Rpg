/* Documentos da campanha: biblioteca privada, pistas na mesa e posse exclusiva. */
(() => {
'use strict';
const $=s=>document.querySelector(s),query=new URLSearchParams(location.search),CID=(query.get('camp')||'').toLowerCase(),MID=(query.get('mesa')||'').toLowerCase();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SAFE_ID=/^[a-zA-Z0-9_-]{1,100}$/,SAFE_IMG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const DRAFTS='campanha_documentos_rascunhos',PUBLISHED='campanha_documentos_publicados';
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let db,me,camp,master=false,members=[],tables=[],published=[],drafts=[],pinned=new Set(),api=null,busy=false,acting=false,publishing=null,viewing=null,folderItem=null,passItem=null,tab='mesa';
const closedFolders=new Set();
const status=s=>$('#doc-status').textContent=s;
function checked(r){if(r.error)throw Error(r.error.message||'Falha no banco');return r.data}
const fail=e=>status('Não consegui concluir: '+(e.message||e));
function masterOnly(){if(!master)throw Error('Somente o mestre pode usar o Arquivo da campanha.')}
const getPub=id=>published.find(p=>p.arquivo_id===id);
const getDraft=id=>drafts.find(p=>p.arquivo_id===id);
const memberName=id=>members.find(m=>m.user_id===id)?.nome||'Jogador';
const tableName=id=>tables.find(t=>t.id===id)?.nome||'Mesa indisponível';
const myOwn=p=>p?.estado==='inventario'&&p.portador_id===me.id;
const boardURL=()=> 'quadro.html?camp='+encodeURIComponent(CID);
const btn=(attr,id,label,primary=false)=>`<button type="button" ${attr}="${esc(id)}"${primary?' class="doc-primary"':''}>${label}</button>`;
if(query.get('embed')==='1')document.body.classList.add('doc-embedded');
async function save(kind,item){masterOnly();if(!SAFE_ID.test(item.id))throw Error('ID inválido');checked(await db.from(DRAFTS).upsert({campanha_id:CID,tipo:kind,arquivo_id:item.id,dados:item},{onConflict:'campanha_id,tipo,arquivo_id'}))}
const adapter={
  async load(){masterOnly();const rows=checked(await db.from(DRAFTS).select('tipo,dados').eq('campanha_id',CID))||[];return {format:'arquivo-rpg',version:3,templates:rows.filter(r=>r.tipo==='template').map(r=>r.dados),docs:rows.filter(r=>r.tipo==='doc').map(r=>r.dados)}},
  saveDocument:doc=>save('doc',doc),
  saveTemplate:tpl=>save('template',tpl),
  async deleteDocument(id){masterOnly();if(!SAFE_ID.test(id))throw Error('ID inválido');checked(await db.from(DRAFTS).delete().eq('campanha_id',CID).eq('tipo','doc').eq('arquivo_id',id))},
  async publish(doc,blob){masterOnly();return publishDialog(doc,blob)}
};
async function load(silent=false){
 if(!camp||busy)return;busy=true;
 try{
  const jobs=[db.from(PUBLISHED).select('arquivo_id,titulo,categoria,audiencia,destinatarios,publicado_em,estado,mesa_id,portador_id').eq('campanha_id',CID).order('publicado_em',{ascending:false}),db.from('quadro_itens').select('documento_arquivo_id').eq('campanha_id',CID).not('documento_arquivo_id','is',null)];
  if(master)jobs.push(db.from(DRAFTS).select('arquivo_id,nome:dados->>name,pasta:dados->>folder,tid:dados->>tid,atualizado_em').eq('campanha_id',CID).eq('tipo','doc').order('atualizado_em',{ascending:false}));
  const results=await Promise.all(jobs);
  published=checked(results[0])||[];pinned=new Set((checked(results[1])||[]).map(r=>r.documento_arquivo_id));
  if(master)drafts=checked(results[2])||[];
  if(viewing&&!getPub(viewing))$('#doc-view').close();
  draw();if(!silent)status(master?'Biblioteca privada: organize as pistas por local e escolha quando colocá-las na mesa.':'As pistas recolhidas ficam no seu inventário, sem ocupar espaço.');
 }catch(e){if(!silent)fail(e)}finally{busy=false}
}
function renderTabs(){
 const areas=master?[['biblioteca','Biblioteca'],['mesa','Na mesa'],['inventario','Com jogadores']]:[['mesa','Na mesa'],['inventario','Meu inventário']];
 if(published.some(p=>p.estado==='legado'))areas.push(['legado','Publicações anteriores']);
 if(!areas.some(([k])=>k===tab))tab=areas[0][0];
 $('#doc-tabs').innerHTML=areas.map(([key,label])=>`<button type="button" data-tab="${key}" aria-selected="${tab===key}">${label}${key==='biblioteca'?' · '+drafts.length:key==='mesa'?' · '+published.filter(p=>p.estado==='mesa'&&(!MID||p.mesa_id===MID)).length:key==='inventario'?' · '+published.filter(p=>p.estado==='inventario').length:''}</button>`).join('');
}
function stateLabel(p){return !p?'Não encontrada':p.estado==='mesa'?'Na mesa · '+tableName(p.mesa_id):p.estado==='inventario'?'Com '+memberName(p.portador_id):'Publicação anterior'}
function card(p,d){
 const id=d?.arquivo_id||p.arquivo_id,name=d?.nome||p?.titulo||'Sem título',state=p?.estado||'secreto';
 let actions='';
 if(master){
   if(p)actions+=btn('data-view',id,'Ver cópia');
   if(d)actions+=btn('data-draft',id,'Editar')+btn('data-folder',id,'Mover de pasta')+btn('data-place',id,p?.estado==='mesa'?'Recolocar na mesa':'Colocar na mesa',true);
   else if(p)actions+=btn('data-replace',id,'Colocar cópia na mesa',true);
   if(p)actions+=btn('data-revoke',id,'Retirar');
 }else{
   actions+=btn('data-view',id,'Abrir');
   if(p.estado==='mesa')actions+=btn('data-claim',id,'Guardar no inventário',true);
   if(myOwn(p))actions+=btn('data-pass',id,'Passar')+btn('data-return',id,'Devolver à mesa')+(pinned.has(id)?`<a href="${esc(boardURL())}">No quadro ↗</a>`:btn('data-pin',id,'Fixar no quadro'));
 }
 return `<article class="doc-entry"><small>${esc(p?.categoria||'Documento')}${d?.pasta&&tab!=='biblioteca'?' · '+esc(d.pasta):''}</small><b>${esc(name)}</b><span class="doc-state ${esc(state)}">${esc(master?stateLabel(p):p.estado==='mesa'?tableName(p.mesa_id):p.estado==='inventario'?'Meu inventário · 0 espaços':'Compartilhado')}</span>${pinned.has(id)?'<small>Também está no quadro público</small>':''}<div class="doc-row">${actions}</div></article>`;
}
function draw(){
 renderTabs();const list=$('#doc-list'),q=norm($('#doc-search').value),selectedTable=$('#doc-table').value;
 const lib=master&&tab==='biblioteca';$('#doc-table-label').hidden=tab!=='mesa';$('#doc-folder-label').hidden=!lib;$('#doc-category-label').hidden=lib;
 list.querySelectorAll('details[data-folder-group]').forEach(g=>{if(g.open)closedFolders.delete(g.dataset.folderGroup);else closedFolders.add(g.dataset.folderGroup)});
 if(lib){
  const old=$('#doc-folder').value,folders=[...new Set(drafts.map(d=>d.pasta).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  $('#doc-folder').innerHTML='<option value="">Todas as pastas</option><option value="__sem">Sem pasta</option>'+folders.map(f=>`<option value="${esc(f)}">${esc(f)}</option>`).join('');
  $('#doc-folder').value=old==='__sem'||folders.includes(old)?old:'';
  const filt=$('#doc-folder').value,items=drafts.filter(d=>(!filt||(filt==='__sem'?!d.pasta:d.pasta===filt))&&norm([d.nome,d.pasta,getPub(d.arquivo_id)?.categoria].join(' ')).includes(q));
  const names=[...new Set(items.map(d=>d.pasta||''))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const orphan=published.filter(p=>!getDraft(p.arquivo_id)&&norm(p.titulo+' '+p.categoria).includes(q)&&!filt);
  list.classList.add('doc-grouped');
  list.innerHTML=names.map(f=>{const ds=items.filter(d=>(d.pasta||'')===f);return `<details class="doc-folder-group" data-folder-group="${esc(f)}" ${closedFolders.has(f)?'':'open'}><summary>📁 ${esc(f||'Sem pasta')} <small>${ds.length} documento(s)</small></summary><div class="doc-folder-grid">${ds.map(d=>card(getPub(d.arquivo_id),d)).join('')}</div></details>`}).join('')+(orphan.length?`<details open class="doc-folder-group"><summary>Cópias sem rascunho <small>${orphan.length}</small></summary><div class="doc-folder-grid">${orphan.map(p=>card(p)).join('')}</div></details>`:'');
  if(!list.innerHTML)list.innerHTML='<p class="doc-empty">Nenhum documento nesta pasta. Abra o Arquivo para criar uma pista.</p>';
 }else{
  list.classList.remove('doc-grouped');const cat=$('#doc-category'),oldCategory=cat.value,cats=[...new Set(published.filter(p=>p.estado===tab).map(p=>p.categoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  cat.innerHTML='<option value="">Todas</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');cat.value=cats.includes(oldCategory)?oldCategory:'';
  const ds=published.filter(p=>p.estado===tab&&(!cat.value||p.categoria===cat.value)&&(tab!=='mesa'||!selectedTable||p.mesa_id===selectedTable)&&norm(p.titulo+' '+p.categoria+' '+(master?memberName(p.portador_id):'')).includes(q));
  list.innerHTML=ds.map(p=>card(p,master?getDraft(p.arquivo_id):null)).join('')||'<p class="doc-empty">'+(tab==='mesa'?'Nenhuma pista à vista nesta mesa.':tab==='inventario'?'Nenhum documento guardado.':'Nenhuma publicação anterior.')+'</p>';
 }
}
async function view(id){if(!SAFE_ID.test(id))return;try{
 const row=checked(await db.from(PUBLISHED).select('titulo,imagem,estado,portador_id').eq('campanha_id',CID).eq('arquivo_id',id).maybeSingle());
 if(!row||!SAFE_IMG.test(row.imagem))throw Error('Documento não está mais disponível.');
 viewing=id;$('#doc-view-title').textContent=row.titulo;$('#doc-image').src=row.imagem;
 const a=$('#doc-download');a.hidden=!master&&row.estado!=='legado';a.href=row.imagem;a.download=(row.titulo.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,80)||'documento')+'.'+(row.imagem.startsWith('data:image/webp')?'webp':row.imagem.startsWith('data:image/jpeg')?'jpg':'png');
 $('#doc-view-claim').hidden=master||row.estado!=='mesa';$('#doc-view').showModal();
 }catch(e){fail(e);await load(true)}}
async function openEditor(id){
 masterOnly();$('#doc-library').hidden=true;$('#doc-editor').hidden=false;document.body.classList.add('doc-edit');
 if(!api){
   status('Conectando ao Arquivo…');const frame=$('#doc-frame'),url=new URL('../Documentos-/index.html',location.href);
   url.searchParams.set('embed','1');url.searchParams.set('openrpg','1');
   try{await new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('O Arquivo não respondeu. Confirme a publicação do GitHub Pages.')),30000);frame.onload=async()=>{try{const candidate=frame.contentWindow.Arquivo;if(!candidate?.connectCampaign)throw Error('Atualize o Arquivo para a versão com integração de campanha.');await candidate.ready;await candidate.connectCampaign(adapter);api=candidate;clearTimeout(timer);frame.onload=null;resolve()}catch(e){clearTimeout(timer);frame.onload=null;reject(e)}};frame.src=url.href});status('Arquivo conectado à campanha.')}
   catch(e){frame.onload=null;frame.removeAttribute('src');api=null;document.body.classList.remove('doc-edit');$('#doc-editor').hidden=true;$('#doc-library').hidden=false;fail(e);return false}
 }
 if(id){try{await api.open(id)}catch(e){fail(e);return false}}return true;
}
async function closeEditor(){try{if(api)await api.flushCampaign();api=null;$('#doc-frame').removeAttribute('src');document.body.classList.remove('doc-edit');$('#doc-editor').hidden=true;$('#doc-library').hidden=false;await load()}catch(e){status('Rascunho ainda não salvo: '+e.message)}}
async function dataUrl(blob){
 const asUrl=b=>new Promise((res,rej)=>{const rd=new FileReader();rd.onload=()=>res(rd.result);rd.onerror=rej;rd.readAsDataURL(b)});
 if(blob.size<2900000)return asUrl(blob);
 const im=await createImageBitmap(blob);try{let scale=Math.min(1,2000/Math.max(im.width,im.height));const cv=document.createElement('canvas');for(let i=0;i<6;i++){cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));cv.getContext('2d').drawImage(im,0,0);const val=cv.toDataURL('image/webp',.90);if(val.length<3900000&&SAFE_IMG.test(val))return val;scale*=.8}throw Error('A imagem é muito grande. Reduza o tamanho.') }finally{im.close()}
}
async function publishDialog(doc,blob,existingCategory){
 masterOnly();if(publishing)throw Error('Já há uma publicação em andamento.');if(!SAFE_ID.test(doc.id))throw Error('Documento inválido.');
 if(!tables.length)throw Error('Crie uma mesa da campanha primeiro.');
 const img=typeof blob==='string'?blob:await dataUrl(blob);if(!SAFE_IMG.test(img)||img.length>=4194304)throw Error('Imagem inválida ou grande demais.');
 const template=api?(await api.listTemplates()).find(t=>t.id===doc.tid):null;
 const modal=$('#doc-publish');$('#doc-publish-preview').src=img;$('#doc-publish-name').value=doc.name.slice(0,160);
 $('#doc-publish-table').innerHTML='<option value="">Selecione a mesa</option>'+tables.map(t=>`<option value="${esc(t.id)}">${esc(t.nome)}</option>`).join('');
 $('#doc-publish-table').value=MID||$('#doc-table').value||(tables.length===1?tables[0].id:'');
 $('#doc-publish-status').textContent='';$('#doc-publish-confirm').disabled=false;
 return new Promise(resolve=>{publishing={doc,img,category:existingCategory||template?.category||'Documento',resolve,success:false};modal.showModal()})
}
$('#doc-publish-form').addEventListener('submit',async e=>{
 e.preventDefault();if(!publishing)return;masterOnly();const p=publishing,btn=$('#doc-publish-confirm'),mesa=$('#doc-publish-table').value;
 if(!tables.some(t=>t.id===mesa)){ $('#doc-publish-status').textContent='Escolha uma mesa da campanha.';return }
 btn.disabled=true;$('#doc-publish-status').textContent='Colocando na mesa…';
 try{checked(await db.from(PUBLISHED).upsert({campanha_id:CID,arquivo_id:p.doc.id,titulo:$('#doc-publish-name').value.trim(),categoria:p.category,imagem:p.img,audiencia:'todos',destinatarios:[],estado:'mesa',mesa_id:mesa,portador_id:null},{onConflict:'campanha_id,arquivo_id'}));p.success=true;$('#doc-publish').close();status('Pista colocada na mesa.');await load(true)}
 catch(err){$('#doc-publish-status').textContent=err.message||'Falha ao colocar a pista.'}finally{btn.disabled=false}
});
$('#doc-publish').addEventListener('close',()=>{if(publishing){publishing.resolve(publishing.success);publishing=null}$('#doc-publish-preview').removeAttribute('src')});
$('#doc-publish').addEventListener('cancel',e=>{if($('#doc-publish-confirm').disabled)e.preventDefault()});
$('#doc-view').addEventListener('close',()=>{viewing=null;$('#doc-image').removeAttribute('src');$('#doc-download').removeAttribute('href')});
async function placeDraft(id){
 if(!await openEditor(id))return;
 try{await api.flushCampaign();const d=(await api.listDocuments()).find(x=>x.id===id);if(!d)throw Error('Rascunho não encontrado.');await publishDialog(d,await api.renderPNG(d,2));await closeEditor()}catch(e){fail(e)}
}
async function act(fn,ok){if(acting)return;acting=true;try{await fn();await load(true);status(ok)}catch(e){fail(e);if($('#doc-folder-dialog').open)$('#doc-folder-status').textContent=e.message;if($('#doc-pass-dialog').open)$('#doc-pass-status').textContent=e.message;await load(true)}finally{acting=false}}
async function claim(id){const p=getPub(id);if(!p||p.estado!=='mesa')return fail(Error('A pista não está mais disponível.'));await act(async()=>{checked(await db.rpc('documentos_pegar',{p_campanha:CID,p_mesa:p.mesa_id,p_arquivo:id}));if($('#doc-view').open)$('#doc-view').close();tab='inventario'},'Pista guardada no inventário · 0 espaços.')}
async function pin(id){if(!myOwn(getPub(id)))return; if(!await pergunta({titulo:'Fixar no quadro de investigação?',texto:'Uma cópia do documento ficará visível a TODOS os membros desta campanha. O original continuará no seu inventário.',sim:'Fixar no quadro'}))return;
 await act(async()=>{checked(await db.rpc('documentos_fixar_quadro',{p_campanha:CID,p_arquivo:id}))},'Pista fixada no quadro público da campanha.')}
$('#doc-view-claim').addEventListener('click',()=>{if(viewing)claim(viewing)});
$('#doc-folder-form').addEventListener('submit',async e=>{e.preventDefault();if(!folderItem||acting)return;const id=folderItem;await act(async()=>{checked(await db.rpc('documentos_mover_pasta',{p_campanha:CID,p_arquivo:id,p_pasta:$('#doc-folder-name').value}));$('#doc-folder-dialog').close()},'Pasta atualizada.')});
$('#doc-pass-form').addEventListener('submit',async e=>{e.preventDefault();if(!passItem||acting)return;const id=passItem;await act(async()=>{checked(await db.rpc('documentos_passar',{p_campanha:CID,p_arquivo:id,p_destino:$('#doc-recipient').value}));$('#doc-pass-dialog').close()},'Documento entregue ao jogador.')});
document.addEventListener('click',async e=>{
 const close=e.target.closest('[data-close]');if(close){if(close.dataset.close==='doc-publish'&&$('#doc-publish-confirm').disabled)return;$('#'+close.dataset.close).close();return}
 const t=e.target.closest('[data-tab]');if(t){tab=t.dataset.tab;draw();return}
 const v=e.target.closest('[data-view]');if(v)return view(v.dataset.view);
 const d=e.target.closest('[data-draft]');if(d&&master)return openEditor(d.dataset.draft);
 const folder=e.target.closest('[data-folder]');if(folder&&master){const r=getDraft(folder.dataset.folder);if(!r)return;folderItem=r.arquivo_id;$('#doc-folder-status').textContent='';$('#doc-folder-name').value=r.pasta||'';$('#doc-folders').innerHTML=[...new Set(drafts.map(x=>x.pasta).filter(Boolean))].map(f=>`<option value="${esc(f)}"></option>`).join('');$('#doc-folder-dialog').showModal();return}
 const place=e.target.closest('[data-place]');if(place&&master&&!acting){acting=true;try{await placeDraft(place.dataset.place)}finally{acting=false}return}
 const replace=e.target.closest('[data-replace]');if(replace&&master&&!acting){acting=true;try{const p=checked(await db.from(PUBLISHED).select('arquivo_id,titulo,categoria,imagem').eq('campanha_id',CID).eq('arquivo_id',replace.dataset.replace).single());await publishDialog({id:p.arquivo_id,name:p.titulo},p.imagem,p.categoria)}catch(e){fail(e)}finally{acting=false}return}
 const c=e.target.closest('[data-claim]');if(c&&!master)return claim(c.dataset.claim);
 const pass=e.target.closest('[data-pass]');if(pass&&myOwn(getPub(pass.dataset.pass))){passItem=pass.dataset.pass;$('#doc-pass-status').textContent='';$('#doc-recipient').innerHTML='<option value="">Escolha um jogador</option>'+members.filter(m=>m.user_id!==me.id&&m.papel!=='mestre').map(m=>`<option value="${esc(m.user_id)}">${esc(m.nome)}</option>`).join('');$('#doc-pass-dialog').showModal();return}
 const ret=e.target.closest('[data-return]');if(ret&&myOwn(getPub(ret.dataset.return))){if(await pergunta({titulo:'Devolver à mesa?',texto:'Outro jogador poderá recolher esta pista na mesa onde ela foi encontrada.',sim:'Devolver'}))await act(async()=>{checked(await db.rpc('documentos_devolver',{p_campanha:CID,p_arquivo:ret.dataset.return}))},'Documento devolvido à mesa.');return}
 const bpin=e.target.closest('[data-pin]');if(bpin)return pin(bpin.dataset.pin);
 const b=e.target.closest('[data-revoke]');if(b&&master&&SAFE_ID.test(b.dataset.revoke)){if(!await pergunta({titulo:'Retirar documento?',texto:'A pista ficará indisponível na mesa e no inventário. Cópias já fixadas no quadro não serão removidas.',sim:'Retirar',perigo:true}))return;await act(async()=>{checked(await db.from(PUBLISHED).delete().eq('campanha_id',CID).eq('arquivo_id',b.dataset.revoke))},'Pista retirada.')}
});
$('#doc-search').addEventListener('input',draw);$('#doc-category').addEventListener('change',draw);$('#doc-table').addEventListener('change',draw);$('#doc-folder').addEventListener('change',draw);$('#doc-refresh').addEventListener('click',()=>load());$('#doc-studio').addEventListener('click',()=>openEditor());$('#doc-close').addEventListener('click',closeEditor);
addEventListener('beforeunload',e=>{if(api?.campaignPending()){e.preventDefault();e.returnValue=''}});
(async()=>{try{
 if(!UUID.test(CID)||MID&&!UUID.test(MID))throw Error('Campanha ou mesa inválida.');if(!window.Mesa?.db)throw Error('Login indisponível.');db=Mesa.db;me=await Mesa.exigirLogin();if(!me)return;
 camp=checked(await db.from('campanhas').select('id,nome,mestre_id').eq('id',CID).maybeSingle());if(!camp)throw Error('Você não participa desta campanha.');
 master=camp.mestre_id===me.id;$('#doc-camp').textContent=camp.nome;$('#doc-back').href='index.html#/c/'+CID;
 const [ms,ts]=await Promise.all([db.from('campanha_membros').select('user_id,apelido,papel').eq('campanha_id',CID),db.from('mesas').select('id,nome').eq('campanha_id',CID).order('nome')]);tables=checked(ts)||[];
 const rows=checked(ms)||[],ids=rows.map(m=>m.user_id);const profiles=ids.length?checked(await db.from('profiles').select('id,nome').in('id',ids))||[]:[];members=rows.map(m=>({...m,nome:m.apelido||profiles.find(p=>p.id===m.user_id)?.nome||'Jogador'}));
 if(MID&&!tables.some(t=>t.id===MID))throw Error('Esta mesa não está disponível nesta campanha.');
 $('#doc-table').innerHTML='<option value="">Todas as mesas</option>'+tables.map(t=>`<option value="${esc(t.id)}">${esc(t.nome)}</option>`).join('');$('#doc-table').value=MID;$('#doc-table').disabled=!!MID;
 if(master)$('#doc-studio').hidden=false;
 tab=query.get('view')==='inventario'?'inventario':master?'biblioteca':'mesa';
 $('#doc-refresh').hidden=false;$('#doc-library').hidden=false;await load();
 if(SAFE_ID.test(query.get('doc')||'')&&getPub(query.get('doc')))await view(query.get('doc'));
 setInterval(()=>{if(!document.hidden&&!$('#doc-library').hidden&&!acting&&!publishing&&!$('#doc-folder-dialog').open&&!$('#doc-pass-dialog').open)load(true)},5000);
 }catch(e){fail(e)}})();
})();
