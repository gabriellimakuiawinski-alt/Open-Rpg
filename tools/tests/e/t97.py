# Interior ligado a um andar: recorte, pedaço nítido, paredes/portas/luzes que entram e saem com o telhado
from lib import *
import json
d=seed();cB=ids(7,1);a1,a2=ids(7,2),ids(7,3)
for i,n in((a1,'Andar menor'),(a2,'Andar nítido')):
    pgx.admin(f"insert into public.arquivos(id,mesa_id,tipo,nome,path,mime,tamanho,criado_por) values ('{i}','{d['m']}','mapa','{n}','{d['m']}/{i}.png','image/png',10,'{U['M']}')")
    pgx.admin(f"insert into storage.objects(bucket_id,name,owner) values ('mesa-arquivos','{d['m']}/{i}.png','{U['M']}')")
P=[dict(x1=100,y1=100,x2=900,y2=100,d=0,o=0),dict(x1=500,y1=100,x2=500,y2=300,d=0,o=0),dict(x1=500,y1=300,x2=500,y2=400,d=1,o=0)]
L=[dict(id='lx',x=300,y=300,R=4,c='#ffb84d',a=.9,t='l')]
pgx.admin(f"insert into public.cenas(id,mesa_id,nome,ordem,grade_px,paredes,luzes) values ('{cB}','{d['m']}','Andar',9,100,'{json.dumps(P)}','{json.dumps(L)}')")
I=[dict(id='in1',i=a1,x=200,y=200,w=400,h=300,t=1,p=0,an=cB,m=[100,100,800,600],c=[.1,.1,.9,.9]),dict(id='in2',i=a2,pai='in1',f=[0,0,.5,1],c=[0,0,1,1],L=800,t=1)]
pgx.admin(f"update public.cenas set interiores='{json.dumps(I)}' where id='{d['cA']}'")
bd=lambda c:q(f"select to_jsonb(jsonb_array_length({c})) from public.cenas where id='{d['cA']}'")
with sync_playwright() as p:
    b=p.chromium.launch();pg=abre(b,'M',d);ev=pg.evaluate;pg.wait_for_timeout(600)
    w0,l0=ev("S.walls.length"),ev("S.luzes.length")
    pg.click('[data-t=int]');chk("só o interior aparece na lista, não o pedaço",ev("document.querySelectorAll('#opt [data-int=sel]').length")==1)
    chk("com telhado, nada do andar na cena",ev("S.walls.filter(w=>w.iid).length+S.luzes.filter(w=>w.iid).length")==0)
    pg.click('#opt [data-int=sel]');pg.click('#opt [data-int=roof]');pg.wait_for_timeout(1200)
    W=ev("S.walls.filter(w=>w.iid=='in1')");chk("parede e porta de dentro entram, a da borda não",len(W)==2,W)
    chk("no lugar e no tamanho certos",(W[0]['x1'],W[0]['y1'],W[0]['y2'])==(400,200,300) and W[1]['d']==1,W)
    chk("luz do andar entra no lugar",ev("(()=>{const l=S.luzes.find(l=>l.iid=='in1');return l&&l.x==300&&l.y==300&&l.R==4})()"))
    chk("gravado no banco",bd('paredes')==w0+2 and bd('luzes')==l0+1,[bd('paredes'),bd('luzes')])
    pj=abre(b,'J',d);pj.wait_for_timeout(800)
    chk("jogador recebe o interior aberto com as paredes",pj.evaluate("S.ints[0].t")==0 and pj.evaluate("S.walls.filter(w=>w.iid).length")==2)
    chk("imagens liberadas ao jogador",pj.evaluate(f"!!LIB.get('{a1}')&&!!LIB.get('{a2}')"))
    # o pedaço nítido só entra de perto
    ped=lambda z:ev("z=>{const i=S.ints[1].i,r=LIB.get(i),o=Object.getOwnPropertyDescriptor(r,'img');let n=0;const g=document.createElement('canvas');g.width=g.height=300;const im=document.createElement('canvas');im.width=800;im.height=600;im.complete=true;Object.defineProperty(r,'img',{configurable:true,get(){n++;return im}});S.v.z=z;INT.draw(g.getContext('2d'),S.v,1,-9e9,-9e9,9e9,9e9);Object.defineProperty(r,'img',o);return n}",z)
    ev(f"(()=>{{const r=LIB.get('{a1}'),im=document.createElement('canvas');im.width=im.height=100;im.complete=true;Object.defineProperty(r,'img',{{configurable:true,get:()=>im}})}})()")
    chk("de longe não baixa o pedaço nítido",ped(.2)==0);chk("de perto usa o pedaço nítido",ped(1.5)>0)
    pg.click('#opt [data-int=on]') if ev("!!document.querySelector('#opt [data-int=on]')") else pg.click('#opt [data-int=roof]');pg.wait_for_timeout(1200)
    chk("telhado posto tira tudo",ev("S.walls.length")==w0 and ev("S.luzes.length")==l0 and bd('paredes')==w0,[ev("S.walls.length"),w0])
    pg.click('#opt [data-int=roof]');pg.click('#undo');pg.wait_for_timeout(200)
    chk("desfazer volta telhado, paredes e luzes juntos",ev("S.ints[0].t")==1 and ev("S.walls.length")==w0 and ev("S.luzes.length")==l0,ev("[S.ints[0].t,S.walls.length,S.luzes.length]"))
    ev("INT.sel=S.ints[0];opts()");pg.click('#opt [data-int=del]');pg.wait_for_timeout(300);x=pg.query_selector('text=Remover >> visible=true')
    ev("[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()=='Remover'&&!b.dataset.int&&b.offsetParent).forEach(b=>b.click())");pg.wait_for_timeout(900)
    chk("remover leva o pedaço junto",ev("S.ints.length")==0,ev("S.ints.length"))
    chk("sem erros de script",not [e for e in pg.errs+pj.errs if 'ERR_TUNNEL' not in e and 'Failed to load resource' not in e],pg.errs[:3]);b.close()
report()
