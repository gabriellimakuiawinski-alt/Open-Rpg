"""Etapa 4: SAN no token, barras com as cores da ficha, gancho dos dados compartilhados.

Gerado em partes pelo tools/build/build.py (ordem fixa, ver ORDEM lá). Não mude a ordem sem rodar os testes."""

def aplicar(b):
    # ---- etapa 4: SAN no token, barras coloridas como na ficha, dados compartilhados ----
    b.rep("bar(t.x,by,bw,t.hp/t.pv,'#e44');bar(t.x,by+7,bw,t.mn/t.mm,'#4af')}", "bar(t.x,by,bw,t.hp/t.pv,'#e44');bar(t.x,by+7,bw,t.mn/t.mm,'#b980ff');if(t.sm>0)bar(t.x,by+14,bw,t.sn/t.sm,'#44aaff')}")
    b.rep("N=(a,b,l)=>`${l} <input type=number data-f=${a} value=${t[a]}> / <input type=number data-f=${b} value=${t[b]}>`", "N=(a,b,l)=>`${l} <input type=number data-f=${a} value=${t[a]??0}> / <input type=number data-f=${b} value=${t[b]??0}>`")
    b.rep("${N('mn','mm','Mana')}<br>", "${N('mn','mm','PE')}<br>${N('sn','sm','SAN')}<br>")
    b.rep("const logm=s=>$('log').innerHTML=s+'<br>'+$('log').innerHTML,", "const logm=(s,r)=>{$('log').innerHTML=s+'<br>'+$('log').innerHTML;if(!r&&window.DadoHook)try{DadoHook(s)}catch(e){}},")
