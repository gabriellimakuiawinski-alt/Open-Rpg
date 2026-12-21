"""Campaign documents UI and host adapter. ARQUIVO_DIR may point at the actual
Documentos- checkout for an end-to-end run; CI uses the same real host UI with a
small editor fixture. Database authorization is independently tested in perm20.sql."""
import os, json, tempfile, threading, pathlib, functools, http.server
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[3]
M='a2000000-0000-0000-0000-000000000001'; A='a2000000-0000-0000-0000-000000000002'; J='a2000000-0000-0000-0000-000000000003'; K='a2000000-0000-0000-0000-000000000004'; CID='b2000000-0000-0000-0000-00000000000c'
CAMP=dict(id=CID,nome='SFL teste',mestre_id=M)
MEM=[dict(campanha_id=CID,user_id=u,papel=r,apelido=n) for u,r,n in [(M,'mestre','Mestre'),(A,'admin','Admin'),(J,'jogador','Jogador J'),(K,'jogador','Jogador K')]]
STUB=r"""
const defs=window.TEST_DEFS, me=window.TEST_USER, db={
 from(table){
 const filters=[];let action='select',row=null,one=false;const request={select(){return this},eq(k,v){filters.push(r=>r[k]===v);return this},in(k,v){filters.push(r=>v.includes(r[k]));return this},order(){return this},maybeSingle(){one=true;return this},upsert(v){action='upsert';row=v;return this},delete(){action='delete';return this},
 then(ok,fail){try{const draft=table==='campanha_documentos_rascunhos',pub=table==='campanha_documentos_publicados',store=JSON.parse(localStorage.getItem('test-db')||'{"draft":[],"pub":[]}');let rows=table==='campanhas'?[defs.camp]:table==='campanha_membros'?defs.members:table==='profiles'?defs.members.map(x=>({id:x.user_id,nome:x.apelido})):draft?store.draft:pub?store.pub:[];const master=me===defs.camp.mestre_id;
 if(draft&&!master)throw Error('requested private drafts as player');
 if(pub&&!master){if(action!=='select')throw Error('player write');rows=rows.filter(x=>x.audiencia==='todos'||x.destinatarios.includes(me))}
 if(action==='upsert'){if(!master)throw Error('not master');if(!row.campanha_id||row.campanha_id!==defs.camp.id)throw Error('bad campaign');let i=rows.findIndex(x=>x.campanha_id===row.campanha_id&&x.arquivo_id===row.arquivo_id&&x.tipo===row.tipo);if(pub)row.publicado_em=new Date().toISOString();if(i>=0)rows[i]=row;else rows.push(row);localStorage.setItem('test-db',JSON.stringify(store));return ok({data:null,error:null})}
 if(action==='delete'){if(!master)throw Error('not master');const out=rows.filter(r=>!filters.every(f=>f(r)));if(draft)store.draft=out;else if(pub)store.pub=out;localStorage.setItem('test-db',JSON.stringify(store));return ok({data:null,error:null})}
 const out=rows.filter(r=>filters.every(f=>f(r)));return ok({data:one?out[0]||null:out,error:null})
 }catch(e){return ok({data:null,error:{message:e.message}})}}};return request}
};window.Mesa={db,exigirLogin:async()=>({id:me})};window.pergunta=async()=>true;
"""
FIXTURE=r"""<!doctype html><button id="campaign-publish" hidden>Disponibilizar aos jogadores</button><script>
let adapter,doc={id:'dtest',tid:'demo',name:'Pista teste',v:{segredo:'oculto'}};
window.Arquivo={ready:Promise.resolve(),connectCampaign:async a=>{adapter=a;await a.load();document.querySelector("button").hidden=false},listTemplates:async()=>[{id:'demo',category:'Hospitalares'}],open:async()=>{},flushCampaign:async()=>{},campaignPending:()=>false,create:async()=>{await adapter.saveDocument(doc);return doc},listDocuments:async()=>[]};
document.querySelector('button').onclick=async()=>{const c=document.createElement('canvas');c.width=c.height=120;c.getContext('2d').fillRect(10,10,100,100);await adapter.saveDocument(doc);await adapter.publish(doc,await new Promise(r=>c.toBlob(r)))};
</script>"""
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
with tempfile.TemporaryDirectory() as td:
 root=pathlib.Path(td);(root/'Open-Rpg').symlink_to(ROOT,target_is_directory=True)
 real=os.environ.get('ARQUIVO_DIR')
 if real:(root/'Documentos-').symlink_to(pathlib.Path(real).resolve(),target_is_directory=True)
 else:(root/'Documentos-').mkdir();(root/'Documentos-'/'index.html').write_text(FIXTURE)
 srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=td));threading.Thread(target=srv.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{srv.server_port}/Open-Rpg/documentos.html?camp={CID}'
 with sync_playwright() as p:
  browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {}),args=['--no-sandbox'])
  def new_page(user,data=None):
   ctx=browser.new_context(viewport={'width':1280,'height':900})
   ctx.add_init_script(f"window.TEST_DEFS={json.dumps(dict(camp=CAMP,members=MEM))};window.TEST_USER={json.dumps(user)};")
   if data:ctx.add_init_script("localStorage.setItem('test-db',"+json.dumps(json.dumps(data))+");")
   ctx.route('**/comum.js?*',lambda route:route.fulfill(body=STUB,content_type='application/javascript'))
   pg=ctx.new_page();errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(url);pg.locator('#doc-library').wait_for();return pg,errors
  page,errors=new_page(M)
  page.evaluate("localStorage.setItem('arquivo-v2',JSON.stringify([{id:'standalone_secret',tid:'carta',name:'Privado local',v:{},img:{},layers:[],at:1}]))")
  page.locator('#doc-studio').click()
  frame=page.frame_locator('#doc-frame')
  frame.locator('#campaign-publish' if not real else '#v-criar').wait_for(timeout=40000)
  if real: frame.locator('#campaign-lock').wait_for(state='hidden',timeout=40000)
  if real:
   assert page.evaluate("document.querySelector('#doc-frame').contentWindow.Arquivo.listDocuments().then(x=>x.length)") == 0
   d=page.evaluate("document.querySelector('#doc-frame').contentWindow.Arquivo.create('ee_sfl_haiguslugu',{name:'Prontuário RPG',v:{customf0:'Pista teste'}})")
   page.evaluate("(id)=>document.querySelector('#doc-frame').contentWindow.Arquivo.open(id)",d['id'])
   frame.locator('#campaign-publish').wait_for()
  frame.locator('#campaign-publish').click()
  page.locator('#doc-publish').wait_for()
  page.locator('#doc-publish-name').fill('Pista para J')
  page.locator('#doc-targets input[value="'+J+'"]').check()
  page.locator('#doc-publish-confirm').click()
  page.locator('#doc-publish').wait_for(state='hidden')
  page.locator('#doc-close').click();page.locator('#doc-library').wait_for()
  assert page.locator('[data-view]').count()==1
  data=page.evaluate("JSON.parse(localStorage.getItem('test-db'))")
  assert len(data['draft'])==1 and len(data['pub'])==1
  assert 'dados' not in data['pub'][0] and 'segredo' not in data['pub'][0] and data['pub'][0]['destinatarios']==[J]
  for user,expected in [(J,1),(K,0),(A,0)]:
   player,errs=new_page(user,data);player.wait_for_function("()=>!document.querySelector('#doc-status').textContent.includes('Verificando')")
   assert player.locator('#doc-studio').is_hidden()
   assert player.locator('[data-view]').count()==expected
   if expected:
    player.locator('[data-view]').click();player.locator('#doc-view').wait_for()
    assert player.locator('#doc-image').get_attribute('src').startswith('data:image/')
   assert not errs,errs
   player.context.close()
  page.locator('[data-revoke]').click();page.wait_for_function("()=>document.querySelectorAll('[data-view]').length===0")
  assert len(page.evaluate("JSON.parse(localStorage.getItem('test-db')).draft"))==1
  assert not errors, errors
  browser.close()
 srv.shutdown()
print('PASSOU: fluxo da campanha, isolamento local, publicação escolhida, jogador/admin, retirada')
