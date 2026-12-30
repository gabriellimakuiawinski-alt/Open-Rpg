"""Mapa do chão (uma vez): cor, poças e grama, a partir das ruas do modelo. chao/cor.png, chao/masc.png (R poça, G grama, B pedrisco)"""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter as gf,map_coordinates as mc
from patio import J,f4,H
PM=16;X0,Z0,X1,Z1=-160,-86,160,86;W,Hh=(X1-X0)*PM,(Z1-Z0)*PM
def ruido(n,m,ex,s):
    r=np.random.default_rng(s);fx=np.fft.fftfreq(m)*m/m*n;fy=np.fft.fftfreq(n)*n;fx=np.fft.fftfreq(m,1/m);k=np.sqrt((fx/m*n)[None]**2+fy[:,None]**2);k[0,0]=1;f=np.fft.fft2(r.normal(size=(n,m)))/k**(ex/2+.5);f[0,0]=0;a=np.real(np.fft.ifft2(f));return (a-a.mean())/a.std()
BAIXA={}  # (objeto) -> índices tirados do modelo
def pol(M,dy=1):
    a=M.reshape(4,4);c=[(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)];return [((a[3,0]+u*a[0,0]+v*a[2,0]-X0)*PM,(a[3,2]+u*a[0,2]+v*a[2,2]-Z0)*PM) for u,v in c]
cor=np.zeros((Hh,W,3),'f');mask=np.zeros((Hh,W),'f');poca=Image.new('L',(W,Hh),0);dp=ImageDraw.Draw(poca)
Ic=Image.new('RGB',(W,Hh),(0,0,0));Im=Image.new('L',(W,Hh),0);dc=ImageDraw.Draw(Ic);dm=ImageDraw.Draw(Im);n=[0,0]
for oi,o in enumerate(J['objs']):
    if o['m'] not in(0,48) or o['g']!=11:continue
    M=f4(o['mt']).reshape(-1,16);C=f4(o['col']).reshape(-1,3);E=np.linalg.norm(M.reshape(-1,4,4)[:,:3,:3],axis=2);top=M[:,13]+E[:,1]-H(M[:,12],M[:,14]);fora=[]
    for i in range(len(M)):
        if o['m']==48 and E[i,1]<.22 and top[i]<.3 and top[i]>-.3:
            c=tuple(int(255*v**(1/2.2)) for v in C[i]);dc.polygon(pol(M[i]),fill=c);dm.polygon(pol(M[i]),fill=255);fora.append(i);n[0]+=1
        elif o['m']==0 and E[i,1]<.03 and top[i]<.15 and C[i].max()<.08 and C[i][2]>=C[i][0]*1.05 and min(E[i,0],E[i,2])>.5:
            m=M[i].reshape(4,4);cx,cy=(m[3,0]-X0)*PM,(m[3,2]-Z0)*PM;r=(E[i,0]+E[i,2])/4*PM;dp.ellipse((cx-r*1.2,cy-r*.9,cx+r*1.2,cy+r*.9),fill=255);fora.append(i);n[1]+=1
    BAIXA[oi]=fora
if __name__=='__main__':
    import json,os;os.makedirs('chao',exist_ok=True);json.dump({str(k):v for k,v in BAIXA.items() if v},open('chao/fora.json','w'));print('ruas',n)
    A=np.asarray(Ic,'f')/255;m=np.asarray(Im,'f')/255;mb=gf(m,3);A=np.stack([gf(A[...,k]*m,4)/np.maximum(gf(m,4),1e-3) for k in range(3)],-1)
    r1,r2,r3,r4=[ruido(Hh,W,e,s) for e,s in((2.6,1),(2.,2),(1.2,3),(2.4,4))]
    # bordas irregulares
    yy,xx=np.mgrid[0:Hh,0:W];mb=mc(mb,[yy+r2*7,xx+r1*7],order=1,mode='nearest');A=np.stack([mc(A[...,k],[yy+r2*7,xx+r1*7],order=1,mode='nearest') for k in range(3)],-1)
    # terreno: terra batida perto do centro, capim nas sobras
    terra=np.array([.43,.35,.265])*(1+.1*r1[...,None]+.07*r3[...,None]);capim=np.array([.285,.30,.19])*(1+.14*r2[...,None]+.1*r3[...,None]);seco=np.array([.43,.395,.27])*(1+.1*r3[...,None])
    g=1/(1+np.exp(-(r1*1.5+r4*.9+.1)*2.2));g=np.clip(g*(1-gf(mb,10)*1.25),0,1);s=1/(1+np.exp(-(r4-.7)*3))
    base=terra*(1-g[...,None])+(capim*(1-s[...,None])+seco*s[...,None])*g[...,None]
    rua=A*(1+.09*r2[...,None]+.08*r3[...,None]);w=np.clip(mb*1.25,0,1)[...,None];c=base*(1-w)+rua*w
    p=gf(np.asarray(poca,'f')/255,5);p=mc(p,[yy+r2*14,xx+r4*18],order=1,mode='nearest');p2=np.clip((p-.42+.10*r3+.12*r1)*2.6,0,1)*np.clip(gf(p,2)*8,0,1);um=np.clip(gf(p2,9)*1.6,0,1)
    c=c*(1-.45*um[...,None]);manch=np.clip((r4-1.3)*1.5,0,1)*w[...,0];c=c*(1-.35*manch[...,None])
    ped=np.clip((r3-.5)*.8+w[...,0]*.35,0,1)
    Image.fromarray((np.clip(c,0,1)*255).astype('u1')).save('chao/cor.png');Image.fromarray((np.clip(np.stack([p2,g*(1-w[...,0]),ped],-1),0,1)*255).astype('u1')).save('chao/masc.png')
