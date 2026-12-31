"""exporta o modelo dos Anárquicos (three.js) para o Blender: ex/<sup|sub>.json + .bin + artes .png"""
import sys,os,json,base64,threading,http.server,functools;sys.path.insert(0,'/home/claude/m2d')
from rend import rt,sync_playwright
OUT='/home/claude/bl/ex';os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_POST(s):n=int(s.headers['content-length']);open(OUT+'/'+os.path.basename(s.path),'wb').write(s.rfile.read(n));s.send_response(200);s.end_headers()
JS='''async sub=>{const c=__ctl;if(sub){window.__troca=[];await c.desce()}const bin=[];let off=0;const poe=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength).slice(),o=off;bin.push(b);off+=b.length;const p=(4-off%4)%4;if(p){bin.push(new Uint8Array(p));off+=p}return [o,a.length]};
 const gi=new Map(),geos=[];const G=g=>{if(gi.has(g))return gi.get(g);const i=geos.length;gi.set(g,i);const f=k=>g.attributes[k]?poe(new Float32Array(g.attributes[k].array)):null;geos.push({p:f('position'),n:f('normal'),uv:f('uv'),c:f('color'),ix:g.index?poe(new Uint32Array(g.index.array)):null});return i};
 const raiz=sub?c.sub:c.novo,grupo=o=>{while(o&&o!==raiz){if(o===c.grupos.telhado)return 'telhado';o=o.parent}return 'fixo'};
 const objs=[];for(const L of Lotes.todos){let q=L.im;let ok=false;while(q){if(q===raiz)ok=true;q=q.parent}if(!ok)continue;objs.push({k:L.im.name,u:grupo(L.im),g:G(L.im.geometry),n:L.n,m:poe(new Float32Array(L.im.instanceMatrix.array.slice(0,L.n*16))),c:poe(new Float32Array(L.im.instanceColor.array.slice(0,L.n*3)))})}
 const artes=[],im=new Map();raiz.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material.map)return;const t=o.material.map.image;if(!im.has(t)){im.set(t,im.size)}artes.push({u:grupo(o),g:G(o.geometry),im:im.get(t),tr:o.material.transparent})});
 const nome=sub?'sub':'sup';let k=0;for(const [t,i] of im){const cv=document.createElement('canvas');cv.width=t.width;cv.height=t.height;cv.getContext('2d').drawImage(t,0,0);const b=await new Promise(r=>cv.toBlob(r,'image/png'));await fetch('/'+nome+'_a'+i+'.png',{method:'POST',body:b})}
 const J={geos,objs,artes,troca:window.__troca.filter(t=>sub?t.u==='sub':t.u!=='sub'),luz:c.LUZ.map(l=>({p:l.p.toArray(),t:l.t,r:l.r,i:l.i,h:l.h})),fab:c.D.fab,hgt:c.D.hgt};
 if(sub){J.S=c.porao.S;J.P=c.porao.P;J.RET=c.porao.RET}else J.miolo=c.K.miolo;
 await fetch('/'+nome+'.bin',{method:'POST',body:new Blob(bin)});await fetch('/'+nome+'.json',{method:'POST',body:JSON.stringify(J)});return [objs.length,artes.length,J.troca.length,J.luz.length,off]}'''
with sync_playwright() as p:
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='/home/claude/ana'));threading.Thread(target=s.serve_forever,daemon=True).start()
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':600,'height':500});c.route('**/*',rt);c.add_init_script('window.__troca=[]');g=c.new_page();g.set_default_timeout(900000);g.on('pageerror',lambda e:print('ERR',e));g.on('console',lambda m:m.type=='error' and print(m.text[:200]))
    g.goto(f'http://127.0.0.1:{s.server_port}/index.html');g.wait_for_function('()=>window.__ready');print(g.evaluate(JS,False));print(g.evaluate(JS,True));b.close()
