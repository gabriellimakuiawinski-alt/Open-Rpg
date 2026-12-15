# t76 (15/12/2026): mapa da cidade — prédios do catálogo (V12) no Centro Comercial e no Bairro dos Prédios,
# com degradação individual (4 níveis) e o entorno do estádio (v13).
# Confere que os modelos entram (instâncias por bairro, variedade de modelos), que o mapa abre sem erro e que a cor
# do bairro (seleção) também vale para as malhas fundidas dos prédios.
import json,os,sys
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
src=open(os.path.join(HERE,'t65.py'),encoding='utf-8').read()
STUB=src.split('STUB=r"""',1)[1].split('"""',1)[0]
ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:300] if (not c and x!="") else ""))
DBG=";window.__t={V12,CATU,scene,selectDistrict,refresh,nInst:()=>V12.n};"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={"width":1200,"height":800},bypass_csp=True)
    ctx.add_init_script("window.__ROLE='mestre'")
    def rt(route):
        u=route.request.url
        if 'comum.js' in u:route.fulfill(body=STUB,content_type='application/javascript')
        elif u.split('?')[0].endswith('/cidade.html'):
            h=open(ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');route.fulfill(body=h[:i]+DBG+h[i:],content_type='text/html; charset=utf-8')
        elif u.startswith('file://'):route.continue_()
        else:route.abort()
    ctx.route('**/*',rt);pg=ctx.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file://'+ROOT+'/cidade.html?camp=c1')
    pg.wait_for_function("()=>!document.getElementById('loading')",timeout=300000)
    pg.wait_for_timeout(2500)
    r=pg.evaluate("""()=>{const T=window.__t,por=T.V12.por,uso=T.CATU;
      const meshes=[];T.scene.traverse(o=>{if(o.isMesh&&o.userData.d!==undefined&&o.material&&o.material.vertexColors&&o.geometry.attributes.color&&o.geometry.attributes.uv)meshes.push(o)});
      const m5=meshes.filter(o=>o.userData.d===5),m1=meshes.filter(o=>o.userData.d===1);
      const antes=m5[0]?m5[0].material.color.r:null;T.selectDistrict(5);const depois=m5[0]?m5[0].material.color.r:null;
      return {c:por[1]||0,p:por[5]||0,modelos:Object.keys(uso).length,max:Math.max(...Object.values(uso)),draws:window.__v12,m1:m1.length,m5:m5.length,antes,depois,
        somb:meshes.filter(o=>o.castShadow).length>0,lv:T.V12.lv.slice(),ent:window.__v13||null,marcas:meshes.some(o=>o.material.transparent&&o.material.map),ids:Object.keys(uso).filter(k=>k[0]==='c').length,idr:Object.keys(uso).filter(k=>k[0]==='r').length}}""")
    chk("abre sem erro de script",not errs,errs)
    chk("Centro Comercial recebeu prédios do catálogo (>=100)",r['c']>=100,r)
    chk("Bairro dos Prédios recebeu prédios do catálogo (>=100)",r['p']>=100,r)
    chk("variedade: pelo menos 24 modelos diferentes em uso",r['modelos']>=24,r)
    chk("comerciais e residenciais entram",r['ids']>=10 and r['idr']>=10,r)
    chk("nenhum modelo domina (<=140 usos)",r['max']<=140,r)
    chk("malhas fundidas por bairro (poucas chamadas de desenho)",0<(r['draws'] or 0)<=320 and r['m1']>0 and r['m5']>0,r)
    chk("fazem sombra",r['somb'],r)
    tot=sum(r['lv'])
    chk("cada prédio com seu desgaste: os 4 níveis aparecem (>=5% cada)",all(x>=.05*tot for x in r['lv']),r)
    chk("marcas de explosão e sujeira coladas nas paredes",r['marcas'],r)
    chk("entorno do estádio: prédios castigados do catálogo (>=8)",bool(r['ent']) and r['ent']['catalogo']>=8,r)
    chk("a cor do bairro selecionado vale para os prédios do catálogo",r['antes'] is not None and r['depois']>r['antes']+.05,r)
    b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)
