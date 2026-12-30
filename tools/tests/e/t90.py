# t90 (30/12/2026): nitidez da mesa no celular. Parada: pontos reais da tela; arrastando: leve; névoa e escuridão na resolução de antes.
from lib import *
d=seed()
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={"width":390,"height":844},device_scale_factor=2.75,has_touch=True,is_mobile=True,bypass_csp=True)
    ctx.route("**/@supabase/supabase-js@2**",lambda r:r.fulfill(status=200,content_type="application/javascript",body=MOCK))
    ctx.add_init_script("localStorage.setItem('me','%s');localStorage.setItem('tutorial_mesa','1')"%U['M'])
    ctx.expose_function("pgcall",lambda s:json.dumps(pgx.handle(json.loads(s)),default=str))
    pg=ctx.new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.goto(URL+'?mesa='+d['m']);pg.wait_for_timeout(3000);ev=pg.evaluate
    chk('celular começa no modo Leve',ev("S.q")=='l')
    chk('parada: desenha com os pontos reais da tela',abs(ev("cv.width/cv.clientWidth")-2.75)<.02,ev("cv.width"))
    mov=ev("""async()=>{const L=[];for(let i=0;i<14;i++){S.v={...S.v,x:S.v.x+3};draw();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));L.push(cv.width/cv.clientWidth)}return L}""")
    chk('arrastando: desenho leve',max(mov[4:])<=1.3,mov)
    pg.wait_for_timeout(700);chk('parou: volta a nitidez',abs(ev("cv.width/cv.clientWidth")-2.75)<.02,ev("cv.width"))
    ev("S.nt=1;S.dl=.9;S.luzes=[{id:'a',x:300,y:300,R:4,c:'#ffb84d',a:.9,b:.2,t:'l',la:60,d:0}];S.fg=[{t:'r',p:[[0,0],[200,200]],c:false}];draw()");pg.wait_for_timeout(700)
    chk('escuridão continua leve',ev("dcv.width")<=390*1.5*.5+2,ev("dcv.width"))
    chk('luz guarda o brilho próprio',ev("LUZ.fixas()[0].b")==.2)
    ev("S.q='n';draw()");pg.wait_for_timeout(700);chk('modo Normal também usa a tela toda',abs(ev("cv.width/cv.clientWidth")-2.75)<.02)
    chk('sem erro de script',not er,er[:3]);b.close()
report()
