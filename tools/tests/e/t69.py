# t69 (08/12/2026): mapa da cidade — o jogador só vê o que o mestre marcou como descoberto.
# Local sem "Descoberto pelos jogadores" (ou dentro de bairro não explorado) não vai para a versão
# pública, não aparece na lista, na busca nem nos atalhos de "Explorar de perto".
import json,os,sys
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
src=open(os.path.join(HERE,'t65.py'),encoding='utf-8').read()
STUB=src.split('STUB=r"""',1)[1].split('"""',1)[0]
ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:300] if (not c and x!="") else ""))
DBG=";window.__t={get DATA(){return DATA},get settled(){return !OR.pend&&!OR.busy},save,refresh,poiDist,selectDistrict,selectPoi};"
def abre(b,role,store,js=None,js2=None):
    ctx=b.new_context(viewport={"width":1200,"height":800},bypass_csp=True)
    if store:ctx.add_init_script("localStorage.setItem('__store',"+json.dumps(json.dumps(store))+")")
    ctx.add_init_script("window.__ROLE="+json.dumps(role))
    def rt(route):
        u=route.request.url
        if 'comum.js' in u:route.fulfill(body=STUB,content_type='application/javascript')
        elif u.split('?')[0].endswith('/cidade.html'):
            h=open(ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');route.fulfill(body=h[:i]+DBG+h[i:],content_type='text/html; charset=utf-8')
        elif u.startswith('file://'):route.continue_()
        else:route.abort()
    ctx.route('**/*',rt);pg=ctx.new_page();pg.errs=[]
    pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    pg.goto('file://'+ROOT+'/cidade.html?camp=c1')
    pg.wait_for_function("()=>!document.getElementById('loading')",timeout=300000)
    pg.wait_for_timeout(2500)
    r=pg.evaluate(js) if js else None
    pg.wait_for_timeout(1500)
    r2=pg.evaluate(js2) if js2 else None
    pg.wait_for_timeout(4000)
    if role=="mestre":pg.wait_for_function("()=>window.__t.settled",timeout=60000)
    st=pg.evaluate("()=>window.__STORE");ctx.close();return pg.errs,r,r2,st
PREP="""()=>{const T=__t,D=T.DATA;const porto=D.distritos.findIndex(d=>d.nome==='Sadam');
 D.nevoaOn=false;D.distritos.forEach((d,i)=>d.descoberto=i!==porto);
 const lp=D.locais.find(l=>T.poiDist(l)===porto&&!l.mestre);
 for(const id of ['hospital','base_p1','ruptura',lp.id])D.locais.find(l=>l.id===id).descoberto=true;
 D.locais.find(l=>l.id==='ana_subsolo').descoberto=true; /* continua escondido: é do mestre */
 T.save();return {lp:lp.id,lpNome:lp.nome,rupDist:T.poiDist(D.locais.find(l=>l.id==='ruptura')),porto,
  temCaixa:(T.selectPoi('shopping'),!!document.querySelector('#info [data-k=descoberto]'))}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    errs,m,_,store=abre(b,'mestre',None,js=PREP)
    chk('mestre abre sem erro',not errs,errs)
    chk('editor do local tem a caixa "Descoberto"',m['temCaixa'])
    pub=store['cidade_jogador']['dados'];ids=[l['id'] for l in pub['locais']]
    esperado={'hospital','base_p1'}|({'ruptura'} if m['rupDist']!=m['porto'] else set())
    chk('versão pública só com locais descobertos',set(ids)==esperado,ids)
    chk('local de bairro não explorado fica de fora',m['lp'] not in ids)
    chk('local do mestre fica de fora mesmo marcado','ana_subsolo' not in ids)
    # jogador
    J="""()=>{const vis=[...document.querySelectorAll('#detailViews [data-shot]')].filter(b=>b.style.display!=='none').map(b=>b.dataset.shot);
      const inp=document.getElementById('busca');inp.value='Shopping';inp.dispatchEvent(new Event('input'));const r1=document.getElementById('buscaRes').innerText;
      inp.value='Hospital';inp.dispatchEvent(new Event('input'));const r2=document.getElementById('buscaRes').innerText;
      return {lista:document.getElementById('poiList').innerText,bairros:document.getElementById('distList').innerText,vis,r1,r2,
        h:getComputedStyle(document.getElementById('detailH')).display}}"""
    errs,j,_,_=abre(b,'jogador',store,js=J)
    chk('jogador abre sem erro',not errs,errs)
    chk('lista mostra local descoberto','Hospital Central' in j['lista'],j['lista'])
    chk('lista esconde local não descoberto','Shopping da Avenida' not in j['lista'] and 'Delegacia' not in j['lista'],j['lista'])
    chk('lista de bairros esconde bairro não explorado','Sadam' not in j['bairros'] and 'não explorado' not in j['bairros'],j['bairros'])
    chk('busca não acha local não descoberto','Shopping da Avenida' not in j['r1'],j['r1'])
    chk('busca acha local descoberto','Hospital Central' in j['r2'],j['r2'])
    chk('atalho da Base aparece','base' in j['vis'],j['vis'])
    chk('atalhos de lugares não descobertos somem',not any(k in j['vis'] for k in ('porto','fortaleza','anarquicos','tribais','monotrilho')),j['vis'])
    chk('atalho de bairro explorado aparece','avenida' in j['vis'],j['vis'])
    # mestre: descobrir todos os locais de um bairro
    G="""()=>{const T=__t,D=T.DATA;const i=D.distritos.findIndex(d=>d.nome==='Kesklinn');T.selectDistrict(i);
      document.querySelector('#info [data-v10=todos]').click();
      return {all:D.locais.filter(l=>T.poiDist(l)===i&&!l.mestre).every(l=>l.descoberto),
        sh:T.poiDist(D.locais.find(l=>l.id==='shopping'))===i, vis:[...document.querySelectorAll('#detailViews [data-shot]')].filter(b=>b.style.display!=='none').length}}"""
    errs,g,_,st3=abre(b,'mestre',store,js=G)
    chk('mestre: "Descobrir todos" marca os locais do bairro',g['all'],g)
    chk('mestre vê todos os atalhos',g['vis']==11,g)
    if g['sh']:chk('local liberado entra na versão pública','shopping' in [l['id'] for l in st3['cidade_jogador']['dados']['locais']])
    # mapa antigo (sem a marcação): visitados viram descobertos, o resto some do jogador
    old=json.loads(json.dumps(store));d=old['cidade_mapa']['dados'];d.pop('locDescV10',None)
    for l in d['locais']:l.pop('descoberto',None);l['visitado']=l['id'] in ('hospital','delegacia')
    errs,_,_,st4=abre(b,'mestre',old)
    ids4=[l['id'] for l in st4['cidade_jogador']['dados']['locais']]
    chk('migração: só visitados ficam descobertos',set(ids4)<={'hospital','delegacia'} and 'hospital' in ids4,ids4)
    chk('migração regrava a versão pública sozinha','shopping' not in ids4 and 'hospital' in ids4,ids4)
    b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)

