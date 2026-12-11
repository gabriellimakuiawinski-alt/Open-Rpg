# Etapa B das chamadas (11/12/2026): aba Voz e vídeo (VozConfig) com microfone e câmera falsos do Chromium
from lib import *
import lib2
seed()
FALA="new Promise(r=>{let m=false;const t=setInterval(()=>{m=m||document.querySelector('#med').classList.contains('fala')},30);setTimeout(()=>{clearInterval(t);r(m)},2500)})"
def cfg(pg): return pg.evaluate("JSON.parse(localStorage.getItem('openrpg_voz')||'{}')")
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
    pg=lib2.abre_pg(b,'J','conta.html#voz')
    pg.context.grant_permissions(['microphone','camera'])
    pg.wait_for_selector('#voz [data-v-a=testar]',timeout=15000)
    chk("abre direto na aba Voz e vídeo",pg.is_visible('#voz') and not pg.is_visible('#app'))
    chk("padrão: detecção de voz",pg.is_checked('#voz input[value=voz]'))
    pg.click('[data-v-a=testar]');pg.wait_for_selector('[data-v-a=ouvir]:not([disabled])',timeout=8000);pg.wait_for_timeout(800)
    lv=pg.evaluate("new Promise(r=>{let m=0;const t=setInterval(()=>{m=Math.max(m,parseFloat(document.querySelector('#med i').style.width)||0)},40);setTimeout(()=>{clearInterval(t);r(m)},2500)})")
    chk("medidor mostra o som do microfone",lv>0,lv)
    chk("lista o microfone falso pelo nome",pg.locator('#voz select[data-v=entrada] option').count()>=2)
    # sensibilidade manual baixa: a voz passa
    pg.click('#voz [data-v=sensAuto]');pg.wait_for_selector('#voz input[data-v=sensibilidade]')
    pg.locator('#voz input[data-v=sensibilidade]').fill('0')
    chk("com sensibilidade baixa a voz passa (verde)",pg.evaluate(FALA))
    pg.locator('#voz input[data-v=sensibilidade]').fill('100');pg.wait_for_timeout(500)
    chk("com sensibilidade máxima o som falso não passa",not pg.evaluate(FALA))
    chk("sensibilidade gravada no aparelho",cfg(pg).get('sensibilidade')==100,cfg(pg))
    # apertar para falar
    pg.click('#voz input[value=apertar]');pg.wait_for_selector('[data-v-a=tecla]');pg.wait_for_timeout(500)
    chk("apertar para falar: fechado sem tecla",not pg.evaluate(FALA))
    pg.click('[data-v-a=tecla]');pg.keyboard.press('KeyB');pg.wait_for_timeout(200)
    chk("trocar a tecla grava",cfg(pg).get('teclaFalar')=='KeyB' and pg.inner_text('#tk')=='B')
    pg.click('#voz h2');pg.keyboard.down('KeyB')
    chk("segurando a tecla a voz passa",pg.evaluate(FALA))
    pg.keyboard.up('KeyB');pg.wait_for_timeout(500)
    chk("soltou a tecla, fecha",not pg.evaluate("document.querySelector('#med').classList.contains('fala')"))
    # volumes e processamento
    pg.locator('#voz input[data-v=volEntrada]').fill('150');pg.wait_for_timeout(100)
    chk("volume do microfone gravado e mostrado",cfg(pg).get('volEntrada')==150 and pg.inner_text('#ve')=='150%')
    pg.click('#voz input[data-v=ruido]');pg.wait_for_timeout(600)
    chk("desligar redução de ruído grava e reabre o teste",cfg(pg).get('ruido') is False and pg.is_enabled('[data-v-a=ouvir]'))
    pg.click('[data-v-a=ouvir]');pg.wait_for_timeout(300)
    chk("ouvir minha voz liga",'Parar de me ouvir' in pg.inner_text('[data-v-a=ouvir]'))
    # câmera
    pg.click('[data-v-a=camera]');pg.wait_for_timeout(1200)
    chk("câmera mostra a prévia",pg.evaluate("(()=>{const v=document.querySelector('#prev');return v.classList.contains('on')&&v.videoWidth>0})()"))
    pg.select_option('#voz select[data-v=qualidadeVideo]','baixa');pg.wait_for_timeout(1200)
    chk("qualidade baixa reabre a câmera em 320",pg.evaluate("document.querySelector('#prev').videoWidth")==320)
    # atalhos e helpers
    chk("atalho Ctrl+Shift+M reconhecido",pg.evaluate("VozConfig.atalho({ctrlKey:true,shiftKey:true,altKey:false,code:'KeyM'},'mutar')"))
    chk("valor inválido vira padrão",pg.evaluate("VozConfig.set({volEntrada:'abc',modo:'x',teclaFalar:'<b>'}),[VozConfig.get().volEntrada,VozConfig.get().modo,VozConfig.get().teclaFalar].join()")=='100,voz,KeyV')
    # trocar de aba para tudo
    pg.click('[data-aba=perfil]');pg.wait_for_timeout(300)
    chk("sair da aba desliga microfone e câmera",pg.evaluate("!document.querySelector('#prev')||!document.querySelector('#prev').srcObject||document.querySelector('#voz').hidden"))
    pg.click('[data-aba=voz]');pg.wait_for_selector('[data-v-a=padrao]')
    pg.click('[data-v-a=padrao]');pg.wait_for_timeout(200)
    chk("voltar ao padrão",cfg(pg).get('volEntrada')==100 and cfg(pg).get('ruido') is True and cfg(pg).get('modo')=='voz')
    chk("sem erros",not pg.errs,pg.errs)
    b.close()
report()
