"""Junta tudo no pacote da mesa: base menor de cada mapa + pedaços nítidos + dados. uso: pacote.py saida.zip [niveis]"""
import io,json,os,sys,zipfile,numpy as np
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
D=json.load(open('dados.json'));PL=json.load(open('fim/plano.json'));out=sys.argv[1];so=sys.argv[2].split(',') if len(sys.argv)>2 else ['patio','f0','f1','f2','sub']
INF=dict(patio=(0,'Pátio','Pátio, muralha e telhados'),f0=(1,'Fábrica 1','Oficinas'),f1=(2,'Catedral','Salão e cômodos'),f2=(3,'Fábrica 3','Alojamentos'),sub=(4,'Subsolo','Arsenal, guerra e moradia'))
def webp(im,q):b=io.BytesIO();im.save(b,'WEBP',quality=q,method=5);return b.getvalue()
blobs={};A=[]
for n in so:
    x0,z0,x1,z1,pm,g=D['N'][n];W,H=round((x1-x0)*pm),round((z1-z0)*pm);k=8 if n=='patio' else 4;B=Image.new('RGB',(-(-W//k),-(-H//k)));T=[]
    for i,(a,b,c,d,_) in enumerate(PL[n]):
        f=f'fim/{n}_{i}.png';t=Image.open(f).convert('RGBA');p=Image.new('RGBA',t.size,(0,0,0,255));p.alpha_composite(t);t=p.convert('RGB').filter(ImageFilter.UnsharpMask(2.0,45,1)).filter(ImageFilter.UnsharpMask(.8,80,1))
        X,Y=round((a-x0)*pm),round((b-z0)*pm);X2,Y2=round((c-x0)*pm),round((d-z0)*pm);t=t if t.size==(X2-X,Y2-Y) else t.resize((X2-X,Y2-Y),Image.LANCZOS);xa,ya,xb,yb=(round(v/k) for v in (X,Y,X2,Y2));assert t.width*t.height<=16e6,(n,i);B.paste(t.resize((xb-xa,yb-ya),Image.LANCZOS),(xa,ya));nm=f'{n}-{i+1}.webp';blobs[nm]=webp(t,84);T.append(dict(arq=nm,x=X,y=Y,w=t.width,h=t.height))
    blobs[f'{n}-0.webp']=webp(B,88);p,pn,t=INF[n];o=D['O'][n];A.append(dict(id=n,p=p,n=-1 if n=='sub' else 0,nome=t,rot=pn,grade=g,paredes=o['paredes'],luzes=o['luzes'],lig=[l for l in o['lig'] if l['para'] in so],imagens=[dict(arq=f'{n}-0.webp',x=0,y=0,s=k)]+T));print(n,W,H,B.size,len(T),round(sum(len(blobs[q['arq']]) for q in A[-1]['imagens'])/1e6,1),'MB',flush=True)
J=dict(formato='openrpg-andares',v=1,id='anarquicos-sfl2',nome='Base dos Anárquicos',grade=72,grade_m=1.5,W=max(round((v[2]-v[0])*v[4]) for v in D['N'].values()),H=max(round((v[3]-v[1])*v[4]) for v in D['N'].values()),predios=['Pátio','Fábrica 1','Catedral','Fábrica 3','Subsolo'],lugar=dict(x0=1737,z0=-575,w=224,h=507),andares=A)
with zipfile.ZipFile(out,'w',zipfile.ZIP_STORED) as z:
    for q,b in blobs.items():z.writestr(q,b)
    z.writestr('andares.json',json.dumps(J,ensure_ascii=False,separators=(',',':')))
print(out,os.path.getsize(out)/1e6,'MB')
