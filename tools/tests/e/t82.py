# Música do YouTube na mesa (27/12/2026, sem SQL): link, play para todos, sincronia, quem entra no meio, pausa, posição,
# trocar de vídeo no mesmo player, repetir, fim, erro, som bloqueado, permissões e CSP.
# O player é de mentira (yt_falso.html, mesma conversa por postMessage); o YouTube de verdade só ao vivo.
from lib import *
A_,B_='aaaaaaaaaaa','bbbbbbbbbbb'
FALSO=open(S+'/yt_falso.html').read()
d=seed()
def liga(pg,**cfg):
    pg.ctx.route("https://www.youtube-nocookie.com/**",lambda r:r.fulfill(status=200,content_type="text/html",body=FALSO.replace('__CFG__',json.dumps(cfg))))
def pl(pg):
    f=[f for f in pg.frames if 'youtube-nocookie' in f.url]
    return f[-1].evaluate("eu()") if f else None
def rel(pg): # instante do servidor em que o vídeo estaria no zero
    f=[f for f in pg.frames if 'youtube-nocookie' in f.url][-1];r=f.evaluate("[eu().pos,Date.now()/1000]");return r[1]-r[0]
yt=lambda:q("select ambiente->'yt' from public.mesas")
avisa=lambda pg:emit(pg,'mesas','UPDATE',d['m'])
with sync_playwright() as p:
    b=p.chromium.launch()
    pm=abre(b,'M',d);liga(pm,atraso=1500);ev=pm.evaluate;pm.wait_for_timeout(700)
    pj=abre(b,'J',d);liga(pj,atraso=700);pj.wait_for_timeout(600)
    for link,quer in [('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RD1&t=1m5s',['dQw4w9WgXcQ',65]),('youtu.be/dQw4w9WgXcQ?si=abc&t=42',['dQw4w9WgXcQ',42]),('https://music.youtube.com/watch?v=dQw4w9WgXcQ',['dQw4w9WgXcQ',0]),('https://m.youtube.com/shorts/dQw4w9WgXcQ',['dQw4w9WgXcQ',0]),('https://youtube.com/live/dQw4w9WgXcQ?x=1',['dQw4w9WgXcQ',0]),
        ('https://evil.com/watch?v=dQw4w9WgXcQ',None),('https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ',None),('https://youtube.com/watch?v=curto',None),('javascript:alert(1)',None),('',None)]:
        r=ev("l=>{const x=YOUTUBE.leLink(l);return x&&[x.v,x.t]}",link);chk("link "+link,r==quer,r)
    chk("só o mestre tem o campo do link",pm.locator('#mx-ytp').count()==1 and pj.locator('#mx-ytp').count()==0)
    pm.click('#mpb');pm.wait_for_timeout(300)
    pm.fill('#mx-ytl','nada');pm.click('#mx-ytp button');pm.wait_for_timeout(300)
    chk("link errado não abre nada",not ev("YOUTUBE.estado()"))
    pm.fill('#mx-ytl','https://youtu.be/'+A_);pm.click('#mx-ytp button');espera(pm,"YOUTUBE.player().st==1");pm.wait_for_timeout(1500)
    y=yt();chk("gravado no banco com título e duração",y and y['v']==A_ and y['estado']=='tocando' and y['dur']==60 and y['n'].startswith('Titulo'),y)
    chk("título é texto, não HTML",'<b>x</b>' in pm.inner_text('#mx-yt .nm') and pm.locator('#mx-yt .nm b').count()==0)
    chk("começa do zero quando o player do mestre toca (não perde o começo)",pl(pm)['pos']<3.2 and 'seekTo' not in pl(pm)['cmds'],pl(pm))
    avisa(pj);espera(pj,"YOUTUBE.player().st==1");pj.wait_for_timeout(6500)
    dif=abs(rel(pm)-rel(pj));chk("mestre e jogador juntos",dif<0.65,dif)
    chk("som ligado no volume do aparelho",pl(pj)['vol']==60 and not pl(pj)['mudo'],pl(pj))
    chk("player com 200x200 ou mais",pj.evaluate("(()=>{const r=document.getElementById('mx-ytf').getBoundingClientRect();return r.width>=200&&r.height>=200})()"))
    chk("jogador sem os controles do mestre",pj.locator('#mx-yt .yt-ctl').count()==0 and pj.locator('#mx-yt .yt-som').is_visible())
    pm.screenshot(path='/tmp/open-rpg-shots/yt-mestre.png');pj.screenshot(path='/tmp/open-rpg-shots/yt-jogador.png')
    pj.click('#mx-yt .mm');pj.wait_for_timeout(200);chk("silenciar é só do aparelho",pl(pj)['mudo'] and not pl(pm)['mudo']);pj.click('#mx-yt .mm')
    ev("CUTSCENE.abre&&0");pj.evaluate("YOUTUBE.silencia(true)");pj.wait_for_timeout(150);m1=pl(pj)['mudo'];pj.evaluate("YOUTUBE.silencia(false)");pj.wait_for_timeout(150);chk("cutscene cala e devolve o som",m1 and not pl(pj)['mudo'])
    pk=abre(b,'K',d);liga(pk,atraso=300);pk.reload();espera(pk,"YOUTUBE.player().st==1");pk.wait_for_timeout(2500)
    dif=abs(rel(pm)-rel(pk));chk("quem entra no meio pega no ponto certo",dif<0.65,dif)
    # pausa
    pm.click('#mx-yt .yt-pp');pm.wait_for_timeout(700);avisa(pj);pj.wait_for_timeout(2800)
    a,c=pl(pm),pl(pj);chk("pausa para todos no mesmo ponto",a['st']==2 and c['st']==2 and abs(a['pos']-c['pos'])<0.75 and yt()['estado']=='pausado',[a,c])
    pm.click('#mx-yt .yt-pp');espera(pm,"YOUTUBE.player().st==1");pm.wait_for_timeout(1500);avisa(pj);espera(pj,"YOUTUBE.player().st==1");pj.wait_for_timeout(6000)
    dif=abs(rel(pm)-rel(pj));chk("continuar volta junto",dif<0.65,dif)
    # posição
    ev("YOUTUBE.vai(40)");pm.wait_for_timeout(600);avisa(pj);pj.wait_for_timeout(6500)
    dif=abs(rel(pm)-rel(pj));chk("mudar a posição leva todos",dif<0.65 and pl(pj)['pos']>44,[dif,pl(pj)['pos']])
    # ambientação não apaga o YouTube
    ev("document.getElementById('mx-amb').open=true");pm.click('#mx-amb [data-amb-pre="1"]');pm.wait_for_timeout(700)
    x=q("select ambiente from public.mesas");chk("mudar o clima mantém o YouTube",x['clima']=='chuva' and x['yt']['v']==A_,x)
    avisa(pj);pj.wait_for_timeout(300);chk("mudar o clima não recarrega o player",pl(pj)['cmds'].count('loadVideoById')==0 and pl(pj)['st']==1)
    # repetir
    pm.check('#mx-yt .yt-loop');pm.wait_for_timeout(500);avisa(pj);ev("YOUTUBE.vai(57)");pm.wait_for_timeout(500);avisa(pj);pm.wait_for_timeout(11000)
    a,c=pl(pm),pl(pj);chk("repetir recomeça para os dois",a['st']==1 and c['st']==1 and a['pos']<20 and abs(a['pos']-c['pos'])<0.8,[a,c])
    # trocar de vídeo usa o mesmo player (o toque do celular continua valendo)
    n=len([f for f in pj.frames if 'nocookie' in f.url]);pj.evaluate("window.__f=document.getElementById('mx-ytf')")
    pm.fill('#mx-ytl','https://www.youtube.com/watch?v='+B_);pm.click('#mx-ytp button');pm.wait_for_timeout(4500);avisa(pj);pj.wait_for_timeout(7000);espera(pj,"YOUTUBE.player().st==1")
    chk("trocar de vídeo no mesmo player",pl(pj)['id']==B_ and pl(pj)['st']==1 and pj.evaluate("window.__f===document.getElementById('mx-ytf')") and yt()['n'].startswith('Titulo '+B_),[pl(pj),yt()])
    dif=abs(rel(pm)-rel(pj));chk("juntos depois da troca",dif<0.65,dif)
    # banco manda: jogador não grava; aviso falso só relê
    pj.evaluate("(async()=>{await sb.from('mesas').update({ambiente:{yt:{v:'ccccccccccc',estado:'tocando',inicio:0,pos:0}}}).eq('id',MESA.id)})()");pj.wait_for_timeout(400)
    chk("jogador não troca a música no banco",yt()['v']==B_)
    pj.evaluate("NUCLEO.rx({t:'ambiente',d:{yt:{v:'ccccccccccc',estado:'tocando'}}})");pj.wait_for_timeout(500)
    chk("aviso falso no canal não troca a música",pj.evaluate("YOUTUBE.estado().v")==B_)
    pj.evaluate("window.postMessage(JSON.stringify({event:'onError',info:150}),'*')");pj.wait_for_timeout(200)
    chk("mensagem que não vem do player é ignorada",pj.evaluate("YOUTUBE.player().erro")==0)
    chk("valores inválidos descartados",ev("!YOUTUBE.limpa({v:'x\"onload=1',estado:'tocando'})&&!YOUTUBE.limpa({v:'aaaaaaaaaaa',estado:'?'})&&!YOUTUBE.limpa(null)"))
    # fim sem repetir
    pm.uncheck('#mx-yt .yt-loop');ev("YOUTUBE.vai(58)");pm.wait_for_timeout(600);avisa(pj);espera(pm,"!YOUTUBE.estado()",12000);pm.wait_for_timeout(600);avisa(pj);pj.wait_for_timeout(300)
    chk("no fim, fecha sozinho para todos",not yt() and pj.evaluate("!YOUTUBE.estado()&&document.getElementById('mx-yt').classList.contains('hid')"),yt())
    # erro
    pm.fill('#mx-ytl','https://youtu.be/ERROerroERR');pm.click('#mx-ytp button');pm.wait_for_timeout(1200)
    chk("vídeo bloqueado avisa o mestre",'não deixa tocar' in pm.inner_text('#mx-yt .yt-av'),pm.inner_text('#mx-yt'))
    pm.fill('#mx-ytl','https://youtu.be/'+A_);pm.click('#mx-ytp button');espera(pm,"YOUTUBE.player().st==1")
    chk("outro link depois do erro funciona",'hid' in pm.get_attribute('#mx-yt .yt-av','class'))
    # arquivo da biblioteca encerra o YouTube
    ev("AU.dispatchEvent(new Event('play'))");pm.wait_for_timeout(700);chk("tocar um arquivo encerra o YouTube",not yt())
    # som bloqueado pelo navegador
    pm.fill('#mx-ytl','https://youtu.be/'+A_);pm.click('#mx-ytp button');pm.wait_for_timeout(3500)
    pa=abre(b,'A',d);liga(pa,bloqueia=1);pa.reload();espera(pa,"YOUTUBE.player().bloq",15000)
    chk("som bloqueado: pede um toque",'Toque no vídeo' in pa.inner_text('#mx-yt .yt-av'))
    pa.click('#mx-ytf');espera(pa,"YOUTUBE.player().st==1");pa.wait_for_timeout(2500)
    chk("depois do toque toca no ponto certo",abs(rel(pm)-rel(pa))<0.65 and pa.evaluate("document.querySelector('#mx-yt .yt-av').classList.contains('hid')"),abs(rel(pm)-rel(pa)))
    pa.set_viewport_size({"width":390,"height":844});pa.wait_for_timeout(300);pa.screenshot(path='/tmp/open-rpg-shots/yt-celular.png')
    pm.set_viewport_size({"width":390,"height":844});pm.wait_for_timeout(300);pm.screenshot(path='/tmp/open-rpg-shots/yt-celular-mestre.png')
    pm.click('#mpb') if pm.locator('#mp').is_visible() else None
    pm.wait_for_timeout(200);pm.click('#mx-yt .yt-fim');pm.wait_for_timeout(700);chk("encerrar",not yt() and pm.locator('#mx-yt').is_hidden())
    csp=ev("document.querySelector('meta[http-equiv]').content");chk("CSP: só o player do YouTube, nenhum script de fora","frame-src 'self' https://www.youtube-nocookie.com" in csp and 'youtube' not in csp.split('script-src')[1].split(';')[0])
    for pg in (pm,pj,pk,pa): chk("sem erros ("+pg.user+")",not [x for x in pg.errs if 'ERR_' not in x and 'Failed to load' not in x and "'localStorage'" not in x],pg.errs[:4]) # localStorage: script do teste dentro do quadro bloqueado antes da rota
    b.close()
report()
