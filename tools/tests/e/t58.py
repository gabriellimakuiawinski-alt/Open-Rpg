# Fase 3, ambientação (04/12/2026, etapa 26): clima com partículas e qualidade, hora do dia,
# sons de ambiente em laço (jogador recebe pelo banco), presets prontos e do mestre, transição suave,
# aviso pelo canal só faz reler o banco (não confia no que chega), ganchos novos do NUCLEO.
from lib import *
d=seed()
M=q
# dois áudios para ambiente
a1,a2=ids(7,1),ids(7,2)
for a,n in ((a1,'Chuva fina'),(a2,'Vento')):
    pgx.admin(f"insert into public.arquivos(id,mesa_id,tipo,nome,path,mime,tamanho,criado_por) values ('{a}','{d['m']}','aud','{n}','{d['m']}/{a}.mp3','audio/mpeg',10,'{U['M']}')")
    pgx.admin(f"insert into storage.objects(bucket_id,name,owner) values ('mesa-arquivos','{d['m']}/{a}.mp3','{U['M']}')")
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);ev=pm.evaluate
    pm.wait_for_timeout(600)
    chk("módulo carregado e ganchos novos do NUCLEO",ev("!!window.AMBIENTE&&typeof NUCLEO.recebe=='function'&&typeof NUCLEO.aoMudarMesa=='function'"))
    pm.click('#mpb');pm.wait_for_timeout(300)
    chk("bloco Ambientação no painel de música do mestre",pm.locator('#mx-amb').count()==1)
    ev("document.getElementById('mx-amb').open=true");pm.wait_for_timeout(100)
    pm.click('#mx-amb [data-amb-pre="1"]');pm.wait_for_timeout(900)
    a=M("select ambiente from public.mesas where id='%s'"%d['m'])
    chk("preset 'Chuva à noite' gravado no banco",a.get('clima')=='chuva' and a.get('hora')=='noite',a)
    chk("filtro de noite sobre a mesa",'rgba(40, 60, 130' in ev("getComputedStyle(document.getElementById('mx-hora')).backgroundColor"))
    ev("(()=>{const s=document.querySelector('#mx-amb [data-amb=qual]');s.value='2';s.dispatchEvent(new Event('change',{bubbles:true}))})()");pm.wait_for_timeout(300)
    n2=ev("AMBIENTE.particulas()")
    chk("partículas de chuva na qualidade média",n2>50,n2)
    ev("(()=>{const s=document.querySelector('#mx-amb [data-amb=qual]');s.value='3';s.dispatchEvent(new Event('change',{bubbles:true}))})()");pm.wait_for_timeout(200)
    n3=ev("AMBIENTE.particulas()")
    chk("qualidade alta tem mais partículas",n3>n2,[n2,n3])
    ev("(()=>{const s=document.querySelector('#mx-amb [data-amb=qual]');s.value='0';s.dispatchEvent(new Event('change',{bubbles:true}))})()");pm.wait_for_timeout(200)
    chk("qualidade desligada: nenhuma partícula (o filtro de hora continua)",ev("AMBIENTE.particulas()")==0 and 'rgba(40, 60, 130' in ev("getComputedStyle(document.getElementById('mx-hora')).backgroundColor"))
    chk("qualidade é só deste aparelho (não vai ao banco)",'qual' not in M("select ambiente from public.mesas where id='%s'"%d['m']))
    # sons de ambiente
    pm.select_option('#mx-amb [data-amb=som]',a1);pm.wait_for_timeout(700)
    pm.select_option('#mx-amb [data-amb=som]',a2);pm.wait_for_timeout(900)
    a=M("select ambiente from public.mesas where id='%s'"%d['m'])
    chk("dois sons de ambiente gravados",[s['id'] for s in a.get('sons',[])]==[a1,a2],a)
    chk("mestre toca os dois juntos",sorted(ev("AMBIENTE.tocando()"))==sorted([a1,a2]))
    ev("(()=>{const i=document.querySelector('#mx-amb [data-amb-vol=\"1\"]');i.value=.2;i.dispatchEvent(new Event('input',{bubbles:true}))})()");pm.wait_for_timeout(700)
    chk("volume de um som gravado",abs(M("select ambiente from public.mesas where id='%s'"%d['m'])['sons'][1]['vol']-.2)<1e-6)
    # preset do mestre
    pm.on("dialog",lambda dl:None)
    ev("window.prompt=()=>'Floresta molhada'")
    pm.click('#mx-amb [data-amb-salvar]');pm.wait_for_timeout(700)
    a=M("select ambiente from public.mesas where id='%s'"%d['m'])
    chk("preset do mestre salvo com sons",len(a.get('presets',[]))==1 and a['presets'][0]['n']=='Floresta molhada' and len(a['presets'][0]['sons'])==2,a.get('presets'))
    # jogador
    pj=abre(b,'J',d);pj.wait_for_timeout(900)
    chk("jogador recebe o ambiente do banco ao entrar",pj.evaluate("AMBIENTE.estado().clima")=='chuva' and pj.evaluate("AMBIENTE.estado().sons.length")==2)
    chk("jogador consegue o link dos sons de ambiente (permissão do banco)",pj.evaluate(f"(async()=>{{const r=await sb.from('arquivos').select('id').in('id',['{a1}','{a2}']);return (r.data||[]).length}})()")==2)
    chk("pílula do jogador mostra o clima",'Chuva' in pj.locator('#mx-ambp').inner_text())
    chk("jogador não tem o painel do mestre",pj.locator('#mx-amb').count()==0)
    # mestre tira um som: jogador perde o acesso a ele
    pm.click('#mx-amb [data-amb-tira="0"]');pm.wait_for_timeout(900)
    chk("som tirado deixa de ser liberado ao jogador",pj.evaluate(f"(async()=>{{const r=await sb.from('arquivos').select('id').in('id',['{a1}','{a2}']);return (r.data||[]).map(x=>x.id)}})()")==[a2])
    # mudança chega pelo tempo real da mesa (linha do banco)
    pm.click('#mx-amb [data-amb-pre="3"]');pm.wait_for_timeout(900)
    emit(pj,'mesas','UPDATE',d['m']);pj.wait_for_timeout(300)
    chk("jogador recebe a troca pelo tempo real da mesa",pj.evaluate("AMBIENTE.estado().clima")=='neve' and pj.evaluate("AMBIENTE.estado().hora")=='madrugada')
    # aviso falso pelo canal: só faz reler o banco
    pj.evaluate("NUCLEO.rx({t:'ambiente',d:{clima:'tempestade',hora:'fogo'}})");pj.wait_for_timeout(500)
    chk("aviso pelo canal não muda nada sozinho (relê o banco)",pj.evaluate("AMBIENTE.estado().clima")=='neve')
    pj.evaluate("AMBIENTE.aplica({clima:'<img src=x onerror=window.__x=1>',hora:'x',sons:[{id:'nada'}],presets:[{n:'<b>oi</b>'}]})");pj.wait_for_timeout(200)
    chk("valores inválidos são descartados",pj.evaluate("(()=>{const e=AMBIENTE.estado();return e.clima===''&&e.hora===''&&e.sons.length===0})()") and not pj.evaluate("window.__x"))
    # jogador não grava no banco
    r=pj.evaluate(f"(async()=>{{const r=await sb.from('mesas').update({{ambiente:{{clima:'chuva'}}}}).eq('id','{d['m']}').select('id');return (r.data||[]).length}})()")
    chk("jogador não consegue gravar o ambiente",r==0,r)
    # limite: 5 sons é recusado pelo banco
    e=q("select to_jsonb(1)")
    err=pm.evaluate(f"(async()=>{{const s=[1,2,3,4,5].map(i=>({{id:'{a1}',vol:.5}}));const r=await sb.from('mesas').update({{ambiente:{{sons:s}}}}).eq('id','{d['m']}').select('id');return r.error?r.error.message:''}})()")
    chk("banco recusa mais de 4 sons",bool(err),err)
    # transição suave da música do jogador
    chk("transição suave ligada por padrão",pj.evaluate("AMBIENTE.estado().fade")==True)
    for pg in (pm,pj): chk("sem erros ("+pg.user+")",not [x for x in pg.errs if 'ERR_' not in x and 'Failed to load' not in x and 'play()' not in x and 'NotSupportedError' not in x and 'no supported source' not in x],pg.errs[:4])
    b.close()
report()
