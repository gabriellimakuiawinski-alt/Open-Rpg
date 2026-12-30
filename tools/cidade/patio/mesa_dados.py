"""Paredes, portões, luzes e ligações do pátio (pixels da mesa: 64 por metro, 96 por quadrado). Saída: patio.json"""
import json,math,numpy as np
from scipy import ndimage as ni
J=json.load(open('mod/geo.json'));A=np.load('chao/alt.npy');COR=np.load('chao/corte.npy');PM=8
X=lambda x:round((x+153)*64);Y=lambda z:round((z+78)*64);W=[];
def seg(a,b,c,d,t=0):W.append(dict(x1=X(a),y1=Y(b),x2=X(c),y2=Y(d),d=t,o=0))
# muro com os quatro portões
def lado(p0,p1,g):
    (a,b),(c,d)=p0,p1
    if g is None:return seg(a,b,c,d)
    L=math.hypot(c-a,d-b);u=((c-a)/L,(d-b)/L);m,w=g;q=lambda t:(a+u[0]*t,b+u[1]*t);t0,t1=m-w/2,m+w/2;seg(a,b,*q(t0));seg(*q(t0),*q(t1),1);seg(*q(t1),c,d)
lado((-146,72),(146,72),(146,12));lado((146,-72),(146,72),(40,10));lado((-146,-72),(-146,72),(90,8));lado((-146,-72),(146,-72),(256,10))
# prédios: paredes de fora e as quatro portas do térreo
PORT=(-22.5,-1.5,1.5,22.5)
for u in(-98,0,98):
    x0,x1,z0,z1=u-33,u+33,-37.5,-22.5;seg(x0,z0,x1,z0);seg(x0,z0,x0,z1);seg(x1,z0,x1,z1);c=x0
    for o in PORT:seg(c,z1,u+o-.8,z1);seg(u+o-.8,z1,u+o+.8,z1,1);c=u+o+.8
    seg(c,z1,x1,z1)
