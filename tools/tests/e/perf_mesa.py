# Medição de desempenho do tabletop (celular fraco simulado): carga, uso parado, arrastar o mapa, biblioteca grande.
# Uso: PGDB=perf python3 perf_mesa.py [rótulo]   (banco criado com tools/tests/t/mkdb.sh trocando e2e por perf)
# Não é teste de passa/falha: imprime números para comparar antes e depois de uma otimização.
import os, sys, json, time
from lib import *

NTOK = int(os.environ.get('NTOK', 150))
NARQ = int(os.environ.get('NARQ', 120))
CPU = float(os.environ.get('CPU', 4))
rot = sys.argv[1] if len(sys.argv) > 1 else 'medida'

d = seed()
m = d['m']
# biblioteca grande: NARQ tokens com miniatura de ~8 KB e 20 mapas sem miniatura (como no banco real)
fake = 'data:image/webp;base64,' + ('A' * 8000)
pgx.admin(f"""insert into public.arquivos(id,mesa_id,tipo,nome,path,mime,tamanho,criado_por,miniatura)
 select ('b0'||lpad(i::text,6,'0')||'-0000-4000-8000-000000000000')::uuid,'{m}','chr','Token '||i,'{m}/x'||i||'.png','image/png',10,'{U['M']}','{fake}' from generate_series(1,{NARQ}) i""")
pgx.admin(f"""insert into public.arquivos(id,mesa_id,tipo,nome,path,mime,tamanho,criado_por)
 select ('c0'||lpad(i::text,6,'0')||'-0000-4000-8000-000000000000')::uuid,'{m}','mapa','Mapa extra '||i,'{m}/m'||i||'.png','image/png',10,'{U['M']}' from generate_series(1,20) i""")
pgx.admin(f"""insert into public.tokens(id,cena_id,nome,imagem_id,x,y,criado_por,oculto,travado,dados)
 select ('d0'||lpad(i::text,6,'0')||'-0000-4000-8000-000000000000')::uuid,'{d['cA']}','NPC '||i,('b0'||lpad(((i-1)%{NARQ}+1)::text,6,'0')||'-0000-4000-8000-000000000000')::uuid,
 (i%15)*100,(i/15)*100,'{U['M']}',false,false,'{{"hp":10,"pv":10,"mn":0,"mm":0,"ini":1,"bar":1}}'::jsonb from generate_series(1,{NTOK}) i""")

def metr(cdp):
    r = cdp.send('Performance.getMetrics')['metrics']
    return {x['name']: x['value'] for x in r}

with sync_playwright() as p:
    b = p.chromium.launch(args=['--enable-precise-memory-info'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, bypass_csp=True)
    ctx.route('**/@supabase/supabase-js@2**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=MOCK))
    ctx.add_init_script("localStorage.setItem('me','%s')" % U['M'])
    ctx.add_init_script("try{localStorage.setItem('tutorial_mesa','1');localStorage.setItem('tutorial_inicio','1')}catch(e){}")
    ctx.expose_function('pgcall', lambda s: json.dumps(pgx.handle(json.loads(s)), default=str))
    pg = ctx.new_page()
    reqs = {'n': 0, 'img': 0}
    pg.on('request', lambda r: (reqs.__setitem__('n', reqs['n'] + 1), reqs.__setitem__('img', reqs['img'] + (1 if r.resource_type == 'image' else 0))))
    cdp = ctx.new_cdp_session(pg)
    cdp.send('Performance.enable')
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU})
    t0 = time.time()
    pg.goto(URL + '?mesa=' + d['m'])
    espera(pg, "document.getElementById('cs')&&/salvo/.test(document.getElementById('cs').textContent)", 120000)
    carga = time.time() - t0
    pg.wait_for_timeout(1500)
    m1 = metr(cdp)
    out = {'rotulo': rot, 'cpu_x': CPU, 'tokens': NTOK + 4, 'arquivos': NARQ + 24}
    out['carga_s'] = round(carga, 2)
    out['carga_cpu_s'] = round(m1['TaskDuration'], 2)
    out['script_s'] = round(m1['ScriptDuration'], 2)
    out['layout_s'] = round(m1['LayoutDuration'] + m1['RecalcStyleDuration'], 2)
    out['heap_MB'] = round(m1['JSHeapUsedSize'] / 1e6, 1)
    out['nos_dom'] = int(m1['Nodes'])
    out['requisicoes'] = reqs['n']
    # parado, 8 s
    a = metr(cdp); pg.wait_for_timeout(8000); z = metr(cdp)
    out['parado_cpu_pct'] = round((z['TaskDuration'] - a['TaskDuration']) / 8 * 100 / CPU, 1)
    # tempo por quadro ao arrastar o mapa (render instrumentado)
    pg.evaluate("""()=>{window.__r={n:0,t:0,max:0};const o=window.render;window.render=function(){const t=performance.now();o.apply(this,arguments);const d=performance.now()-t;__r.n++;__r.t+=d;if(d>__r.max)__r.max=d}}""")
    pg.evaluate("S.v={x:0,y:0,z:.6};draw()")
    pg.wait_for_timeout(500)
    pg.evaluate("window.__r={n:0,t:0,max:0}")
    a = metr(cdp)
    t1 = time.time()
    pg.mouse.move(200, 400)
    pg.mouse.down()
    for i in range(60):
        pg.mouse.move(200 + (i % 30) * 4, 400 + (i % 20) * 4)
    pg.mouse.up()
    pg.wait_for_timeout(300)
    z = metr(cdp)
    r = pg.evaluate('window.__r')
    out['arrastar_quadros'] = r['n']
    out['arrastar_ms_por_quadro'] = round(r['t'] / max(1, r['n']), 2)
    out['arrastar_max_ms'] = round(r['max'], 1)
    out['arrastar_cpu_s'] = round(z['TaskDuration'] - a['TaskDuration'], 2)
    # abrir o dock de arquivos (lista grande de tokens e de mapas)
    a = metr(cdp); n0 = reqs['n']; i0 = reqs['img']
    pg.evaluate("document.getElementById('da').click()")
    pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('#dt [data-tab=chr]')&&document.querySelector('#dt [data-tab=chr]').click()")
    pg.wait_for_timeout(1500)
    z = metr(cdp)
    out['dock_cpu_s'] = round(z['TaskDuration'] - a['TaskDuration'], 2)
    out['dock_requisicoes_img'] = reqs['img'] - i0
    out['dock_itens'] = pg.evaluate("document.querySelectorAll('#dr .th').length")
    # salvar depois de mexer num token (diff de tudo)
    pg.evaluate("window.__s={n:0,t:0};const od=window.diffs;if(od)window.diffs=function(){const t=performance.now();const r=od.apply(this,arguments);__s.n++;__s.t+=performance.now()-t;return r}")
    pg.evaluate("S.tok[0].x+=50;save&&save()")
    pg.wait_for_timeout(1500)
    out['diffs'] = pg.evaluate('window.__s')
    out['erros'] = len(pg.errs) if hasattr(pg, 'errs') else 0
    print(json.dumps(out, ensure_ascii=False))
    b.close()
