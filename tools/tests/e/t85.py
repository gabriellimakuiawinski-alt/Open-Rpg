# Esconder o menu da mesa (28/12/2026): some toda a interface, fica o botão no canto para voltar.
from lib import *
d=seed()
VIS="""()=>[...document.querySelectorAll('body *')].filter(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();
 return e.id!='mx-hud'&&e.id&&s.position=='fixed'&&e.tagName!='CANVAS'&&s.pointerEvents!='none'&&s.visibility!='hidden'&&r.width&&r.height}).map(e=>e.id)"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for u in 'MJ':
        pg=abre(b,u,d);ev=pg.evaluate;pg.wait_for_timeout(1200)
        if u=='J': pg.set_viewport_size({"width":390,"height":844});pg.wait_for_timeout(300)
        antes=ev(VIS);chk(u+": interface aparece e o botão do canto não",'dk' in antes and 'tb' in antes and not pg.is_visible('#mx-hud'),antes)
        if u=='M': ev("setTool('fog')")
        pg.click('#dk [data-a=dm]');pg.click('#mm [data-mx-hud]');pg.wait_for_timeout(400)
        chk(u+": some toda a interface",ev(VIS)==[],ev(VIS))
        bx=pg.locator('#mx-hud').bounding_box();vw=pg.viewport_size
        chk(u+": botão Mostrar menu no canto",pg.inner_text('#mx-hud')=='Mostrar menu' and bx['x']+bx['width']>vw['width']-20 and bx['y']+bx['height']>vw['height']-20,bx)
        chk(u+": ferramenta volta para Mover",ev("tool")=='sel')
        pg.screenshot(path=f"/tmp/open-rpg-shots/t85-{u}.png")
        # dá para jogar com o menu escondido
        ev("S.v={x:0,y:0,z:1};draw()");t=ev("(()=>{const t=S.tok.find(t=>t.n=='Goblin');return[t.x,t.y]})()")
        pg.mouse.move(t[0]+25,t[1]+25);pg.mouse.down();pg.mouse.move(t[0]+65,t[1]+85,steps=5);pg.mouse.up();pg.wait_for_timeout(700)
        n=ev("(()=>{const t=S.tok.find(t=>t.n=='Goblin');return[t.x,t.y]})()")
        chk(u+": mover token com o menu escondido",abs(n[0]-t[0]-40)<2 and abs(n[1]-t[1]-60)<2,(t,n))
        chk(u+": continua tudo escondido",ev(VIS)==[],ev(VIS))
        pg.click('#mx-hud');pg.wait_for_timeout(300)
        chk(u+": Mostrar menu volta ao normal",set(antes)<=set(ev(VIS)) and not pg.is_visible('#mx-hud') and not pg.is_visible('#mm'),ev(VIS))
        chk(u+": sem erros",not [x for x in pg.errs if 'ERR_' not in x and 'Failed to load' not in x],pg.errs[:4])
    b.close()
report()
