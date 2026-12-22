(function(){
 const ME_ID=localStorage.getItem('me');
 const PIX='__PIX__';
 const call=async o=>{if(window.__offline)return{error:{message:'TypeError: Failed to fetch'}};return JSON.parse(await window.pgcall(JSON.stringify({...o,user:ME_ID})))};
 const blobs=new Map;window.__calls=[];
 function qb(table){
  const q={table,op:'select',cols:'*',F:[],ord:[],payload:null,ret:false,conflict:null};let one=0;
  const b={
   select(c){if(q.op=='select')q.cols=c||'*';else q.ret=true;return b},
   insert(p){q.op='insert';q.payload=p;return b},upsert(p,o){q.op='upsert';q.payload=p;q.conflict=o&&o.onConflict;return b},
   update(p){q.op='update';q.payload=p;return b},delete(){q.op='delete';return b},
   eq(k,v){q.F.push(['eq',k,v]);return b},in(k,v){q.F.push(['in',k,v]);return b},
   order(c,o){q.ord.push([c,!(o&&o.ascending===false)]);return b},limit(n){q.lim=n;return b},
   maybeSingle(){one=1;return b},single(){one=2;return b},
   then(a,r){window.__calls.push(q.op+' '+table);return call({kind:'q',q}).then(res=>{if(res.error)return {data:null,error:res.error};let d=res.data;if(one)d=d&&d.length?d[0]:null;return{data:d,error:null}}).then(a,r)}};
  return b}
 const H=[];window.__H=H;
 window.__rtEmit=(table,p)=>H.filter(h=>h.table==table&&(h.event=='*'||h.event==p.eventType)).forEach(h=>h.cb(p));
 window.supabase={createClient(){return{
  from:qb,
  rpc:async(fn,args)=>{window.__calls.push('rpc '+fn);const r=await call({kind:'rpc',fn,args});return r.error?{data:null,error:r.error}:{data:r.data,error:null}},
  storage:{from(bk){return{
   getPublicUrl(path){return{data:{publicUrl:'https://riltokltdqpccckpqmal.supabase.co/storage/v1/object/public/'+bk+'/'+path}}},
   async download(path){window.__calls.push('download '+path);const r=await call({kind:'dl',path,bucket:bk});if(r.error)return{data:null,error:r.error};const s=atob(r.data),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return{data:new Blob([u]),error:null}},
   async upload(path,blob){window.__calls.push('upload');if(window.__upEspera)await new Promise(r=>setTimeout(r,window.__upEspera));if(window.__upFalha)return{data:null,error:{message:'recusado no teste'}};const b64=bk=='mesa-videos'?await new Promise(ok=>{const f=new FileReader;f.onload=()=>ok(f.result.split(',')[1]||'');f.readAsDataURL(blob)}):undefined;const r=await call({kind:'up',path,bucket:bk,b64});if(r.error)return{data:null,error:r.error};blobs.set(path,URL.createObjectURL(blob));return{data:{path},error:null}},
   async remove(paths){const r=await call({kind:'rm',paths,bucket:bk});if(r.error)return{data:null,error:r.error};paths.forEach(p=>blobs.delete(p));return{data:r.data,error:null}},
   async createSignedUrl(path){const r=await call({kind:'sign',paths:[path]});if(r.error)return{data:null,error:r.error};return{data:{signedUrl:blobs.get(path)||PIX},error:null}},
   async createSignedUrls(paths){const r=await call({kind:'sign',paths});if(r.error)return{data:null,error:r.error};return{data:r.data.map(n=>({path:n,signedUrl:blobs.get(n)||PIX,error:null})),error:null}}}}},
  channel(n,o){(window.__chans=window.__chans||[]).push({n,o});const c={send(m){(window.__sentEv=window.__sentEv||[]).push(m);(window.__sent=window.__sent||[]).push(m.payload);return Promise.resolve('ok')},on(t,cfg,cb){if(t=='presence'){(window.__presCb=window.__presCb||{})[cfg.event]=cb;return c}if(t=='broadcast'){(window.__bcs=window.__bcs||{})[cfg.event]=cb;window.__bc=(window.__bcs.musica)||cb;return c}H.push({table:cfg.table,event:cfg.event,cb});return c},subscribe(cb){window.__subCb=cb;cb&&setTimeout(()=>cb('SUBSCRIBED'),0);return c},track(p){(window.__tracked=window.__tracked||[]).push(p);return Promise.resolve('ok')},untrack(){(window.__tracked=window.__tracked||[]).push(null);return Promise.resolve('ok')},presenceState(){return window.__presence||{}}};return c},
  functions:{async invoke(n,o){(window.__calls=window.__calls||[]).push('fn '+n+' '+(o&&o.body&&o.body.op));if(window.__fnInvoke)return window.__fnInvoke(n,o);return{data:null,error:{message:'função indisponível no teste'}}}},
  auth:{getSession:async()=>({data:{session:{user:{id:ME_ID,email:'u@x.com'}}}}),onAuthStateChange(){},signOut:async()=>{}}}}};
})();
