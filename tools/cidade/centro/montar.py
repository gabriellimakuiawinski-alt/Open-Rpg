#!/usr/bin/env python3
"""Monta o bloco V14 (Centro Velho) e injeta no cidade.html entre as marcas.
Uso, na raiz do repositório: python3 tools/cidade/centro/montar.py"""
import os,re
D=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(os.path.join(D,'..','..','..'))
rd=lambda f:open(os.path.join(D,f),encoding='utf-8').read()
bloco="/*V14-INICIO*/\nconst V14=(()=>{\n"+"\n".join(rd(f) for f in ('plano.js','casas.js','unicos.js','vida.js','locais.js'))+"\nreturn {MODO,dentro,rel,gera,malhas,frame,pisos,chao,detalha,fachada,migra,LUG,PXDE,STAT,PLANO,FG,FNX,FNZ,fk,TETOS,elip};\n})();\n/*V14-FIM*/"
p=os.path.join(R,'cidade.html');s=open(p,encoding='utf-8').read()
assert s.count('/*V14-INICIO*/')==1
s=re.sub(r'/\*V14-INICIO\*/.*?/\*V14-FIM\*/',lambda m:bloco,s,flags=re.S)
open(p,'w',encoding='utf-8').write(s);print('ok',len(bloco))
