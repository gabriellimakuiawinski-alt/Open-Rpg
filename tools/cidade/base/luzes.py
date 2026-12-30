"""Fontes de luz de cada andar, lidas da imagem: tubos UV, luminárias/velas (pontos estourados) e a luz geral de cada cômodo."""
import numpy as np,uuid
from scipy import ndimage as ni
from PIL import Image
from paredes import A,arq,Q,OX,OY
Image.MAX_IMAGE_PIXELS=None
F=8;q=Q/F
def hexa(c):
    c=np.array(c,float);c=c/max(c.max(),1);c=c**1.25;return '#%02x%02x%02x'%tuple(int(round(255*max(.18,v))) for v in c)
def faz(a,det=False):
    I=np.asarray(Image.open(arq(a)).convert('RGB')).astype(np.float32);H,W=I.shape[:2]
    s=I[:H//F*F,:W//F*F].reshape(H//F,F,W//F,F,3).mean(axis=(1,3))
    lum=s@np.array([.3,.55,.15]);L=[]
    def poe(x,y,R,c,al,k): L.append(dict(id=str(uuid.uuid5(uuid.NAMESPACE_URL,f"{a['id']}{k}{x:.0f}{y:.0f}")),x=round(x),y=round(y),R=round(R*2)/2,c=c,a=round(al,2),t='l',la=60,d=0,_k=k))
    # tubo UV: risco branco-azulado, comprido e fino
    P=I[...,0],I[...,1],I[...,2];mn=I.min(axis=2)
    lab,k=ni.label(ni.binary_dilation((P[2]>232)&(P[2]>P[0]+4)&(P[2]>P[1]+6)&(mn>180),iterations=5))
    for i,o in enumerate(ni.find_objects(lab)):
        m=lab[o]==i+1;ys,xs=np.where(m);comp=np.hypot(np.ptp(ys),np.ptp(xs));larg=m.sum()/max(comp,1)
        if comp<Q*.42 or larg>34: continue
        x,y=xs.mean()+o[1].start,ys.mean()+o[0].start
        viz=[l for l in L if np.hypot(l['x']-x,l['y']-y)<Q*1.6]
        if viz: continue
        y0,x0=max(0,int(y-Q*.55)),max(0,int(x-Q*.55));c=I[y0:int(y+Q*.55):4,x0:int(x+Q*.55):4].reshape(-1,3);c=c[(c.min(axis=1)<185)&(c.max(axis=1)>45)];roxo=((c[:,2]>c[:,1]*1.18)&(c[:,2]>c[:,0]*.98)).mean() if len(c) else 0;fora=not OY<y<OY+10*Q
        # encostado na parede de fora: puxa para dentro, senão a parede tapa a luz
        for v,k in((OX+44*Q,-1),(OX,1)):
            if abs(x-v)<40 and OY<y<OY+10*Q: x=v+k*42
        if roxo>.12: poe(x,y,2.5 if fora else 4.5,'#8b5cff',.42,'uv')
        else: poe(x,y,3.5,'#cfe0ff',.22,'fria')
    # cômodos
    med=[]
    for sl in a['salas']:
        nm=sl[0];x,y,w,h=sl[3:7]
        if x<0 or x+w>44: continue
        X0,Y0,X1,Y1=[int(v) for v in(OX/F+x*q+3,OY/F+y*q+3,OX/F+(x+w)*q-3,OY/F+(y+h)*q-3)]
        z=lum[Y0:Y1,X0:X1];c=s[Y0:Y1,X0:X1].reshape(-1,3);me=float(np.median(z));med.append((nm,round(me)))
        if me<26: continue
        cor=hexa(c.mean(axis=0));al=.12+.14*min(1,me/120)
        # luz geral: uma a cada ~7 quadrados, puxada para onde o chão está mais claro
        nx=max(1,round(w/7.3));g2=ni.gaussian_filter(z,q*.8)
        for i in range(nx):
            u0,u1=z.shape[1]*i//nx,z.shape[1]*(i+1)//nx;t=g2[:,u0:u1];mx,my=t.shape[1],t.shape[0]
            yy,xx=np.mgrid[0:my,0:mx];wgt=t**4*np.exp(-(((xx-mx/2)/(mx*.28))**2+((yy-my/2)/(my*.28))**2)/2)
            cx=(wgt*xx).sum()/wgt.sum();cy=(wgt*yy).sum()/wgt.sum()
            lw=w/nx;poe((X0+u0+cx)*F,(Y0+cy)*F,min(8,max(3,np.hypot(lw,h)/2+1.2)),cor,al,'geral')
    # luminária, vela ou lampião: miolo branco redondo de 5 a 14 px com anel laranja em volta
    lab,k=ni.label(mn>218);C=[];ang=np.linspace(0,2*np.pi,24,endpoint=False)
    for i,o in enumerate(ni.find_objects(lab)):
        hh,ww=o[0].stop-o[0].start,o[1].stop-o[1].start
        if not(4<=min(hh,ww) and max(hh,ww)<=18) or max(hh,ww)>1.6*min(hh,ww): continue
        if (lab[o]==i+1).mean()<.6: continue
        cy,cx=(o[0].start+o[0].stop-1)/2,(o[1].start+o[1].stop-1)/2;rr=max(hh,ww)/2+2.5
        py=np.clip((cy+rr*np.sin(ang)).astype(int),0,H-1);px=np.clip((cx+rr*np.cos(ang)).astype(int),0,W-1)
        an=I[py,px];q1=np.percentile(an[:,0]-an[:,2],25)
        if q1<45 or an[:,0].mean()<165: continue
        C.append((q1,cx,cy))
    C.sort(reverse=True)
    for v,x,y in C:
        if len([l for l in L if l['_k']=='vela'])>=max(0,48-len([l for l in L if l['_k']!='vela'])): break
        if not any(l['_k']=='vela' and np.hypot(l['x']-x,l['y']-y)<Q*1.3 for l in L): poe(x,y,2.5,'#ff9a3c',.4,'vela')
    return (L,med) if det else [{k:v for k,v in l.items() if k!='_k'} for l in L]
if __name__=='__main__':
    from collections import Counter
    from PIL import ImageDraw
    from concurrent.futures import ProcessPoolExecutor
    from functools import partial
    with ProcessPoolExecutor() as ex: R=list(ex.map(partial(faz,det=True),A))
    S=[]
    for a,(L,med) in zip(A,R):
        print(a['id'],len(L),dict(Counter(l['_k'] for l in L)),[m for m in med if m[1]<45])
        if a['id'] in('p1a4','p1a7','p2a6','p3a0','p2a9'):
            i=Image.open(arq(a)).convert('RGB');d=ImageDraw.Draw(i)
            for l in L:
                r={'uv':34,'geral':55,'vela':24,'fria':30}[l['_k']];d.ellipse((l['x']-r,l['y']-r,l['x']+r,l['y']+r),outline={'uv':(190,120,255),'geral':(0,255,255),'vela':(0,255,60),'fria':(255,255,255)}[l['_k']],width=12)
            S.append(i.resize((1976,532)))
    c=Image.new('RGB',(1976,532*5));[c.paste(i,(0,532*n)) for n,i in enumerate(S)];c.save('luz.png')
