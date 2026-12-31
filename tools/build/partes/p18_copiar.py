"""31/12/2026: espelhar com um toque (alça embaixo do token e botão no menu). Copiar e colar fica todo em mesa-copiar.js."""

def aplicar(b):
    b.rep("if(q){drag=q;draw();return}}const o=!sel", "if(q&&q.k=='esp'){CONTORNO.espelha(sel);drag=null;tmOpen=false;ui();save();draw();return}if(q){drag=q;draw();return}}const o=!sel")
    b.rep("+R('dn','','Caído')+`${luzBotoes(t)}", "+R('dn','','Caído')+R('esp','','Espelhado')+`${luzBotoes(t)}")
    b.rep("else sel[k]=sel[k]?0:1}\nui();save();draw()};", "else if(k=='esp')CONTORNO.espelha(sel);else sel[k]=sel[k]?0:1}\nui();save();draw()};")
