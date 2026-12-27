"""Etapa 5: luz do token pelo inventário da ficha (Ordem Paranormal).

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    # ---- etapa 5: luz do token pelo inventário da ficha (campanha de Ordem Paranormal) ----
    LB = """<div class=q><button data-k=lc class="${t.lo&&isCone(t)?'on':''}">Lanterna</button><button data-k=ll class="${t.lo&&!isCone(t)?'on':''}">Lampião</button></div>"""
    LC = """Luz: raio <input type=number data-f=lz value=${t.lz||0} min=0 step=.5 style="width:58px">q ${isCone(t)?`cone <input type=number data-f=la value=${t.la>0&&t.la<360?t.la:60} min=15 max=180 style="width:58px">°`:''}<br>"""
    b.rep(LB, "${luzBotoes(t)}")
    b.rep(LC, "${luzCampos(t)}${window.MesaSFL ? MesaSFL.painel(t) : ''}${window.MesaTreta ? MesaTreta.painel(t) : ''}")
    b.rep("function isCone(t){",
        "/* Ordem Paranormal: token ligado a ficha usa a melhor luz do inventário (o banco também garante isso) */\n"
        "let SISM;const luzAuto=t=>SISM=='op'&&!!t.pj&&PERS.has(t.pj),luzInvM=t=>window.SIS?SIS.luz({inv:(PERS.get(t.pj)||{}).inv||{items:[]}}):{c:0,l:0,cn:'',ln:''};\n"
        "function luzInv(t,modo){return Math.round((luzInvM(t)[modo]||0)/(S.gm||1.5)*2)/2}\n"
        "function luzBotoes(t){if(!luzAuto(t))return `" + LB + "`;const c=luzInv(t,'c'),l=luzInv(t,'l');\n"
        " return `<div class=q><button data-k=lc class=\"${t.lo&&isCone(t)?'on':''}\" ${c||(t.lo&&isCone(t))?'':'disabled title=\"Sem lanterna no inventário\"'}>Lanterna</button><button data-k=ll class=\"${t.lo&&!isCone(t)?'on':''}\" ${l||(t.lo&&!isCone(t))?'':'disabled title=\"Sem lampião no inventário\"'}>Lampião</button></div>`}\n"
        "function luzCampos(t){if(!luzAuto(t))return `" + LC + "`;const L=luzInvM(t),its=((PERS.get(t.pj)||{}).inv||{}).items||[],ver=GER||(PERS.get(t.pj)||{}).user_id===ME.id;\n"
        " return `<span class=m>Luz pelo inventário:</span> Lanterna ${L.c?esc(L.cn)+' ('+L.c+' m)':'nenhuma'} · Lampião ${L.l?esc(L.ln)+' ('+L.l+' m)':'nenhum'}<br>${t.lo&&isCone(t)?`cone <input type=number data-f=la value=${t.la>0&&t.la<360?t.la:60} min=15 max=180 style=\"width:58px\">°<br>`:''}${ver&&window.MesaFicha?MesaFicha.html(t):''}`}\n"
        "function isCone(t){")
    b.rep("else if(k=='lc'||k=='ll'){const m=k=='lc';if(sel.lo&&isCone(sel)==m)sel.lo=0;else{sel.lo=1;",
        "else if(k=='lc'||k=='ll'){const m=k=='lc';if(sel.lo&&isCone(sel)==m)sel.lo=0;else if(luzAuto(sel)){const z=luzInv(sel,m?'c':'l');if(!z){toast(m?'Sem lanterna no inventário da ficha.':'Sem lampião no inventário da ficha.');return}sel.lo=1;sel.lm=m?'c':'l';sel.lz=z;if(m&&!(sel.la>0&&sel.la<360))sel.la=60}else{sel.lo=1;")
    b.rep("if(!sel.lz)sel.lz=m?10:6}}else if(k=='rl'", "if(!sel.lz)sel.lz=m?10:6}}else if(k=='rl'")

    b.rep("Rolar iniciativa (AGI)", "Rolar iniciativa ('+(SISM==='sfl'?'Reflexo':'AGI')+')")
    b.rep("t.rol=ordem(t.ini).b", "t.rol=SISM==='sfl'?MesaSFL.iniciativa(t):SISM==='treta'?MesaTreta.iniciativa(t):ordem(t.ini).b")
    # SFL (08/12/2026): no menu do token, PE vira Fôlego e SAN some (o resto do SFL fica no painel de mesa-sfl.js)
    b.rep("${N('mn','mm','PE')}<br>${N('sn','sm','SAN')}", "${N('mn','mm',SISM==='sfl'?'Fôlego':'PE')}${SISM==='sfl'||SISM==='treta'?'':'<br>'+N('sn','sm','SAN')}")
