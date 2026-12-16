# Fase 2 (03/12/2026): Central do mestre (mestre.html): diário, missões com passos, NPCs ligados a ficha, anotações, calendário; só o mestre
from lib import *
import lib2
d=seed();C=ids(9,1)
NPC=ids(5,9)
pgx.admin(f"insert into public.personagens(id,user_id,campanha_id,nome,dados,npc,privada) values ('{NPC}','{U['M']}','{C}','Velho Bibliotecário','{{}}',true,true)")
errs=[]
def preenche(pg,vals):
    for k,v in vals.items():
        el=pg.locator(f'#md [data-c={k}]')
        if el.evaluate("e=>e.tagName")=='SELECT': el.select_option(v)
        else: el.fill(v)
    pg.click('#md [data-a=salvar]');pg.wait_for_timeout(500)
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=lib2.abre_pg(b,'M',f'mestre.html?camp={C}',w=420,h=860);pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.wait_for_selector('[data-aba=sessao]',timeout=15000)
    chk("abre com as 6 abas",pg.locator('[data-aba]').count()==6)
    # diário
    pg.click('[data-aba=sessao]');pg.click('#bnovo');preenche(pg,{'titulo':'Sessão 1','data':'2026-12-01','resumo':'Chegaram a Tallinn.','proximos':'O porão da igreja'})
    r=q(f"select to_jsonb(dados) from public.mestre_entradas where campanha_id='{C}' and tipo='sessao'")
    chk("sessão salva com data e resumo",r and r.get('data')=='2026-12-01' and r.get('resumo')=='Chegaram a Tallinn.',r)
    chk("cartão mostra a data no formato brasileiro",'01/12/2026' in pg.inner_text('#app'))
    # missão com passos
    pg.click('[data-aba=missao]');pg.click('#bnovo');preenche(pg,{'titulo':'Achar o diário','objetivo':'Recuperar o diário do padre','passos':'[x] Falar com a freira\nAbrir o cofre\nFugir do porão'})
    r=q(f"select to_jsonb(dados) from public.mestre_entradas where campanha_id='{C}' and tipo='missao'")
    chk("missão salva com 3 passos e 1 feito",r and len(r['passos'])==3 and r['passos'][0]['feito'] and not r['passos'][1]['feito'] and r['estado']=='ativa',r)
    chk("cartão mostra 1 de 3 passos",'1 de 3 passos' in pg.inner_text('#app'))
    pg.locator('input[data-passo]').nth(1).check();pg.wait_for_timeout(500)
    r=q(f"select to_jsonb(dados->'passos') from public.mestre_entradas where campanha_id='{C}' and tipo='missao'")
    chk("marcar passo no cartão grava",r and r[1]['feito'],r)
    chk("marcar passo não abre o editor",pg.locator('#md').count()==0)
    # NPC: ficha solta aparece e vira entrada
    pg.click('[data-aba=npc]');pg.wait_for_timeout(200)
    chk("ficha de NPC fora da enciclopédia aparece",'Velho Bibliotecário' in pg.inner_text('#app'))
    chk("ficha solta tem Abrir ficha",pg.get_attribute('#app a.abrir','href')=='ficha.html?id='+NPC)
    pg.click(f'[data-dafich="{NPC}"]');pg.wait_for_timeout(200)
    chk("editor já vem com nome e ficha",pg.input_value('#md [data-c=titulo]')=='Velho Bibliotecário' and pg.input_value('#md [data-c=ficha]')==NPC)
    preenche(pg,{'quem':'Guarda os livros proibidos','relacao':'aliado','segredo':'Trabalha para o culto <img src=x onerror=window.__pwn=1>'})
    r=q(f"select to_jsonb(dados) from public.mestre_entradas where campanha_id='{C}' and tipo='npc'")
    chk("NPC salvo ligado à ficha",r and r.get('ficha')==NPC and r.get('relacao')=='aliado',r)
    chk("ficha ligada some da lista de soltas",'Adicionar à enciclopédia' not in pg.inner_text('#app'))
    pg.click('.en[data-ed]');pg.wait_for_timeout(200)
    chk("texto com HTML aparece como texto e não roda",pg.evaluate("window.__pwn")is None and pg.locator('#md img').count()==0)
    pg.click('#md [data-a=fechar]')
    # anotação + busca
    pg.click('[data-aba=nota]');pg.click('#bnovo');preenche(pg,{'titulo':'Ideia de vilão','texto':'O prefeito é o hospedeiro'})
    pg.click('#bnovo');preenche(pg,{'titulo':'Músicas','texto':'Trilha do porão'})
    pg.fill('#q','prefeito');pg.wait_for_timeout(200)
    chk("busca filtra as anotações",pg.locator('.en').count()==1 and 'Ideia de vilão' in pg.inner_text('#app'))
    # calendário
    pg.click('[data-aba=evento]')
    pg.click('#bnovo');preenche(pg,{'titulo':'Eclipse','dia':'20/03/2024'})
    pg.click('#bnovo');preenche(pg,{'titulo':'Chegada a Tallinn','dia':'14/03/2024'})
    pg.fill('#hj','15/03/2024');pg.click('[data-a=hoje]');pg.wait_for_timeout(500)
    cfg=q(f"select to_jsonb(config) from public.campanhas where id='{C}'")
    chk("data de hoje no jogo salva na campanha",cfg and cfg.get('hojeJogo')=='15/03/2024',cfg)
    tt=pg.inner_text('.linha-tempo')
    chk("calendário em ordem de data",tt.index('Chegada a Tallinn')<tt.index('Eclipse'),tt)
    chk("evento passado marcado",pg.locator('.linha-tempo li.passado').count()==1)
    # apagar
    pg.click('.en[data-ed]');pg.click('#md [data-a=apagar]');pg.wait_for_timeout(500)
    chk("apagar evento",q(f"select to_jsonb(count(*)) from public.mestre_entradas where campanha_id='{C}' and tipo='evento'")==1)
    # exportar
    pg.click('[data-aba=atalhos]')
    with pg.expect_download() as dl: pg.click('[data-a=exportar]')
    j=json.load(open(dl.value.path()))
    chk("exportar a Central traz as entradas",j['tipo']=='central-do-mestre' and len(j['entradas'])==6 and j['hojeJogo']=='15/03/2024',(j.get('tipo'),len(j.get('entradas',[]))))
    # importar o próprio backup: nada novo; depois de apagar uma anotação, ela volta
    pg.click('[data-a=importar]');pg.set_input_files('#imp',dl.value.path());pg.wait_for_timeout(800)
    chk("importar o mesmo backup não duplica",q(f"select to_jsonb(count(*)) from public.mestre_entradas where campanha_id='{C}'")==6)
    pgx.admin(f"delete from public.mestre_entradas where campanha_id='{C}' and titulo='Músicas'")
    pg.click('[data-a=importar]');pg.set_input_files('#imp',dl.value.path());pg.wait_for_timeout(800)
    chk("importar devolve a anotação apagada",q(f"select to_jsonb(count(*)) from public.mestre_entradas where campanha_id='{C}' and titulo='Músicas'")==1)
    open('/tmp/naoe2.json','w').write('{"tipo":"mesa"}');pg.click('[data-a=importar]');pg.set_input_files('#imp','/tmp/naoe2.json');pg.wait_for_timeout(400)
    chk("arquivo que não é da Central é recusado",'não é um backup da Central' in pg.inner_text('#toast'))
    pg.screenshot(path='/tmp/open-rpg-shots/t52_central.png')
    chk("sem erros de script",not errs and not pg.errs,errs+pg.errs)
    # permissões: admin e jogador não veem nada
    for u in ('A','J'):
        r=pgx.run(U[u],f"select coalesce(jsonb_agg(id),'[]'::jsonb) from public.mestre_entradas where campanha_id='{C}'")
        chk(f"{u}: banco não mostra nada da Central",r.get('data')==[],r)
        r=pgx.run(U[u],f"insert into public.mestre_entradas(campanha_id,tipo,titulo) values ('{C}','nota','x') returning to_jsonb(id)")
        chk(f"{u}: não grava na Central",'error' in r,r)
    pj=lib2.abre_pg(b,'J',f'mestre.html?camp={C}');pj.wait_for_timeout(1500)
    chk("jogador vê o aviso de que é só do mestre",'só do mestre' in pj.inner_text('#app'))
    b.close()
report()
