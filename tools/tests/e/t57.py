# Etapa 25 (Fase 3, 04/12/2026): quadro de investigação v2
# etiquetas, busca, filtro por etiqueta, linha do tempo, nota privada, revelar para um jogador,
# fios com estilo/cor/texto, histórico de descobertas (ao vivo) e texto com HTML que não roda.
from lib2 import *
d=seed()
CID=ids(9,1)
W=dict(w=1100,h=800)
def abre(u):
    pg=abre_pg(b,u,'quadro.html?camp='+CID,**W);pg.wait_for_timeout(1800);return pg
def edita(pg,texto_card):
    pg.locator(f'.c:has-text("{texto_card}")').first.click();pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre('M')
    chk("busca e botões novos aparecem",pm.locator('#busca').is_visible() and pm.locator('[data-a=tempo]').is_visible() and pm.locator('[data-a=descobertas]').is_visible())
    # mestre cria um documento escondido com etiquetas e data
    pm.click('[data-a="documento"]');pm.wait_for_timeout(500)
    pm.fill('#qt','Carta do padre');pm.fill('#qx','Encontre-me na torre');pm.fill('#qe',' igreja, Tallinn ,igreja,')
    pm.fill('#qd_','1999-03-02');pm.check('#qm');pm.wait_for_timeout(100)
    chk("'Revelar só para' aparece ao esconder",pm.locator('#qv').is_visible())
    pm.click('#md [data-s]');pm.wait_for_timeout(700)
    r=q("select jsonb_build_object('e',etiquetas,'q',quando,'s',so_mestre) from public.quadro_itens where titulo='Carta do padre'")
    chk("etiquetas limpas, data e esconder gravados",r['e']==['igreja','Tallinn'] and r['q']=='1999-03-02' and r['s'] is True,r)
    chk("papel mostra a data e as etiquetas",pm.locator('.c:has-text("Carta do padre") .dt').inner_text()=='02/03/1999' and pm.locator('.c:has-text("Carta do padre") .et span').count()==2)
    # nota com HTML no título e uma nota com outra etiqueta
    pm.click('[data-a="nota"]');pm.wait_for_timeout(500)
    pm.fill('#qt','<img src=x onerror="window.__xss=1">');pm.fill('#qe','<b>vilão</b>');pm.fill('#qd_','1999-03-01');pm.click('#md [data-s]');pm.wait_for_timeout(700)
    chk("HTML no título e na etiqueta não roda",not pm.evaluate("window.__xss") and pm.locator('.c img[src=x]').count()==0)
    # busca e filtro
    pm.fill('#bq','torre');pm.wait_for_timeout(200)
    chk("busca apaga o que não casa",pm.locator('.c.apagado').count()==1 and pm.locator('.c:has-text("Carta do padre").apagado').count()==0)
    pm.fill('#bq','');pm.wait_for_timeout(100)
    pm.click('#chips [data-etq="Tallinn"]');pm.wait_for_timeout(200)
    chk("filtro por etiqueta",pm.locator('.c.apagado').count()==1 and pm.locator('#chips .chip.on').count()==1)
    pm.click('#chips [data-etq="Tallinn"]');pm.wait_for_timeout(200)
    chk("tirar o filtro volta tudo",pm.locator('.c.apagado').count()==0)
    # linha do tempo em ordem
    pm.click('[data-a=tempo]');pm.wait_for_timeout(300)
    tl=pm.locator('#md .lista button b').all_inner_texts()
    chk("linha do tempo em ordem de data",len(tl)==2 and tl[1]=='Carta do padre',tl)
    pm.click('#md .lista button:has-text("Carta do padre")');pm.wait_for_timeout(300)
    chk("tocar na linha do tempo leva ao papel",pm.locator('.c.achado').count()==1)
    # jogadores
    pj=abre('J');pk=abre('K')
    chk("jogadora não vê o papel escondido",pj.locator('.c:has-text("Carta do padre")').count()==0)
    # mestre revela só para a Joana
    edita(pm,'Carta do padre')
    pm.check(f'#qv [data-vp="{U["J"]}"]');pm.click('#md [data-s]');pm.wait_for_timeout(700)
    chk("visivel_para gravado",q("select to_jsonb(visivel_para) from public.quadro_itens where titulo='Carta do padre'")==[U['J']])
    chk("mestre vê para quem revelou",'revelado para J' in pm.locator('.c:has-text("Carta do padre") small').inner_text())
    item=q("select to_jsonb(id::text) from public.quadro_itens where titulo='Carta do padre'")
    desc=q("select to_jsonb(max(id)) from public.quadro_descobertas where item_id='%s'"%item)
    emit(pj,'quadro_descobertas','INSERT',desc);pj.wait_for_timeout(300)
    chk("Joana recebe o aviso de nova descoberta",'Carta do padre' in pj.locator('#toast').inner_text())
    chk("Kai não recebe a descoberta da Joana",emit(pk,'quadro_descobertas','INSERT',desc)==False)
    pj.reload();pj.wait_for_timeout(1800);pk.reload();pk.wait_for_timeout(1800)
    chk("Joana vê o papel revelado só para ela",pj.locator('.c:has-text("Carta do padre")').count()==1 and 'só para você' in pj.locator('.c:has-text("Carta do padre") small').inner_text())
    chk("Kai continua sem ver",pk.locator('.c:has-text("Carta do padre")').count()==0)
    pj.click('[data-a=descobertas]');pj.wait_for_timeout(400)
    chk("painel de descobertas mostra 'revelou para você'",'revelou para você' in pj.locator('#md').inner_text(),pj.locator('#md').inner_text())
    pj.click('#md [data-x]')
    # nota privada da Joana
    pj.click('[data-a="nota"]');pj.wait_for_timeout(500)
    pj.fill('#qt','Acho que é o padre');pj.check('#qp');pj.click('#md [data-s]');pj.wait_for_timeout(700)
    chk("nota privada gravada",q("select to_jsonb(privada) from public.quadro_itens where titulo='Acho que é o padre'") is True)
    chk("jogadora vê a marca de privada",pj.locator('.c.privada:has-text("Acho que é o padre")').count()==1)
    pm.reload();pm.wait_for_timeout(1800)
    chk("mestre não vê a nota privada",pm.locator('.c:has-text("Acho que é o padre")').count()==0)
    # fio com estilo
    pj.click('#blig');pj.locator('.c:has-text("Carta do padre")').click();pj.locator('.c:has-text("Acho que é o padre")').click();pj.wait_for_timeout(600)
    chk("fio criado",pj.locator('#fios line').count()==1)
    pj.locator('#fios line').dispatch_event('click');pj.wait_for_timeout(300)
    chk("tocar no fio abre o editor do fio",pj.locator('#fe').is_visible())
    pj.select_option('#fe','tracejada');pj.select_option('#fc','azul');pj.fill('#fr','<i>mesma letra</i>');pj.click('#md [data-fs]');pj.wait_for_timeout(600)
    f=q("select jsonb_build_object('e',estilo,'c',cor,'r',rotulo) from public.quadro_ligacoes limit 1")
    chk("estilo, cor e texto do fio gravados",f=={'e':'tracejada','c':'azul','r':'<i>mesma letra</i>'},f)
    chk("fio desenhado tracejado, azul e com texto (como texto)",pj.locator('#fios line').get_attribute('stroke-dasharray')=='12 8' and pj.locator('#fios text').text_content()=='<i>mesma letra</i>' and pj.locator('#fios i').count()==0)
    # mestre revela a todos
    edita(pm,'Carta do padre');pm.uncheck('#qm');pm.click('#md [data-s]');pm.wait_for_timeout(700)
    pk.reload();pk.wait_for_timeout(1800)
    chk("revelado a todos: Kai vê",pk.locator('.c:has-text("Carta do padre")').count()==1)
    pk.click('[data-a=descobertas]');pk.wait_for_timeout(400)
    chk("Kai vê 'revelou a todos' nas descobertas",'revelou a todos' in pk.locator('#md').inner_text())
    pk.click('#md .lista button:has-text("Carta do padre")');pk.wait_for_timeout(300)
    chk("tocar na descoberta leva ao papel",pk.locator('.c.achado').count()==1)
    for pg in (pm,pj,pk): chk("sem erros ("+pg.user+")",not pg.errs,pg.errs[:3])
    b.close()
report()
