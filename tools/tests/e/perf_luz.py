# Medição: escuridão com luzes e muitas paredes, arrastando um token com luz (o caso mais pesado do tabletop).
import os, sys, json, time, collections, random
from lib import *
CPU=float(os.environ.get('CPU',4));NW=int(os.environ.get('NW',600));rot=sys.argv[1] if len(sys.argv)>1 else 'medida'
d=seed();random.seed(7)
W=[]
for i in range(NW):
    x=random.randint(0,3000);y=random.randint(0,2000)
    if random.random()<.5:W.append({"x1":x,"y1":y,"x2":x+random.randint(60,260),"y2":y})
    else:W.append({"x1":x,"y1":y,"x2":x,"y2":y+random.randint(60,260)})
pgx.admin("update public.cenas set escuro=true, escuridao=.92, paredes='%s'::jsonb where id='%s'"%(json.dumps(W),d['cA']))
pgx.admin("update public.tokens set dados=dados||'{\"lo\":1,\"lz\":8,\"la\":360,\"ld\":0,\"lm\":\"l\"}'::jsonb where cena_id='%s'"%d['cA'])
NTOK=int(os.environ.get('NTOK',0))
if NTOK:
    pgx.admin(f"""insert into public.tokens(id,cena_id,nome,imagem_id,x,y,criado_por,oculto,travado,dados)
 select ('d0'||lpad(i::text,6,'0')||'-0000-4000-8000-000000000000')::uuid,'{d['cA']}','NPC '||i,'{d['gob']}',(i%15)*100,(i/15)*100,'{U['M']}',false,false,'{{"hp":10,"pv":10,"mn":0,"mm":0,"ini":1,"bar":1,"lo":1,"lz":6,"la":360,"ld":0,"lm":"l"}}'::jsonb from generate_series(1,{NTOK}) i""")
def metr(c):return {x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']}
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,bypass_csp=True)
    ctx.route('**/@supabase/supabase-js@2**',lambda r:r.fulfill(status=200,content_type='application/javascript',body=MOCK))
    ctx.add_init_script("localStorage.setItem('me','%s')"%U['M'])
    ctx.add_init_script("try{localStorage.setItem('tutorial_mesa','1');localStorage.setItem('tutorial_inicio','1')}catch(e){}")
    ctx.expose_function('pgcall',lambda s:json.dumps(pgx.handle(json.loads(s)),default=str))
    pg=ctx.new_page();pg.errs=[]
    pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    cdp=ctx.new_cdp_session(pg);cdp.send('Performance.enable');cdp.send('Emulation.setCPUThrottlingRate',{'rate':CPU})
    pg.goto(URL+'?mesa='+d['m']);espera(pg,"document.getElementById('cs')&&/salvo/.test(document.getElementById('cs').textContent)",120000)
    pg.evaluate("(()=>{const t=S.tok.find(t=>t.n=='Goblin'),g=S.gs;S.v={x:195-(t.x+g/2)*.5,y:420-(t.y+g/2)*.5,z:.5};draw()})()");pg.wait_for_timeout(800)
    pg.evaluate("""()=>{window.__r={n:0,t:0,max:0};const o=window.render;window.render=function(){const t=performance.now();o.apply(this,arguments);const d=performance.now()-t;__r.n++;__r.t+=d;if(d>__r.max)__r.max=d}}""")
    if os.environ.get('SYNC'):
        print(json.dumps(pg.evaluate("""()=>{const out={};const mk=()=>({s:{cur:S.cur,gs:S.gs,gm:S.gm,grid:S.grid,fg:S.fg,fcol:S.fcol,tok:S.tok,maps:S.maps,ints:S.ints||[],luzes:S.luzes||[],nt:S.nt,dl:S.dl,lg:S.nt?lightsData():[]}});
 let t=performance.now();const p=mk();out.montar_ms=performance.now()-t;
 t=performance.now();const j=JSON.stringify(p);out.stringify_ms=performance.now()-t;out.bytes=j.length;
 t=performance.now();structuredClone(p);out.clone_ms=performance.now()-t;
 t=performance.now();snapJ();out.snapJ_ms=performance.now()-t;return out}""")));sys.exit(0)
    cdp.send('Profiler.enable');cdp.send('Profiler.setSamplingInterval',{'interval':500});cdp.send('Profiler.start')
    a=metr(cdp)
    tk=pg.evaluate("(()=>{const t=S.tok.find(t=>t.n=='Goblin');const r=cv.getBoundingClientRect(),v=S.v,g=S.gs;return [r.left+v.x+(t.x+g/2)*v.z,r.top+v.y+(t.y+g/2)*v.z]})()")
    print('dbg',tk,pg.evaluate('JSON.stringify([tool,S.tok.length,S.nt,S.walls.length,S.v,cv.clientWidth,cv.clientHeight])'))
    pg.mouse.move(tk[0],tk[1]);pg.mouse.down()
    print('dbg2',pg.evaluate('JSON.stringify([!!drag,drag&&drag.k,!!sel])'))
    for i in range(80):pg.mouse.move(tk[0]+i*1.2,tk[1]+(i%10)*2)
    pg.mouse.up();pg.wait_for_timeout(400)
    z=metr(cdp);prof=cdp.send('Profiler.stop')['profile']
    r=pg.evaluate('window.__r')
    nodes={n['id']:n for n in prof['nodes']};self=collections.Counter()
    for s,dt in zip(prof['samples'],prof['timeDeltas']):self[s]+=dt
    agg=collections.Counter()
    for nid,t in self.items():
        cf=nodes[nid]['callFrame'];agg[(cf['functionName'] or '(anon)')+' @'+str(cf['lineNumber']+1)]+=t
    print(json.dumps({'rotulo':rot,'cpu_x':CPU,'paredes':NW,'quadros':r['n'],'ms_por_quadro':round(r['t']/max(1,r['n']),1),'max_ms':round(r['max'],1),'cpu_s':round(z['TaskDuration']-a['TaskDuration'],2),'erros':pg.errs[:3]}))
    for k,t in agg.most_common(8):print(f'{t/1e6:6.2f}s  {k}')
    b.close()
