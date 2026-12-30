# Pátio (30/12/2026): pacote novo sobre o antigo, porta do térreo <-> pátio, grade diferente, pedaços nítidos só de perto (mesa-nitido.js).
from lib import *
import zipfile,tempfile
d=seed()
png('/tmp/az.png',80,40,(60,90,120));IMG=open('/tmp/az.png','rb').read()
def lig(t,para,x,**k): return dict(t=t,para=para,x=x,y=100,w=100,h=100,px=k.pop('px',x+50),py=k.pop('py',230),**k)
def pacote(patio):
    A=[dict(id='p0a0',p=0,n=0,nome='térreo: entrada',paredes=[dict(x1=0,y1=300,x2=900,y2=300,d=0)],luzes=[],lig=[lig('sobe','p0a1',200)],imagens=[dict(arq='a.png',x=0,y=0)]),
       dict(id='p0a1',p=0,n=1,nome='1º andar: quartos',paredes=[],luzes=[],lig=[lig('desce','p0a0',200)],imagens=[dict(arq='b.png',x=0,y=0)])]
    if patio:
        A[0]['lig'].append(lig('sai','patio',500,px=6000,py=3000));A[1]['lig'].append(lig('sobe','patio',200,r='Telhado',px=2000,py=600))
        A.append(dict(id='patio',p=1,n=0,rot='Pátio',nome='Pátio e telhados',grade=96,paredes=[],luzes=[dict(x=50,y=50,R=4,c='#ffaa00',a=.4)]*3,lig=[dict(t='entra',para='p0a0',x=5900,y=2900,w=200,h=200,px=550,py=230)],
          imagens=[dict(arq='c0.png',x=0,y=0,s=80)]+[dict(arq=f'c{i+1}.png',x=(i%4)*3200,y=i//4*1600,w=3200,h=1600) for i in range(8)]))
    f=tempfile.NamedTemporaryFile(suffix='.zip',delete=False).name;z=zipfile.ZipFile(f,'w')
    for a in A:
        for i in a['imagens']:
            if i.get('s')==80:i['s']=16
            z.writestr(i['arq'],IMG)
    z.writestr('andares.json',json.dumps(dict(formato='openrpg-andares',v=1,id='torre',nome='Torre',grade=50,grade_m=1.5,W=12800,H=3200,predios=['Prédio 1','Pátio'],andares=A)));z.close();return f
C=lambda n:q(f"select to_jsonb(id::text) from public.cenas where andar->>'o'='{n}'")
def tok(nome): return q(f"select jsonb_build_object('c',c.andar->>'o','x',t.x,'y',t.y) from public.tokens t join public.cenas c on c.id=t.cena_id where t.nome='{nome}'")
with sync_playwright() as p:
    b=p.chromium.launch();pm=abre(b,'M',d);ev=pm.evaluate;pm.wait_for_timeout(700)
    pm.set_input_files('#azfi',pacote(False));espera(pm,"scene(S.cur).az&&!document.querySelector('#az').classList.contains('hid')");pm.wait_for_timeout(1200)
    t0=C('p0a0');pgx.admin(f"update public.cenas set paredes='[{{\"x1\":1,\"y1\":2,\"x2\":3,\"y2\":4}}]' where id='{t0}'");ev("resync()");pm.wait_for_timeout(900)
    pm.set_input_files('#azfi',pacote(True));espera(pm,"S.scenes.some(s=>s.az&&s.az.o=='patio')");pm.wait_for_timeout(1500)
    chk("pacote novo só acrescenta o pátio",q("select jsonb_build_array((select count(*) from public.cenas where andar is not null),(select count(*) from public.mapas_cena m join public.cenas c on c.id=m.cena_id where c.andar is not null),(select count(*) from public.pastas where nome='Torre'))")==[3,11,1])
    chk("térreo antigo ganha a porta e guarda as paredes editadas",C('p0a0')==t0 and q(f"select jsonb_build_array(andar->'lig'->1->>'t',andar->'lig'->1->>'r',paredes->0->>'x1') from public.cenas where id='{t0}'")==['sai','Pátio','1'])
    chk("grade do pátio é a dele",q("select jsonb_build_array(grade_px,jsonb_array_length(andar->'nit'),andar->>'rot') from public.cenas where andar->>'o'='patio'")==[96,8,'Pátio'])
    chk("escada para o telhado tem nome próprio",q("select andar->'lig'->1->'r' from public.cenas where andar->>'o'='p0a1'")=='Telhado')
    pm.locator('#az [data-azp]',has_text='Pátio').click();pm.locator('#az [data-azc]',has_text='Pátio').click();pm.wait_for_timeout(1200)
    chk("abre o pátio com a grade certa",ev("[scene(S.cur).az.o,S.gs]")==['patio',96] and 'Térreo' not in pm.inner_text('#rmb'),pm.inner_text('#rmb'))
    ev("(()=>{S.v={x:0,y:0,z:.08};draw()})()");pm.wait_for_timeout(500)
    ev("NITIDO.quente.clear()");ev("draw()");pm.wait_for_timeout(300);chk("de longe só o mapa inteiro",ev("NITIDO.quente.size")==0)
    chk("pedaço ainda não baixado já tem o tamanho certo",ev("(()=>{const r=mrect(S.maps.find(m=>m.x==3200&&m.y==1600));return[r.w,r.h]})()")==[3200,1600])
    ev("(()=>{S.v={x:-3300,y:-100,z:1};draw()})()");pm.wait_for_timeout(500);chk("de perto só o pedaço da tela",ev("[...NITIDO.quente.keys()].map(i=>S.maps.find(m=>m.i==i)).map(m=>[m.x,m.y])")==[[3200,0]],ev("NITIDO.quente.size"))
    pm.screenshot(path='/tmp/open-rpg-shots/t94_patio.png')
    # o jogador sai pela porta do térreo
    pgx.admin(f"update public.tokens set cena_id='{t0}',x=525,y=125 where nome='Heroi'");pgx.admin(f"update public.mesas set cena_ativa='{t0}',andares_modo='cada'")
    pj=abre(b,'J',d);espera(pj,"S.cur&&scene(S.cur).az&&!document.querySelector('#azl').classList.contains('hid')")
    chk("na porta aparece Sair",pj.inner_text('#azl').strip()=='Sair: Pátio',pj.inner_text('#azl'))
    pj.locator('#azl button').click();espera(pj,"scene(S.cur)&&scene(S.cur).az.o=='patio'");pj.wait_for_timeout(900)
    chk("chega na frente da porta, no centro do quadrado de lá",tok('Heroi')=={'c':'patio','x':5952,'y':2952},tok('Heroi'))
    chk("a câmera vai para o personagem",ev is not None and pj.evaluate("(()=>{const t=S.tok.find(t=>t.n=='Heroi');return Math.hypot((t.x+48)*S.v.z+S.v.x-cv.clientWidth/2,(t.y+48)*S.v.z+S.v.y-cv.clientHeight/2)})()")<2)
    chk("o jogador não prepara os pedaços longe da tela",pj.evaluate("(()=>{const L=S.maps.filter(m=>NITIDO.de(m));return L.length==8&&L.some(m=>NITIDO.frio(m.i))&&L.some(m=>!NITIDO.frio(m.i))&&L.filter(m=>NITIDO.frio(m.i)).every(m=>!LIB.get(m.i)._lc)})()"))
    chk("na frente da porta aparece Entrar",'Entrar: Prédio 1, Térreo' in pj.inner_text('#azl'),pj.inner_text('#azl'));pj.screenshot(path='/tmp/open-rpg-shots/t94_jogador.png')
    pj.locator('#azl button').click();espera(pj,"scene(S.cur)&&scene(S.cur).az.o=='p0a0'");chk("e volta para dentro",tok('Heroi')=={'c':'p0a0','x':525,'y':205},tok('Heroi'))
    pm.wait_for_timeout(600);chk("salvar não perde nada",q("select jsonb_build_array((select count(*) from public.tokens),(select count(*) from public.mapas_cena m join public.cenas c on c.id=m.cena_id where c.andar is not null))")==[5,11])
    for n,pg in(('mestre',pm),('J',pj)): chk(f"sem erro de script ({n})",not [e for e in pg.errs if 'ERR_' not in e],pg.errs[:3])
    b.close()
report()
