# Seleção pelo contorno, alças laterais e token espelhado (31/12/2026).
from lib import *
d=seed()
DES="""async(fn)=>{const c=document.createElement('canvas');c.width=c.height=200;const q=c.getContext('2d');q.fillStyle='#3a7';(new Function('q',fn))(q);
 const im=new Image;im.src=c.toDataURL();await im.decode();LIB.get('%s').img=im;S.maps.length=0;draw()}"""%d['gob']
# corpo de 60 a 120, braço à direita até 160 (assimétrico: dá para ver o espelho), um buraco fechado e uma sujeirinha solta
BONECO="q.fillRect(60,20,60,160);q.fillRect(120,60,40,20);q.clearRect(80,100,20,20);q.fillRect(5,5,1,1)"
def scr(pg,x,y): return pg.evaluate(f"(()=>{{const r=cv.getBoundingClientRect();return[r.left+{x}*S.v.z+S.v.x,r.top+{y}*S.v.z+S.v.y]}})()")
def arrasta(pg,a,z,solta=True):
    pg.mouse.move(*scr(pg,*a));pg.mouse.down();pg.mouse.move(*scr(pg,(a[0]+z[0])/2,(a[1]+z[1])/2),steps=4);pg.mouse.move(*scr(pg,*z),steps=4)
    if solta: pg.mouse.up();pg.wait_for_timeout(900)
