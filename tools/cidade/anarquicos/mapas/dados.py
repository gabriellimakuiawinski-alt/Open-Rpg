"""Paredes, portas, luzes e passagens de cada mapa (pixels da mesa) -> dados.json"""
import json,math,collections,numpy as np
from scipy import ndimage as ni
import planos as PL
SUP=json.load(open('ex/sup.json'));SUB=json.load(open('ex/sub.json'))
# nível: x0,z0,x1,z1 (metros), pixels por metro, pixels por quadrado
N=dict(patio=(-112,-254,112,254,48,72),f0=(-92,-182,62,-108,64,96),f1=(-80,-57,96,38,64,96),f2=(-89,82,65,158,64,96),sub=(-77,-211,67,132,64,96))
O={}
def conv(n):x0,z0,_,_,pm,_=N[n];return (lambda x:round((x-x0)*pm)),(lambda z:round((z-z0)*pm))
T=dict(fogo=(6,'#ff9a3c',.5,4),f=(7,'#dbe6ff',.3,8),uv=(6,'#8b5cff',.38,14),r=(4,'#ff4a3c',.36,8),q=(7,'#ffb765',.3,9),v=(5,'#59e08a',.32,8),m=(6,'#ff4fa0',.34,10))
def luzes(n,L,tst,teto=118):
    X,Z=conv(n);R=[]
    k=1.
    while True:
        R=[]
        for t in('fogo','uv','v','m','r','q','f'):
            C=[(l['p'][0],l['p'][2],l['i']) for l in L if l['t']==t and l['i']>0 and tst(l)];d=T[t][3]*k
            while C:
                p=max(C,key=lambda p:sum(math.hypot(p[0]-q[0],p[1]-q[1])<d for q in C));V=[q for q in C if math.hypot(p[0]-q[0],p[1]-q[1])<d];C=[q for q in C if q not in V];x,z=np.mean([v[:2] for v in V],0)
                if t in('q','f') and any(math.hypot(x-a,z-b)<5*k for a,b,_ in R):continue
                R.append((x,z,t))
        if len(R)<=teto:break
        k*=1.12
    return [dict(x=X(x),y=Z(z),R=T[t][0],c=T[t][1],a=T[t][2]) for x,z,t in R],R
def paredes(n,S):
    X,Z=conv(n);W=[]
    for a,b,c,d,t in S:
        if math.hypot(a-c,b-d)>.12:W.append(dict(x1=X(a),y1=Z(b),x2=X(c),y2=Z(d),d=1 if t in('porta','portao') else 0,o=0))
    return W
def une(S):
    """junta pedaços seguidos na mesma linha (parede + janela)"""
    S=[(a,b,c,d,'parede' if t=='janela' else t) for a,b,c,d,t in S];o=[]
    for s in S:
        if o and o[-1][4]==s[4]=='parede' and math.hypot(o[-1][2]-s[0],o[-1][3]-s[1])<.06 and abs((o[-1][2]-o[-1][0])*(s[3]-s[1])-(o[-1][3]-o[-1][1])*(s[2]-s[0]))<.02:o[-1]=(o[-1][0],o[-1][1],s[2],s[3],'parede')
        else:o.append(s)
    return o
FN=['Fábrica 1','Catedral','Fábrica 3'];GATE={}
for i in range(3):
    S,_=PL.fabrica(i);fx,fz,fw,fd=PL.FAB[i];M=SUP['miolo'];den=lambda x,z:abs(x-fx)<fw/2+1 and abs(z-fz)<fd/2+1
    E=[(p[0],p[2],p[3],p[5],'parede') for p in M['paredes'] if den(p[0],p[2])]+[(p[0],p[2],p[3],p[5],'porta') for p in M['portas'] if den(p[0],p[2])]
    def cola(x,z):
        if abs(abs(z-fz)-fd/2)<1.3 and abs(x-fx)<fw/2:z=fz+math.copysign(fd/2,z-fz)
        if abs(abs(x-fx)-fw/2)<1.3 and abs(z-fz)<=fd/2:x=fx+math.copysign(fw/2,x-fx)
        return x,z
    E=[(*cola(a,b),*cola(c,d),t) for a,b,c,d,t in E]
    GATE[i]=[((a+c)/2,(b+d)/2,math.hypot(a-c,b-d),(0,1) if abs(b-d)<.1 and (b+d)/2>fz else (0,-1) if abs(b-d)<.1 else (1,0) if (a+c)/2>fx else (-1,0)) for a,b,c,d,t in S if t=='portao']
    n='f%d'%i;lz,_=luzes(n,SUP['luz'],lambda l:abs(l['p'][0]-fx)<fw/2-1 and abs(l['p'][2]-fz)<fd/2-1 and l['p'][1]<9)
    O[n]=dict(paredes=paredes(n,une(S)+E),luzes=lz,lig=[],salas=[s for s in M['salas'] if den(s['x'],s['z'])])
