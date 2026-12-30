#!/usr/bin/env python3
"""Junta os módulos da Base em cidade-base.js. Rode depois de editar qualquer .js desta pasta e suba o ?v= no cidade.html."""
import os
A=os.path.dirname(os.path.abspath(__file__));R=os.path.join(A,'../../..')
VER='1' # suba quando mudar algum arquivo de base3d/
s="/* GERADO por tools/cidade/base3d/montar.py: não edite aqui. Base dos Sobreviventes em detalhe no mapa da cidade. */\nwindow.CidadeBase={iniciar(C){'use strict';const THREE=C.THREE,PASTA='base3d/',VER='?v=%s';\n"%VER
for f in('lotes','muro','luzes','telhados','patio','interior','predios','entrada'):s+=open(os.path.join(A,f+'.js'),encoding='utf-8').read().rstrip()+'\n'
open(os.path.join(R,'cidade-base.js'),'w',encoding='utf-8').write(s+'}};\n')
