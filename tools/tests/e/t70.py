# Etapa 35 (11/12/2026): Minha conta — foto (corte, envio, troca, tirar), nome da conta e apelido por campanha
from lib import *
import lib2
d=seed();C=ids(9,1)
IMG=os.path.join(os.path.dirname(os.path.abspath(__file__)),'map.png')
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=lib2.abre_pg(b,'J','conta.html')
    pg.wait_for_selector('[data-a=escolher]',timeout=15000)
    chk("abre com foto, nome e apelidos",pg.locator('section.cartao').count()==3)
    chk("sem foto mostra a inicial",pg.locator('#fv span.av').inner_text().strip()=='J')
    chk("lista a campanha do jogador",'Campanha Teste' in pg.inner_text('#app'))
    # foto: escolher abre o corte
    pg.set_input_files('#arq',IMG);pg.wait_for_selector('#corte.on',timeout=5000)
    chk("corte aparece",pg.locator('#cv').is_visible())
    pg.locator('#zoom').fill('2');pg.wait_for_timeout(100)
    bx=pg.locator('#cv').bounding_box();pg.mouse.move(bx['x']+100,bx['y']+100);pg.mouse.down();pg.mouse.move(bx['x']+140,bx['y']+120);pg.mouse.up()
    pg.click('[data-a=salvarFoto]');pg.wait_for_timeout(800)
    f1=q(f"select to_jsonb(foto) from public.profiles where id='{U['J']}'")
    chk("foto gravada na pasta da conta",bool(f1) and f1.startswith(U['J']+'/') and f1.endswith(('.webp','.jpg')),f1)
    chk("arquivo enviado ao bucket avatares",q(f"select to_jsonb(count(*)) from storage.objects where bucket_id='avatares' and name='{f1}'")==1)
    src=pg.locator('#fv img.av').get_attribute('src') or ''
    chk("mostra a foto pelo link público",src.endswith('/storage/v1/object/public/avatares/'+f1),src)
    chk("corte fechado depois de salvar",not pg.locator('#corte.on').count())
    # trocar apaga a antiga
    pg.wait_for_timeout(50);pg.set_input_files('#arq',IMG);pg.wait_for_selector('#corte.on');pg.click('[data-a=salvarFoto]');pg.wait_for_timeout(800)
    f2=q(f"select to_jsonb(foto) from public.profiles where id='{U['J']}'")
    chk("trocar a foto grava outra",f2 and f2!=f1,(f1,f2))
    chk("a foto antiga sai do bucket",q(f"select to_jsonb(count(*)) from storage.objects where bucket_id='avatares'")==1)
    # arquivo que não é imagem
    tmp='/tmp/t70.txt';open(tmp,'w').write('oi')
    pg.set_input_files('#arq',tmp);pg.wait_for_timeout(300)
    chk("arquivo que não é imagem é recusado",'imagem' in pg.inner_text('#toast') and not pg.locator('#corte.on').count())
    # nome
    pg.fill('#nome','  Jogadora   Nova ');pg.click('[data-a=salvarNome]');pg.wait_for_timeout(400)
    chk("nome salvo sem espaços sobrando",q(f"select to_jsonb(nome) from public.profiles where id='{U['J']}'")=='Jogadora Nova')
    # apelido com HTML vira texto
    pg.fill(f'[data-apelido="{C}"]','<img src=x onerror=__pwn=1>');pg.click(f'[data-salvar="{C}"]');pg.wait_for_timeout(400)
    ap=q(f"select to_jsonb(apelido) from public.campanha_membros where campanha_id='{C}' and user_id='{U['J']}'")
    chk("apelido gravado como texto",ap=='<img src=x onerror=__pwn=1>',ap)
    pg.fill(f'[data-apelido="{C}"]','Dudu');pg.press(f'[data-apelido="{C}"]','Enter');pg.wait_for_timeout(400)
    chk("Enter salva o apelido",q(f"select to_jsonb(apelido) from public.campanha_membros where campanha_id='{C}' and user_id='{U['J']}'")=='Dudu')
    # tirar foto
    pg.click('[data-a=tirar]');pg.wait_for_timeout(700)
    chk("tirar foto limpa o perfil",q(f"select to_jsonb(foto) from public.profiles where id='{U['J']}'") is None)
    chk("e apaga o arquivo",q(f"select to_jsonb(count(*)) from storage.objects where bucket_id='avatares'")==0)
    chk("sem erros na página",not pg.errs,pg.errs)
    # põe a foto de novo para ver no início
    pg.set_input_files('#arq',IMG);pg.wait_for_selector('#corte.on');pg.click('[data-a=salvarFoto]');pg.wait_for_timeout(800)
    # mestre vê o apelido e a foto da jogadora no grupo
    pm=lib2.abre_pg(b,'M',f'index.html#/c/{C}',sess=True);pm.wait_for_selector('[data-t=grupo]',timeout=15000)
    pm.click('[data-t=grupo]');pm.wait_for_timeout(400)
    t=pm.inner_text('main') if pm.locator('main').count() else pm.inner_text('body')
    chk("mestre vê o apelido no grupo",'Dudu' in t)
    chk("mestre vê a foto da jogadora",pm.locator('.jog img.av').count()==1)
    chk("HTML nunca rodou",not pm.evaluate("window.__pwn") and not pg.evaluate("window.__pwn"))
    # menu da conta leva à página
    pg2=lib2.abre_pg(b,'J','index.html',sess=True);pg2.wait_for_selector('.cracha',timeout=15000)
    chk("crachá mostra a foto",pg2.locator('.cracha img.foto').count()==1)
    pg2.click('.cracha');pg2.wait_for_timeout(300)
    chk("menu da conta tem Minha conta",pg2.locator('#jan a[href="conta.html"]').count()==1)
    chk("sem erros no início",not pm.errs and not pg2.errs,pm.errs+pg2.errs)
    b.close()
report()
