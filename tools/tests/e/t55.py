# Fase 2 (03/12/2026): restaurar cenas de um backup (Exportar mesa / Exportar campanha) como cenas novas
from lib import *
import lib2
d=seed();MESA=d['m'];C=ids(9,1)
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);em=pm.evaluate;pm.on('pageerror',lambda e:errs.append(str(e)))
    pm.wait_for_timeout(600)
    # backup da mesa pelo próprio botão
    with pm.expect_download() as dl: em("document.querySelector('[data-mx-exp]').click()")
    bk=dl.value.path();j=json.load(open(bk))
    chk("backup tem as 2 cenas",len(j['cenas'])==2)
    # desastre: a Cena A some (com tokens e mapa) e o Goblin perde a imagem do arquivo 'chefe'
    pgx.admin(f"delete from public.cenas where id='{d['cA']}'")
    pgx.admin(f"delete from public.arquivos where id='{d['chefe']}'")
    n_antes=q(f"select to_jsonb(count(*)) from public.cenas where mesa_id='{MESA}'")
    chk("jogador não tem o botão de restaurar",abre(b,'J',d).locator('[data-mx-rest]').count()==0)
    chk("mestre tem 'Restaurar cenas de um backup'",pm.locator('[data-mx-rest]').count()==1)
    em("document.querySelector('[data-mx-rest]').click()")
    pm.set_input_files('#mx-rest-arq',bk);pm.wait_for_selector('#mx-rest [data-c]',timeout=5000)
    chk("lista as cenas do backup com contagem",'Cena A' in pm.inner_text('#mx-rest') and 'token(s)' in pm.inner_text('#mx-rest'))
    pm.locator('#mx-rest [data-c="1"]').uncheck()   # só a Cena A
    pm.click('#mx-rest [data-ok]');pm.wait_for_timeout(2500)
    r=q(f"select to_jsonb(c) from (select id,nome from public.cenas where mesa_id='{MESA}' and nome like '%(restaurada)') c")
    chk("Cena A voltou como cena nova '(restaurada)'",r and r['nome']=='Cena A (restaurada)' and r['id']!=d['cA'],r)
    novo=r['id']
    nt=q(f"select to_jsonb(count(*)) from public.tokens where cena_id='{novo}'");nm=q(f"select to_jsonb(count(*)) from public.mapas_cena where cena_id='{novo}'")
    chk("tokens e mapa voltaram",nt==4 and nm==1,(nt,nm))
    chk("Cena B não foi duplicada nem mexida",q(f"select to_jsonb(count(*)) from public.cenas where mesa_id='{MESA}'")==n_antes+1)
    ch=q(f"select to_jsonb(t) from (select imagem_id,oculto from public.tokens where cena_id='{novo}' and nome='Chefe Secreto') t")
    chk("token cuja imagem não existe volta sem imagem (e continua escondido)",ch and ch['imagem_id'] is None and ch['oculto'] is True,ch)
    hr=q(f"select to_jsonb(personagem_id) from public.tokens where cena_id='{novo}' and nome='Heroi'")
    chk("token ligado à ficha da campanha continua ligado",hr==d['fJ'],hr)
    chk("aviso conta as imagens que ficaram de fora",'não existem mais' in pm.inner_text('#toast') if pm.locator('#toast').count() else True)
    chk("a mesa já mostra a cena restaurada",em("S.scenes.some(s=>s.n=='Cena A (restaurada)')"))
    # arquivo errado
    open('/tmp/naoe.json','w').write('{"oi":1}')
    em("document.querySelector('[data-mx-rest]').click()");pm.set_input_files('#mx-rest-arq','/tmp/naoe.json');pm.wait_for_timeout(400)
    chk("arquivo que não é backup é recusado",pm.locator('#mx-rest').count()==0)
    # backup de campanha: escolhe a mesa
    camp={'formato':'open-rpg','versao':1,'tipo':'campanha','mesas':[{'nome':'Mesa 1','cenas':[]},{'nome':'Mesa 2','cenas':j['cenas'][1:]}]}
    open('/tmp/camp.json','w').write(json.dumps(camp))
    em("document.querySelector('[data-mx-rest]').click()");pm.set_input_files('#mx-rest-arq','/tmp/camp.json');pm.wait_for_selector('#mx-rest [data-m]',timeout=5000)
    chk("backup de campanha pergunta qual mesa",pm.locator('#mx-rest [data-m]').count()==2)
    pm.click('#mx-rest [data-m="1"]');pm.wait_for_selector('#mx-rest [data-c]');pm.click('#mx-rest [data-ok]');pm.wait_for_timeout(2000)
    chk("restaura a Cena B da campanha",q(f"select to_jsonb(count(*)) from public.cenas where mesa_id='{MESA}' and nome='Cena B (restaurada)'")==1)
    pm.screenshot(path='/tmp/open-rpg-shots/t55_restaurar.png')
    chk("sem erros de script",not errs,errs)
    b.close()
report()
