# Fase 4 (04/12/2026, etapa 28): sistema próprio — editor (sistema.html), fórmulas seguras e a ficha que segue o sistema.
from lib2 import *
d=seed()
CID=ids(9,1)
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre_pg(b,'M','sistema.html?camp='+CID,w=1000,h=900);pm.wait_for_timeout(1500)
    chk("editor abre para o mestre",pm.locator('[data-modelo]').count()==3)
    pm.click('[data-modelo=d20]');pm.wait_for_timeout(1200)
    c=q(f"select to_jsonb(config->'proprio') from public.campanhas where id='{CID}'")
    chk("modelo d20 salvo na campanha",c and c['nome']=='d20 clássico' and len(c['atributos'])==7,c and c.get('nome'))
    # fórmula com erro aparece na hora e não quebra
    i=pm.locator('[data-l=derivados][data-k=f]').first
    i.fill('10+NADA');i.dispatch_event('change');pm.wait_for_timeout(700)
    chk("erro de fórmula aparece em português",'Não conheço "NADA"' in pm.locator('#app').inner_text())
    i=pm.locator('[data-l=derivados][data-k=f]').first;i.fill('piso((FOR-10)/2)');i.dispatch_event('change');pm.wait_for_timeout(300)
    # nome com HTML vira texto
    n=pm.locator('[data-l=rolagens][data-k=n]').first;n.fill('<img src=x onerror=window.__x=1>Ataque');n.dispatch_event('change');pm.wait_for_timeout(900)
    chk("texto com HTML não roda no editor",not pm.evaluate("window.__x") and pm.locator('#app img').count()==0)
    pm.click('[data-a=usar]');pm.wait_for_timeout(1000)
    chk("usar nesta campanha muda o sistema",q(f"select to_jsonb(sistema) from public.campanhas where id='{CID}'")=='proprio')
    # jogador: ficha segue o sistema
    pj=abre_pg(b,'J','ficha.html',w=1000,h=900);pj.wait_for_timeout(2000)
    chk("ficha mostra o sistema da campanha",pj.locator('#app .carimbo-mod').text_content()=='d20 clássico' and pj.locator('[data-p="pro.attr.FOR"]').count()==1,pj.locator('#app').inner_text()[:200])
    chk("PV máximo calculado pela fórmula (nível 1, CON 10: 8)",pj.locator('#pro-m-PV').inner_text()=='8')
    pj.fill('[data-p="pro.attr.CON"]','14');pj.wait_for_timeout(300)
    chk("mudar atributo recalcula na hora (CON 14: PV 10)",pj.locator('#pro-m-PV').inner_text()=='10' and pj.locator('#pro-d-MCON').inner_text()=='2')
    pj.fill('[data-p="pro.attr.FOR"]','99');pj.wait_for_timeout(300)
    chk("atributo respeita o máximo do sistema",pj.evaluate("PRO.calc(PRO.def(CAMPS[0]),{pro:{attr:{FOR:99}}}).v.FOR")==30)
    pj.wait_for_timeout(1200)
    chk("valores gravados na ficha",q(f"select to_jsonb(dados->'pro'->'attr'->>'CON') from public.personagens where id='{d['fJ']}'")=='14')
    pj.click('#tabs [data-tab=p]');pj.wait_for_timeout(300)
    chk("aba Rolagens com os botões do sistema",pj.locator('[data-act=pro-rolar]').count()==5)
    pj.locator('[data-act=pro-rolar]').nth(1).click();pj.wait_for_timeout(300)
    t=pj.locator('#toast').inner_text()
    chk("rolar mostra dados e total",'1d20 [' in t and '=' in t,t)
    chk("nome da rolagem com HTML não roda na ficha",not pj.evaluate("window.__x"))
    # jogador no editor: só leitura, não grava
    pe=abre_pg(b,'J','sistema.html?camp='+CID,w=1000,h=900);pe.wait_for_timeout(1500)
    chk("jogador vê o sistema só para leitura",pe.locator('[data-modelo]').count()==0 and pe.locator('[data-l=atributos]').first.is_disabled())
    r=pe.evaluate(f"(async()=>{{const r=await Mesa.db.from('campanhas').update({{sistema:'op'}}).eq('id','{CID}').select('id');return (r.data||[]).length}})()")
    chk("jogador não muda o sistema da campanha",r==0)
    # fórmulas: nada de código
    chk("fórmula não roda código",pj.evaluate("!FORMULA.confere('constructor.constructor(\"alert(1)\")()',{}).ok&&!FORMULA.confere('this',{}).ok"))
    chk("banco recusa sistema desconhecido",bool(pm.evaluate(f"(async()=>{{const r=await Mesa.db.from('campanhas').update({{sistema:'xyz'}}).eq('id','{CID}').select('id');return r.error?r.error.message:''}})()")))
    for pg in (pm,pj,pe): chk("sem erros ("+pg.user+")",not pg.errs,pg.errs[:3])
    b.close()
report()
