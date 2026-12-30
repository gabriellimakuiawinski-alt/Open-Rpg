#!/usr/bin/env python3
"""Prepara base3d/ a partir da pasta do modelo da Base (artefato "Base dos Sobreviventes 3D").
Uso: python3 tools/cidade/base3d/empacota.py PASTA_DO_MODELO
- in/<andar>.bin: a malha com luz do andar, regravada com diferenças entre vizinhos e bytes separados (metade do tamanho, mesma forma);
- andares.json: cômodos sem nome de personagem (este repositório é público);
- base.json: só o que o mapa da cidade usa."""
import gzip,json,os,re,struct,sys,glob,shutil
import numpy as np
src=sys.argv[1];out=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../../base3d'));os.makedirs(out+'/in',exist_ok=True)
T=[('<i2',4),('i1',4),('<u2',2),('u1',4),('u1',4),('u1',4)]
def dif(a,bits):
    d=np.diff(a,axis=0,prepend=0);d=((d+(1<<(bits-1)))&((1<<bits)-1))-(1<<(bits-1)) # diferença que dá a volta
    z=((d<<1)^(d>>63))&((1<<bits)-1)
    p=z.T.reshape(-1);return b''.join(((p>>(8*k))&255).astype('u1').tobytes() for k in range(bits//8))
tot=0
for f in sorted(glob.glob(src+'/in/*.bin')):
    b=gzip.decompress(open(f,'rb').read());h=struct.unpack('<I',b[:4])[0];cab=json.loads(b[4:4+h]);z=4+h;P=[]
    for c in cab:
        for k,(t,w) in enumerate(T):
            a=np.frombuffer(b,t,c['n']*w,z+c['o'][k]).reshape(-1,w).astype(np.int64)
            if k>3:a=np.clip((a+1)//3*3,0,255) # luz em passos de 3: não se nota e pesa bem menos
            P.append(dif(a,16 if '2' in t else 8))
        P.append(dif(np.frombuffer(b,'<u4' if c['g'] else '<u2',c['i'],z+c['o'][6]).astype(np.int64).reshape(-1,1),32))
        c.pop('o')
    j=json.dumps(cab,separators=(',',':')).encode();n=os.path.basename(f)
    g=gzip.compress(struct.pack('<I',len(j))+j+b''.join(P),9,mtime=0);open(out+'/in/'+n,'wb').write(g);tot+=len(g)
    for s in('_dia.webp','_noite.webp'):shutil.copy(f[:-4]+s,out+'/in/')
print('andares: %.1f MB'%(tot/1e6))
A=json.load(open(src+'/andares.json'));TROCA={'Loja do Martin':'Loja','Consultório da Kristina':'Consultório','Oficina da Katrin':'Oficina de energia','Escritório do Peeter':'Escritório','Sala do Anton':'Escritório','Família Raud':'Família 1'}
for a in A:
    q=g=0;a['titulo']=a['titulo'].replace('NPCs','moradores')
    for s in a['salas']:
        if s[2].startswith('Quarto de ') or a['id']=='p3a6' and s[1] in('Kasper','Anette','Ilja','Ermo'):q+=1;s[1]='Quarto %d%02d'%(a['fl'],q)
        elif s[1].startswith('Gabinete d'):g+=1;s[1]='Gabinete %d'%g
        else:s[1]=TROCA.get(s[1],s[1])
        s[2]=s[1]
json.dump(A,open(out+'/andares.json','w'),ensure_ascii=False,separators=(',',':'))
D=json.load(open(src+'/base.json'));D.pop('mesh');json.dump(D,open(out+'/base.json','w'),separators=(',',':'))
