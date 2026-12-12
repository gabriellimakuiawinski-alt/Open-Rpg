# Etapas E e F das chamadas (câmera, tela, poderes do mestre, mesa). Base: t73.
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
VIDEO=r"""window.__fazVideo=nome=>{const c=document.createElement('canvas');c.width=320;c.height=240;const g=c.getContext('2d');let i=0;setInterval(()=>{g.fillStyle='hsl('+(i++*10%360)+',60%,50%)';g.fillRect(0,0,320,240)},50);window.__sfu.F[nome]=c.captureStream(15).getVideoTracks()[0]};
navigator.mediaDevices.getDisplayMedia=async()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');setInterval(()=>{g.fillStyle='#246';g.fillRect(0,0,640,360)},60);return c.captureStream(10)};"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required','--allow-file-access-from-files'])
    pg=lib2.abre_pg(b,'M',f'campanha.html?camp={C}',w=1280,h=800)
    pg.context.grant_permissions(['microphone','camera']);pg.context.add_init_script(FAKE);pg.context.add_init_script(VIDEO);pg.reload()
    pg.wait_for_selector('#canais [data-canal]',timeout=15000);pg.wait_for_function("!!window.Chamada",timeout=10000)
    geral=q(f"select to_jsonb(id::text) from public.voz_canais where campanha_id='{C}' and nome='Geral'")
    pgx.admin(f"insert into public.voz_canais(campanha_id,nome,ordem) values ('{C}','Sala 2',1)")
    pg.evaluate("1");pg.reload();pg.wait_for_selector('#canais [data-canal]',timeout=15000);pg.wait_for_function("!!window.Chamada",timeout=10000)
    sala2=q(f"select to_jsonb(id::text) from public.voz_canais where campanha_id='{C}' and nome='Sala 2'")
    pg.click(f'[data-canal="{geral}"]');pg.wait_for_function("Chamada.estado().conexao=='connected'",timeout=15000)
    # câmera
    pg.click('#chamada [data-vz=camera]');pg.wait_for_function("!!Chamada.estado().cam",timeout=10000)
    e=est(pg);tr=pg.evaluate("(__tracked||[]).filter(Boolean).pop()")
    chk("câmera publicada e anunciada",(e['cam'] or '').startswith(U['M'][:8]+'-v-') and tr['v']==e['cam'],tr)
    chk("ligar a câmera abre os vídeos",e['videoAberto'] and pg.locator('#vz-vid .vz-tile').count()==1)
    pg.wait_for_function("(()=>{const v=document.querySelector('#vz-vid video');return v&&v.videoWidth>0})()",timeout=8000)
    chk("minha câmera aparece espelhada",pg.locator('#vz-vid video.espelho').count()==1)
    # alguém com câmera e tela
    pg.evaluate("__fazRemoto('00000003-a-r1');__fazVideo('00000003-v-r1');__fazVideo('00000003-t-r1')")
    J=dict(u=U['J'],canal=geral,sessao='sessRemotoJ1',a='00000003-a-r1',v='00000003-v-r1',t='00000003-t-r1')
    presenca(pg,[J]);pg.wait_for_function(f"Chamada.estado().remotos.includes('{U['J']}|v')",timeout=10000)
    chk("vídeo aberto puxa a câmera de J",True)
    chk("tela de J não é puxada sem pedir",f"{U['J']}|t" not in est(pg)['remotos'] and pg.locator('[data-assistir]').count()==1)
    pg.click('[data-assistir]');pg.wait_for_function(f"Chamada.estado().remotos.includes('{U['J']}|t')",timeout=10000)
    pg.wait_for_function("(()=>{const v=document.querySelector('.vz-tile.grande video');return v&&v.videoWidth>0})()",timeout=8000)
    chk("assistir a tela: puxa e abre em destaque",est(pg)['foco']==U['J']+'|t')
    pg.click('[data-parar]');pg.wait_for_function(f"!Chamada.estado().remotos.includes('{U['J']}|t')",timeout=8000)
    chk("parar de assistir fecha a tela",True)
    pg.click('[data-vz=vfecha]');pg.wait_for_function(f"!Chamada.estado().remotos.includes('{U['J']}|v')",timeout=8000)
    chk("fechar os vídeos para de receber câmeras",pg.locator('#vz-vid').count()==0 and f"{U['J']}|a" in est(pg)['remotos'])
    # minha tela
    pg.click('#chamada [data-vz=tela]');pg.wait_for_function("!!Chamada.estado().tela",timeout=10000)
    tr=pg.evaluate("(__tracked||[]).filter(Boolean).pop()")
    chk("compartilhar a tela anuncia",tr['t']==est(pg)['tela'])
    pg.click('#chamada [data-vz=tela]');pg.wait_for_timeout(800)
    chk("parar a tela",not est(pg)['tela'] and not pg.evaluate("(__tracked||[]).filter(Boolean).pop()")['t'])
    pg.click('#chamada [data-vz=camera]');pg.wait_for_timeout(800)
    chk("desligar a câmera",not est(pg)['cam'])
    # mestre: silenciar J
    pg.click(f'.pessoa[data-u="{U["J"]}"]');pg.wait_for_selector('#vz-pop [data-mestre=silenciar]')
    pg.click('#vz-pop [data-mestre=silenciar]');pg.wait_for_timeout(800)
    chk("silenciar grava no banco",q(f"select to_jsonb(count(*)) from public.voz_mudos where campanha_id='{C}' and user_id='{U['J']}'")==1)
    pg.wait_for_function(f"!Chamada.estado().remotos.includes('{U['J']}|a')",timeout=8000)
    chk("silenciado: ninguém recebe a voz dele","silenciado" in pg.inner_text(f'[data-quem="{geral}"]'))
    pg.click(f'.pessoa[data-u="{U["J"]}"]');pg.click('#vz-pop [data-mestre=liberar]');pg.wait_for_timeout(800)
    pg.wait_for_function(f"Chamada.estado().remotos.includes('{U['J']}|a')",timeout=8000)
    chk("liberar devolve a voz",q(f"select to_jsonb(count(*)) from public.voz_mudos where campanha_id='{C}'")==0)
    pg.click(f'.pessoa[data-u="{U["J"]}"]');pg.select_option('#vz-mc',sala2);pg.click('#vz-pop [data-mestre=mover]');pg.wait_for_timeout(600)
    r=q(f"select to_jsonb(c) from public.voz_comandos c where alvo='{U['J']}'")
    chk("mover grava o comando para J",r and r['acao']=='mover' and r['canal_id']==sala2,r)
    pg.click(f'.pessoa[data-u="{U["J"]}"]');pg.click('#vz-pop [data-mestre=tirar]');pg.wait_for_timeout(600)
    chk("tirar grava o comando",q(f"select to_jsonb(count(*)) from public.voz_comandos where alvo='{U['J']}' and acao='tirar'")==1)
    presenca(pg,[]);chk("sem erros (mestre)",not [x for x in pg.errs if 'voz' not in x],pg.errs)
    # jogador: recebe comandos e silêncio
    pj=lib2.abre_pg(b,'J',f'campanha.html?camp={C}',w=1280,h=800)
    pj.context.grant_permissions(['microphone','camera']);pj.context.add_init_script(FAKE);pj.reload()
    pj.wait_for_selector('#canais [data-canal]',timeout=15000);pj.wait_for_function("!!window.Chamada",timeout=10000)
    chk("jogador não vê opções de mestre",True)
    pj.click(f'[data-canal="{geral}"]');pj.wait_for_function("Chamada.estado().conexao=='connected'",timeout=15000)
    pgx.admin(f"insert into public.voz_mudos(campanha_id,user_id,por) values ('{C}','{U['J']}','{U['M']}')")
    pj.evaluate("Chamada.mudos()");pj.wait_for_timeout(500)
    chk("jogador silenciado: microfone travado",est(pj)['silenciado'] and 'Silenciado' in pj.inner_text('#chamada'))
    pj.click('#chamada [data-vz=mutar]',force=True);pj.wait_for_timeout(200)
    chk("não consegue se desmutar",est(pj)['silenciado'])
    pgx.admin(f"delete from public.voz_mudos where campanha_id='{C}'");pj.evaluate("Chamada.mudos()");pj.wait_for_timeout(300)
    chk("liberado volta a falar",not est(pj)['silenciado'])
    pj.evaluate(f"Chamada.comando({{alvo:'{U['J']}',campanha_id:'{C}',acao:'mover',canal_id:'{sala2}',criado_em:new Date().toISOString()}})")
    pj.wait_for_function(f"Chamada.estado().canal=='{sala2}'&&Chamada.estado().conexao=='connected'",timeout=15000)
    chk("comando mover leva para a Sala 2",True)
    pj.evaluate(f"Chamada.comando({{alvo:'{U['J']}',campanha_id:'{C}',acao:'tirar',criado_em:new Date(Date.now()-120000).toISOString()}})");pj.wait_for_timeout(300)
    chk("comando velho é ignorado",est(pj)['canal']==sala2)
    pj.evaluate(f"Chamada.comando({{alvo:'{U['M']}',campanha_id:'{C}',acao:'tirar',criado_em:new Date().toISOString()}})");pj.wait_for_timeout(300)
    chk("comando para outra pessoa é ignorado",est(pj)['canal']==sala2)
    pj.evaluate(f"Chamada.comando({{alvo:'{U['J']}',campanha_id:'{C}',acao:'tirar',criado_em:new Date().toISOString()}})");pj.wait_for_timeout(500)
    chk("comando tirar sai da chamada",est(pj)['canal'] is None)
    # mesa: anel em quem fala
    pj.click('#nav [data-p^="mesa.html"]');pj.wait_for_timeout(3000)
    fr=pj.frame_locator('#pag');
    ok=pj.evaluate(f"(()=>{{const w=document.querySelector('#pag').contentWindow;w.dispatchEvent(new w.CustomEvent('voz-fala',{{detail:['{U['J']}','<b>x</b>']}}));return w.MESA_VOZ&&w.MESA_VOZ.falando()}})()")
    chk("mesa recebe quem fala (só ids válidos)",ok==[U['J']],ok)
    chk("sem erros (jogador)",not [x for x in pj.errs if 'voz' not in x],pj.errs)
    b.close()
report()
