# t65 (07/12/2026): mapa da cidade SFL 2 — bases das facções, territórios e segredos.
# Abre o cidade.html com um backend simulado (sem Supabase), monta o mapa 3D e confere:
# locais e zonas novos, migração sem perder dados do mestre, versão pública sem segredos,
# interruptor de territórios e subsolo escondido do jogador.
import json,os,sys,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(os.path.join(HERE,"..","..",".."))
ok=[];bad=[]
def chk(n,c,x=""):(ok if c else bad).append(n+(" -> "+str(x)[:300] if (not c and x!="") else ""))
STUB=r"""(function(){const ROLE=window.__ROLE;const store=window.__STORE=JSON.parse(localStorage.getItem('__store')||'{}');
function q(t){const st={op:'select'};const res=()=>{if(st.op==='upsert'){store[t]=st.val;localStorage.setItem('__store',JSON.stringify(store));return {data:null,error:null}}
 if(t==='campanhas')return {data:{sistema:window.__SIS||'sfl'},error:null};
 if(t==='campanha_membros')return {data:[{user_id:'u1',papel:ROLE}],error:null};
 if(t==='cidade_mapa')return {data:store.cidade_mapa?{dados:store.cidade_mapa.dados}:null,error:null};
 if(t==='cidade_jogador')return {data:store.cidade_jogador?{dados:store.cidade_jogador.dados,nevoa:store.cidade_jogador.nevoa}:null,error:null};
 if(t==='cidade_grupo')return {data:null,error:null};return {data:[],error:null}};
 const p=new Proxy({},{get(_,k){if(k==='then'){const r=res();return ok=>Promise.resolve(r).then(ok)}if(k==='maybeSingle'||k==='single')return ()=>Promise.resolve(res());if(k==='upsert')return v=>{st.op='upsert';st.val=v;return p};return ()=>p}});return p}
const ch={on(){return ch},subscribe(){return ch},send(){},track(){}};
window.Mesa={db:{from:q,channel:()=>ch,rpc:async()=>({data:null,error:null}),removeChannel(){}},exigirLogin:async()=>({id:'u1'}),sair(){}}})();"""
DBG=";window.__t65={get DATA(){return DATA}};"
def abre(b,role,store,src=None,js=None):
    ctx=b.new_context(viewport={"width":1200,"height":800},bypass_csp=True)
    if store:ctx.add_init_script("localStorage.setItem('__store',"+json.dumps(json.dumps(store))+")")
    ctx.add_init_script("window.__ROLE="+json.dumps(role))
    def rt(route):
        u=route.request.url
        if 'comum.js' in u:route.fulfill(body=STUB,content_type='application/javascript')
        elif u.split('?')[0].endswith('/cidade.html'):
            h=open(src or ROOT+'/cidade.html',encoding='utf-8').read();i=h.rfind('</script>');route.fulfill(body=h[:i]+DBG+h[i:],content_type='text/html; charset=utf-8')
        elif u.startswith('file://'):route.continue_()
        else:route.abort()
    ctx.route('**/*',rt);pg=ctx.new_page();pg.errs=[]
    pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    pg.goto('file://'+ROOT+'/cidade.html?camp=c1')
    pg.wait_for_function("()=>!document.getElementById('loading')",timeout=300000)
    pg.wait_for_timeout(2500)
    r=pg.evaluate(js) if js else None
    pg.wait_for_timeout(5000)
    st=pg.evaluate("()=>window.__STORE");ctx.close();return pg.errs,r,st
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    # campanha nova (mestre)
    errs,m,store=abre(b,'mestre',None,js="()=>{const D=__t65.DATA;return {ids:D.locais.map(l=>l.id),z:D.zonas.map(z=>[z.id,z.tipo,z.fac,!!z.mestre]),v9:D.sfl2V9,fac:document.getElementById('buscaFac').innerHTML}}")
    chk('mestre abre sem erro',not errs,errs)
    for pid in ['base_p1','base_p2','base_p3','ren_forte','ren_posto','ana_complexo','ana_subsolo','tri_bloqueio','vek_castelo','porto_evac']:chk('local novo '+pid,pid in m['ids'])
    zs={z[0]:z for z in m['z']}
    chk('Centro Histórico vira território tribal',zs['zona-ser'][2]=='tri')
    chk('entrada do porto é ponto de controle tribal',zs['zona-corredores'][1]=='controle' and zs['zona-corredores'][2]=='tri')
    chk('Torre da AMC é área infestada',zs['zona-amc'][1]=='infestada')
    chk('zona do castelo escondida',zs['z9-vek'][3] is True)
    pub=store['cidade_jogador']['dados'];s=json.dumps(pub,ensure_ascii=False)
    chk('versão pública sem o castelo nem o subsolo',not any(l['id'] in ('vek_castelo','ana_subsolo','ana_assembleia') for l in pub['locais']))
    chk('versão pública sem segredos',not any('segredo' in l for l in pub['locais']+pub['zonas']))
    chk('versão pública sem a facção secreta',not any(z.get('fac')=='vek' for z in pub['zonas']))
    chk('nome da facção secreta não está no código','Vektor' not in open(ROOT+'/cidade.html',encoding='utf-8').read())
    # mestre esconde os territórios
    errs,tj,st2=abre(b,'mestre',store,js="()=>{const c=document.getElementById('terrJog');const a=c.checked;c.click();return [a,c.checked,__t65.DATA.territoriosJog]}")
    pub2=st2['cidade_jogador']['dados']
    chk('territórios saem da versão pública',not any(z['tipo'] in ('faccao','disputada','neutra','controle') for z in pub2['zonas']),[tj,[z['tipo'] for z in pub2['zonas']]])
    chk('perigo continua na versão pública',any(z['tipo'] in ('perigo','infestada') for z in pub2['zonas']))
    # jogador
    errs,j,_=abre(b,'jogador',store,js="()=>({t:document.body.innerText,f:document.getElementById('buscaFac').innerHTML,sub:getComputedStyle(document.getElementById('rowSub')).display})")
    chk('jogador abre sem erro',not errs,errs)
    chk('jogador não vê a facção secreta','Desconhecida' not in j['f'] and 'Kõrve' not in j['t'])
    chk('subsolo escondido do jogador',j['sub']=='none',j['sub'])
    # migração de um mapa salvo antes da atualização (preserva o que o mestre mudou)
    old=json.loads(json.dumps(store));d=old['cidade_mapa']['dados']
    for k in ['sfl2V9','territoriosJog']:d.pop(k,None)
    d['locais']=[l for l in d['locais'] if not any(l['id'].startswith(x) for x in ('base_','ren_','ana_','tri_','porto_e','porto_l','vek_','com_'))]
    d['zonas']=[z for z in d['zonas'] if not z['id'].startswith('z9-')]
    d['locais'].append({'id':'pin-t65','nome':'Marcador do mestre','tipo':'marco','px':400,'py':400,'mestre':False,'desc':'','segredo':'s'});d['dia']=5
    errs,x,_=abre(b,'mestre',old,js="()=>{const D=__t65.DATA;return {ids:D.locais.map(l=>l.id),nz:D.zonas.filter(z=>z.id.startsWith('z9-')).length,dia:D.dia,v9:D.sfl2V9}}")
    chk('migração mantém marcador e dia','pin-t65' in x['ids'] and x['dia']==5)
    chk('migração acrescenta locais e zonas','ren_forte' in x['ids'] and x['nz']>=8 and x['v9'] is True,x)
    b.close()
print("PASSOU:",len(ok));[print("  ok  ",x) for x in ok]
print("FALHOU:",len(bad));[print("  XX  ",x) for x in bad]
sys.exit(1 if bad else 0)
