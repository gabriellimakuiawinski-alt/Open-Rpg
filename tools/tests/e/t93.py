# t93 (30/12/2026, etapa 47): mapa da cidade — lugar com andares (Base): pino, importar o pacote, escolher prédio e andar, abrir na mesa.
import json,os,sys,zipfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
STUB=open(os.path.join(HERE,'t65.py'),encoding='utf-8').read().split('STUB=r"""',1)[1].split('"""',1)[0]
SHOT='/tmp/open-rpg-shots/';os.makedirs(SHOT,exist_ok=True)
STUB+=r"""
;(()=>{const B=window.__B={cenas:[],pastas:[],arquivos:[],mapas_cena:[],mesas:[{id:'m1',nome:'Mesa SFL',campanha_id:'c1'}]},db=window.Mesa.db,de=db.from;window.__rpc=[];
db.from=t=>{if(!B[t])return de(t);let L=B[t];const q={select:()=>q,order:()=>q,limit:()=>q,eq:(c,v)=>{L=L.filter(r=>r[c]===v);return q},in:(c,v)=>{L=L.filter(r=>v.includes(r[c]));return q},
  insert:async v=>{B[t].push(...JSON.parse(JSON.stringify([].concat(v))));return {data:null,error:null}},then:(k,x)=>Promise.resolve({data:JSON.parse(JSON.stringify(L)),error:null}).then(k,x)};return q};
db.rpc=async(f,a)=>{__rpc.push([f,a]);return {data:null,error:{message:'fica aqui'}}};
db.storage={from:b=>({upload:async(p,f)=>({data:{},error:null}),remove:async()=>({})})}})();"""
BASE='http://localhost/';ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:300] if (not c and x!="") else ""))
def pacote(i):
    f=f'/tmp/{i}.zip';A=[dict(id=f'p{p}a{n}',p=p,n=n,nome=f'{n}º andar: sala {p}{n}' if n else 'térreo: entrada',paredes=[],lig=[],imagens=[dict(arq=f'p{p}a{n}.png',x=0,y=0)]) for p in range(3) for n in range(3)]
    with zipfile.ZipFile(f,'w') as z:
        for a in A:z.write(HERE+'/map.png',a['imagens'][0]['arq'])
        z.writestr('andares.json',json.dumps(dict(formato='openrpg-andares',v=1,id=i,nome='Base dos Sobreviventes',grade=152,W=100,H=100,predios=['Prédio 1','Prédio 2','Prédio 3'],andares=A)))
    return f
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={"width":390,"height":844},bypass_csp=True);ctx.add_init_script("window.__ROLE='mestre'")
    def rt(r):
        u=r.request.url
        if 'comum.js' in u:r.fulfill(body=STUB,content_type='application/javascript')
        elif u.split('?')[0].endswith('/cidade.html'):
            h=open(ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');r.fulfill(body=h[:i]+";window.__t={camera,controls,masterNow,V9};"+h[i:],content_type='text/html; charset=utf-8')
        elif '/mesa.html' in u:r.fulfill(body='mesa',content_type='text/html')
        elif u.startswith(BASE) and os.path.isfile(ROOT+u[len(BASE)-1:].split('?')[0]):r.fulfill(path=ROOT+u[len(BASE)-1:].split('?')[0])
        else:r.abort()
    ctx.route('**/*',rt);pg=ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)));ev=pg.evaluate
    pg.goto(BASE+'cidade.html?camp=c1');pg.wait_for_function("()=>!document.getElementById('loading')&&window.CidadeMesa",timeout=300000);pg.wait_for_timeout(1500)
    if not ev("()=>__t.masterNow()"):ev("()=>document.querySelector('#segModo [data-v=mestre]').click()")
    vis="()=>[...document.querySelectorAll('.am-pino.andares')].filter(e=>e.style.display!=='none').map(e=>e.textContent)"
    def cam(h,quer):  # o pino só muda no próximo quadro do 3D, lento no GitHub: espera por ele
        ev(f"()=>{{__t.controls.target.set(-952,0,172);__t.camera.position.set(-952,{h},172+{h}*.5)}}")
        try:pg.wait_for_function("q=>{const v="+vis[4:]+";return v.join()===q}",arg=quer,timeout=90000)
        except Exception:pass
    # laboratório: um prédio só, com subsolo
    ev("()=>{const L=CidadeMesa.ANDARES[1];__B.cenas.push({id:'ls',nome:'x',mesa_id:'m1',andar:{g:L.id,p:0,pn:'Laboratório',n:-1,t:'subsolo: criogenia',lig:[]}},{id:'l1',nome:'y',mesa_id:'m1',andar:{g:L.id,p:0,pn:'Laboratório',n:1,t:'1º andar: recepção',lig:[]}});CidadeMesa.andares(L)}");pg.wait_for_selector('#am-so',timeout=60000)
    chk('laboratório mostra S1 e 1º, sem botão de prédio',ev("()=>[...document.querySelectorAll('#am-ver .am-a b')].map(e=>e.textContent).join()")=='1º,S1' and not ev("()=>!!document.querySelector('#am-ver .am-p')"));pg.screenshot(path=SHOT+'t93_lab.png');pg.click('#am-fica')
    ev("()=>{__t.controls.target.set(-252,0,3365);__t.camera.position.set(-252,420,3560)}")
    try:pg.wait_for_function("()=>[...document.querySelectorAll('.am-pino.andares')].some(e=>e.textContent==='Laboratório'&&e.style.display!=='none')",timeout=90000);q=True
    except Exception:q=False
    chk('pino do laboratório aparece de perto',q);pg.screenshot(path=SHOT+'t93_lab_pino.png');ev("()=>{__B.cenas.length=0}")
    cam(1100,'Base dos Sobreviventes');chk('de longe, um pino do lugar',ev(vis)==['Base dos Sobreviventes'],ev(vis));pg.screenshot(path=SHOT+'t93_longe.png')
    cam(600,'Prédio 1,Prédio 2,Prédio 3,Pátio');chk('de perto, um pino por prédio e o do pátio',ev(vis)==['Prédio 1','Prédio 2','Prédio 3','Pátio'],ev(vis));pg.screenshot(path=SHOT+'t93_perto.png')
    toca="()=>{const e=[...document.querySelectorAll('.am-pino.andares')].find(e=>e.textContent==='Prédio 2'),r=e.getBoundingClientRect(),q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(q!==e)return false;e.click();return true}"
    try:pg.wait_for_function(toca,timeout=60000);t=True  # num passo só: o pino anda enquanto o 3D carrega
    except Exception:t=False;ev("()=>CidadeMesa.andares(CidadeMesa.ANDARES[0],1)")
    chk('o pino recebe o toque',t);pg.wait_for_selector('#am-pac',timeout=120000)
    chk('sem os mapas pede o pacote','pacote' in pg.inner_text('#am-pe'))
    pg.set_input_files('#am-zip',pacote('outro-lugar'));pg.wait_for_timeout(1500);chk('pacote de outro lugar é recusado',ev("()=>__B.cenas.length")==0)
    pg.set_input_files('#am-zip',pacote('base-sfl2'));pg.wait_for_selector('#am-ver .am-a',timeout=60000)
    chk('cria um andar por cena, com o mapa',ev("()=>[__B.cenas.length,__B.arquivos.length,__B.mapas_cena.length]")==[9,9,9])
    chk('abre no prédio tocado, no térreo',pg.inner_text('#am-ver .am-p .on')=='Prédio 2' and 'entrada' in pg.inner_text('#am-ver .am-a .on'));pg.screenshot(path=SHOT+'t93_andares.png')
    pg.click('#am-ver [data-p="2"]');pg.locator('#am-ver .am-a .btn',has_text='sala 22').click();c=ev("()=>__B.cenas.find(c=>c.andar.o==='p2a2').id")
    pg.click('#am-todos');pg.wait_for_timeout(400);chk('mostrar aos jogadores ativa o andar escolhido',ev("()=>__rpc")==[['ativar_cena',{'p_cena':c}]],ev("()=>__rpc"))
    pg.click('#am-fica');chk('voltar fecha',not ev("()=>document.body.classList.contains('am-ver')"))
    ev("()=>CidadeMesa.andares(CidadeMesa.ANDARES[0])");pg.wait_for_selector('#am-so',timeout=60000);chk('lembra o andar escolhido','sala 22' in pg.inner_text('#am-ver .am-a .on'))
    chk('sem erro de script',not pg.errs,pg.errs)
    pg.click('#am-so');pg.wait_for_url('**/mesa.html**');chk('abre a mesa nesse andar',ev("()=>localStorage.mesa_cena_m1")==c and 'mesa=m1' in pg.url);b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)
