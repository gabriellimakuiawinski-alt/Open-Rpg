# t86 (29/12/2026): mapa da cidade — "Abrir uma área na mesa" (cidade-mesa.js).
# No celular: escolhe a área em frente à Base, desenha de cima, cria a cena (arquivo, cena, mapa na cena) com grade em
# escala, paredes e porta; a área entra na lista e sai da versão dos jogadores; falha no envio não deixa sobra; jogador não tem o botão.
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
db.storage={from:b=>({upload:async(p,f)=>{L.push(['upload',b,p,f.size,f.type]);return window.__falha?{error:{message:'sem rede'}}:{data:{},error:null}},remove:async p=>{L.push(['remove',b,p]);return {data:null,error:null}}})}})();"""
ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:300] if (not c and x!="") else ""))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def abre(role,store=None):
        ctx=b.new_context(viewport={"width":390,"height":844},bypass_csp=True);ctx.add_init_script("window.__ROLE="+json.dumps(role))
        if store:ctx.add_init_script("localStorage.setItem('__store',"+json.dumps(json.dumps(store))+")")
        def rt(r):
            u=r.request.url
            if 'comum.js' in u:r.fulfill(body=STUB,content_type='application/javascript')
            elif u.split('?')[0].endswith('/cidade.html'):
                h=open(ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');r.fulfill(body=h[:i]+";window.__t={get DATA(){return DATA},ORpublico,controls,masterNow,scene,FX};"+h[i:],content_type='text/html; charset=utf-8')
            elif u.startswith('file://'):r.continue_()
            else:r.abort()
        ctx.route('**/*',rt);pg=ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
        pg.goto('file://'+ROOT+'/cidade.html?camp=c1');return ctx,pg
    ctx,pg=abre('mestre');pg.wait_for_function("()=>!document.getElementById('loading')&&window.CidadeMesa",timeout=300000);pg.wait_for_timeout(1500)
    if not pg.evaluate("()=>__t.masterNow()"):pg.evaluate("()=>document.querySelector('#segModo [data-v=mestre]').click()")
    antes=pg.evaluate("()=>[__t.scene.children.filter(o=>!o.isPoints).length,__t.FX.fogOn.value]")
    pg.evaluate("()=>document.getElementById('btnArea').click()");pg.wait_for_timeout(1800)
    pg.evaluate("()=>{__t.controls.target.x=-952;__t.controls.target.z=278;document.querySelector('#am-tam [data-t=p]').click()}");pg.wait_for_timeout(3500)
    pg.screenshot(path=SHOT+'t86_escolhe.png')
    q=pg.evaluate("()=>{const r=document.getElementById('am-mira').getBoundingClientRect();return [r.width,r.height,r.left,r.right]}")
    chk('quadro da área cabe na tela e na proporção',q[2]>=0 and q[3]<=390 and abs(q[0]/q[1]-1.5)<.05,q)
    pg.click('#am-vai');pg.wait_for_function("()=>document.querySelector('#am-ver.pronto #am-cria')",timeout=400000);pg.wait_for_timeout(2500)
    pg.screenshot(path=SHOT+'t86_pronto.png')
    r=pg.evaluate("""()=>{const R=CidadeMesa.res,g=R.canvas.getContext('2d'),d=g.getImageData(0,0,R.W,R.H).data;let s=0,s2=0,n=0,v=0;for(let i=0;i<d.length;i+=4*997){const l=(d[i]+d[i+1]+d[i+2])/3;s+=l;s2+=l*l;n++;if(!d[i+3])v++}
      return {W:R.W,H:R.H,m:s/n,dp:Math.sqrt(s2/n-(s/n)**2),v,par:R.paredes,portas:R.portas,a:[__t.scene.children.filter(o=>!o.isPoints).length,__t.FX.fogOn.value]}}""")
    chk('imagem na escala (80 px por quadrado de 1,5 m)',r['W']==3200 and r['H']==2133,r['W'])
    chk('imagem desenhada por inteiro, com contraste',r['v']==0 and 25<r['m']<190 and r['dp']>12,[r['m'],r['dp'],r['v']])
    chk('paredes dentro da área',len(r['par'])>=5 and all(-1<=w[k]<=(r['W'] if k[0]=='x' else r['H'])+1 for w in r['par'] for k in('x1','y1','x2','y2')),len(r['par']))
    chk('portão da Base vira porta fechada',r['portas']==1 and any(w['d']==1 and w['o']==0 for w in r['par']),r['portas'])
    chk('a cidade continua como estava',r['a']==antes,[antes,r['a']])
    d=pg.evaluate("""()=>{const f=(px,py)=>{const x=(px-768)*4,z=(py-512)*5,t=performance.now(),P=CidadeMesa.pisos(x-53,z-38,x+53,z+38),q=P.le(x,z);return {...q,k:[...new Set(P.tiras.map(t=>t.k))],laje:P.laje.length,ms:performance.now()-t}};
      const c=f(530,380);return {rua:f(530,360),cruz:c,av:f(650,440),pedra:f(650,190),trilho:f(966,400),terra:f(690,960),rodov:f(1105,800),ponte:f(1460,322)}}""")
    chk('detector: rua, avenida e ponte são asfalto',all(d[k]['asf']<0 for k in('rua','av','ponte','cruz')),d)
    chk('detector: cruzamento conhece as duas ruas',d['cruz']['s2']<0 and d['rua']['s2']>3,[d['cruz'],d['rua']])
    chk('detector: praça de pedra, trilho, estrada e pátio da rodoviária',d['pedra']['ped']<0 and 'brita' in d['trilho']['k'] and d['rodov']['laje']==1,d)
    pg.evaluate("()=>{window.__falha=true}");pg.click('#am-cria');pg.wait_for_function("()=>/Tentar/.test(document.getElementById('am-cria').textContent)",timeout=120000)
    o=pg.evaluate("()=>__ops.splice(0)");chk('falha no envio não deixa arquivo nem cena',any(x[0]=='delete' and x[1]=='arquivos' for x in o) and not any(x[0]=='insert' and x[1]=='cenas' for x in o),[x[:2] for x in o])
    pg.evaluate("()=>{window.__falha=false}");pg.fill('#am-nome','Rua "da" <Base>');pg.click('#am-cria');pg.wait_for_selector('#am-todos',timeout=120000);pg.screenshot(path=SHOT+'t86_criada.png')
    o=pg.evaluate("()=>__ops");ins={x[1]:x[2] for x in o if x[0]=='insert'};c=ins.get('cenas',{});m=ins.get('mapas_cena',{});a=ins.get('arquivos',{})
    chk('cria arquivo, cena e mapa ligados',a.get('tipo')=='mapa' and m.get('arquivo_id')==a.get('id') and m.get('cena_id')==c.get('id') and c.get('mesa_id')=='m1',[a,m])
    chk('cena com grade, paredes e luzes',c.get('grade_px')==80 and c.get('grade_m')==1.5 and len(c.get('paredes',[]))>=5 and isinstance(c.get('luzes'),list),{k:c.get(k) for k in('grade_px','grade_m')})
    chk('imagem abaixo do limite de 45 MB',next(x[3] for x in o if x[0]=='upload')<45e6)
    z=pg.evaluate("()=>({n:__t.DATA.areasMesa.length,pub:JSON.stringify(__t.ORpublico(__t.DATA)).includes('areasMesa'),li:document.getElementById('areaList').textContent,inj:!!document.querySelector('#am-ver base,#areaList base')})")
    chk('área guardada no mapa e fora da versão dos jogadores',z['n']==1 and not z['pub'],z);chk('nome aparece como texto na lista','<Base>' in z['li'] and not z['inj'],z)
    pg.click('#am-fica');pg.wait_for_timeout(1500);pg.screenshot(path=SHOT+'t86_mapa.png')
    chk('volta ao mapa com o pino da área',pg.evaluate("()=>!document.body.classList.contains('am-ver')&&!!document.querySelector('.am-pino:not(.andares)')&&document.querySelector('.am-pino:not(.andares)').style.display!=='none'"))
    chk('sem erro de script',not pg.errs,pg.errs)
    pg.wait_for_timeout(2500);store=pg.evaluate("()=>window.__STORE");ctx.close()
    chk('gravado: mestre com a área, jogador sem',len(store['cidade_mapa']['dados'].get('areasMesa',[]))==1 and 'areasMesa' not in store['cidade_jogador']['dados'])
    ctx,pg=abre('jogador',store);pg.wait_for_function('()=>window.__t',timeout=60000);pg.wait_for_timeout(1500)
    chk('jogador não carrega a ferramenta nem vê o botão',pg.evaluate("()=>!window.CidadeMesa&&!document.getElementById('btnArea').offsetParent"));b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)
