// Aceita "instalar" e guarda só os arquivos fixos do site (js, css, ícones), para abrir rápido.
// Páginas (html), dados e imagens da mesa sempre vêm da rede. O endereço leva a versão (?v=N): versão nova = busca nova.
// O que está guardado é usado na hora e, se passou de 10 minutos, conferido em segundo plano.
const C='orpg-fixos-1',VALE=6e5;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const fixo=u=>u.origin===location.origin&&/\.(js|css|png|svg|woff2)$/.test(u.pathname)&&!/\/(sw|pwa)\.js$/.test(u.pathname)&&(/^\?v=\d+$/.test(u.search)||/\/(libs|icones)\//.test(u.pathname));
async function busca(req,u){const r=await fetch(req.url,{cache:'no-cache',credentials:'same-origin'});
  if(r.ok&&r.status===200&&!r.redirected){const c=await caches.open(C),b=await r.clone().blob(),h=new Headers(r.headers);h.set('x-guardado',Date.now());h.delete('content-encoding');h.delete('content-length');
    for(const k of await c.keys()){const o=new URL(k.url);if(o.pathname===u.pathname&&o.search!==u.search)await c.delete(k)}
    await c.put(req.url,new Response(b,{status:200,headers:h}))}
  return r}
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||e.request.headers.has('range'))return;const u=new URL(e.request.url);if(!fixo(u))return;
  e.respondWith((async()=>{let g=null;try{g=await(await caches.open(C)).match(e.request.url)}catch(_){}
    if(!g){try{return await busca(e.request,u)}catch(_){return fetch(e.request)}}
    if(Date.now()-(+g.headers.get('x-guardado')||0)>VALE)e.waitUntil(busca(e.request,u).catch(()=>{}));
    return g})())});
