# Medição da ficha (Ordem Paranormal e SFL): carga e tempo de redesenhar a ficha, com CPU lenta simulada.
import os,sys,json,time
from lib2 import *
CPU=float(os.environ.get('CPU',4));rot=sys.argv[1] if len(sys.argv)>1 else 'medida'
d=seed();camp=ids(9,1)
def metr(c):return {x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
res=[]
for sis in ('op','sfl'):
    pgx.admin(f"update public.campanhas set sistema='{sis}' where id='{camp}'")
    with sync_playwright() as p:
        b=p.chromium.launch()
        ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,bypass_csp=True)
        ctx.route('**/@supabase/supabase-js@2**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=MOCK))
        ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort());ctx.route('**/fonts.gstatic.com/**',lambda r:r.abort())
        ctx.add_init_script("localStorage.setItem('me','%s')"%U['J'])
        ctx.add_init_script("try{localStorage.setItem('tutorial_mesa','1');localStorage.setItem('tutorial_inicio','1')}catch(e){}")
        ctx.expose_function('pgcall',lambda s:json.dumps(pgx.handle(json.loads(s)),default=str))
        pg=ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
        cdp=ctx.new_cdp_session(pg);cdp.send('Performance.enable');cdp.send('Emulation.setCPUThrottlingRate',{'rate':CPU})
        t0=time.time();pg.goto(BASE+'ficha.html?id='+d['fJ']);espera(pg,"document.querySelector('#app')&&document.querySelector('#app').children.length>0",120000)
        pg.wait_for_timeout(1500);m=metr(cdp);carga=time.time()-t0
        out={'rotulo':rot,'sistema':sis,'cpu_x':CPU,'carga_s':round(carga,2),'cpu_s':round(m['TaskDuration'],2),'script_s':round(m['ScriptDuration'],2),'nos_dom':int(m['Nodes']),'heap_MB':round(m['JSHeapUsedSize']/1e6,1)}
        out['render_ms']=round(pg.evaluate("(()=>{const t=performance.now();for(let i=0;i<10;i++)render();return (performance.now()-t)/10})()"),1)
        # percorre as abas e mede cada render
        abas=pg.evaluate("[...document.querySelectorAll('#tabs button')].map(b=>b.textContent)")
        tm={}
        for i,a in enumerate(abas):
            pg.evaluate("(i)=>document.querySelectorAll('#tabs button')[i].click()",i);pg.wait_for_timeout(250)
            tm[a]=round(pg.evaluate("(()=>{const t=performance.now();for(let i=0;i<5;i++)render();return (performance.now()-t)/5})()"),1)
        out['render_por_aba_ms']=tm
        out['erros']=pg.errs[:3]
        print(json.dumps(out,ensure_ascii=False));b.close()
