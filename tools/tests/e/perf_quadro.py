# Medição do quadro de investigação: carga e arrastar uma carta com muitos fios, CPU lenta simulada.
import os,sys,json,time,random
from lib2 import *
CPU=float(os.environ.get('CPU',4));NI=int(os.environ.get('NI',120));NL=int(os.environ.get('NL',180));rot=sys.argv[1] if len(sys.argv)>1 else 'medida'
d=seed();CID=ids(9,1);random.seed(3)
for i in range(NI):
    pgx.admin(f"insert into public.quadro_itens(id,campanha_id,autor,tipo,titulo,texto,cor,x,y,rot) values ('e0{i:06x}-0000-4000-8000-000000000000','{CID}','{U['M']}','nota','Nota {i}','Texto da nota {i} '||repeat('x',60),'amarelo',{random.randint(0,2200)},{random.randint(0,1500)},{random.randint(-4,4)})")
for i in range(NL):
    a=random.randrange(NI);b=(a+1+random.randrange(NI-1))%NI
    pgx.admin(f"insert into public.quadro_ligacoes(campanha_id,autor,de,para) values ('{CID}','{U['M']}','e0{a:06x}-0000-4000-8000-000000000000','e0{b:06x}-0000-4000-8000-000000000000')")
def metr(c):return {x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,bypass_csp=True)
    ctx.route('**/@supabase/supabase-js@2**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=MOCK))
    ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort());ctx.route('**/fonts.gstatic.com/**',lambda r:r.abort())
    ctx.add_init_script("localStorage.setItem('me','%s')"%U['M'])
    ctx.add_init_script("try{localStorage.setItem('tutorial_mesa','1');localStorage.setItem('tutorial_inicio','1')}catch(e){}")
    ctx.expose_function('pgcall',lambda s:json.dumps(pgx.handle(json.loads(s)),default=str))
    pg=ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    cdp=ctx.new_cdp_session(pg);cdp.send('Performance.enable');cdp.send('Emulation.setCPUThrottlingRate',{'rate':CPU})
    t0=time.time();pg.goto(BASE+'quadro.html?camp='+CID);espera(pg,"document.querySelectorAll('.c').length>=%d"%NI,120000)
    carga=time.time()-t0;pg.wait_for_timeout(800)
    out={'rotulo':rot,'cpu_x':CPU,'itens':NI,'fios':NL,'carga_s':round(carga,2),'fios_desenhados':pg.evaluate("document.querySelectorAll('#fios line').length")}
    pg.evaluate("window.__f={n:0,t:0};const o=window.fios;window.fios=function(){const t=performance.now();const r=o.apply(this,arguments);__f.n++;__f.t+=performance.now()-t;return r}")
    # carta no meio da tela: rola o quadro até ela
    pos=pg.evaluate("(()=>{const e=document.querySelector('.c');e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();return [r.left+20,r.top+20]})()")
    pg.wait_for_timeout(300);a=metr(cdp)
    import collections
    cdp.send('Profiler.enable');cdp.send('Profiler.setSamplingInterval',{'interval':500});cdp.send('Profiler.start')
    pg.mouse.move(pos[0],pos[1]);pg.mouse.down()
    for i in range(60):pg.mouse.move(pos[0]+i*2,pos[1]+i*1.5)
    pg.mouse.up();pg.wait_for_timeout(500);z=metr(cdp)
    prof=cdp.send('Profiler.stop')['profile'];nodes={n['id']:n for n in prof['nodes']};self=collections.Counter()
    for sm,dt in zip(prof['samples'],prof['timeDeltas']):self[sm]+=dt
    agg=collections.Counter()
    for nid,t in self.items():
        cf=nodes[nid]['callFrame'];agg[(cf['functionName'] or '(anon)')+' @'+str(cf['lineNumber']+1)]+=t
    for k,t in agg.most_common(7):print(f'{t/1e6:6.2f}s  {k}')
    f=pg.evaluate('window.__f')
    out.update({'movimentos':f['n'],'ms_por_fios':round(f['t']/max(1,f['n']),2),'arrastar_cpu_s':round(z['TaskDuration']-a['TaskDuration'],2),'erros':pg.errs[:3]})
    print(json.dumps(out,ensure_ascii=False));b.close()
