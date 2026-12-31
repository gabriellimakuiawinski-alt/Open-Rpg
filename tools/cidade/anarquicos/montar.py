#!/usr/bin/env python3
"""Junta os módulos da base dos Anárquicos em cidade-anarquicos.js e cidade-anarquicos-sub.js (subsolo, só carregado por quem pode ver).
Rode depois de editar qualquer .js desta pasta, suba o VER aqui e o ?v= no cidade.html."""
import os,re
A=os.path.dirname(os.path.abspath(__file__));R=os.path.join(A,'../../..')
VER='1'
def le(f):
    s=open(os.path.join(A,f+'.js'),encoding='utf-8').read().rstrip()
    return re.sub(r'(?s)/\*.*?\*/','',re.sub(r'window\.(montar\w+|Lotes)=',r'const \1=',s)).replace('window.__troca','false')+'\n'
s="/* GERADO por tools/cidade/anarquicos/montar.py: não edite aqui. Base dos Anárquicos em detalhe no mapa da cidade. */\nwindow.CidadeAnarquicos={iniciar(C){'use strict';const THREE=C.THREE,VER='%s';\n"%VER
for f in('lotes','luzes','kit','arte','muros','fabricas','miolo','quintal','entrada'):s+=le(f)
open(os.path.join(R,'cidade-anarquicos.js'),'w',encoding='utf-8').write(s+'}};\n')
p=le('porao');open(os.path.join(R,'cidade-anarquicos-sub.js'),'w',encoding='utf-8').write("/* GERADO por tools/cidade/anarquicos/montar.py: não edite aqui. */\nwindow.CidadeAnaSub=THREE=>{'use strict';\n"+p+"return montarPorao};\n")
