# Fase 0 (03/12/2026): rolagem compartilhada não executa HTML e o canal da mesa é privado
from lib import *
d=seed(); MESA=d['m']
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);pj=abre(b,'J',d)
    for pg in(pm,pj):pg.on('pageerror',lambda e:errs.append(str(e)))
    pm.wait_for_timeout(1200);pj.wait_for_timeout(500)
    ch=pm.evaluate("(window.__chans||[]).filter(c=>c.n=='mesa:'+MESA.id)")
    chk("canal da mesa é aberto como privado",len(ch)==1 and ((ch[0].get('o') or {}).get('config') or {}).get('private') is True,ch)
    # envio: pedaços de texto + h já escapado
    pj.click('#dcb');pj.click('#dc [data-d="20"]');pj.wait_for_timeout(700)
    ev=[e for e in pj.evaluate("window.__sentEv||[]") if e.get('event')=='dado']
    pl=ev[0]['payload'] if ev else {}
    chk("rolagem enviada em pedaços de texto",isinstance(pl.get('p'),list) and any('1d20' in x[0] for x in pl['p']),pl)
    chk("rolagem enviada mantém h para versões antigas, sem tags além de <b>",'1d20' in (pl.get('h') or '') and all(t in ('<b>','</b>') for t in __import__('re').findall(r'</?[a-z][^>]*>',pl.get('h') or '')),pl.get('h'))
    # recebimento malicioso no formato antigo (h)
    pm.click('#dcb');pm.wait_for_timeout(300)
    pm.evaluate("""window.__bcs.dado({payload:{n:'<img src=x onerror="window.__pwn=1">Fulano',h:'<img src=x onerror="window.__pwn=2"><script>window.__pwn=3</script>1d20: [17] = <b>17</b><svg onload="window.__pwn=4"></svg>'}})""")
    pm.wait_for_timeout(2600)
    chk("formato antigo com HTML malicioso não executa",pm.evaluate("window.__pwn")is None,pm.evaluate("window.__pwn"))
    chk("log não ganha img/svg/script",pm.evaluate("document.querySelectorAll('#log img,#log svg,#log script,.fx-dado img').length")==0)
    chk("log mostra o texto e o resultado em negrito",'17' in pm.inner_text('#log') and pm.evaluate("[...document.querySelectorAll('#log b')].some(b=>b.textContent=='17')"))
    chk("nome malicioso aparece como texto",'<img' in pm.inner_text('#log'))
    # recebimento malicioso no formato novo (p)
    pm.evaluate("""window.__bcs.dado({payload:{n:'X'.repeat(500),p:[['<img src=x onerror=window.__pwn=5>',0],['9',1],[{a:1},0],'lixo']}})""")
    pm.wait_for_timeout(2600)
    chk("formato novo com texto malicioso não executa",pm.evaluate("window.__pwn")is None)
    chk("formato novo mostra o texto literal",'<img src=x onerror=window.__pwn=5>' in pm.inner_text('#log'))
    chk("nome muito grande é cortado",'X'*41 not in pm.inner_text('#log') and 'X'*40 in pm.inner_text('#log'))
    # mensagem vazia ou estranha não quebra
    pm.evaluate("window.__bcs.dado({payload:{n:'A'}});window.__bcs.dado({payload:null});window.__bcs.dado({payload:{p:'texto'}})");pm.wait_for_timeout(300)
    chk("mensagens vazias ou estranhas são ignoradas sem erro",not errs,errs)
    # texto muito longo é cortado
    pm.evaluate("window.__bcs.dado({payload:{n:'Longo',p:[['Z'.repeat(5000),0]]}})");pm.wait_for_timeout(300)
    chk("texto muito longo é cortado em 300 letras",'Z'*301 not in pm.inner_text('#log') and 'Z'*300 in pm.inner_text('#log'))
    # efeito do dado (mesa-fx) usa só o texto
    pm.evaluate("logm('<b>12</b>')");pm.wait_for_timeout(200)
    chk("efeito do dado continua aparecendo",pm.locator('.fx-dado').count()>=1 or pm.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"))
    pm.screenshot(path='/tmp/open-rpg-shots/t49_log.png')
    chk("sem erros de script",not errs,errs)
    b.close()
report()
