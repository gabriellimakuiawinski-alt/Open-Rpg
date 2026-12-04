# Núcleo do tabletop (Fase 2, 04/12/2026): ganchos NUCLEO para ferramentas, camadas e luzes.
# Um módulo de teste se registra pelos ganchos e o tabletop chama ele sem nenhum rep() novo.
from lib import *
d=seed()
REG="""(()=>{window.__nc={down:0,move:0,up:0,mapas:0,marcas:0,luz:0,ordem:[]};
const b=document.createElement('button');b.dataset.t='tst';b.textContent='T';document.getElementById('tb').append(b);
NUCLEO.ferramenta('tst',{soMestre:1,opts:()=>'<h5>Teste</h5><p id=tstopt>painel do teste</p>',
 down:(p,dbl)=>{__nc.down++;drag={k:'tst',a:p}},move:p=>{__nc.move++},up:(d,p)=>{__nc.up++;__nc.ult=d.k}});
NUCLEO.camada('mapas',x=>{__nc.mapas++;__nc.ordem.push('mapas');x.fillStyle='#f00'});
NUCLEO.camada('marcas',()=>{__nc.marcas++;__nc.ordem.push('marcas')});
NUCLEO.camada('mapas',()=>{throw new Error('gancho quebrado')});
NUCLEO.fonteLuz(()=>[{cx:100,cy:100,R:200,la:360,ld:0,p:vis(100,100,200,S.walls),c:'#00ff00',a:1},{x:1,R:5}]);NUCLEO.fonteLuz(()=>{throw new Error('luz quebrada')});
return true})()"""
def scr(pg,x,y):
    return pg.evaluate(f"(()=>{{const r=cv.getBoundingClientRect(),v=S.v;return[r.left+v.x+{x}*v.z,r.top+v.y+{y}*v.z]}})()")
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=abre(b,'M',d);ev=pg.evaluate
    chk("NUCLEO existe antes dos módulos (carregado no head)",ev("typeof NUCLEO=='object'&&!!NUCLEO.F.int&&!!NUCLEO.F.lz"))
    chk("interior e luzes registrados como ferramentas do mestre",ev("NUCLEO.soMestre('int')&&NUCLEO.soMestre('lz')&&!NUCLEO.soMestre('sel')"))
    chk("nome inválido é recusado",ev("(()=>{try{NUCLEO.ferramenta('Bad Nome',{down(){}});return false}catch(e){return true}})()"))
    chk("ferramenta do tabletop não pode ser trocada",ev("(()=>{try{NUCLEO.ferramenta('fog',{down(){}});return false}catch(e){return true}})()"))
    chk("ponto de camada desconhecido é recusado",ev("(()=>{try{NUCLEO.camada('xyz',()=>0);return false}catch(e){return true}})()"))
    ev(REG)
    errs0=len(pg.errs)
    ev("S.v={x:0,y:0,z:1};draw()");pg.wait_for_timeout(200)
    chk("camadas 'mapas' e 'marcas' desenhadas, na ordem",ev("__nc.mapas>0&&__nc.marcas>0&&__nc.ordem.indexOf('mapas')<__nc.ordem.indexOf('marcas')"),ev("JSON.stringify(__nc)"))
    chk("gancho com erro não derruba o desenho",ev("(()=>{try{draw();return true}catch(e){return false}})()"))
    chk("estilo de um gancho não vaza para o resto (save/restore)",ev("(()=>{const x=cv.getContext('2d');return x.fillStyle!='#ff0000'})()"))
    ev("setTool('tst')");pg.wait_for_timeout(150)
    chk("painel da ferramenta nova abre",ev("!!document.getElementById('tstopt')"))
    x0,y0=scr(pg,300,300);x1,y1=scr(pg,420,380)
    pg.mouse.move(x0,y0);pg.mouse.down();pg.mouse.move(x1,y1,steps=4);pg.mouse.up();pg.wait_for_timeout(200)
    chk("toque, arrasto e soltar chegam à ferramenta",ev("__nc.down==1&&__nc.move>=3&&__nc.up==1&&__nc.ult=='tst'"),ev("JSON.stringify(__nc)"))
    ev("S.nt=1;WV++;draw()");pg.wait_for_timeout(150)
    lg=ev("lightsData().filter(L=>L.c=='#00ff00').length")
    chk("fonte de luz extra entra na escuridão (quebrada e fora do formato ignoradas)",lg==1,lg)
    chk("interior e luzes continuam funcionando",ev("(()=>{setTool('lz');return /luzes fixas/i.test(document.getElementById('opt').innerText)})()"))
    ev("S.nt=0;WV++;setTool('sel')")
    outros=[e for e in pg.errs[errs0:] if 'gancho quebrado' not in e and 'luz quebrada' not in e and 'ERR_' not in e and 'Failed to load' not in e]
    chk("erros dos ganchos vão só para o console",not outros,outros[:3])
    chk("o mesmo erro aparece uma vez só (não a cada quadro)",len([e for e in pg.errs if 'gancho quebrado' in e])==1,len([e for e in pg.errs if 'gancho quebrado' in e]))
    # jogador: ferramenta só do mestre não abre
    pj=abre(b,'J',d)
    pj.evaluate(REG)
    pj.evaluate("setTool('tst')");pj.wait_for_timeout(100)
    chk("jogador não usa ferramenta marcada só para o mestre",pj.evaluate("tool")!='tst',pj.evaluate("tool"))
    pj.evaluate("setTool('int')")
    chk("jogador continua sem a ferramenta Interior",pj.evaluate("tool")!='int')
    b.close()
report()
