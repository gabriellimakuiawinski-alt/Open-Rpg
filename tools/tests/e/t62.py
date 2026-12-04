# Fase 4 (04/12/2026, etapa 29): áudio espacial — fontes de som no mapa, volume pela distância do token do jogador.
from lib import *
d=seed()
M=q
a1=ids(7,3)
pgx.admin(f"insert into public.arquivos(id,mesa_id,tipo,nome,path,mime,tamanho,criado_por) values ('{a1}','{d['m']}','aud','Cachoeira','{d['m']}/{a1}.mp3','audio/mpeg',10,'{U['M']}')")
pgx.admin(f"insert into storage.objects(bucket_id,name,owner) values ('mesa-arquivos','{d['m']}/{a1}.mp3','{U['M']}')")
def scr(pg,x,y):
    return pg.evaluate(f"(()=>{{const r=cv.getBoundingClientRect(),v=S.v;return[r.left+v.x+{x}*v.z,r.top+v.y+{y}*v.z]}})()")
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);ev=pm.evaluate;pm.wait_for_timeout(600);ev("S.v={x:0,y:0,z:1};draw()")
    chk("botão Som no mapa para o mestre",pm.locator('#tb [data-t=som3d]').count()==1)
    pm.click('#tb [data-t=som3d]');pm.wait_for_timeout(150)
    x,y=scr(pm,700,300);pm.mouse.click(x,y);pm.wait_for_timeout(900)
    a=M("select ambiente from public.mesas where id='%s'"%d['m'])
    f=(a.get('fontes') or [{}])[0]
    chk("fonte criada no ponto tocado e gravada",f.get('som')==a1 and abs(f.get('x',0)-700)<2 and f.get('cena')==d['cA'],a.get('fontes'))
    chk("painel da fonte com som, alcance e volume",pm.locator('#opt [data-f3=r]').count()==1)
    pm.locator('#opt [data-f3=r]').fill('4');pm.locator('#opt [data-f3=r]').dispatch_event('change');pm.wait_for_timeout(800)
    chk("alcance gravado",M("select ambiente->'fontes'->0->'r' from public.mesas where id='%s'"%d['m'])==4)
    # arrastar a fonte
    x2,y2=scr(pm,760,300);pm.mouse.move(x,y);pm.mouse.down();pm.mouse.move(x2,y2,steps=4);pm.mouse.up();pm.wait_for_timeout(900)
    chk("arrastar move a fonte",abs(M("select ambiente->'fontes'->0->'x' from public.mesas where id='%s'"%d['m'])-760)<3)
    # jogador: ouve pelo token da ficha dele (Heroi, em 700,100 -> centro 725,125)
    pj=abre(b,'J',d);pj.wait_for_timeout(1200)
    o=pj.evaluate("AMBIENTE.ouvinte()")
    chk("jogador ouve pelo token da ficha dele",abs(o['x']-725)<1 and abs(o['y']-125)<1,o)
    chk("jogador baixa o som da fonte (permissão)",pj.evaluate(f"(async()=>{{const r=await sb.from('arquivos').select('id').eq('id','{a1}');return (r.data||[]).length}})()")==1)
    fid=f['id']
    chk("fonte toca no jogador",fid in pj.evaluate("AMBIENTE.fontesTocando()"))
    v_longe=pj.evaluate(f"(()=>{{const f=AMBIENTE.estado().fontes[0];return AMBIENTE.estado().fontes.length&&Math.hypot(f.x-725,f.y-125)/S.gs}})()")
    # alcance 4 quadrados, distância ~3,5: perto mas dentro
    pj.evaluate("(()=>{const t=S.tok.find(t=>t.n=='Heroi');t.x=740;t.y=280})()");pj.wait_for_timeout(1200)
    vp=pj.evaluate(f"AMBIENTE.volFonte('{fid}')")
    pj.evaluate("(()=>{const t=S.tok.find(t=>t.n=='Heroi');t.x=2000;t.y=2000})()");pj.wait_for_timeout(1200)
    vl=pj.evaluate(f"AMBIENTE.volFonte('{fid}')")
    chk("perto da fonte ouve mais alto, longe não ouve",vp>0.3 and vl<0.01,[vp,vl])
    chk("jogador não tem o botão Som no mapa",pj.evaluate("getComputedStyle(document.querySelector('#tb [data-t=som3d]')).display")=='none')
    # outra cena: a fonte para
    pj.evaluate(f"(()=>{{S.cur='{d['cB']}'}})()");pj.wait_for_timeout(1600)
    chk("fonte de outra cena não toca",fid not in pj.evaluate("AMBIENTE.fontesTocando()"))
    # tirar a fonte fecha o acesso
    pm.locator('#opt [data-f3a=tira]').click();pm.wait_for_timeout(900)
    chk("tirar a fonte apaga e fecha o acesso ao áudio",M("select to_jsonb(jsonb_array_length(ambiente->'fontes')) from public.mesas where id='%s'"%d['m'])==0 and pj.evaluate(f"(async()=>{{const r=await sb.from('arquivos').select('id').eq('id','{a1}');return (r.data||[]).length}})()")==0)
    chk("banco recusa mais de 12 fontes",bool(ev(f"(async()=>{{const f=Array.from({{length:13}},()=>({{id:crypto.randomUUID(),som:'{a1}',cena:'{d['cA']}',x:0,y:0,r:5,vol:1}}));const r=await sb.from('mesas').update({{ambiente:{{fontes:f}}}}).eq('id','{d['m']}').select('id');return r.error?r.error.message:''}})()")))
    chk("fontes inválidas descartadas",pj.evaluate("(()=>{AMBIENTE.aplica({fontes:[{id:'x',som:'y',cena:'z'},{id:crypto.randomUUID(),som:crypto.randomUUID(),cena:crypto.randomUUID(),x:'a',r:999}]});const f=AMBIENTE.estado().fontes;return f.length==1&&f[0].r==60&&f[0].x==0})()"))
    for pg in (pm,pj): chk("sem erros ("+pg.user+")",not [x for x in pg.errs if 'ERR_' not in x and 'Failed to load' not in x and 'play()' not in x and 'NotSupportedError' not in x and 'no supported source' not in x],pg.errs[:4])
    b.close()
report()
