# Zumbi aleatório (30/12/2026): pacote importado para a pasta Zumbis, sorteio sem repetir, ferramenta de toque, arrastar o cartão, escondido, jogador sem acesso.
from lib import *
import tempfile
d=seed()
def pacote(itens):
    f=tempfile.NamedTemporaryFile('w',suffix='.json',delete=False);json.dump(dict(formato='openrpg-tokens',v=1,itens=itens),f);f.close();return f.name
def img(n):
    png('/tmp/zb.png',32,48,(n*20%255,90,60));return base64.b64encode(open('/tmp/zb.png','rb').read()).decode()
IT=[dict(n=f'Infectado {i}',g='Comuns' if i<5 else 'Porto',t='image/png',d=img(i)) for i in range(1,7)]
def scr(pg,x,y): return pg.evaluate(f"(()=>{{const r=cv.getBoundingClientRect(),v=S.v;return[r.left+v.x+{x}*v.z,r.top+v.y+{y}*v.z]}})()")
Z="S.tok.filter(t=>/^Zumbi \\d+$/.test(t.n))"
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);ev=pm.evaluate;pm.wait_for_timeout(600)
    ev("dkx=true;dk='chr';dock()")
    chk("sem a pasta Zumbis o cartão não aparece",pm.locator('[data-zumbi]').count()==0)
    ev("S.fl.push({id:uid(),n:'Zumbis',k:'chr',p:null});save();dock()")
    chk("com a pasta o cartão aparece",pm.locator('#dr [data-zumbi]').count()==1)
    chk("sem imagens o cartão chama Importar zumbis",'importar zumbis' in pm.inner_text('#dr [data-zumbi]').lower())
    with pm.expect_file_chooser(timeout=5000) as fc: pm.locator('#dr [data-zumbi]').click()
    chk("e abre a escolha do arquivo",fc.value is not None and ev("tool")=='sel')
    ev("M='toks';mk='chr';mrender()");pm.wait_for_timeout(700)
    chk("nome dos cartões grandes aparece (não é cortado pela moldura)",ev("[...document.querySelectorAll('#mg .cd span')].slice(0,3).every(s=>{const r=s.getBoundingClientRect();return s.parentNode.contains(document.elementFromPoint(r.x+12,r.y+r.height/2))})"))
    ev("M=null;mrender()")
    n0=ev("S.tok.length");ev("ZUMBI.poe(100,100)")
    chk("pasta vazia não cria token",ev("S.tok.length")==n0)
    pm.set_input_files('#zbfi',pacote([dict(n='x',g='',t='text/html',d='PGI+')]));pm.wait_for_timeout(500)
    chk("tipo que não é imagem fica de fora",ev("ZUMBI.imagens().length")==0)
    ev("fk='chr'");pm.set_input_files('#fi',pacote(IT));pm.wait_for_timeout(3000)  # pelo botão Adicionar comum
    chk("pacote importado",ev("ZUMBI.imagens().length")==6,ev("ZUMBI.imagens().length"))
    chk("imagens no banco, nas subpastas",q("select jsonb_build_array((select count(*) from public.arquivos a join public.pastas f on f.id=a.pasta_id where f.nome in ('Comuns','Porto')),(select count(*) from public.pastas f join public.pastas r on r.id=f.pai_id where r.nome='Zumbis'))")==[6,2])
    pm.set_input_files('#zbfi',pacote(IT));pm.wait_for_timeout(1000)
    chk("importar de novo não duplica",ev("ZUMBI.imagens().length")==6)
    chk("com imagens vira Zumbi aleatório",'zumbi aleatório' in pm.inner_text('#dr [data-zumbi]').lower())
    pm.locator('#dr [data-zumbi]').click();pm.wait_for_timeout(200)
    chk("tocar no cartão liga a ferramenta",ev("tool")=='zumbi' and 'zumbi aleatório' in pm.inner_text('#opt').lower())
    ev("dkx=false;dock();S.v={x:0,y:0,z:1};draw()")
    for i in range(6):
        a,c=scr(pm,420+i*60,420);pm.mouse.click(a,c);pm.wait_for_timeout(60)
    L=ev(Z+".map(t=>t.i)")
    chk("seis toques, seis zumbis diferentes",len(L)==6 and len(set(L))==6,L)
    chk("nomes numerados",ev(Z+".map(t=>t.n)")==[f'Zumbi {i}' for i in range(1,7)])
    chk("nasce onde tocou",ev(Z+"[0].x+S.gs/2")==420)
    a,c=scr(pm,500,520);pm.mouse.move(a,c);pm.mouse.down();pm.mouse.move(a+80,c,steps=4);pm.mouse.up()
    chk("arrastar o dedo não põe zumbi",ev(Z+".length")==6)
    ev("for(let i=0;i<6;i++)ZUMBI.poe(400+i*60,560)")
    L=ev(Z+".map(t=>t.i)")
    chk("segunda rodada usa todos de novo e não repete em seguida",sorted(L[:6])==sorted(L[6:]) and L[5]!=L[6],L)
    pm.select_option('[data-zb=grupo]',label='Porto (2)');pm.check('[data-zb=oculto]')
    ev("for(let i=0;i<2;i++)ZUMBI.poe(400+i*60,620)");pm.wait_for_timeout(900)
    chk("só a subpasta escolhida",set(ev(Z+".slice(-2).map(t=>LIB.get(t.i).n)"))=={'Infectado 5','Infectado 6'})
    chk("nasce escondido e gravado",q("select to_jsonb(count(*)) from public.tokens where nome in ('Zumbi 13','Zumbi 14') and oculto")==2)
    pm.click('[data-zb=ok]');chk("Concluir volta a mover",ev("tool")=='sel')
    ev("dkx=true;dk='chr';dock()");k=ev(Z+".length")
    ev('sel=null;ui()');pm.locator('#dr').evaluate('x=>x.scrollLeft=0');
    pm.wait_for_timeout(900);    c=pm.locator('#dr [data-zumbi]').bounding_box();pm.mouse.move(c['x']+20,c['y']+20);pm.mouse.down();pm.mouse.move(700,300,steps=5);pm.mouse.move(705,305);pm.mouse.up();pm.wait_for_timeout(500)
    chk("arrastar o cartão põe um",ev(Z+".length")==k+1)
    pm.wait_for_timeout(900)
    pj=abre(b,'J',d);pj.wait_for_timeout(900)
    chk("jogador vê os 12 visíveis e não os escondidos",pj.evaluate(Z+".length")==12,pj.evaluate(Z+".length"))
    chk("jogador não tem cartão nem ferramenta",pj.evaluate("(()=>{dkx=true;dk='chr';dock();setTool('zumbi');return document.querySelectorAll('[data-zumbi]').length==0&&tool!='zumbi'&&ZUMBI.poe(1,1)===null})()"))
    # campanha SFL sem a pasta: o cartão aparece mesmo assim
    chk("em campanha SFL o cartão não depende da pasta",ev("(()=>{const f=S.fl;S.fl=[];SISM='sfl';const a=ZUMBI.cartao('chr',0);SISM='op';const b=ZUMBI.cartao('chr',0);S.fl=f;return a.includes('Importar zumbis')&&b===''})()"))
    b.close()
report()
