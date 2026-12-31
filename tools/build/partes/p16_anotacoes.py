"""31/12/2026 (etapa 48): anotações do mestre. O resto fica em mesa-anotacoes.js.

Aqui só o que não tem gancho: os dois cliques com a ferramenta Mover, o botão nos menus do token e do mapa e o tempo real."""

def aplicar(b):
    b.rep("else if(tool=='sel'){if(sel&&canEditTok(sel)){const q=rotH(sel);",
          "else if(tool=='sel'){if(dbl&&window.ANOT&&ANOT.duplo(p,e)){draw();return}if(sel&&canEditTok(sel)){const q=rotH(sel);")
    b.rep("else body=(GER?R('hid','','Invisível na mesa')", "else body=(window.ANOT?ANOT.botao(0):'')+(GER?R('hid','','Invisível na mesa')")
    b.rep("<button data-k=mdel>Remover da cena</button>`;place();return}",
          "${window.ANOT?ANOT.botao(1):''}<button data-k=mdel>Remover da cena</button>`;place();return}")
    b.rep("if(MESA.campanha_id)window.CHM.on('postgres_changes',",
          "if(DONO)window.CHM.on('postgres_changes',T('mesa_anotacoes'),p=>{try{window.ANOT&&ANOT.rx(p)}catch(e){console.error(e)}});if(MESA.campanha_id)window.CHM.on('postgres_changes',")
