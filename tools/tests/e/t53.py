# Fase 2 (03/12/2026): câmera suave (centralizar, ajustar, levar a câmera de todos) e atalhos de teclado personalizáveis
from lib import *
d=seed()
errs=[]
def centro(pg):
    return pg.evaluate("(()=>{const v=S.v;return[(cv.clientWidth/2-v.x)/v.z,(cv.clientHeight/2-v.y)/v.z,v.z]})()")
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=abre(b,'M',d);ev=pg.evaluate;pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.wait_for_timeout(600)
    # ---------- atalhos padrão
    pg.keyboard.press('r');chk("R liga a régua (padrão)",ev("tool")=='rul')
    pg.keyboard.press('v');chk("V volta para mover",ev("tool")=='sel')
    # ---------- trocar a tecla da régua para M
    ev("document.querySelector('[data-mx-atalhos]').click()");pg.wait_for_timeout(200)
    chk("menu tem 'Atalhos do teclado' e abre o painel",pg.locator('#mx-atalhos').count()==1)
    pg.click('#mx-atalhos [data-at=rul]');pg.keyboard.press('m');pg.wait_for_timeout(100)
    chk("régua agora é M",ev("ATALHOS.tecla('rul')")=='m')
    chk("fica salvo no aparelho",'"rul":"m"' in (ev("localStorage.getItem('atalhos')") or ''))
    chk("título do botão mostra a tecla nova",ev("document.querySelector('[data-t=rul]').title")=='Régua (M)',ev("document.querySelector('[data-t=rul]').title"))
    pg.click('#mx-atalhos [data-fechar]')
    pg.keyboard.press('r');chk("R não liga mais a régua",ev("tool")=='sel')
    pg.keyboard.press('m');chk("M liga a régua",ev("tool")=='rul')
    pg.keyboard.press('v')
    # tecla repetida passa para a nova ação
    ev("document.querySelector('[data-mx-atalhos]').click()");pg.click('#mx-atalhos [data-at=fog]');pg.keyboard.press('m')
    chk("dar a mesma tecla a outra ação tira da anterior",ev("ATALHOS.tecla('fog')")=='m' and ev("ATALHOS.tecla('rul')")=='')
    pg.click('#mx-atalhos [data-at=lz]');pg.keyboard.press('Escape')
    chk("Esc cancela a troca",ev("ATALHOS.tecla('lz')")=='l' and pg.locator('#mx-atalhos').count()==1)
    pg.click('#mx-atalhos [data-padrao]')
    chk("voltar ao padrão",ev("ATALHOS.tecla('rul')")=='r' and ev("ATALHOS.tecla('fog')")=='f')
    pg.click('#mx-atalhos [data-fechar]')
    # ---------- centralizar no token (C), com animação
    ev("S.q='n';document.documentElement.classList.remove('leve')") # sem modo Leve: com animação
    ev("S.v={x:900,y:700,z:1};draw()");tok=ev(f"(()=>{{const t=S.tok.find(t=>t.id=='{d['tHeroi']}');sel=t;return[t.x+(t.z||1)*S.gs/2,t.y+(t.z||1)*S.gs/2]}})()")
    pg.keyboard.press('c');pg.wait_for_timeout(120);meio=centro(pg);pg.wait_for_timeout(700);fim=centro(pg)
    chk("C centraliza no token selecionado",abs(fim[0]-tok[0])<2 and abs(fim[1]-tok[1])<2,(fim,tok))
    chk("o movimento é animado (passa pelo meio do caminho)",not(abs(meio[0]-tok[0])<2 and abs(meio[1]-tok[1])<2),meio)
    # ---------- 0 ajusta à tela
    ev("S.v={x:-3000,y:-3000,z:3};draw()");pg.keyboard.press('0');pg.wait_for_timeout(800)
    v=ev("S.v");esp=ev("(()=>{const v0={...S.v};fit();const a={...S.v};S.v=v0;return a})()")
    chk("0 ajusta o mapa à tela",abs(v['z']-esp['z'])<1e-3 and abs(v['x']-esp['x'])<1,(v,esp))
    # ---------- levar a câmera de todos
    pj=abre(b,'J',d);ej=pj.evaluate;pj.on('pageerror',lambda e:errs.append(str(e)));pj.wait_for_timeout(500)
    ev("S.v={x:100,y:50,z:1.5};draw();window.__sentEv=[]")
    ev("document.querySelector('[data-mx-cam]').click()")
    cam=[e['payload'] for e in ev("window.__sentEv||[]") if e.get('event')=='camera']
    chk("mestre envia a câmera",len(cam)==1 and cam[0]['c']==ev("S.cur") and cam[0]['z']==1.5,cam)
    chk("jogador não tem o botão de levar a câmera",pj.locator('[data-mx-cam]').count()==0)
    ej(f"window.__bcs.camera({{payload:{json.dumps(cam[0])}}})");pj.wait_for_timeout(900)
    c=centro(pj)
    chk("jogador vai para o mesmo ponto do mapa",abs(c[0]-cam[0]['x'])<2 and abs(c[1]-cam[0]['y'])<2 and abs(c[2]-1.5)<1e-3,(c,cam[0]))
    v0=ej("JSON.stringify(S.v)")
    for bad in ["{c:'outra',x:1,y:1,z:1}","{c:S.cur,x:'1',y:1,z:1}","{c:S.cur,x:NaN,y:1,z:1}","null","{c:S.cur,x:1e9,y:1,z:1}"]:
        ej(f"window.__bcs.camera({{payload:{bad}}})")
    pj.wait_for_timeout(800)
    chk("câmera de outra cena ou inválida é ignorada",ej("JSON.stringify(S.v)")==v0)
    # ---------- menos movimento: sem animação
    ctx=b.new_context(viewport={"width":1100,"height":800},reduced_motion='reduce');pr=None
    pg.emulate_media(reduced_motion='reduce');ev("S.v={x:900,y:700,z:1};draw()");ev(f"sel=S.tok.find(t=>t.id=='{d['tHeroi']}')")
    pg.keyboard.press('c');pg.wait_for_timeout(60);c=centro(pg)
    chk("com 'menos movimento' centraliza na hora",abs(c[0]-tok[0])<2 and abs(c[1]-tok[1])<2,(c,tok))
    chk("sem erros de script",not errs,errs)
    b.close()
report()
