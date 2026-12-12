# Medição do mapa 3D da cidade (carga e uso parado) com CPU lenta simulada. Imprime números; não é teste.
import json,os,sys,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
src=open(os.path.join(HERE,'t65.py'),encoding='utf-8').read()
STUB=src.split('STUB=r"""',1)[1].split('"""',1)[0]
CPU=float(os.environ.get('CPU',4));rot=sys.argv[1] if len(sys.argv)>1 else 'medida'
def metr(c):return {x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--enable-precise-memory-info','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,bypass_csp=True)
    ctx.add_init_script("window.__ROLE='mestre'")
    def rt(route):
        u=route.request.url
        if 'comum.js' in u:route.fulfill(body=STUB,content_type='application/javascript')
        elif u.startswith('file://'):route.continue_()
        else:route.abort()
    ctx.route('**/*',rt);pg=ctx.new_page();pg.errs=[]
    pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    cdp=ctx.new_cdp_session(pg);cdp.send('Performance.enable');cdp.send('Emulation.setCPUThrottlingRate',{'rate':CPU})
    t0=time.time();pg.goto('file://'+ROOT+'/cidade.html?camp=c1')
    pg.wait_for_function("()=>!document.getElementById('loading')",timeout=600000)
    carga=time.time()-t0;pg.wait_for_timeout(2000);m=metr(cdp)
    out={'rotulo':rot,'cpu_x':CPU,'carga_s':round(carga,1),'cpu_s':round(m['TaskDuration'],1),'script_s':round(m['ScriptDuration'],1),'heap_MB':round(m['JSHeapUsedSize']/1e6),'nos_dom':int(m['Nodes'])}
    a=metr(cdp);pg.wait_for_timeout(8000);z=metr(cdp)
    out['parado_cpu_pct']=round((z['TaskDuration']-a['TaskDuration'])/8*100/CPU,1)
    out['erros']=pg.errs[:3]
    print(json.dumps(out,ensure_ascii=False));b.close()
