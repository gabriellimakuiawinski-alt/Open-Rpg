"""Biblioteca (dock de arquivos) mais leve: imagens só quando aparecem na tela e a lista não é refeita à toa.

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes.
Desempenho (12/12/2026): o dock refazia o HTML da lista inteira a cada imagem que terminava de carregar (dockQ), e todas as
miniaturas (e, nos mapas, o ARQUIVO INTEIRO do mapa, que não tem miniatura no banco) eram baixadas e decodificadas na hora."""

def aplicar(b):
    b.rep("function drow(){const c=cf[dk],its=items(dk,c,qs);$('dch').innerHTML=chips(dk,c);$('dr').innerHTML=(dk=='scn'?",
          "/* lista só é refeita quando o HTML muda (cada imagem que carrega chama dockQ); imagem fora da tela só carrega quando chega perto */\n"
          "function drow(){const c=cf[dk],its=items(dk,c,qs),h1=chips(dk,c),h2=(dk=='scn'?")
    b.rep("<span>${esc(i.n)}</span></div>`:`<div class=th draggable=true data-id=${i.id} title=\"${esc(i.n)}\"><img draggable=false src=${i.th||i.url}></div>`).join('')||'<span class=em>Vazio. Use a janela de mapas ou de tokens para importar.</span>'}",
          "<span>${esc(i.n)}</span></div>`:`<div class=th draggable=true data-id=${i.id} title=\"${esc(i.n)}\"><img draggable=false loading=lazy decoding=async src=${i.th||i.url}></div>`).join('')||'<span class=em>Vazio. Use a janela de mapas ou de tokens para importar.</span>';\n"
          "if(drow.a!==h1)$('dch').innerHTML=drow.a=h1;if(drow.b!==h2)$('dr').innerHTML=drow.b=h2}")
    # a miniatura da cena/mapa (sem th) também só carrega quando aparece
    b.rep("${i.url?`<img draggable=false src=${i.th||i.url}>`:''}<span>${esc(i.n)}</span></div>`:`<div class=th draggable=true",
          "${i.url?`<img draggable=false loading=lazy decoding=async src=${i.th||i.url}>`:''}<span>${esc(i.n)}</span></div>`:`<div class=th draggable=true")

    # ---- janela do espectador: só serializa e envia o estado se houver uma janela de espectador aberta ----
    # Antes, cada mudança (cada movimento de token!) copiava o estado inteiro da mesa (tokens, névoa, luzes, polígonos de luz)
    # para o BroadcastChannel e, a cada meio segundo, para o localStorage, mesmo sem ninguém assistindo.
    # A janela de espectador avisa que existe (hello) ao abrir e que saiu (bye) ao fechar; quem abre a mesa pergunta (ping) se já há alguma aberta.
    b.rep("let st=0;const sync=()=>{if(st)return;st=setTimeout(",
          "let st=0,ESP=typeof BroadcastChannel=='undefined'?1:0;const sync=()=>{if(st||!ESP)return;st=setTimeout(")
    b.rep("bc.onmessage=e=>{if(VIEW&&e.data.s)recv(e.data.s);else if(!VIEW&&e.data.hello)sync()};",
          "const VID=Math.random().toString(36).slice(2),ESPS=new Set;\n"
          "bc.onmessage=e=>{const m=e.data||{};if(VIEW){if(m.s)recv(m.s);else if(m.ping)bc.postMessage({hello:1,v:VID})}else if(m.hello){ESPS.add(m.v||'?');ESP=1;sync()}else if(m.bye){ESPS.delete(m.v||'?');if(!ESPS.size&&typeof BroadcastChannel!='undefined')ESP=0}};\n"
          "addEventListener('pagehide',()=>{if(VIEW)try{bc.postMessage({bye:1,v:VID})}catch(e){}});")
