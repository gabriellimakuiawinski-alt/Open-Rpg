"""Paredes, portões e portas da base dos Anárquicos, em metros (centro da base = 0,0).
seg = (x0,z0,x1,z1,tipo): parede, janela, porta (abre), portao (abre)"""
import json,math
FAB=[(-15,-145,150,70),(8,-15,170,78),(-12,120,150,72)]
FACE=[dict(S=('jjpjcrjjppjjdjjpjjrjcpjdj',[4,17]),N=('jrjpjjcjjdjjcjpjjrjjcjpjj',[5,19]),L=('jjcpjjjpjrjj',[8]),O=('jcjjpjjrjjdj',[1])),
 dict(S=('jjpjjcjjdjj------jjdjjjcjpjj',[4,23]),N=('jjpjcjjpjjdjjrjcjjpjjjjcjpjj',[8,14,21]),L=('jpjj-----jjpj',[]),O=('jpjj-----jjpj',[])),
 dict(S=('jdjjpjcjjjrjpjjdjjjcjpjjj',[6,18]),N=('jjpjjjdrjjjpjjjcjjpjjdjcj',[3,14]),L=('jjdjpjjcjjrj',[1]),O=('jrjjpjdjjcjj',[8]))]
def fabrica(i):
    fx,fz,fw,fd=FAB[i];S=[];pil=[]
    P=dict(S=lambda a:(fx+a,fz+fd/2),N=lambda a:(fx-a,fz-fd/2),L=lambda a:(fx+fw/2,fz-a),O=lambda a:(fx-fw/2,fz+a))
    for l,(t,m) in FACE[i].items():
        L=fw if l in'SN' else fd;n=len(t);w=L/n;s=w/6;q=lambda a:P[l](a);mur={k+j for k in m for j in(0,1)};c=[]
        def add(a,b,tp):
            if b-a>.03:c.append([a,b,tp])
        for k in range(n):
            a=-L/2+k*w;z=a+w/2;x='c' if k in mur else t[k];pil.append((*q(a),l))
            if x=='p':add(a,z-2.2*s,'parede');add(z-2.2*s,z+2.2*s,'portao');add(z+2.2*s,a+w,'parede')
            elif x=='d':add(a,z-2.15*s,'parede');add(z-2.15*s,z-.65*s,'porta');add(z-.65*s,z+.1*s,'parede');add(z+.1*s,z+2.3*s,'janela');add(z+2.3*s,a+w,'parede')
            elif x=='j':add(a,z-2.3*s,'parede');add(z-2.3*s,z-.4*s,'janela');add(z-.4*s,z+.4*s,'parede');add(z+.4*s,z+2.3*s,'janela');add(z+2.3*s,a+w,'parede')
            elif x!='-':add(a,a+w,'parede')
        if i==1 and l in'LO':
            for a,b,tp in((-15,-14.2,'parede'),(-14.2,-9.8,'janela'),(-9.8,-4,'parede'),(-4,4,'portao'),(4,9.8,'parede'),(9.8,14.2,'janela'),(14.2,15,'parede')):add(a,b,tp)
        if i==1 and l=='S':add(-18.3,-13,'parede');add(13,18.3,'parede')
        c.sort();u=[]
        for a,b,tp in c:
            if u and u[-1][2]==tp=='parede' and abs(u[-1][1]-a)<.05:u[-1][1]=b
            else:u.append([a,b,tp])
        S+=[(*q(a),*q(b),tp) for a,b,tp in u]
    if i==1:
        z0=fz+fd/2;z1=z0+11;S+=[(-5,z0,-5,z1,'parede'),(21,z0,21,z1,'parede'),(-5,z1,3,z1,'parede'),(3,z1,13,z1,'portao'),(13,z1,21,z1,'parede')]
    return S,pil
TOR=[[(1,1,8),(-1,1,7),(-1,-1,7)],[(-1,-1,8.5),(1,-1,8.5),(-1,1,8.5),(1,1,8.5)],[(1,1,8),(-1,1,8),(1,-1,6.5)]]
def torres(i):fx,fz,fw,fd=FAB[i];return [(fx+a*fw/2,fz+b*fd/2,w) for a,b,w in TOR[i]]
def subsolo():
    J=json.load(open('ex/sub.json'));L={}
    for s in J['S']:
        for k,a,b in((('x',s['z0']),s['x0'],s['x1']),(('x',s['z1']),s['x0'],s['x1']),(('z',s['x0']),s['z0'],s['z1']),(('z',s['x1']),s['z0'],s['z1'])):L.setdefault(k,[]).append((a,b))
    lat=[(-44,-201,-44,-94),(-35,-201,-35,-94),(-44,-209,46,-209),(-35,-201,46,-201),(-44,94,-44,130),(-35,94,-35,122),(-44,130,-6,130),(-35,122,-6,122),(30,94,35,94),(30,-94,35,-94),(66,-2.5,66,2.5),(-44,-209,-44,-201),(46,-209,46,-201),(-6,122,-6,130)]
    for x0,z0,x1,z1 in lat:L.setdefault(('x',z0) if z0==z1 else ('z',x0),[]).append((min(x0,x1),max(x0,x1)) if z0==z1 else (min(z0,z1),max(z0,z1)))
    S=[]
    for (e,k),iv in L.items():
        u=[]
        for a,b in sorted(iv):
            if u and a<=u[-1][1]+.01:u[-1][1]=max(u[-1][1],b)
            else:u.append([a,b])
        pt=sorted((p[0] if e=='x' else p[1],p[2],p[4]) for p in J['P'] if p[3]==e and abs((p[1] if e=='x' else p[0])-k)<.1)
        for a,b in u:
            t=a
            for c,w,tp in pt:
                if not a<c<b:continue
                S.append((e,k,t,c-w/2,'parede'))
                if tp not in('nada','rampa','arco'):S.append((e,k,c-w/2,c+w/2,'porta'))
                t=c+w/2
            S.append((e,k,t,b,'parede'))
    # rampa: paredes dos lados
    S+=[('z',-65.4,50,72.4,'parede'),('z',-56.6,50,72.4,'parede')]
    return [((a,k,b,k) if e=='x' else (k,a,k,b))+(t,) for e,k,a,b,t in S if b-a>.05]
