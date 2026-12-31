# t95 (31/12/2026): mapa da cidade — base dos Anárquicos em detalhe (cidade-anarquicos.js), subsolo só para quem pode, pinos dos mapas 2D.
import json,os,sys,re,threading,http.server,functools
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
STUB=open(os.path.join(HERE,'t65.py'),encoding='utf-8').read().split('STUB=r"""',1)[1].split('"""',1)[0]
SHOT='/tmp/open-rpg-shots/';os.makedirs(SHOT,exist_ok=True);ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:300] if (not c and x!="") else ""))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=sv.serve_forever,daemon=True).start();U='http://127.0.0.1:%d'%sv.server_port
import subprocess
antes={f:open(f'{ROOT}/{f}',encoding='utf-8').read() for f in('cidade-anarquicos.js','cidade-anarquicos-sub.js')};subprocess.run([sys.executable,ROOT+'/tools/cidade/anarquicos/montar.py'],check=True)
chk('arquivos gerados em dia',all(open(f'{ROOT}/{f}',encoding='utf-8').read()==t for f,t in antes.items()))
chk('sem nome de personagem nem da facção secreta',not re.search(r'Katrin|Kaur|Vektor|Lena',' '.join(antes.values())))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def abre(role,store=None):
        ctx=b.new_context(viewport={"width":390,"height":780},bypass_csp=True,service_workers='block');ctx.add_init_script("window.__ROLE="+json.dumps(role))
        if store:ctx.add_init_script("localStorage.setItem('__store',"+json.dumps(json.dumps(store))+")")
        def rt(r):
            u=r.request.url
            if 'comum.js' in u:r.fulfill(body=STUB,content_type='application/javascript')
            elif '/cidade.html' in u:
                h=open(ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');r.fulfill(body=h[:i]+";window.__t={get A(){return ANA3D},C:AREA_CTX,get DATA(){return DATA},sub:v9Subsolo};window.cam=(x,z,o)=>{const T=__t.C;T.controls.target.set(x,0,z);T.camera.position.set(x+o[0],o[1],z+o[2]);T.redesenha()};"+h[i:],content_type='text/html; charset=utf-8')
            elif u.startswith(U):r.continue_()
            else:r.abort()
        ctx.route('**/*',rt);pg=ctx.new_page();pg.errs=[];pg.baixou=[];pg.on('request',lambda q:pg.baixou.append(q.url));pg.on('pageerror',lambda e:pg.errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and 'net::' not in m.text and pg.errs.append(m.text[:300]))
        pg.goto(U+'/cidade.html?camp=c1');pg.wait_for_function("()=>!document.getElementById('loading')&&window.__t&&__t.A",timeout=300000);pg.wait_for_timeout(1200);return ctx,pg
    ctx,pg=abre('mestre')
    if not pg.evaluate("()=>__t.C.masterNow()"):pg.evaluate("()=>document.querySelector('#segModo [data-v=mestre]').click()")
    chk('de longe não monta nada',pg.evaluate("()=>__t.A.estado")==0)
    pg.evaluate("()=>cam(1849,-300,[150,300,330])");pg.wait_for_function("()=>__t.A.ativa",timeout=400000);pg.wait_for_timeout(1500);pg.screenshot(path=SHOT+'t95_perto.png')
    r=pg.evaluate("()=>({v:__t.A.modelo.novo.visible,p:__t.A.modelo.pecas,s:__t.A.modelo.K.miolo.salas.length,h:Math.abs(__t.C.H(1849-91,-321.5-150)-4.4-.196)})")
    chk('de perto entra a nova e a simples some',r['v'] and r['p']>1000 and r['s']==30,r);chk('terreno na altura do modelo',r['h']<.05,r)
    pg.evaluate("()=>cam(1812,-285,[0,650,180])")
    try:pg.wait_for_function("()=>[...document.querySelectorAll('.am-pino.andares')].filter(e=>e.style.display!=='none').map(e=>e.textContent).join()==='Pátio,Fábrica 1,Catedral,Fábrica 3,Subsolo'",timeout=90000);t=True
    except Exception:t=False
    chk('um pino por mapa',t);pg.evaluate("()=>CidadeMesa.andares(CidadeMesa.ANDARES.find(q=>q.id==='anarquicos-sfl2'),4)");pg.wait_for_timeout(1500);chk('o pino abre a escolha dos mapas','Base dos Anárquicos' in pg.inner_text('#am-pe'));pg.evaluate("()=>document.getElementById('am-fica').click()")
    chk('o subsolo não é baixado antes da hora',not any('anarquicos-sub' in u for u in pg.baixou))
    pg.evaluate("()=>__t.sub(true)");pg.wait_for_function("()=>__t.A.sub",timeout=400000);pg.wait_for_timeout(1500);pg.screenshot(path=SHOT+'t95_sub.png')
    try:pg.wait_for_function("()=>!__t.A.ativa",timeout=60000)
    except Exception:pass
    chk('subsolo novo, com 39 cômodos, e a superfície some',pg.evaluate("()=>__t.A.sub.porao.n===39&&!__t.A.ativa&&__t.A.sub.grupo.children[0].layers.mask===2"))
    pg.evaluate("()=>{__t.sub(false);cam(0,1500,[0,600,300])}")
    try:pg.wait_for_function("()=>!__t.A.ativa",timeout=60000)
    except Exception:pass
    r=pg.evaluate("()=>[__t.A.ativa,__t.C.instMeshes.filter(m=>m.userData.escondidas).length]");chk('longe, a simples volta',r==[False,0],r);chk('sem erro de script (mestre)',not pg.errs,pg.errs);pg.evaluate('()=>__t.C.save()');pg.wait_for_timeout(2500);store=pg.evaluate('()=>window.__STORE');ctx.close()
    ctx,pg=abre('jogador',store);pg.evaluate("()=>{__t.DATA.distritos[3].descoberto=false;cam(1849,-300,[150,300,330])}");pg.wait_for_timeout(3000);pg.evaluate("()=>__t.sub(true)");pg.wait_for_timeout(1500)
    chk('jogador: bairro não explorado fica simples e o subsolo não abre nem baixa',pg.evaluate("()=>__t.A.estado===0&&!__t.C.V9.subOn&&!__t.A.sub") and not any('anarquicos-sub' in u for u in pg.baixou));chk('sem erro de script (jogador)',not pg.errs,pg.errs);b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)
