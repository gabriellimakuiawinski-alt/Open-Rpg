"""30/12/2026 (etapa 47): andares. Cada andar é uma cena com cenas.andar (s.az na mesa); o painel fica em mesa-andares.js.

Aqui só o que precisa estar no miolo: qual cena o jogador abre (cenaMinha), token que troca de cena e a lista de cenas."""

def aplicar(b):
    b.rep("ver:c.versao||0});", "ver:c.versao||0,az:c.andar||null});")
    # jogador no modo "cada um no seu": abre o andar do próprio personagem
    b.rep("async function carregarAtiva(){await carregarTudo();await loadLib();const s=scene(MESA.cena_ativa);sel=selM=null;tmOpen=false;",
          "const meuTok=t=>!!(t.pj&&ME&&(PERS.get(t.pj)||{}).user_id===ME.id);\n"
          "function cenaMinha(pref){const a=scene(MESA.cena_ativa);if(GER||MESA.andares_modo!=='cada')return a;const L=S.scenes.filter(s=>s.az&&s.tok.some(meuTok));return L.find(s=>s.id==pref)||L.find(s=>s.id==S.cur)||L[0]||a}\n"
          "async function carregarAtiva(pref){const azA=(scene(S.cur)||{}).az;await carregarTudo();await loadLib();const s=cenaMinha(pref),fica=!!(azA&&s&&s.az&&s.az.g===azA.g);sel=selM=null;tmOpen=false;")
    b.rep("FK=DK=null;autoFit=true;fit();pedeFit();ui();draw();dock();sync()}\n else{S.scenes=[]",
          "FK=DK=null;if(!fica){autoFit=true;fit();pedeFit()}ui();draw();dock();sync()}\n else{S.scenes=[]")
    b.rep("const alvo=scene(GER?(localStorage['mesa_cena_'+m.id]||MESA.cena_ativa):MESA.cena_ativa)||(GER?S.scenes[0]:null);",
          "const alvo=GER?scene(localStorage['mesa_cena_'+m.id])||scene(MESA.cena_ativa)||S.scenes[0]:cenaMinha();")
    b.rep("const s=scene(keep)||scene(MESA.cena_ativa)||S.scenes[0];sel=selM=null;if(s){applyScene(s);",
          "const s=(GER?scene(keep)||scene(MESA.cena_ativa)||S.scenes[0]:cenaMinha(keep));sel=selM=null;if(s){applyScene(s);")
    b.rep("const n=p.new,antes=MESA.cena_ativa,", "const n=p.new,antes=MESA.cena_ativa,modoA=MESA.andares_modo,")
    b.rep("if(!GER&&n.cena_ativa!==antes)carregarAtiva();", "if(!GER&&(n.cena_ativa!==antes||(n.andares_modo!==undefined&&n.andares_modo!==modoA)))carregarAtiva();")
    # token que mudou de andar: sai da cena antiga. Se é o personagem do jogador, a tela vai junto
    b.rep("function aplicaTok(row){const sc=scene(row.cena_id);if(!sc)return;",
          "function tiraTok(id,menos){S.scenes.forEach(s=>{if(s.id==menos)return;const i=s.tok.findIndex(t=>t.id==id);if(i<0)return;if(sel===s.tok[i]){sel=null;ui()}s.tok.splice(i,1);LAST.t.delete(id);WV++;draw()})}\n"
          "function aplicaTok(row){const sc=scene(row.cena_id);if(!sc){if(!GER&&meuTok({pj:row.personagem_id}))carregarAtiva(row.cena_id);return}tiraTok(row.id,row.cena_id);")
    # lista de cenas: um lugar com andares ocupa um cartão só; os mapas dele só aparecem na pasta dele
    b.rep("return S.scenes.filter(s=>!q||s.n.toLowerCase().includes(q)).map(s=>{const m=s.maps[0],im=m&&LIB.get(m.i);return{id:s.id,n:(s.id==MESA.cena_ativa?'':'')+s.n,url:im&&(im.th||im.url),sc:1}});",
          "return(window.ANDARES?ANDARES.cenas(q):S.scenes).filter(s=>!q||s.n.toLowerCase().includes(q)).map(s=>{const m=s.maps[0],im=m&&LIB.get(m.i);return{id:s.id,n:s.az&&!q?s.az.gn||s.n:s.n,url:im&&(im.th||(s.az?'':im.url)),sc:1}});")
    b.rep("(q?i.n.toLowerCase().includes(q):(!c||i.fid==c))).sort(srt)}",
          "(q?i.n.toLowerCase().includes(q):(!c||i.fid==c))&&!(k=='map'&&!q&&!c&&window.ANDARES&&ANDARES.eAndar(i.id))).sort(srt)}")
    b.rep("ms=[...LIB.values()].filter(i=>i.k=='map').sort(srt);ED={id,sc:1};",
          "ms=[...LIB.values()].filter(i=>i.k=='map'&&!(window.ANDARES&&ANDARES.eAndar(i.id,id))).sort(srt);ED={id,sc:1};")
    # mapa enorme com pedaços nítidos (mesa-nitido.js): de longe só o mapa de baixo; de perto, só os pedaços da tela
    b.rep("const mrect=m=>{const im=", "const mrect=m=>{const nt=window.NITIDO&&NITIDO.de(m);if(nt)return{x:m.x,y:m.y,w:nt[2],h:nt[3]};const im=")
    b.rep("const r=mrect(m),im=(LIB.get(m.i)||{}).img;if(r.x>VX1||r.y>VY1||r.x+r.w<VX0||r.y+r.h<VY0)return;if(im&&",
          "const r=mrect(m);if(r.x>VX1||r.y>VY1||r.x+r.w<VX0||r.y+r.h<VY0)return;const nt=window.NITIDO&&NITIDO.de(m);if(nt&&!NITIDO.mostra(m,v.z*Q))return;const im=(LIB.get(m.i)||{}).img;if(nt&&!NITIDO.pronto(im))return;if(im&&")
    b.rep("S.maps.every(m=>{const im=", "S.maps.every(m=>{if(window.NITIDO&&NITIDO.de(m))return true;const im=")
    b.rep("fica=!!(azA&&s&&s.az&&s.az.g===azA.g);", "fica=!!(azA&&s&&s.az&&s.az.g===azA.g&&s.gs===S.gs);")
