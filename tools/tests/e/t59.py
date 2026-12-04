# Fase 3, direção cinematográfica (04/12/2026, etapa 27): editor de sequências do mestre, prévia local,
# tocar para todos pelo banco, entrar no meio, pular, reduzir movimento, imagem liberada só enquanto toca,
# jogador não lê as sequências, texto como texto, aviso falso pelo canal não toca nada.
from lib import *
d=seed()
M=q
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);ev=pm.evaluate;pm.wait_for_timeout(600)
    chk("botão no menu do mestre",ev("!!document.querySelector('#mm [data-mx-cine]')"))
    ev("CINEMA.abreEditor()");pm.wait_for_timeout(500)
    pm.click('#mx-cined [data-cn=nova]');pm.wait_for_timeout(600)
    chk("sequência criada no banco",M("select to_jsonb(count(*)) from public.mesa_cinematicas where mesa_id='%s'"%d['m'])==1)
    pm.fill('#mx-cined [data-cn-nome]','Chegada à igreja');pm.wait_for_timeout(100)
    for t in ('texto','imagem','camera','tremor','escuro'):
        pm.select_option('#mx-cined [data-cn-add]',t);pm.wait_for_timeout(250)
    pm.fill('#mx-cined [data-cf=titulo]','<img src=x onerror=window.__x=1>Capítulo 1');pm.fill('#mx-cined [data-cf=texto]','A porta range.')
    pm.select_option('#mx-cined [data-cf=img]',d['mapa']);pm.wait_for_timeout(300)
    pm.locator('#mx-cined [data-cf=dur]').nth(0).fill('2');pm.locator('#mx-cined [data-cf=dur]').nth(0).dispatch_event('change');pm.wait_for_timeout(900)
    s=M("select jsonb_build_object('n',nome,'p',passos) from public.mesa_cinematicas limit 1")
    chk("passos e nome gravados",s['n']=='Chegada à igreja' and [x['t'] for x in s['p']]==['texto','imagem','camera','tremor','escuro'],s)
    chk("passo de câmera guarda a visão atual",all(k in s['p'][2] for k in ('x','y','z')))
    # prévia local
    pm.click('#mx-cined [data-cn=previa]');pm.wait_for_timeout(500)
    chk("prévia abre o palco com o título como texto",ev("CINEMA.rodando()") and '<img' in pm.locator('#mx-cine .cn-txt b').inner_text() and pm.locator('#mx-cine .cn-txt img').count()==0 and not ev("window.__x"))
    chk("prévia não grava nada para os jogadores",M("select cinema from public.mesas where id='%s'"%d['m'])=={})
    chk("'Parar para todos' não aparece na prévia",pm.locator('#mx-cine .cn-parar').is_hidden())
    chk("editor some durante a prévia",pm.locator('#mx-cined').is_hidden())
    pm.click('#mx-cine .cn-pular');pm.wait_for_timeout(200)
    chk("Pular fecha o palco",not ev("CINEMA.rodando()") and ev("document.getElementById('mx-cine').classList.contains('hid')"))
    chk("editor volta depois de pular",pm.locator('#mx-cined').is_visible())
    # jogador: não lê as sequências e não tem a imagem antes
    pj=abre(b,'J',d);pj.wait_for_timeout(700)
    chk("jogador não lê as sequências do mestre",pj.evaluate("(async()=>{const r=await sb.from('mesa_cinematicas').select('id');return (r.data||[]).length})()")==0)
    # imagem só liberada por estar no mapa da cena? usa um arquivo que não está em cena nenhuma
    so=ids(7,9)
    pgx.admin(f"insert into public.arquivos(id,mesa_id,tipo,nome,path,mime,tamanho,criado_por) values ('{so}','{d['m']}','chr','Retrato do padre','{d['m']}/{so}.png','image/png',10,'{U['M']}')")
    chk("antes: jogador não acessa a imagem secreta",pj.evaluate(f"(async()=>{{const r=await sb.from('arquivos').select('id').eq('id','{so}');return (r.data||[]).length}})()")==0)
    ev(f"(async()=>{{const s=CINEMA._atual();s.passos[1].img='{so}';s.passos[1].dur=6}})()")
    ev("CINEMA.tocaTodos(CINEMA._atual())");pm.wait_for_timeout(900)
    c=M("select cinema from public.mesas where id='%s'"%d['m'])
    chk("tocar para todos grava a sequência na mesa",c.get('nome')=='Chegada à igreja' and len(c.get('passos',[]))==5)
    chk("durante: jogador acessa a imagem da sequência",pj.evaluate(f"(async()=>{{const r=await sb.from('arquivos').select('id').eq('id','{so}');return (r.data||[]).length}})()")==1)
    emit(pj,'mesas','UPDATE',d['m']);pj.wait_for_timeout(500)
    chk("jogador recebe e toca",pj.evaluate("CINEMA.rodando()"))
    chk("mestre tem 'Parar para todos'",pm.locator('#mx-cine .cn-parar').is_visible())
    # entrar no meio
    pk=abre(b,'K',d);pk.wait_for_timeout(900)
    chk("quem entra no meio também assiste",pk.evaluate("CINEMA.rodando()"))
    # reduzir movimento: sem tremor
    pj.check('#mx-cine .cn-suave');pj.wait_for_timeout(100)
    chk("'Reduzir movimento e brilho' fica salvo neste aparelho",pj.evaluate("localStorage.getItem('mesa_cine_suave')")=='1')
    pm.click('#mx-cine .cn-parar');pm.wait_for_timeout(800)
    chk("parar para todos limpa a mesa",M("select cinema from public.mesas where id='%s'"%d['m'])=={})
    emit(pj,'mesas','UPDATE',d['m']);pj.wait_for_timeout(300)
    chk("jogador para junto",not pj.evaluate("CINEMA.rodando()"))
    chk("depois: imagem secreta volta a ficar fechada",pj.evaluate(f"(async()=>{{const r=await sb.from('arquivos').select('id').eq('id','{so}');return (r.data||[]).length}})()")==0)
    # aviso falso pelo canal não toca nada
    pj.evaluate("NUCLEO.rx({t:'cinema',d:{passos:[{t:'texto',titulo:'falso',dur:5}]}})");pj.wait_for_timeout(500)
    chk("aviso falso pelo canal não toca nada",not pj.evaluate("CINEMA.rodando()"))
    # jogador não grava na mesa
    r=pj.evaluate(f"(async()=>{{const r=await sb.from('mesas').update({{cinema:{{id:'x',passos:[]}}}}).eq('id','{d['m']}').select('id');return (r.data||[]).length}})()")
    chk("jogador não consegue tocar para todos",r==0)
    chk("passos inválidos descartados",ev("CINEMA.limpa([{t:'imagem',img:'nada'},{t:'xx'},{t:'texto',titulo:'ok',dur:99}]).length==1&&CINEMA.limpa([{t:'texto',dur:99}])[0].dur==30"))
    chk("banco recusa mais de 40 passos",bool(ev(f"(async()=>{{const p=Array.from({{length:41}},()=>({{t:'esperar',dur:1}}));const r=await sb.from('mesa_cinematicas').update({{passos:p}}).eq('mesa_id','{d['m']}').select('id');return r.error?r.error.message:''}})()")))
    for pg in (pm,pj,pk): chk("sem erros ("+pg.user+")",not [x for x in pg.errs if 'ERR_' not in x and 'Failed to load' not in x and 'play()' not in x and 'NotSupportedError' not in x and 'no supported source' not in x],pg.errs[:4])
    b.close()
report()
