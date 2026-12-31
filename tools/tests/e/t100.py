# Copiar, recortar e colar tokens, espelhar com um toque e colar imagem na mesa (31/12/2026).
from lib import *
d=seed();pgx.admin("delete from public.mesa_anotacoes")
def scr(pg,x,y): return pg.evaluate(f"(()=>{{const r=cv.getBoundingClientRect();return[r.left+{x}*S.v.z+S.v.x,r.top+{y}*S.v.z+S.v.y]}})()")
def mouse(pg,x,y): pg.mouse.move(*scr(pg,x,y))
def tecla(pg,k,t=900): pg.keyboard.press("Control+"+k);pg.wait_for_timeout(t)
N=lambda w:q(f"select to_jsonb(count(*)) from public.tokens where {w}")
IMG="""async([w,h,n])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#3a7';x.fillRect(0,0,w,h);const b=await new Promise(r=>c.toBlob(r));
 const t=new DataTransfer;t.items.add(new File([b],n,{type:'image/png'}));document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:t,bubbles:true}))}"""
with sync_playwright() as p:
    b=p.chromium.launch();pm=abre(b,'M',d);ev=pm.evaluate;pm.wait_for_timeout(600)
    V="autoFit=false;S.v={x:0,y:0,z:1};tmOpen=false;ui();draw()"
    ev("setTool('sel');"+V)
    S_=lambda n:ev(f"sel=S.tok.find(t=>t.n=='{n}');tmOpen=false;ui();draw()")
    # copiar e colar
    S_('Goblin');ev("sel.z=2;sel.esp=1;sel.hp=7;save()");tecla(pm,'c',200);mouse(pm,400,500);tecla(pm,'v')
    r=q("select jsonb_agg(to_jsonb(t) order by criado_em) from public.tokens t where nome='Goblin'")
    chk("copia cola no mouse com tudo",len(r)==2 and r[1]['id']!=r[0]['id'] and abs(float(r[1]['x'])-350)<1 and abs(float(r[1]['y'])-450)<1 and float(r[1]['tam'])==2 and r[1]['dados']['hp']==7 and r[1]['dados']['esp']==1,r)
    chk("o colado fica selecionado",ev("sel&&sel.x>340"))
    tecla(pm,'v');chk("colar de novo no mesmo ponto não empilha",ev("sel.x")==375,ev("sel.x"))
    ev("sel.n='Zumbi 1';save()");tecla(pm,'c',200);tecla(pm,'v');tecla(pm,'v');chk("numeração segue",N("nome in ('Zumbi 2','Zumbi 3')")==2)
    # recortar: some, e volta em outra cena com ficha, dono e anotação
    i=d['tHeroi'];pgx.admin(f"update public.tokens set criado_por='{U['J']}' where id='{i}'");ev(f"(()=>{{const t=S.tok.find(t=>t.id=='{i}');t.cb='{U['J']}';LAST.t.set(t.id,tkSnap(t,S.cur))}})()")
    pgx.admin(f"insert into public.mesa_anotacoes(mesa_id,token_id,titulo,texto) values('{d['m']}','{i}','Segredo','x')")
    S_('Heroi');tecla(pm,'x');chk("recortar tira da cena",N("nome='Heroi'")==0 and not ev("S.tok.some(t=>t.n=='Heroi')") and ev("sel")is None)
    ev(f"loadScene('{d['cB']}');"+V);mouse(pm,300,300);tecla(pm,'v',1300)
    r=q("select jsonb_agg(to_jsonb(t)) from public.tokens t where nome='Heroi'")
    chk("cola em outra cena com ficha e dono",r and len(r)==1 and r[0]['cena_id']==d['cB'] and r[0]['personagem_id']==d['fJ'] and r[0]['criado_por']==U['J'],r)
    chk("a anotação acompanha",q("select to_jsonb(token_id) from public.mesa_anotacoes where titulo='Segredo'")==r[0]['id'])
    ev(f"loadScene('{d['cA']}');"+V)
    tecla(pm,'x');chk("sem seleção não faz nada",ev("S.tok.length")==N(f"cena_id='{d['cA']}'"))
    # laço
    n0=N("true");ev("setTool('laco');LACO.marca(S.tok.filter(t=>/^Zumbi/.test(t.n)).map(t=>t.id))");pm.wait_for_timeout(100);tecla(pm,'c',200);mouse(pm,700,500);tecla(pm,'v')
    chk("laço: copia vários e seleciona os novos",N("true")==n0+3 and ev("LACO.ids().length")==3 and ev("tool")=='laco')
    ev("setTool('sel')")
    # digitando num campo, vale o campo
    S_('Goblin');ev("tmOpen=true;ui();draw()");pm.wait_for_timeout(100);n0=N("true");pm.locator('#tm [data-f=n]').click();tecla(pm,'a',50);tecla(pm,'c',50);tecla(pm,'v',400);chk("num campo de texto não mexe nos tokens",N("true")==n0)
    # espelhar
    ev("document.activeElement.blur();sel.esp=0;delete sel.esp;save()");ev("ui()");a=ev("[sel.z,sel.x,sel.y]");pm.locator('#tm [data-k=esp]').click();pm.wait_for_timeout(600)
    chk("menu: espelha com o mesmo tamanho",ev("sel.esp")==1 and ev("sel.z")==a[0])
    ev("tmOpen=false;sel.x=500;sel.y=300;draw()");h=ev("(h=>[h.esp.x,h.esp.y])(CONTORNO.alcas(sel))");pm.wait_for_timeout(400);pm.mouse.click(*scr(pm,*h));pm.wait_for_timeout(800)
    chk("botão embaixo do token desvira",not ev("sel.esp") and ev("sel.z")==a[0] and ev("sel.x")==500 and 'esp' not in q(f"select dados from public.tokens where id='{ev('sel.id')}'"))
    pm.screenshot(path="/tmp/open-rpg-shots/t100.png")
    # desenho fora do meio: espelha sem sair do lugar
    ev("""(async()=>{const c=document.createElement('canvas');c.width=c.height=200;c.getContext('2d').fillRect(20,20,60,160);const im=new Image;im.src=c.toDataURL();await im.decode();LIB.get(sel.i).img=im})()""");pm.wait_for_timeout(200)
    g="(q=>[q.cx+q.x0,q.cx+q.x1])(CONTORNO.geo(sel))";a=ev(g);ev("CONTORNO.espelha(sel)");c=ev(g);chk("o desenho fica no lugar",all(abs(x-y)<.5 for x,y in zip(a,c)),[a,c])
    # colar imagem
    mouse(pm,600,400);ev(IMG,[300,200,'image.png']);pm.wait_for_timeout(500);chk("mestre escolhe token ou mapa",pm.locator('#mx-colar').count()==1);pm.screenshot(path="/tmp/open-rpg-shots/t100b.png")
    pm.locator('#mx-colar [data-c=chr]').click();pm.wait_for_timeout(1500)
    r=q("select jsonb_agg(to_jsonb(t)) from public.tokens t where nome='Imagem colada'");chk("imagem vira token no mouse",r and abs(float(r[0]['x'])-575)<2 and r[0]['imagem_id'],r)
    chk("imagem fica na biblioteca",q("select to_jsonb(count(*)) from public.arquivos where nome='Imagem colada' and tipo='chr'")==1)
    ev(IMG,[900,600,'Praça.png']);pm.wait_for_timeout(400);pm.locator('#mx-colar [data-c=map]').click();pm.wait_for_timeout(2000)
    chk("imagem vira mapa",q("select to_jsonb(count(*)) from public.mapas_cena m join public.arquivos a on a.id=m.arquivo_id where a.nome='Praça' and a.tipo='mapa'")==1)
    ev(IMG,[50,50,'x.png']);pm.wait_for_timeout(400);pm.keyboard.press('Escape');pm.wait_for_timeout(300);chk("Esc cancela",pm.locator('#mx-colar').count()==0 and not ev("[...LIB.values()].some(r=>r.n=='x')"))
    # jogador
    pgx.admin("update public.mesas set jogadores_adicionam=true");pj=abre(b,'J',d);pj.wait_for_timeout(700);pj.evaluate(V);n0=N("true")
    pj.evaluate("sel=S.tok.find(t=>t.n=='Goblin');draw()");tecla(pj,'c',200);mouse(pj,300,300);tecla(pj,'v');chk("jogador não copia token dos outros",N("true")==n0)
    pj.evaluate(IMG,[80,80,'Espada.png']);pj.wait_for_timeout(1500);chk("jogador cola imagem direto como token",N("nome='Espada'")==1 and pj.locator('#mx-colar').count()==0)
    pj.evaluate("sel=S.tok.find(t=>t.n=='Espada');draw()");tecla(pj,'x');mouse(pj,500,500);tecla(pj,'v');chk("jogador recorta e cola o que é dele",N(f"nome='Espada' and criado_por='{U['J']}' and x>400")==1)
    pj.evaluate("MESA.jogadores_adicionam=false");pj.evaluate(IMG,[80,80,'Nao.png']);pj.wait_for_timeout(900);tecla(pj,'x');chk("mestre proibiu: não cola nem recorta",N("nome='Nao'")==0 and N("nome='Espada'")==1)
    for pg in (pm,pj): chk("sem erros",not [x for x in pg.errs if 'ERR_' not in x and 'Failed to load' not in x],pg.errs[:4])
    b.close()
report()
