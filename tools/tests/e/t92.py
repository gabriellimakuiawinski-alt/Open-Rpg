# t92 (30/12/2026): mapa da cidade — Base dos Sobreviventes em detalhe (cidade-base.js + base3d/).
# De longe fica a Base simples; de perto entra a detalhada e a simples some; mestre abre um andar por dentro e volta;
# "área na mesa" desenha a Base nova; jogador não vê o seletor de andares; nenhum nome de personagem nos arquivos públicos.
import json,os,sys,re,threading,http.server,functools
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
STUB=open(os.path.join(HERE,'t65.py'),encoding='utf-8').read().split('STUB=r"""',1)[1].split('"""',1)[0]
SHOT='/tmp/open-rpg-shots/';os.makedirs(SHOT,exist_ok=True);ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:300] if (not c and x!="") else ""))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));threading.Thread(target=sv.serve_forever,daemon=True).start();U='http://127.0.0.1:%d'%sv.server_port
an=json.load(open(ROOT+'/base3d/andares.json',encoding='utf-8'))
chk('28 andares, cada um com seus 3 arquivos',len(an)==28 and all(os.path.exists(f'{ROOT}/base3d/in/{a["id"]}{s}') for a in an for s in('.bin','_dia.webp','_noite.webp')))
chk('cômodos sem "Quarto de Fulano"',not re.search(r'(Quarto|Gabinete|Loja|Sala|Oficina|Consultório|Escritório) d[eoa] [A-Z]',' '.join(s[k] for a in an for s in a['salas'] for k in(1,2))))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def abre(role,store=None):
        ctx=b.new_context(viewport={"width":390,"height":780},bypass_csp=True,service_workers='block');ctx.add_init_script("window.__ROLE="+json.dumps(role))
        if store:ctx.add_init_script("localStorage.setItem('__store',"+json.dumps(json.dumps(store))+")")
        def rt(r):
            u=r.request.url
            if 'comum.js' in u:r.fulfill(body=STUB,content_type='application/javascript')
            elif '/cidade.html' in u:
                h=open(ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');r.fulfill(body=h[:i]+";window.__t={get B(){return BASE3D},C:AREA_CTX,get DATA(){return DATA}};window.cam=(x,z,o)=>{const T=__t.C;T.controls.target.set(x,0,z);T.camera.position.set(x+o[0],o[1],z+o[2]);T.redesenha()};"+h[i:],content_type='text/html; charset=utf-8')
            elif u.startswith(U):r.continue_()
            else:r.abort()
        ctx.route('**/*',rt);pg=ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and 'net::' not in m.text and pg.errs.append(m.text[:300]))
        pg.goto(U+'/cidade.html?camp=c1');pg.wait_for_function("()=>!document.getElementById('loading')&&window.__t&&__t.B",timeout=300000);pg.wait_for_timeout(1200);return ctx,pg
    ctx,pg=abre('mestre')
    if not pg.evaluate("()=>__t.C.masterNow()"):pg.evaluate("()=>document.querySelector('#segModo [data-v=mestre]').click()")
    chk('de longe não baixa nada',pg.evaluate("()=>__t.B.estado")==0)
    pg.evaluate("()=>cam(-952,212,[0,260,250])");pg.wait_for_function("()=>__t.B.ativa",timeout=240000);pg.wait_for_timeout(1500);pg.screenshot(path=SHOT+'t92_perto.png')
    r=pg.evaluate("()=>{const g=__t.B.modelo.novo;return {vis:g.visible,filhos:g.children.length,sumiu:__t.C.instMeshes.reduce((n,m)=>n+(m.userData.escondidas?m.userData.escondidas.size:0),0),dh:Math.abs(__t.C.H(-1050,172.5)-15.21)}}")
    chk('de perto entra a detalhada e a simples some',r['vis'] and r['filhos']>50 and r['sumiu']>1000,r);chk('terreno na mesma altura do modelo',r['dh']<.05,r)
    pg.evaluate("()=>{const s=document.getElementById('bd-sel');s.value='p2a0';s.dispatchEvent(new Event('change'))}");pg.wait_for_function("()=>__t.B.dentro",timeout=240000);pg.wait_for_timeout(2500);pg.screenshot(path=SHOT+'t92_dentro.png')
    r=pg.evaluate("()=>({id:__t.B.dentro.id,n:__t.B.dentro.grupo.children.length,b:document.querySelectorAll('#bd-com button').length,v:!!document.getElementById('bd-sai').offsetParent})")
    chk('mestre abre o pronto-socorro por dentro',r['id']=='p2a0' and r['n']>5 and r['b']>=6 and r['v'],r)
    pg.click('#bd-sai')
    try:pg.wait_for_function("()=>!__t.B.dentro&&__t.C.controls.target.y===0&&!document.body.classList.contains('bd-dentro')",timeout=60000)  # a câmera volta voando; lento no GitHub
    except Exception:pass
    chk('volta para fora',pg.evaluate("()=>!__t.B.dentro&&__t.C.controls.target.y===0&&!document.body.classList.contains('bd-dentro')"))
    pg.evaluate("()=>document.getElementById('btnArea').click()");pg.wait_for_timeout(1500)
    pg.evaluate("()=>{__t.C.controls.target.x=-952;__t.C.controls.target.z=262;document.querySelector('#am-tam [data-t=p]').click()}");pg.wait_for_timeout(2500)
    pg.click('#am-vai');pg.wait_for_function("()=>document.querySelector('#am-ver.pronto #am-cria')",timeout=400000);pg.wait_for_timeout(1500);pg.screenshot(path=SHOT+'t92_area.png')
    r=pg.evaluate("()=>{const R=CidadeMesa.res;window.__img=R.canvas.toDataURL('image/jpeg',.8);return {p:R.paredes.length,d:R.portas,l:R.luzes.length}}")
    import base64;open(SHOT+'t92_mapa.jpg','wb').write(base64.b64decode(pg.evaluate("()=>__img").split(',')[1]))
    chk('área na mesa: paredes do muro, portão e luzes',r['p']>=5 and r['d']==1 and r['l']>0,r)
    pg.evaluate("()=>document.querySelector('#am-ver .am-l button, #am-fica')?.click()")
    chk('sem erro de script (mestre)',not pg.errs,pg.errs)
    pg.evaluate('()=>__t.C.save()');pg.wait_for_timeout(2500);store=pg.evaluate('()=>window.__STORE');ctx.close()
    ctx,pg=abre('jogador',store);pg.evaluate("()=>{__t.DATA.distritos[5].descoberto=false;cam(-952,212,[0,260,250])}");pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>({e:__t.B.estado,s:!!document.getElementById('bd-sel').offsetParent,o:document.getElementById('bd-sel').options.length})")
    chk('jogador: bairro não explorado fica com a Base simples, sem seletor de andares',r['e']==0 and not r['s'] and r['o']<=1,r)
    pg.evaluate("()=>{__t.DATA.distritos[5].descoberto=true;__t.C.redesenha()}");pg.wait_for_function("()=>__t.B.ativa",timeout=240000);chk('jogador: bairro explorado mostra a Base detalhada',True);chk('sem erro de script (jogador)',not pg.errs,pg.errs);b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)
