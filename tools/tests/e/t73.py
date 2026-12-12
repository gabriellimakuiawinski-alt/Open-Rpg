# Etapa D das chamadas (11/12/2026): chamada de voz na casca com um SFU falso no navegador (mesma lógica de
# oferta/resposta da Cloudflare): entrar, publicar o microfone, puxar quem está no canal, falar, volume só para mim,
# mutar, ensurdecer, atalho dentro da página, sair, limite do mês e canal cheio.
from lib import *
import lib2
d=seed();C=ids(9,1)
FAKE=r"""
(()=>{const S={},F={};window.__sfu={S,F,ops:[]};
const espera=pc=>pc.iceGatheringState=='complete'?0:new Promise(r=>{const f=()=>{if(pc.iceGatheringState=='complete'){pc.removeEventListener('icegatheringstatechange',f);r()}};pc.addEventListener('icegatheringstatechange',f);setTimeout(r,1500)});
window.__fazRemoto=nome=>{const ac=new AudioContext(),o=ac.createOscillator(),g=ac.createGain();g.gain.value=.5;o.connect(g);const d=ac.createMediaStreamDestination();g.connect(d);o.start();F[nome]=d.stream.getAudioTracks()[0];};
window.__fnInvoke=async(n,o)=>{const b=o.body;window.__sfu.ops.push(b.op);
 if(window.__vozErro&&window.__vozErro[b.op])return{data:null,error:{message:'x',context:{json:async()=>({erro:window.__vozErro[b.op]})}}};
 const s=S[b.sessao];
 if(b.op=='nova'){const id='sess'+Math.random().toString(36).slice(2,10);S[id]={pc:new RTCPeerConnection()};return{data:{sessao:id,ice:[]}}}
 if(b.op=='enviar'){await s.pc.setRemoteDescription({type:'offer',sdp:b.sdp});await s.pc.setLocalDescription(await s.pc.createAnswer());await espera(s.pc);
   b.faixas.forEach(f=>{const t=s.pc.getTransceivers().find(k=>k.mid==f.mid);F[f.nome]=t.receiver.track});
   return{data:{sessionDescription:{type:'answer',sdp:s.pc.localDescription.sdp},tracks:b.faixas.map(f=>({mid:f.mid,trackName:f.nome}))}}}
 if(b.op=='puxar'){const trs=b.faixas.map(f=>s.pc.addTransceiver(F[f.nome],{direction:'sendonly'}));await s.pc.setLocalDescription(await s.pc.createOffer());await espera(s.pc);
   return{data:{requiresImmediateRenegotiation:true,sessionDescription:{type:'offer',sdp:s.pc.localDescription.sdp},tracks:b.faixas.map((f,i)=>({mid:trs[i].mid,trackName:f.nome,sessionId:f.sessao}))}}}
 if(b.op=='renegociar'){await s.pc.setRemoteDescription({type:'answer',sdp:b.sdp});return{data:{}}}
 if(b.op=='fechar'){await s.pc.setRemoteDescription({type:'offer',sdp:b.sdp});await s.pc.setLocalDescription(await s.pc.createAnswer());await espera(s.pc);return{data:{sessionDescription:{type:'answer',sdp:s.pc.localDescription.sdp}}}}
 if(b.op=='ping')return{data:{gb:1,limite:800}};
 if(b.op=='sair')return{data:{ok:true}};
 return{data:null,error:{message:'?'}}};})();
"""
def est(pg): return pg.evaluate("Chamada.estado()")
def presenca(pg,L):
    pg.evaluate("L=>{const st={};L.forEach(p=>st[p.u]=[p]);window.__presence=st;window.__presCb&&window.__presCb.sync&&window.__presCb.sync()}",L)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required','--allow-file-access-from-files'])
    pg=lib2.abre_pg(b,'M',f'campanha.html?camp={C}',w=1280,h=800)
    pg.context.grant_permissions(['microphone','camera']);pg.context.add_init_script(FAKE);pg.reload()
    pg.wait_for_selector('#canais [data-canal]',timeout=15000);pg.wait_for_function("!!window.Chamada",timeout=10000)
    geral=q(f"select to_jsonb(id::text) from public.voz_canais where campanha_id='{C}' and nome='Geral'")
    pg.click(f'[data-canal="{geral}"]')
    pg.wait_for_function("Chamada.estado().conexao=='connected'",timeout=15000)
    e=est(pg)
    chk("entrou no Geral com sessão",e['canal']==geral and e['sessao'].startswith('sess'))
    chk("microfone publicado com nome da conta",(e['faixaMic'] or '').startswith(U['M'][:8]+'-a-'),e)
    chk("pediu nova e enviar",pg.evaluate("__sfu.ops.slice(0,2).join()")=='nova,enviar')
    tr=pg.evaluate("(__tracked||[]).filter(Boolean).pop()")
    chk("anunciou na presença canal, sessão e faixa",tr and tr['canal']==geral and tr['sessao']==e['sessao'] and tr['a']==e['faixaMic'],tr)
    chk("painel da chamada com Mutar, Ensurdecer e Desligar",all(x in pg.inner_text('#chamada') for x in ('Mutar','Ensurdecer','Desligar')))
    chk("eu apareço embaixo do canal",pg.locator(f'[data-quem="{geral}"] .pessoa[data-u="{U["M"]}"]').count()==1)
    # alguém entra
    pg.evaluate("__fazRemoto('00000003-a-remoto1')")
    J=dict(u=U['J'],canal=geral,sessao='sessRemotoJ1',a='00000003-a-remoto1',mudo=False,surdo=False)
    presenca(pg,[J]);pg.wait_for_function(f"Chamada.estado().remotos.includes('{U['J']}|a')",timeout=10000)
    chk("puxou o áudio de quem entrou (puxar + renegociar)",pg.evaluate("__sfu.ops.includes('puxar')&&__sfu.ops.includes('renegociar')"))
    chk("J aparece no canal",pg.locator(f'[data-quem="{geral}"] .pessoa[data-u="{U["J"]}"]').count()==1)
    pg.wait_for_function(f"document.querySelector('.pessoa[data-u=\"{U['J']}\"]').classList.contains('fala')",timeout=8000)
    chk("J falando: borda verde",True)
    # volume só para mim
    pg.click(f'.pessoa[data-u="{U["J"]}"]');pg.wait_for_selector('#vz-pop')
    pg.locator('#vz-vr').fill('50');pg.wait_for_timeout(100)
    chk("volume de J gravado só no aparelho",pg.evaluate(f"JSON.parse(localStorage.getItem('openrpg_voz_pessoas'))['{U['J']}'].v")==50)
    pg.check('#vz-pm');pg.wait_for_timeout(100);pg.click('[data-vz=pfecha]')
    chk("J mutado para mim aparece marcado",'mutado por você' in pg.inner_text(f'[data-quem="{geral}"]'))
    pg.click(f'.pessoa[data-u="{U["J"]}"]');pg.uncheck('#vz-pm');pg.click('[data-vz=pv100]');pg.click('[data-vz=pfecha]')
    # mutar e ensurdecer
    pg.click('#chamada [data-vz=mutar]');pg.wait_for_timeout(100)
    tr=pg.evaluate("(__tracked||[]).filter(Boolean).pop()")
    chk("mutar anuncia mudo",tr['mudo'] and est(pg)['mudo'])
    pg.click('#chamada [data-vz=mutar]');pg.click('#chamada [data-vz=surdo]');pg.wait_for_timeout(100)
    e=est(pg);tr=pg.evaluate("(__tracked||[]).filter(Boolean).pop()")
    chk("ensurdecer também muta",e['surdo'] and e['mudo'] and tr['surdo'])
    pg.click('#chamada [data-vz=surdo]');pg.wait_for_timeout(100)
    chk("voltar a ouvir devolve o microfone",not est(pg)['surdo'] and not est(pg)['mudo'])
    # trocar de página não derruba
    pg.click('#nav [data-p^="quadro.html"]');pg.wait_for_timeout(1500)
    chk("trocar de página: continua na chamada",est(pg)['canal']==geral and est(pg)['conexao']=='connected')
    pg.frame_locator('#pag').locator('body').click(position={'x':5,'y':300})
    pg.keyboard.press('Control+Shift+KeyM');pg.wait_for_timeout(200)
    chk("atalho Ctrl+Shift+M dentro da página muta",est(pg)['mudo'])
    pg.keyboard.press('Control+Shift+KeyM')
    # J sai
    presenca(pg,[]);pg.wait_for_function("Chamada.estado().remotos.length==0&&__sfu.ops.includes('fechar')",timeout=8000);pg.wait_for_timeout(500)
    chk("quem saiu: faixa fechada",pg.evaluate("__sfu.ops.includes('fechar')"))
    chk("conexão continua depois de fechar",est(pg)['conexao']=='connected')
    # desligar
    pg.click('#chamada [data-vz=sair]');pg.wait_for_timeout(300)
    chk("desligar sai do canal",est(pg)['canal'] is None and pg.evaluate("__sfu.ops.includes('sair')"))
    chk("presença limpa ao desligar",pg.evaluate("(__tracked||[]).slice(-1)[0]")is None)
    chk("painel some",pg.inner_text('#chamada').strip()=='')
    # limite do mês
    pg.evaluate("window.__vozErro={nova:'O limite grátis de chamadas deste mês acabou. Volta no dia 1.'}")
    pg.click(f'[data-canal="{geral}"]');pg.wait_for_timeout(800)
    chk("limite do mês: aviso e não entra",'limite grátis' in pg.inner_text('#toast') and est(pg)['canal'] is None)
    pg.evaluate("window.__vozErro=null")
    # canal cheio
    cheio=[dict(u=str(uuid.UUID(f'{100+i:08x}-0000-4000-8000-000000000000')),canal=geral,sessao=f'sessCheio{i:03d}',a=None) for i in range(10)]
    presenca(pg,cheio);pg.click(f'[data-canal="{geral}"]');pg.wait_for_timeout(300)
    chk("canal com 10 pessoas: cheio",'cheio' in pg.inner_text('#toast') and est(pg)['canal'] is None)
    presenca(pg,[])
    chk("sem erros",not [x for x in pg.errs if 'voz' not in x],pg.errs)
    b.close()
report()
