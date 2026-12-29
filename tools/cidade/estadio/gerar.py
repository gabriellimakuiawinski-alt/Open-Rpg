#!/usr/bin/env python3
"""Gera o mapa pronto do estádio em mapas/estadio/: 3 pedaços .webp (cada um abaixo de 16 milhões de pixels,
o limite da mesa), a prévia e o mapa.json com paredes e luzes.
Uso: CHROME=/usr/bin/google-chrome python3 tools/cidade/estadio/gerar.py"""
import os,json,base64
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));OUT=ROOT+'/mapas/estadio';PARTES=3;PREVIA=2400
STUB=open(ROOT+'/tools/tests/e/t65.py').read().split('STUB=r"""',1)[1].split('"""',1)[0]
JS="""async([n,pv])=>{const s=document.createElement('script');s.src='tools/cidade/estadio/estadio.js';await new Promise((r,x)=>{s.onload=r;s.onerror=x;document.head.appendChild(s)});
const r=window.__r=await ESTADIO({ppq:72});const w=Math.round(r.W/n/72)*72,L=[];for(let i=0;i<n;i++){const x=i*w,l=i===n-1?r.W-x:w;L.push([x,l])}
window.__peca=(x,w,h,W,H,q)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(r.canvas,x,0,w,h,0,0,W,H);return c.toDataURL('image/webp',q)};
return {W:r.W,H:r.H,ppq:r.ppq,L,paredes:r.paredes,luzes:r.luzes}}"""
os.makedirs(OUT,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    ctx=b.new_context(viewport={'width':1000,'height':700},bypass_csp=True);ctx.add_init_script("window.__ROLE='mestre'")
    def rt(r):
        u=r.request.url
        if 'comum.js' in u:r.fulfill(body=STUB,content_type='application/javascript')
        elif u.split('?')[0].endswith('/cidade.html'):
            h=open(ROOT+'/cidade.html').read();i=h.rfind('</script>');r.fulfill(body=h[:i]+';window.AREA_CTX=AREA_CTX;'+h[i:],content_type='text/html; charset=utf-8')
        elif u.startswith('file://'):r.continue_()
        else:r.abort()
    ctx.route('**/*',rt);pg=ctx.new_page();pg.on('pageerror',lambda e:print('ERRO',e,flush=True))
    pg.goto('file://'+ROOT+'/cidade.html?camp=c1');pg.wait_for_function("()=>!document.getElementById('loading')&&window.CidadeMesa",timeout=300000)
    pg.set_default_timeout(0);r=pg.evaluate(JS,[PARTES,PREVIA])
    def salva(nome,*a):
        d=base64.b64decode(pg.evaluate("a=>__peca(...a)",list(a)).split(',',1)[1]);open(f'{OUT}/{nome}','wb').write(d);print(nome,a,len(d),flush=True)
    im=[]
    for i,(x,w) in enumerate(r['L']):
        n=f'{i+1}.webp';salva(n,x,w,r['H'],w,r['H'],.9);im.append({'arq':n,'x':x,'y':0,'w':w,'h':r['H']})
    salva('previa.webp',0,r['W'],r['H'],PREVIA,round(PREVIA*r['H']/r['W']),.86)
    json.dump({'W':r['W'],'H':r['H'],'grade':r['ppq'],'imagens':im,'paredes':r['paredes'],'luzes':r['luzes']},open(OUT+'/mapa.json','w'),separators=(',',':'))
    b.close()
