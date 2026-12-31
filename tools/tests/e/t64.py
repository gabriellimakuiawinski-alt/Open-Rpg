# Névoa no servidor (etapa 30): o mestre corta o mapa em pedaços; o jogador só baixa o que a névoa mostra
from lib import *
import base64
d=seed()
M=q
cA,mapa,m=d['cA'],d['mapa'],d['m']
# cena A coberta de névoa, com um buraco só no canto de cima à esquerda (mapa 1200x800 = 3x2 pedaços de 512)
fog='[{"t":"r","p":[[-10,-10],[1300,900]],"c":false},{"t":"r","p":[[20,20],[200,200]],"c":true}]'
pgx.admin(f"update public.cenas set nevoa='{fog}'::jsonb where id='{cA}'")
def bits(ab):
    if ab is None: return None
    u=base64.b64decode(ab);return [i for i in range(len(u)*8) if u[i>>3]>>(i&7)&1]
def ve(user,name): return (pgx.run(U[user],f"select to_jsonb(exists(select 1 from storage.objects where name='{name}'))").get('data'))
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=abre(b,'M',d);ev=pg.evaluate
    for _ in range(60):
        if M(f"select to_jsonb(ladrilho) from public.arquivos where id='{mapa}'"): break
        pg.wait_for_timeout(250)
    chk("mestre corta o mapa da cena (pedaço de 512)",M(f"select to_jsonb(ladrilho) from public.arquivos where id='{mapa}'")==512)
    chk("tamanho real guardado",M(f"select to_jsonb(array[largura,altura]) from public.arquivos where id='{mapa}'")==[1200,800])
    chk("6 pedaços no Storage",M(f"select to_jsonb(count(*)) from storage.objects where name like '{m}/{mapa}/%'")==6)
    chk("miniatura do mapa apagada (não vaza o mapa em miniatura)",M(f"select to_jsonb(miniatura is null) from public.arquivos where id='{mapa}'") is True)
    pg.wait_for_timeout(800)
    abA=M(f"select to_jsonb(abertos) from public.mapas_cena where id='{d['mc']}'")
    chk("cena com névoa: só o pedaço 0 aberto",bits(abA)==[0],abA)
    chk("cena sem névoa: lista vazia (tudo aberto)",M(f"select to_jsonb(abertos) from public.mapas_cena where id='{d['mcB']}'") is None)
    chk("mestre continua com o mapa inteiro",ev(f"!!LIB.get('{mapa}').url&&!LIB.get('{mapa}')._lc"))
    # banco: o jogador não baixa o inteiro nem o pedaço fechado
    chk("jogador não baixa o mapa inteiro",ve('J',f"{m}/{mapa}.png") is False)
    chk("jogador baixa o pedaço aberto",ve('J',f"{m}/{mapa}/0") is True)
    chk("jogador não baixa pedaço sob a névoa",ve('J',f"{m}/{mapa}/1") is False and ve('J',f"{m}/{mapa}/5") is False)
    # jogador
    pj=abre(b,'J',d);pj.wait_for_timeout(1500);ej=pj.evaluate
    chk("jogador sem link do mapa inteiro",ej(f"!LIB.get('{mapa}').url"))
    chk("jogador monta o mapa numa tela com o tamanho real",ej(f"(()=>{{const i=LIB.get('{mapa}').img;return i instanceof HTMLCanvasElement&&i.lw==1200&&i.lh==800}})()"))
    espera(pj,f"LIB.get('{mapa}')._lok&&LIB.get('{mapa}')._lok.size>=1")
    chk("jogador só recebe o pedaço aberto",ej(f"[...LIB.get('{mapa}')._lok].join()")=='0',ej(f"[...LIB.get('{mapa}')._lok].join()"))
    chk("mapa ocupa o mesmo lugar para o jogador",ej("JSON.stringify(mrect(S.maps[0]))")==ev(f"JSON.stringify(mrect(S.maps.find(m=>m.i=='{mapa}')))"))
    # mestre abre mais névoa: o jogador passa a receber o pedaço novo
    ev("S.fg.push({t:'r',p:[[600,600],[700,700]],c:true});WV++;draw();save()");pg.wait_for_timeout(1500)
    abA=M(f"select to_jsonb(abertos) from public.mapas_cena where id='{d['mc']}'")
    chk("revelar mais grava os pedaços novos",bits(abA)==[0,4],abA)
    emit(pj,'mapas_cena','UPDATE',d['mc']);pj.wait_for_timeout(1200)
    chk("jogador recebe o pedaço revelado ao vivo",ej(f"[...LIB.get('{mapa}')._lok].sort().join()")=='0,4',ej(f"[...LIB.get('{mapa}')._lok].join()"))
    ej(f"(()=>{{LIB.get('{mapa}')._lc.k=.05;S.v={{x:0,y:0,z:.3}};draw()}})()");pj.wait_for_timeout(1200)
    chk("de perto entram pedaços inteiros, e só os abertos",ej("[...LAD.NIT].filter(e=>e[1].b).map(e=>e[0].split('/').pop()).sort().join()") in('0','0,4'),ej("[...LAD.NIT.keys()].join()"))
    pj.screenshot(path="/tmp/open-rpg-shots/t64_jogador.png");pg.screenshot(path="/tmp/open-rpg-shots/t64_mestre.png")
    chk("sem erro no console do jogador",not [e for e in pj.errs if 'net::ERR' not in e],pj.errs)
    chk("sem erro no console do mestre",not [e for e in pg.errs if 'net::ERR' not in e],pg.errs)
    # apagar o arquivo leva os pedaços junto
    ev(f"del('{mapa}')");pg.wait_for_timeout(1500)
    chk("apagar o mapa apaga os pedaços",M(f"select to_jsonb(count(*)) from storage.objects where name like '{m}/{mapa}/%'")==0)
    b.close()
report()
