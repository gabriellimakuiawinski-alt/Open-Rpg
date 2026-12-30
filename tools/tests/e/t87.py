# t87 (29/12/2026): mapa da cidade — mapas prontos ligados a um lugar (cidade-mesa.js, mapas/<lugar>/).
# Pino no lugar, prévia, cena com vários pedaços, paredes e luzes; falha no meio não deixa sobra.
import json,os,sys
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
src=open(os.path.join(HERE,'t65.py'),encoding='utf-8').read();STUB=src.split('STUB=r"""',1)[1].split('"""',1)[0]
SHOT='/tmp/open-rpg-shots/';os.makedirs(SHOT,exist_ok=True)
STUB+=r"""
;(()=>{const L=window.__ops=[],db=window.Mesa.db,de=db.from;window.__falha=false;
db.from=t=>{const q=de(t);return new Proxy({},{get(_,k){
  if(k==='insert')return async v=>{L.push(['insert',t,JSON.parse(JSON.stringify(v))]);return {data:null,error:null}};
  if(k==='delete')return ()=>({eq:async(c,v)=>{L.push(['delete',t,v]);return {data:null,error:null}}});
  if(t==='mesas'&&k==='select')return ()=>({eq:async()=>({data:[{id:'m1',nome:'Mesa SFL'}],error:null})});
  return q[k]}})};
db.storage={from:b=>({upload:async(p,f)=>{L.push(['upload',b,p,f.size,f.type]);const n=L.filter(x=>x[0]==='upload').length;return window.__falha&&n===2?{error:{message:'sem rede'}}:{data:{},error:null}},remove:async p=>{L.push(['remove',b,p]);return {data:null,error:null}}})}})();"""
BASE='http://localhost/';FALTA=['']
ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:300] if (not c and x!="") else ""))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def abre(role,store=None):
        ctx=b.new_context(viewport={"width":390,"height":844},has_touch=True,bypass_csp=True);ctx.add_init_script("window.__ROLE="+json.dumps(role))
        if store:ctx.add_init_script("localStorage.setItem('__store',"+json.dumps(json.dumps(store))+")")
        def rt(r):
            u=r.request.url
            if 'comum.js' in u:r.fulfill(body=STUB,content_type='application/javascript')
            elif u.split('?')[0].endswith('/cidade.html'):
                h=open(ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');r.fulfill(body=h[:i]+";window.__t={camera,landmark,get DATA(){return DATA},ORpublico,controls,masterNow,scene,FX};"+h[i:],content_type='text/html; charset=utf-8')
            elif u.startswith(BASE):
                f=ROOT+u[len(BASE)-1:].split('?')[0]
                if FALTA[0] and f.endswith(FALTA[0]):r.fulfill(status=404,body='')
                elif os.path.isfile(f):r.fulfill(path=f)
                else:r.fulfill(status=404,body='')
            else:r.abort()
        ctx.route('**/*',rt);pg=ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
        pg.goto(BASE+'cidade.html?camp=c1');return ctx,pg
    ctx,pg=abre('mestre');pg.wait_for_function("()=>!document.getElementById('loading')&&window.CidadeMesa",timeout=300000);pg.wait_for_timeout(1500)
    if not pg.evaluate("()=>__t.masterNow()"):pg.evaluate("()=>document.querySelector('#segModo [data-v=mestre]').click()")
    # os arquivos de cada mapa pronto batem com o mapa.json
    for q in pg.evaluate("()=>CidadeMesa.PRONTOS.flatMap(p=>p.partes)"):
        d=json.load(open(ROOT+'/'+q['pasta']+'mapa.json'));im=d['imagens']
        chk(q['id']+': pedaços cobrem o mapa e cabem na mesa',sum(i['w']*i['h'] for i in im)==d['W']*d['H'] and all(i['w']*i['h']<=16e6 for i in im),im)
        s=pg.evaluate("async L=>{const o=[];for(const u of L){const i=new Image();i.src=u;await i.decode();o.push([i.naturalWidth,i.naturalHeight])}return o}",[q['pasta']+i['arq'] for i in im])
        chk(q['id']+': tamanho real das imagens',s==[[i['w'],i['h']] for i in im],s)
        chk(q['id']+': grade inteira',d['grade']==152 and d['W']%152==0 and d['H']%152==0 or q['id']=='estadio' and d['grade']==72,[d['W'],d['H'],d['grade']])
        chk(q['id']+': paredes e luzes dentro do mapa',all(-d['grade']<=w[k]<=d['W' if k[0]=='x' else 'H']+d['grade'] for w in d['paredes'] for k in('x1','y1','x2','y2')) and all(0<=l['x']<=d['W'] and 0<=l['y']<=d['H'] for l in d['luzes']))
    pg.evaluate("()=>{const p=CidadeMesa.PRONTOS[0];__t.controls.target.set(p.x0+p.w/2,0,p.z0+p.h/2);__t.camera.position.set(p.x0+p.w/2,520,p.z0+p.h/2+420)}");pg.wait_for_timeout(2500);pg.screenshot(path=SHOT+'t87_pino.png')
    chk('pino do mapa pronto aparece no estádio',pg.evaluate("()=>{const e=document.querySelector('.am-pino.pronto');return !!e&&e.style.display!=='none'}"))
    dist=pg.evaluate("()=>(l=>{if(!l)return null;const q=Array.isArray(l)?{x:l[0],z:l[l.length-1]}:l.position||(l.x===undefined?l.o||l.g||l:l);return [q.x,q.z]})(__t.landmark.estadio)")
    if dist:
        q=pg.evaluate("()=>{const p=CidadeMesa.PRONTOS[0];return [p.x0+p.w/2,p.z0+p.h/2]}");chk('no lugar do estádio 3D',abs(q[0]-dist[0])<1 and abs(q[1]-dist[1])<1,[q,dist])
    # toque de verdade: #labels não recebe toque, então o pino precisa ligar pointer-events (30/12/2026)
    c0=pg.evaluate("()=>{const r=document.querySelector('.am-pino.pronto').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}")
    chk('o pino recebe o toque',pg.evaluate("c=>!!document.elementFromPoint(c[0],c[1])?.closest('.am-pino')",c0));pg.touchscreen.tap(*c0);pg.wait_for_selector('#am-ver.pronto #am-cria',timeout=120000);pg.wait_for_timeout(1200);pg.screenshot(path=SHOT+'t87_ver.png')
    chk('prévia aberta com o nome do lugar',pg.evaluate("()=>document.getElementById('am-nome').value")=='Acampamento do Estádio')
    pg.click('#am-grade');pg.wait_for_timeout(200);chk('grade liga',pg.evaluate("()=>document.querySelector('#am-ver svg').style.display")=='');pg.screenshot(path=SHOT+'t87_grade.png')
    pg.evaluate("()=>{window.__falha=true}");pg.click('#am-cria');pg.wait_for_function("()=>/Tentar/.test(document.getElementById('am-cria').textContent)",timeout=120000)
    o=pg.evaluate("()=>__ops.splice(0)");i=[x[2]['id'] for x in o if x[0]=='insert' and x[1]=='arquivos'];de=[x[2] for x in o if x[0]=='delete' and x[1]=='arquivos']
    chk('falha no 2º pedaço apaga os dois já enviados',len(i)==2 and sorted(i)==sorted(de) and len([1 for x in o if x[0]=='remove'])==2 and not any(x[0]=='insert' and x[1]=='cenas' for x in o),[x[:2] for x in o])
    pg.evaluate("()=>{window.__falha=false}");FALTA[0]='3.webp';pg.click('#am-cria');pg.wait_for_function("()=>/Tentar/.test(document.getElementById('am-cria').textContent)",timeout=120000);FALTA[0]=''
    o=pg.evaluate("()=>__ops.splice(0)");chk('pedaço que não baixa não deixa sobra',len([1 for x in o if x[0]=='delete' and x[1]=='arquivos'])==2 and not any(x[0]=='insert' and x[1]=='cenas' for x in o),[x[:2] for x in o])
    pg.click('#am-cria');pg.wait_for_selector('#am-todos',timeout=120000);pg.screenshot(path=SHOT+'t87_criada.png')
    o=pg.evaluate("()=>__ops");A=[x[2] for x in o if x[0]=='insert' and x[1]=='arquivos'];M=[x[2] for x in o if x[0]=='insert' and x[1]=='mapas_cena'];c=[x[2] for x in o if x[0]=='insert' and x[1]=='cenas']
    chk('cena única com os 3 pedaços lado a lado',len(c)==1 and len(A)==3 and [m['x'] for m in M]==[0,2520,5040] and [m['arquivo_id'] for m in M]==[a['id'] for a in A] and all(m['cena_id']==c[0]['id'] and m['escala']==1 for m in M),M)
    chk('cena com grade, paredes, portas e luzes com id',c[0]['grade_px']==72 and len(c[0]['paredes'])>100 and any(w['d'] for w in c[0]['paredes']) and len(c[0]['luzes'])>10 and all(l.get('id') for l in c[0]['luzes']),c[0]['grade_px'])
    z=pg.evaluate("()=>({a:__t.DATA.areasMesa,pub:JSON.stringify(__t.ORpublico(__t.DATA)).includes('areasMesa'),pr:document.querySelectorAll('#areaList [data-pr]').length})")
    chk('vira área da mesa e não vai aos jogadores',z['a'][0].get('pronto')=='estadio' and not z['pub'] and z['pr']==1,z)
    # andares: cada um vira a sua cena; o que já foi criado abre a mesa em vez de criar outra vez
    chk('abas com o gramado e os 3 andares',pg.evaluate("()=>[...document.querySelectorAll('.am-abas button')].map(b=>b.textContent)")==['Gramado ✓','Térreo','1º andar','2º andar'])
    for k,nome in((1,'Estádio · Térreo'),(2,'Estádio · 1º andar'),(3,'Estádio · 2º andar')):
        pg.evaluate("k=>document.querySelector(`.am-abas [data-pt='${k}']`).click()",k);pg.wait_for_function("n=>document.querySelector('#am-ver.pronto')&&document.getElementById('am-nome')&&document.getElementById('am-nome').value===n",arg=nome,timeout=120000);pg.wait_for_timeout(900);pg.screenshot(path=SHOT+f't87_andar{k}.png')
    pg.evaluate("()=>__ops.splice(0)");pg.click('#am-cria');pg.wait_for_selector('#am-todos',timeout=120000)
    o=pg.evaluate("()=>__ops");c2=[x[2] for x in o if x[0]=='insert' and x[1]=='cenas'];M2=[x[2] for x in o if x[0]=='insert' and x[1]=='mapas_cena']
    chk('2º andar vira outra cena',len(c2)==1 and c2[0]['grade_px']==152 and c2[0]['id']!=c[0]['id'] and len(M2)>=2 and M2[0]['x']==0,c2[0]['grade_px'] if c2 else '')
    pg.evaluate("()=>document.querySelector(`.am-abas [data-pt='0']`).click()");pg.wait_for_function("()=>document.querySelector('#am-ver.pronto')&&/já está na mesa/.test(document.getElementById('am-pe').textContent)",timeout=120000)
    chk('parte já criada não cria de novo',pg.evaluate("()=>!document.getElementById('am-cria')&&!!document.getElementById('am-todos')"));pg.screenshot(path=SHOT+'t87_ja.png')
    pg.click('#am-novo');pg.wait_for_timeout(200);pg.click('#am-cria');pg.wait_for_selector('#am-todos',timeout=120000)
    chk('criar de novo troca o registro da parte',pg.evaluate("()=>__t.DATA.areasMesa.filter(s=>s.pronto==='estadio').length")==1)
    pg.click('#am-fica');pg.wait_for_timeout(1500)
    chk('pino vira o da mesa',pg.evaluate("()=>!document.querySelector('.am-pino.pronto')&&document.querySelectorAll('.am-pino:not(.andares)').length===1"))
    pg.evaluate("()=>document.querySelector('#areaList [data-ab=x]').click()");pg.wait_for_timeout(500);pg.evaluate("()=>document.querySelector('#areaList [data-ab=x]').click()");pg.wait_for_timeout(900)
    try: pg.wait_for_function("()=>!!document.querySelector('.am-pino.pronto')&&!!document.querySelector('#areaList [data-pr]')",timeout=60000)  # o pino só volta no próximo quadro do mapa 3D, lento no CI
    except Exception: pass
    chk('tirar da lista devolve o mapa pronto',pg.evaluate("()=>!!document.querySelector('.am-pino.pronto')&&!!document.querySelector('#areaList [data-pr]')"))
    chk('sem erro de script',not pg.errs,pg.errs);b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)
