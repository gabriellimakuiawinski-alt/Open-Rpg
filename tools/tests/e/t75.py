# t75 (12/12/2026, desempenho): a mesa só copia o estado para a janela do espectador quando existe uma janela aberta.
# Sem espectador não há BroadcastChannel nem localStorage.mesa3s a cada movimento; com espectador (que avisa hello/bye) tudo continua igual,
# inclusive quando a mesa é recarregada depois da janela do espectador (ping).
from lib import *
d=seed()
INST="window.__n=0;const o=bc.postMessage.bind(bc);bc.postMessage=m=>{if(m&&m.s)__n++;return o(m)}"
MOVE=lambda x:f"(()=>{{const t=S.tok.find(t=>t.id=='{d['tGob']}');t.x={x};save()}})()"
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);ev=pm.evaluate
    ev(INST)
    ev(MOVE(555));pm.wait_for_timeout(1000)
    chk("sem espectador: nada é enviado ao canal",ev("__n")==0,ev("__n"))
    chk("sem espectador: nada vai para o localStorage",ev("localStorage.getItem('mesa3s')")is None,ev("localStorage.getItem('mesa3s')"))
    chk("sem espectador: o salvamento na nuvem continua",ev("/salvo/.test(document.getElementById('cs').textContent)"))
    # espectador abre: avisa (hello) e recebe o estado na hora
    pv=pm.ctx.new_page();pv.errs=[];pv.on("pageerror",lambda e:pv.errs.append(str(e)))
    pv.goto(URL+"#view");pv.wait_for_timeout(2000)
    chk("espectador: a mesa passou a enviar o estado",ev("__n")>=1,ev("__n"))
    chk("espectador: recebe o estado atual ao abrir",pv.evaluate("(S.tok||[]).some(t=>t.x==555)"),pv.evaluate("JSON.stringify((S.tok||[]).map(t=>t.x))"))
    ev(MOVE(777));pv.wait_for_timeout(1000)
    chk("espectador: recebe o movimento seguinte",pv.evaluate("(S.tok||[]).some(t=>t.x==777)"))
    chk("espectador: o localStorage também é atualizado",ev("!!localStorage.getItem('mesa3s')"))
    # espectador fecha (pagehide manda bye): volta a não enviar nada
    pv.evaluate("dispatchEvent(new Event('pagehide'))");pm.wait_for_timeout(400)
    n0=ev("__n");ev(MOVE(888));pm.wait_for_timeout(1000)
    chk("espectador saiu: a mesa para de enviar",ev("__n")==n0,[n0,ev("__n")])
    pv.close()
    # espectador abre ANTES de a mesa ser recarregada: a mesa pergunta (ping) e ele responde
    pv=pm.ctx.new_page();pv.errs=[];pv.on("pageerror",lambda e:pv.errs.append(str(e)))
    pv.goto(URL+"#view");pv.wait_for_timeout(1800)
    pm.goto(URL+"?mesa="+d['m']);espera(pm,"document.getElementById('cs')&&/salvo/.test(document.getElementById('cs').textContent)");pm.wait_for_timeout(800)
    pm.evaluate(INST);pm.evaluate(MOVE(999));pv.wait_for_timeout(1200)
    chk("mesa recarregada com espectador aberto: ele continua recebendo",pv.evaluate("(S.tok||[]).some(t=>t.x==999)"),pv.evaluate("JSON.stringify((S.tok||[]).map(t=>t.x))"))
    chk("espectador não grava nada",not [c for c in pv.evaluate("__calls") if c.split()[0] in('insert','upsert','update','delete')])
    chk("sem erros",not pm.errs and not pv.errs,[pm.errs,pv.errs])
    b.close()
report()
