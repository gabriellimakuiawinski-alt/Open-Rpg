#!/usr/bin/env python3
"""Monta o bloco V12 (modelos 3D do catálogo) e injeta no cidade.html entre as marcas.
Uso: python3 tools/cidade/predios/montar.py   (rodar a partir da raiz do repositório)"""
import os,re,sys
D=os.path.dirname(os.path.abspath(__file__));R=os.path.abspath(os.path.join(D,'..','..','..'))
rd=lambda f:open(os.path.join(D,f),encoding='utf-8').read()
cab=("const V12=((THREE0)=>{\n"
"class O3{constructor(){this.position=new THREE0.Vector3();this.scale=new THREE0.Vector3(1,1,1);this.rotation=new THREE0.Euler();this.quaternion=new THREE0.Quaternion();this.matrix=new THREE0.Matrix4()}"
"updateMatrix(){this.quaternion.setFromEuler(this.rotation);this.matrix.compose(this.position,this.quaternion,this.scale)}}\n"
"const THREE=Object.assign({},THREE0,{FrontSide:0,Object3D:O3,CanvasTexture:class extends THREE0.CanvasTexture{constructor(c){super(c);this.colorSpace=THREE0.SRGBColorSpace}}});\n")
corpo=cab+rd('kit.js')+"\n"+rd('estilos.js')+"\nconst MODELS=[];const defM=(id,grupo,nome,estilo,fl,ref,desc,build)=>MODELS.push({id,grupo,nome,estilo,fl,ref,desc,build});\n"+rd('modelos_com.js')+"\n"+rd('modelos_res.js')+"\n"+rd('v12.js')+"\n})(THREE);\n"+rd('medidas.js')+rd('colocacao.js')
bloco="/*V12-INICIO*/\n"+corpo+"/*V12-FIM*/"
p=os.path.join(R,'cidade.html');s=open(p,encoding='utf-8').read()
if '/*V12-INICIO*/' in s:
    s=re.sub(r'/\*V12-INICIO\*/.*?/\*V12-FIM\*/',lambda m:bloco,s,flags=re.S)
else:
    ancora='/* ---------- Centro Comercial ---------- */'
    assert s.count(ancora)==1
    s=s.replace(ancora,bloco+"\n\n"+ancora)
open(p,'w',encoding='utf-8').write(s);print('ok',len(bloco))
