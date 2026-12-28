# Movimento livre dos tokens (28/12/2026): sem encaixe na grade ao soltar; toque não empurra; grupo e token novo também livres.
from lib import *
d=seed()
def scr(pg,x,y):
    return pg.evaluate(f"(()=>{{const r=cv.getBoundingClientRect(),v=S.v;return[r.left+v.x+{x}*v.z,r.top+v.y+{y}*v.z]}})()")
def arrasta(pg,x,y,x2,y2):
    a,b=scr(pg,x,y);c,e=scr(pg,x2,y2);pg.mouse.move(a,b);pg.mouse.down();pg.mouse.move(c,e,steps=6);pg.mouse.up();pg.wait_for_timeout(900)
def pos(pg,n): return pg.evaluate(f"(()=>{{const t=S.tok.find(t=>t.n=='{n}');return[t.x,t.y]}})()")
def perto(a,b): return abs(a[0]-b[0])<1.5 and abs(a[1]-b[1])<1.5
def banco(n): return q(f"select jsonb_build_array(x,y) from public.tokens where nome='{n}' and cena_id='{d['cA']}'")
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);ev=pm.evaluate;pm.wait_for_timeout(600)
    ev("setTool('sel');S.v={x:0,y:0,z:1};draw()")
    g0=pos(pm,'Goblin')
    arrasta(pm,g0[0]+20,g0[1]+20,g0[0]+20+137,g0[1]+20+63)
    alvo=[g0[0]+137,g0[1]+63]
    chk("mestre: token fica onde foi solto",perto(pos(pm,'Goblin'),alvo),pos(pm,'Goblin'))
    chk("posição livre gravada no banco",perto(banco('Goblin'),alvo),banco('Goblin'))
    g1=pos(pm,'Goblin');a,c=scr(pm,g1[0]+20,g1[1]+20)
    pm.mouse.move(a,c);pm.mouse.down();pm.mouse.move(a+3,c+2);pm.mouse.up();pm.wait_for_timeout(300)
    chk("toque com tremida seleciona sem empurrar",pos(pm,'Goblin')==g1 and ev("sel&&sel.n")=='Goblin',pos(pm,'Goblin'))
    ev("(()=>{for(const t of S.tok)if(['Goblin','Heroi'].includes(t.n))t.g='g1'})()")
    h0=pos(pm,'Heroi');arrasta(pm,g1[0]+20,g1[1]+20,g1[0]+20+33,g1[1]+20+41)
    g2=pos(pm,'Goblin');h1=pos(pm,'Heroi')
    chk("grupo anda junto, na mesma distância",perto(g2,[g1[0]+33,g1[1]+41]) and perto(h1,[h0[0]+33,h0[1]+41]),(g2,h1))
    ev("(()=>{for(const t of S.tok)delete t.g;save()})()");pm.wait_for_timeout(900)
    n=ev("S.tok.length");ev("addTok(S.tok.find(t=>t.i&&LIB.get(t.i)).i,333,287)")
    chk("token novo nasce no ponto escolhido",ev("S.tok.length")==n+1 and ev("[sel.x,sel.y]")==[333-ev("S.gs")/2,287-ev("S.gs")/2],ev("[sel.x,sel.y]"))
    pm.wait_for_timeout(900)
    pj=abre(b,'J',d);pj.wait_for_timeout(600);pj.evaluate("setTool('sel');S.v={x:0,y:0,z:1};draw()")
    h=pos(pj,'Heroi');arrasta(pj,h[0]+20,h[1]+20,h[0]+20-71,h[1]+20+29)
    chk("jogador: movimento livre e gravado",perto(pos(pj,'Heroi'),[h[0]-71,h[1]+29]) and perto(banco('Heroi'),[h[0]-71,h[1]+29]),(h,pos(pj,'Heroi'),banco('Heroi')))
    b.close()
report()