O['sub']=dict(paredes=paredes('sub',PL.subsolo()),luzes=luzes('sub',SUB['luz'],lambda l:True)[0],lig=[],salas=[dict(nome=s['nome'],x=s['x'],z=s['z'],w=s['w'],d=s['d']) for s in SUB['S']])
# ---------- pátio ----------
Fm=[];U,V=106,247
def lado(p0,p1,m,w):
    (a,b),(c,d)=p0,p1
    if a==c:Fm.extend([(a,b,a,m-w/2,'parede'),(a,m-w/2,a,m+w/2,'portao'),(a,m+w/2,a,d,'parede')])
    else:Fm.extend([(a,b,m-w/2,b,'parede'),(m-w/2,b,m+w/2,b,'portao'),(m+w/2,b,c,b,'parede')])
lado((-U,V),(U,V),10,17);lado((-U,-V),(U,-V),40,13);lado((U,-V),(U,V),190,13);lado((-U,-V),(-U,V),60,12)
for i in range(3):
    S,_=PL.fabrica(i);S=[s for s in S if not(i==1 and abs(s[1]-24)<.1 and abs(s[3]-24)<.1 and -5.1<min(s[0],s[2]) and max(s[0],s[2])<21.1)]
    Fm+=une([(a,b,c,d,'parede' if t=='porta' else t) for a,b,c,d,t in S])
    for a,b,w in PL.torres(i):h=w/2-.2;Fm+=[(a-h,b-h,a+h,b-h,'parede'),(a+h,b-h,a+h,b+h,'parede'),(a+h,b+h,a-h,b+h,'parede'),(a-h,b+h,a-h,b-h,'parede')]
PM=8;W_,H_=224*PM,508*PM;cor=np.zeros((H_,W_),bool);B=np.memmap('ex/sup.bin','u1','r');f=lambda r:np.frombuffer(B,'f4',r[1],r[0])
from PIL import Image,ImageDraw
for o in SUP['objs']:
    if o['k'] in('tufo','rama','rolo','couve','cone','lq','lf','tubo','aro') or o['k'].startswith(('te_','al_','at_')):continue
    v=f(SUP['geos'][o['g']]['p']).reshape(-1,3);M=f(o['m']).reshape(-1,4,4);a,b=v.min(0),v.max(0);cx=np.array([[x,y,z,1] for x in(a[0],b[0]) for y in(a[1],b[1]) for z in(a[2],b[2])]);w=np.einsum('kj,ijl->ikl',cx,M)[:,:,:3];lo,hi=w.min(1),w.max(1)
    ok=(lo[:,1]<1.2)&(hi[:,1]>1.8)&(np.abs(w[:,:,0].mean(1))<112)&(np.abs(w[:,:,2].mean(1))<254);ok&=np.minimum(hi[:,0]-lo[:,0],hi[:,2]-lo[:,2])>.5
    for q in w[ok]:
        P=[tuple(p) for p in q[:,[0,2]]];c=np.mean(P,0);P=sorted(P,key=lambda p:math.atan2(p[1]-c[1],p[0]-c[0]));I=Image.new('1',(W_,H_)) if 0 else None
        x0,z0=min(p[0] for p in P),min(p[1] for p in P);x1,z1=max(p[0] for p in P),max(p[1] for p in P);X0,Z0=int((x0+112)*PM),int((z0+254)*PM);ww,hh=int((x1-x0)*PM)+2,int((z1-z0)*PM)+2
        if X0<0 or Z0<0 or X0+ww>W_ or Z0+hh>H_:continue
        I=Image.new('1',(ww,hh));ImageDraw.Draw(I).polygon([((p[0]+112)*PM-X0,(p[1]+254)*PM-Z0) for p in P],fill=1);cor[Z0:Z0+hh,X0:X0+ww]|=np.array(I)
