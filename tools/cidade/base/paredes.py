"""Paredes e portas de cada andar da Base, lidas da imagem (o topo da parede é preto puro).
Rode numa pasta fora do repositório (os mapas são privados): andares.json (plantas, do artefato 3D da Base) e a pasta Jogadores/ com os PNG.
Depois: python3 montar.py  -> "Base dos Sobreviventes - andares.zip" (pacote para importar na mesa)."""
import json,os,re
import numpy as np
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
Q=152;OX,OY=3*Q,2*Q
A=json.load(open('andares.json'));D='Jogadores/'
def arq(a): return D+f"Predio {a['b']+1} - "+('Terreo' if a['fl']==0 else f"{a['fl']} andar")+'.png'
def runs(m):
    r=[];i=0
    while i<len(m):
        j=i
        while j<len(m) and m[j]==m[i]: j+=1
        r.append([bool(m[i]),i,j]);i=j
    return r
def extrai(a):
    im=np.asarray(Image.open(arq(a)).convert('RGB')).max(axis=2)
    preto=im<=9
    S=set()  # arestas unitárias das salas
    for s in a['salas']:
        x,y,w,h=s[3:7]
        if x<0 or x+w>44 or y+h>10: continue
        for i in range(int(w)): S.add(('h',y,x+i));S.add(('h',y+h,x+i))
        for i in range(int(h)): S.add(('v',x,y+i));S.add(('v',x+w,y+i))
    for i in range(44): S.add(('h',0,i));S.add(('h',10,i))
    for i in range(10): S.add(('v',0,i));S.add(('v',44,i))
    L={}
    for o,c,i in S: L.setdefault((o,c),[]).append(i)
    W=[]
    for (o,c),ii in sorted(L.items()):
        ii.sort();g=[]
        for i in ii:
            if g and g[-1][1]==i: g[-1][1]=i+1
            else: g.append([i,i+1])
        lim=44 if o=='v' else 10;ext=c in(0,lim)
        d=12 if c==0 else -12 if c==lim else 0
        for a0,a1 in g:
            if o=='h': cy=int(OY+c*Q+d);t=preto[cy-5:cy+6,int(OX+a0*Q):int(OX+a1*Q)].mean(axis=0);b=OX+a0*Q
            else: cy=int(OX+c*Q+d);t=preto[int(OY+a0*Q):int(OY+a1*Q),cy-5:cy+6].mean(axis=1);b=OY+a0*Q
            m=t>.7
            R=runs(m)
            # tira ruído
            for r in R:
                if r[2]-r[1]<(14 if r[0] else 24): r[0]=not r[0]
            m2=np.zeros(len(m),bool)
            for r in R:m2[r[1]:r[2]]=r[0]
            for k,p,q in runs(m2): W.append(dict(o=o,c=c,ext=ext,cy=cy,p=int(b+p),q=int(b+q),k=k))
    return im,W
if __name__=='__main__':
    from collections import Counter
    for a in A:
        im,W=extrai(a)
        print(a['id'],'int',sorted(Counter((w['q']-w['p'])//10*10 for w in W if not w['k'] and not w['ext']).items()),'ext',sorted(Counter((w['q']-w['p'])//10*10 for w in W if not w['k'] and w['ext']).items()))
