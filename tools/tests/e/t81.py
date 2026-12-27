# Etapa 46 (27/12/2026): o que é do SFL só aparece em campanha SFL (mapa da cidade, livro, menu e ficha sem campanha).
from lib2 import *
d=seed();CID=ids(9,1);U_=lambda s:pgx.admin(f"update public.campanhas set sistema='{s}' where id='{CID}'")
with sync_playwright() as p:
    b=p.chromium.launch()
    for s in ('op','treta','modular','proprio'):
        U_(s);pg=abre_pg(b,'M','index.html#/c/'+CID,w=1000,h=900,sess=True);pg.wait_for_selector('a[href^="loja.html"]',timeout=15000)
        chk(s+": campanha sem mapa e sem livro",pg.locator('a[href^="cidade.html"],a[href^="livro-sfl"]').count()==0);pg.close()
        pg=abre_pg(b,'J','cidade.html?camp='+CID,w=390,h=844);pg.wait_for_timeout(2500)
        chk(s+": mapa pelo endereço é barrado",'só existe em campanhas de Search For Light' in pg.locator('#loading').text_content(),pg.locator('#loading').text_content()[:120]);pg.close()
    U_('sfl');pg=abre_pg(b,'M','index.html#/c/'+CID,w=1000,h=900,sess=True);pg.wait_for_selector('a[href^="loja.html"]',timeout=15000)
    chk("SFL continua com mapa e livro da campanha",pg.locator(f'a[href="cidade.html?camp={CID}"]').count()==1 and pg.locator(f'a[href="livro-sfl.html?camp={CID}"]').count()==1);pg.close()
    pgx.admin(f"update public.personagens set campanha_id=null where id='{d['fJ']}'")
    pg=abre_pg(b,'J','ficha.html?id='+d['fJ'],w=1000,h=900);pg.wait_for_timeout(1800)
    op=pg.locator('[data-sis] option').evaluate_all("e=>e.map(x=>x.value)")
    chk("ficha sem campanha não oferece SFL",'sfl' not in op and 'treta' in op and 'op' in op,op)
    chk("ficha solta marcada como SFL não abre como SFL",pg.evaluate("SIS.sistemaDe(null,{sistema:'sfl'})")=='op')
    chk("sem erros",not pg.errs,pg.errs[:3]);b.close()
report()