# cor do ponto do mapa na tela (já com a densidade da tela)
COR="(x,y)=>{render();const r=cv.width/cv.clientWidth,k=document.createElement('canvas');k.width=k.height=1;k.getContext('2d').drawImage(cv,-Math.round((x*S.v.z+S.v.x)*r),-Math.round((y*S.v.z+S.v.y)*r));return[...k.getContext('2d').getImageData(0,0,1,1).data].slice(0,3)}"
with sync_playwright() as p:
    b=p.chromium.launch();pm=abre(b,'M',d);ev=pm.evaluate;pm.wait_for_timeout(600)
    pm.evaluate(DES,BONECO)
    ev("setTool('sel');S.grid=false;S.v={x:0,y:0,z:1};window.G0=S.tok.find(t=>t.n=='Goblin');S.tok.splice(0,S.tok.length,G0);Object.assign(G0,{x:300,y:200,z:4});autoFit=false;sel=G0;tmOpen=false;ui();draw()")  # 300..500 x 200..400
    ev("window.COR="+COR)
    verm=lambda x,y:(lambda c:c[0]>150 and c[1]<110)(ev(f"COR({x},{y})"))
    fb=ev("(()=>{const f=CONTORNO.geo(G0);return[f.x0,f.x1,f.y0,f.y1]})()")
    chk("caixa do desenho, sem a sujeira",all(abs(a-c)<1.2 for a,c in zip(fb,[-40,60,-80,80])),fb)
    chk("linha na borda do desenho",verm(360,300) and verm(420,350) and verm(460,270) and verm(390,220))
    chk("nada no quadrado de fora nem no buraco",not any(verm(*q) for q in [(300,300),(500,300),(400,200),(400,400),(380,310),(390,300)]))
    pm.screenshot(path="/tmp/open-rpg-shots/t99a.png")
    ev("G0.r=90;draw()");chk("contorno acompanha o giro",verm(400,260) and not verm(360,300));ev("G0.r=0;draw()")
    H=lambda k:tuple(ev(f"(()=>{{const h=CONTORNO.alcas(G0).{k};return[h.x,h.y]}})()"))
    T=lambda:ev("({z:G0.z,x:G0.x,y:G0.y,esp:G0.esp||0,g:(q=>[q.cx+q.x0,q.cx+q.x1,q.cy+(q.y0+q.y1)/2])(CONTORNO.geo(G0))})")
    h=H('d');arrasta(pm,h,(h[0]+50,h[1]));t=T()
    chk("alça direita aumenta e o lado esquerdo fica parado",abs(t['z']-6)<.05 and abs(t['g'][0]-360)<1.5 and abs(t['g'][2]-300)<1.5 and not t['esp'],t)
    h=H('e');arrasta(pm,h,(h[0]+75,h[1]));t2=T()
    chk("alça esquerda diminui e o lado direito fica parado",abs(t2['z']-3)<.05 and abs(t2['g'][1]-t['g'][1])<1.5,t2)
    h=H('d');anc=t2['g'][0];arrasta(pm,h,(h[0]-t2['g'][1]+anc-100,h[1]),False);t3=T()
    chk("passou do outro lado: espelha e cresce de novo",t3['esp']==1 and abs(t3['z']-4)<.05 and abs(t3['g'][1]-anc)<1.5,t3)
    pm.screenshot(path="/tmp/open-rpg-shots/t99b.png")
    y=300-200+160+10  # altura do braço
    chk("desenho e toque espelhados",ev("(()=>{const q=CONTORNO.geo(G0),y=q.cy-30;return !!TOQUE.token({x:q.cx-50,y},'mouse')&&!TOQUE.token({x:q.cx+50,y},'mouse')&&COR(q.cx-50,y)[1]>150&&COR(q.cx+50,y)[1]<80})()"))
    pm.mouse.up();pm.wait_for_timeout(900)
    r=q(f"select to_jsonb(t) from public.tokens t where id='{d['tGob']}'")
    chk("gravou tamanho e espelho",abs(float(r['tam'])-4)<.05 and r['dados'].get('esp')==1,r['dados'])
    pj=abre(b,'J',d);pj.wait_for_timeout(600);chk("jogador recebe espelhado",pj.evaluate("S.tok.find(t=>t.n=='Goblin').esp")==1)
    h=H('e');g=T()['g'];arrasta(pm,h,(g[1]+(h[0]-g[0])+50,h[1]));t=T()
    chk("passar de novo desvira",not t['esp'] and abs(t['z']-2)<.05,t)
    pm.wait_for_timeout(300);r=q(f"select to_jsonb(t) from public.tokens t where id='{d['tGob']}'");chk("desvirado no banco",'esp' not in r['dados'])
    ev("undoT=JSON.stringify(G0);G0.z=4;G0.r=90;G0.x=300;G0.y=250;draw()");h=H('d');g0=ev("(q=>[q.cx,q.cy+q.x0])(CONTORNO.geo(G0))");arrasta(pm,h,(h[0],h[1]+50));g1=ev("(q=>[q.cx,q.cy+q.x0])(CONTORNO.geo(G0))")
    chk("girado: cresce no sentido do desenho",abs(ev("G0.z")-6)<.05 and abs(g0[1]-g1[1])<1.5 and abs(g0[0]-g1[0])<1.5,[g0,g1])
    ev("G0.r=0;G0.z=3;G0.x=300;G0.y=300;draw()");h=H('rot');c=ev("[G0.x+75,G0.y+75]");arrasta(pm,h,(c[0]+150,c[1]));chk("bolinha de cima gira",ev("G0.r")==90)
    h=H('rot');chk("bolinha acompanha o giro",h[0]>c[0]+50 and abs(h[1]-c[1])<2,h)
    # imagem com fundo: retângulo; e token pequeno continua tocável
    pm.evaluate(DES,"q.fillRect(0,0,200,200)");ev("Object.assign(G0,{r:0,x:300,y:200,z:4});draw()")
    chk("imagem com fundo: retângulo",verm(300,300) and verm(500,300) and verm(400,200))
    ev("G0.z=.25;draw()");chk("alça não cobre token pequeno",ev("CONTORNO.pega(G0,{x:G0.x+6,y:G0.y+6},'touch')&&1") is None)
    # jogador: dono da ficha, travado pelo mestre: tamanho sim, posição não
    pj.evaluate("window.HR={...S.tok.find(t=>t.n=='Goblin'),id:uid(),cb:ME.id,lk:1,z:1,r:0,x:600,y:200};S.tok.push(HR);S.v={x:0,y:0,z:1};window.P0=[HR.x,HR.y];window.DR=CONTORNO.pega(HR,CONTORNO.alcas(HR).d,'mouse');CONTORNO.arrasta(DR,{x:HR.x+300,y:HR.y})")
    chk("travado: muda o tamanho sem mover",pj.evaluate("HR.z>1&&HR.x==P0[0]&&HR.y==P0[1]"))
    for pg in (pm,pj): chk("sem erros",not [x for x in pg.errs if 'ERR_' not in x and 'Failed to load' not in x],pg.errs[:4])
    b.close()
report()