# contêineres, casas e caminhões altos: retângulo um pouco para dentro (o telhado continua visível)
m=COR.astype(bool).copy();g=lambda x,z:(int((z+86)*PM),int((x+160)*PM))
xx=(np.arange(m.shape[1])+.5)/PM-160;zz=(np.arange(m.shape[0])+.5)/PM-86;XX,ZZ=np.meshgrid(xx,zz)
m[(abs(XX)>141.5)|(abs(ZZ)>67)]=0
for u in(-98,0,98):m[(abs(XX-u)<34)&(abs(ZZ+30)<12)]=0
m=ni.binary_opening(m,np.ones((9,9)));lab,k=ni.label(m);n=0
def ret(P):
    H=P[::max(1,len(P)//4000)];b=None
    for a in np.radians(np.arange(0,90,1.5)):
        c,s=math.cos(a),math.sin(a);u=H[:,0]*c+H[:,1]*s;v=-H[:,0]*s+H[:,1]*c;ar=np.ptp(u)*np.ptp(v)
        if b is None or ar<b[0]:b=(ar,a,u.min(),u.max(),v.min(),v.max())
    return b
BL=[]
for i in range(1,k+1):
    y,x=np.where(lab==i);P=np.stack([xx[x],zz[y]],1);ar=len(P)/64
    if ar<2.5:continue
    b=ret(P);du,dv=b[3]-b[2],b[5]-b[4];alto=float(np.median(A[lab==i]))
    c0=P.mean(0)
    if any(math.hypot(c0[0]-a,c0[1]-b)<4 for a,b in((138,10),(49.9,65),(-90,65),(-20,65))):continue  # caixa de um poste de luz
    if alto<2.25 or ar<9 or(4<du<5.2 and 4<dv<5.2):continue
    if ar/b[0]<.6:print('forma estranha',P.mean(0),ar,b[0]);continue
    _,a,u0,u1,v0,v1=b;f=min(.55,(u1-u0)*.18);h=min(.55,(v1-v0)*.18);u0+=f;u1-=f;v0+=h;v1-=h;c,s=math.cos(a),math.sin(a);Q=[(u*c-v*s,u*s+v*c) for u,v in((u0,v0),(u1,v0),(u1,v1),(u0,v1))]
    for p,q in zip(Q,Q[1:]+Q[:1]):seg(*p,*q)
    BL.append((P.mean(0),b));n+=1
print('blocos',n,'paredes',len(W))
# luzes para o modo escuro
def dentro(x,z):return any(abs(x-u)<33 and abs(z+30)<7.5 for u in(-98,0,98))
L=[];T=dict(fogo=(7,'#ff9a3c',.5,3),f=(8,'#dbe6ff',.32,8),uv=(6,'#8b5cff',.38,18),r=(3,'#ff4a3c',.4,5),q=(8,'#ffb765',.3,12))
def poe(x,z,t):
    R,c,al,_=T[t];L.append(dict(x=X(x),y=Y(z),R=R,c=c,a=al,_t=t,_p=(x,z)))
for t in('fogo','f','uv','r','q'):
    d=T[t][3]
    C=[(l['p'][0],l['p'][2]) for l in J['luz'] if l['t']==t and l['i']>0 and abs(l['p'][0])<150 and abs(l['p'][2])<76]
    # agrupa vizinhas da mesma cor
    while C:
        p=max(C,key=lambda p:sum(math.hypot(p[0]-q[0],p[1]-q[1])<max(d,2) for q in C));V=[q for q in C if math.hypot(p[0]-q[0],p[1]-q[1])<max(d,2)];C=[q for q in C if q not in V];x,z=np.mean(V,0)
        if any(math.hypot(x-l['_p'][0],z-l['_p'][1])<(3 if t=='fogo' else 12 if t=='uv' else 13) for l in L if dentro(x,z)==dentro(*l['_p'])):continue
        # luz dentro de bloco fechado sai para o lado
        for cc,(_,a,u0,u1,v0,v1) in BL:
            c,s=math.cos(a),math.sin(a);u,v=x*c+z*s,-x*s+z*c
            if u0<u<u1 and v0<v<v1:v=v1+.6;x,z=u*c-v*s,u*s+v*c
        if dentro(x,z) is False and any(abs(x-u)<33.6 and abs(z+30)<8.1 for u in(-98,0,98)):z=-21.6 if z>-30 else -38.4
        x=max(-145.1,min(145.1,x));z=max(-71.1,min(71.1,z));poe(x,z,t)
import collections;print('luzes',len(L),collections.Counter(l['_t'] for l in L));assert len(L)<=120
for l in L:del l['_t'],l['_p']
# ligações: portas do térreo e casa da escada no telhado
S=96;lig=[];TOPO=['p1a8','p2a9','p3a8']
for i,u in enumerate((-98,0,98)):
    for o in PORT:lig.append(dict(t='entra',para=f'p{i+1}a0',x=X(u+o-1.45 if o not in(-1.5,1.5) else u+(o-1.45 if o<0 else 0.05)),y=Y(-22.5),w=round(2.9*64),h=round(3*64),_o=o))
    lig.append(dict(t='desce',para=TOPO[i],x=X(u+13.2-1.5),y=Y(-31.5),w=192,h=144,_o='t'))
json.dump(dict(paredes=W,luzes=L,lig=lig),open('patio.json','w'))
if __name__=='__main__':
    from PIL import Image,ImageDraw
    I=Image.open('pvg.png').convert('RGB');k=I.width/19584;d=ImageDraw.Draw(I)
    for w in W:d.line((w['x1']*k,w['y1']*k,w['x2']*k,w['y2']*k),fill=(80,200,255) if w['d'] else (255,140,0),width=4)
    for l in L:r=8;d.ellipse((l['x']*k-r,l['y']*k-r,l['x']*k+r,l['y']*k+r),fill=l['c'],outline='white')
    for l in lig:d.rectangle((l['x']*k,l['y']*k,(l['x']+l['w'])*k,(l['y']+l['h'])*k),outline=(0,255,0),width=3)
    I.resize((1840,I.height*1840//I.width),1).save('dados.png')
