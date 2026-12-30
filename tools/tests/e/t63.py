# Fase 4 (04/12/2026): temas escolhíveis, letras maiores, tutorial interativo e janelas redimensionáveis.
from lib2 import *
import lib
d=seed()
with sync_playwright() as p:
    b=p.chromium.launch()
    # início: tutorial abre sozinho na primeira vez (aqui forçado sem a marca de "já viu")
    pg=abre_pg(b,'M','index.html',sess=True);pg.wait_for_timeout(800)
    pg.evaluate("localStorage.removeItem('tutorial_inicio');desenhar.tut=0;desenhar()");pg.wait_for_timeout(2600)
    chk("tutorial do início abre sozinho na primeira vez",pg.evaluate("TUTORIAL.aberto()"))
    chk("balão com texto e contagem",'de' in pg.locator('.tu .tu-n').inner_text() and len(pg.locator('.tu .tu-t').inner_text())>3)
    pg.keyboard.press('ArrowRight');pg.wait_for_timeout(200)
    chk("seta avança o passo",pg.evaluate("TUTORIAL.passo()")>0)
    pg.click('.tu [data-tu=pula]');pg.wait_for_timeout(200)
    chk("Pular fecha e não abre de novo",not pg.evaluate("TUTORIAL.aberto()") and pg.evaluate("TUTORIAL.jaViu('inicio')"))
    pg.evaluate("desenhar.tut=0;desenhar()");pg.wait_for_timeout(2600)
    chk("depois de visto não abre sozinho",not pg.evaluate("TUTORIAL.aberto()"))
    # temas pelo menu da conta
    pg.click('.topo .cracha');pg.wait_for_timeout(300)
    chk("menu da conta tem aparência e tutorial",pg.locator('.temas-p [data-tema]').count()==4 and pg.locator('[data-tutorial]').count()==1)
    pg.click('.temas-p [data-tema=contraste]');pg.wait_for_timeout(200)
    chk("tema muda as cores na hora",pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--tabua').trim()")=='#000' and pg.evaluate("document.documentElement.dataset.tema")=='contraste')
    pg.check('[data-letras]');pg.wait_for_timeout(100)
    chk("letras maiores",pg.evaluate("getComputedStyle(document.body).zoom")=='1.12')
    # o tema vale nas outras páginas
    pf=pg.context.new_page();pf.goto(BASE+'ficha.html')
    # o tema é lido uma vez, ao abrir: em máquina lenta a outra aba pode abrir antes de o navegador gravar o localStorage
    for _ in range(3):
        try: pf.wait_for_function("getComputedStyle(document.documentElement).getPropertyValue('--tabua').trim()=='#000'",timeout=5000);break
        except Exception:
            # recarregar mantém a cópia antiga do localStorage nesta aba; uma aba nova lê o que já foi gravado
            pf.close();pg.wait_for_timeout(1500);pf=pg.context.new_page();pf.goto(BASE+'ficha.html')
    chk("tema vale na ficha",pf.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--tabua').trim()")=='#000')
    pg.click('[data-tutorial]');pg.wait_for_timeout(600)
    chk("Ver o tutorial abre de novo",pg.evaluate("TUTORIAL.aberto()"))
    pg.keyboard.press('Escape');pg.wait_for_timeout(100)
    chk("Esc fecha",not pg.evaluate("TUTORIAL.aberto()"))
    # mesa
    pm=lib.abre(b,'M',d);pm.wait_for_timeout(600)
    chk("tema vale na mesa sem zoom",pm.evaluate("getComputedStyle(document.body).zoom")=='1')
    pm.evaluate("JANELAS.tutorial(true)");pm.wait_for_timeout(400)
    chk("tutorial da mesa abre pelo menu",pm.evaluate("TUTORIAL.aberto()") and 'Sala' in pm.locator('.tu .tu-t').inner_text() or 'sala' in pm.locator('.tu .tu-t').inner_text().lower())
    n=pm.evaluate("JANELAS.passos().length")
    chk("mestre tem o passo da música",any('Música' in x for x in pm.evaluate("JANELAS.passos().map(p=>p.titulo)")))
    pm.click('.tu [data-tu=pula]');pm.wait_for_timeout(150)
    chk("menu tem Aparência e Ver o tutorial",pm.locator('#mm [data-mx-jan]').count()==2)
    chk("painéis com alça de tamanho",pm.evaluate("document.getElementById('mp').classList.contains('mx-redim')"))
    pm.evaluate("JANELAS.escala(1.15)")
    chk("Painéis maiores guarda o tamanho",pm.evaluate("Object.keys(JSON.parse(localStorage.getItem('mesa_janelas'))).length")>=3)
    pm.evaluate("JANELAS.restaura()")
    chk("Tamanho padrão limpa",pm.evaluate("localStorage.getItem('mesa_janelas')") is None)
    pj=lib.abre(b,'J',d);pj.wait_for_timeout(500)
    chk("jogador não tem o passo da música",not any('Música' in x for x in pj.evaluate("JANELAS.passos().map(p=>p.titulo)")))
    for x in (pg,pm,pj): chk("sem erros ("+x.user+")",not [e for e in x.errs if 'ERR_' not in e and 'Failed to load' not in e],x.errs[:3])
    b.close()
report()
