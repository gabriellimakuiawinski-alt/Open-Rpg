import json,os,threading,http.server,functools,base64
from playwright.sync_api import sync_playwright
ROOT='/home/claude/open-rpg';OUT='/home/claude/patio/mod';os.makedirs(OUT,exist_ok=True)
STUB=open(ROOT+'/tools/tests/e/t65.py').read().split('STUB=r"""',1)[1].split('"""',1)[0]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_POST(s):
        n=int(s.headers['content-length']);open(OUT+'/'+os.path.basename(s.path),'wb').write(s.rfile.read(n));s.send_response(200);s.end_headers()
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=sv.serve_forever,daemon=True).start();U='http://127.0.0.1:%d'%sv.server_port
JS=r"""async()=>{const B=__t.B,novo=B.modelo.novo;const L=B.malhas(),mats=[],mi=new Map(),geos=[],gi=new Map(),objs=[],bin=[];let off=0;
const poe=a=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength).slice();const o=off;bin.push(b);off+=b.length;const p=(4-off%4)%4;if(p){bin.push(new Uint8Array(p));off+=p}return [o,a.length]};
const M=m=>{if(mi.has(m))return mi.get(m);const i=mats.length;mi.set(m,i);let map=null;if(m.map&&m.map.image){const im=m.map.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;try{c.getContext('2d').drawImage(im,0,0);map=c.toDataURL('image/png')}catch(e){map='erro '+e}}
 mats.push({n:m.name,t:m.type,c:m.color?m.color.toArray():null,r:m.roughness,m:m.metalness,e:m.emissive?m.emissive.toArray():null,ei:m.emissiveIntensity,vc:!!m.vertexColors,o:m.opacity,tr:m.transparent,at:m.alphaTest,flat:m.flatShading,map,rep:m.map?m.map.repeat.toArray():null});return i};
const Gx=g=>{if(gi.has(g))return gi.get(g);const i=geos.length;gi.set(g,i);const f=k=>g.attributes[k]?poe(new Float32Array(g.attributes[k].array)):null;const o={p:f('position'),n:f('normal'),uv:f('uv'),c:f('color'),ci:g.attributes.color?g.attributes.color.itemSize:0,ix:g.index?poe(new Uint32Array(g.index.array)):null,t:g.type,ex:Object.keys(g.attributes)};geos.push(o);return i};
novo.updateMatrixWorld(true);const inv=novo.matrixWorld.clone().invert();
for(const o of L){const mw=inv.clone().multiply(o.matrixWorld);const n=o.isInstancedMesh?(o.userData.lote||o.count):1;const mt=o.isInstancedMesh?new Float32Array(o.instanceMatrix.array.slice(0,n*16)):new Float32Array(mw.elements);const col=o.isInstancedMesh&&o.instanceColor?poe(new Float32Array(o.instanceColor.array.slice(0,n*3))):null;
 const mm=Array.isArray(o.material)?o.material[0]:o.material;objs.push({g:Gx(o.geometry),m:M(mm),n,mt:poe(mt),col,nome:o.name,mw:Array.from(mw.elements),inst:!!o.isInstancedMesh})}
const D=await(await fetch('/base3d/base.json')).json();
const luz=B.modelo.LUZ.map(l=>({p:l.p.toArray(),t:l.t,r:l.r,i:l.i,h:l.h}));
const port=__t.C.V9_PORTOES.map(p=>({...p}));
await fetch('/geo.bin',{method:'POST',body:new Blob(bin)});await fetch('/geo.json',{method:'POST',body:JSON.stringify({mats,geos,objs,luz,port,hgt:D.hgt,B:D.B})});return [L.length,off,mats.length,geos.length,luz.length]}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={"width":700,"height":700},bypass_csp=True,service_workers='block');ctx.add_init_script("window.__ROLE='mestre'")
    def rt(r):
        u=r.request.url
        if 'comum.js' in u:r.fulfill(body=STUB,content_type='application/javascript')
        elif '/cidade.html' in u:
            h=open(ROOT+'/cidade.html').read();i=h.rfind('</script>');r.fulfill(body=h[:i]+";window.__t={get B(){return BASE3D},C:AREA_CTX};window.cam=(x,z,o)=>{const T=__t.C;T.controls.target.set(x,0,z);T.camera.position.set(x+o[0],o[1],z+o[2]);T.redesenha()};"+h[i:],content_type='text/html; charset=utf-8')
        elif u.startswith(U):r.continue_()
        else:r.abort()
    ctx.route('**/*',rt);pg=ctx.new_page();pg.on('pageerror',lambda e:print('ERR',e))
    pg.goto(U+'/cidade.html?camp=c1');pg.wait_for_function("()=>!document.getElementById('loading')&&window.__t&&__t.B",timeout=300000);pg.wait_for_timeout(1200)
    pg.evaluate("()=>cam(-952,212,[0,260,250])");pg.wait_for_function("()=>__t.B.ativa",timeout=240000);pg.wait_for_timeout(1500)
    pg.set_default_timeout(0);print(pg.evaluate(JS));b.close()
