# Toque pelo contorno da imagem (28/12/2026): imagem sem fundo só é tocada onde tem desenho.
from lib import *
d=seed()
# troca a imagem do Goblin (100,100; 1 quadrado) por um desenho feito aqui; z=4 para ter espaço
DES="""async(fn)=>{const c=document.createElement('canvas');c.width=c.height=200;const q=c.getContext('2d');q.fillStyle='#c33';(new Function('q',fn))(q);
 const im=new Image;im.src=c.toDataURL();await im.decode();const id=uid();LIB.set(id,{id,k:'chr',n:'x',img:im,th:c.toDataURL(),url:im.src});return id}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);ev=pm.evaluate;pm.wait_for_timeout(600)
    ev("setTool('sel');S.v={x:0,y:0,z:1};S.maps.length=0;draw()")
    barra=ev(DES,"q.fillRect(80,0,40,200)")
    anel=ev(DES,"q.lineWidth=20;q.strokeStyle='#c33';q.beginPath();q.arc(100,100,60,0,7);q.stroke()")
    cheia=ev(DES,"q.fillRect(0,0,200,200)")
    vazia=ev(DES,"")
    ev(f"window.G0=S.tok.find(t=>t.n=='Goblin');S.tok.splice(0,S.tok.length,G0);Object.assign(G0,{{i:'{barra}',x:200,y:200,z:4,r:0}})")   # 200..400
    T=lambda x,y,tp='mouse':ev(f"(TOQUE.token({{x:{x},y:{y}}},'{tp}')||{{}}).n||null")
    chk("toca no desenho",T(300,300)=='Goblin')
    chk("não toca no fundo transparente",T(230,300) is None and T(370,220) is None)
    chk("folga pequena no mouse, maior no dedo",T(277,300)=='Goblin' and T(272,300) is None and T(272,300,'touch')=='Goblin')
    ev("G0.r=90");chk("acompanha o giro",T(220,300)=='Goblin' and T(300,220) is None)
    ev("G0.r=0;G0.dn=1");chk("acompanha o caído",T(220,300)=='Goblin' and T(300,220) is None)
    ev(f"G0.dn=0;G0.i='{anel}'");chk("buraco fechado conta como desenho",T(300,300)=='Goblin' and T(210,210) is None)
    ev(f"G0.i='{cheia}'");chk("imagem com fundo: quadrado inteiro",T(203,203)=='Goblin' and T(397,397)=='Goblin')
    ev(f"G0.i='{vazia}'");chk("imagem toda transparente ainda dá para tocar",T(300,300)=='Goblin')
    ev(f"G0.i='{barra}';S.v.z=.1");chk("token minúsculo na tela continua fácil de tocar",T(190,300)=='Goblin' and T(120,300) is None);ev("S.v.z=1")
    # o de baixo é pego através do transparente do de cima
    ev(f"S.tok.unshift({{...G0,id:uid(),n:'Baixo',i:'{cheia}'}})")
    chk("através do transparente pega o de baixo",T(230,300)=='Baixo' and T(277,300)=='Baixo' and T(300,300)=='Goblin')
    # imagem sem fundo colocada como mapa
    ev(f"S.maps.push({{id:uid(),i:'{barra}',x:500,y:200,s:1}})")
    MP=lambda x,y:ev(f"!!TOQUE.mapa({{x:{x},y:{y}}},'mouse')")
    chk("mapa sem fundo também segue o contorno",MP(600,300) and not MP(520,300))
    # de verdade, pelo ponteiro
    ev(f"S.tok.shift();S.maps.pop();LIB.get('{d['gob']}').img=LIB.get('{barra}').img;G0.i='{d['gob']}';sel=null;draw()");r=ev("(()=>{const r=cv.getBoundingClientRect();return[r.left,r.top]})()")
    pm.mouse.click(r[0]+230,r[1]+300);pm.wait_for_timeout(400);chk("clique no transparente não seleciona",ev("sel")is None)
    pm.mouse.click(r[0]+300,r[1]+330);pm.wait_for_timeout(200);chk("clique no desenho seleciona",ev("sel&&sel.n")=='Goblin')
    chk("sem erros",not [x for x in pm.errs if 'ERR_' not in x and 'Failed to load' not in x],pm.errs[:4])
    b.close()
report()