xx=(np.arange(W_)+.5)/PM-112;zz=(np.arange(H_)+.5)/PM-254;XX,ZZ=np.meshgrid(xx,zz);cor[(abs(XX)>102)|(abs(ZZ)>243)]=0
for fx,fz,fw,fd in PL.FAB:cor[(abs(XX-fx)<fw/2+5)&(abs(ZZ-fz)<fd/2+5)]=0
cor[(abs(XX-8)<15)&(abs(ZZ-30)<9)]=0;cor[(abs(XX+61)<6)&(abs(ZZ-61)<13)]=0;cor=ni.binary_opening(cor,np.ones((9,9)));lab,k=ni.label(cor);nb=0
def ret(P):
    H=P[::max(1,len(P)//4000)];b=None
    for a in np.radians(np.arange(0,90,1.5)):
        c,s=math.cos(a),math.sin(a);u=H[:,0]*c+H[:,1]*s;v=-H[:,0]*s+H[:,1]*c;ar=np.ptp(u)*np.ptp(v)
        if b is None or ar<b[0]:b=(ar,a,u.min(),u.max(),v.min(),v.max())
    return b
for i in range(1,k+1):
    y,x=np.where(lab==i);P=np.stack([xx[x],zz[y]],1);ar=len(P)/PM**2
    if ar<5:continue
    b=ret(P);
    if ar/b[0]<.55:continue
    _,a,u0,u1,v0,v1=b;g=min(.5,(u1-u0)*.18);h=min(.5,(v1-v0)*.18);u0+=g;u1-=g;v0+=h;v1-=h;c,s=math.cos(a),math.sin(a);Q=[(u*c-v*s,u*s+v*c) for u,v in((u0,v0),(u1,v0),(u1,v1),(u0,v1))]
    for p,q in zip(Q,Q[1:]+Q[:1]):Fm.append((*p,*q,'parede'))
    nb+=1
Fm+=[(-65.4,50,-65.4,72,'parede'),(-56.6,50,-56.6,72,'parede'),(-65.4,50,-56.6,50,'parede')]
O['patio']=dict(paredes=paredes('patio',Fm),luzes=luzes('patio',SUP['luz'],lambda l:l['p'][1]<9 and not any(abs(l['p'][0]-a)<c/2-1 and abs(l['p'][2]-b)<d/2-1 for a,b,c,d in PL.FAB))[0],lig=[],salas=[])
# ---------- passagens ----------
def liga(de,para,t,x,z,w,d,px,pz,r):
    X,Z=conv(de);A,B_=conv(para);pm=N[de][4];O[de]['lig'].append(dict(t=t,para=para,r=r,x=X(x-w/2),y=Z(z-d/2),w=round(w*pm),h=round(d*pm),px=A(px),py=B_(pz)))
for i in range(3):
    G=GATE[i];G=sorted(G,key=lambda g:-g[2])[:12]
    for x,z,w,(nx,nz) in G:
        lw,ld=(w,3) if nz else (3,w)
        liga('patio','f%d'%i,'entra',x+nx*2,z+nz*2,lw,ld,x-nx*2.2,z-nz*2.2,FN[i]);liga('f%d'%i,'patio','sai',x-nx*1.5,z-nz*1.5,lw,ld,x+nx*2.6,z+nz*2.6,'Pátio')
liga('patio','sub','desce',-61,62,8,20,-61,47,'Descer a rampa');liga('sub','patio','sobe',-61,60,8,20,-61,74.5,'Subir a rampa')
liga('patio','sub','desce',39,-205,5,5,39,-202.4,'Elevador de carga');liga('sub','patio','sobe',39,-205,5,5,39,-201,'Elevador de carga')
liga('f2','sub','desce',-12,126,4.5,4.5,-12,123.4,'Elevador');liga('sub','f2','sobe',-12,126,4.5,4.5,-12,122,'Elevador')
for n,o in O.items():print(n,'paredes',len(o['paredes']),'portas',sum(w['d'] for w in o['paredes']),'luzes',len(o['luzes']),'passagens',len(o['lig']),'salas',len(o['salas']));assert len(o['lig'])<=40 and len(o['luzes'])<=120 and len(o['paredes'])<=1200
print('blocos',nb);json.dump(dict(N=N,O=O),open('dados.json','w'),ensure_ascii=False)
if __name__=='__main__':
    for n,(im,bx) in dict(patio=('v_p.png',(-112,-254,112,254)),f0=('v_f0.png',(-92,-182,62,-108)),f1=('v_f1.png',(-79,-56,95,37)),f2=('v_f2.png',(-89,82,65,158)),sub=('v_s.png',(-77,-96,68,96))).items():
        I=Image.open(im).convert('RGB');k=I.width/(bx[2]-bx[0]);d=ImageDraw.Draw(I);pm=N[n][4];X=lambda x:(x/pm+N[n][0]-bx[0])*k;Z=lambda z:(z/pm+N[n][1]-bx[1])*k
        for w in O[n]['paredes']:d.line((X(w['x1']),Z(w['y1']),X(w['x2']),Z(w['y2'])),fill=(70,210,255) if w['d'] else (255,150,0),width=3)
        for l in O[n]['luzes']:d.ellipse((X(l['x'])-5,Z(l['y'])-5,X(l['x'])+5,Z(l['y'])+5),fill=l['c'],outline='white')
        for l in O[n]['lig']:d.rectangle((X(l['x']),Z(l['y']),X(l['x']+l['w']),Z(l['y']+l['h'])),outline=(0,255,0),width=2)
        I.save('t_d_%s.png'%n)
