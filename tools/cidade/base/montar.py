"""Pacote da Base: 28 andares em webp + andares.json (paredes, portas, escadas, pontes), num zip sem compressão."""
import io,json,os,zipfile,sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw
from luzes import faz as luzes
from paredes import A,arq,extrai,Q,OX,OY
W,H,MEIO=7904,2128,26*Q
PONTES=[(0,1,4),(0,1,7),(1,2,5),(1,2,8)]
def walls(a):
    im,R=extrai(a);S=[]
    def seg(w,d):
        l=(w['p'],w['cy'],w['q'],w['cy']) if w['o']=='h' else (w['cy'],w['p'],w['cy'],w['q'])
        S.append(dict(x1=l[0],y1=l[1],x2=l[2],y2=l[3],d=d,o=0))
    ult=None
    for w in R:
        t=w['q']-w['p']
        if w['k'] or (w['ext'] and t<184) or t<40: tipo=0
        elif t<=290: tipo=1
        else: ult=None;continue
        if tipo==0 and ult and ult[0]['o']==w['o'] and ult[0]['c']==w['c'] and ult[0]['q']==w['p']:
            ult[0]['q']=w['q'];continue
        w=dict(w);S.append((w,tipo));ult=(w,) if tipo==0 else None
    out=[]
    L=S;S=[]
    for w,t in L: seg(w,t)
    return S
def faz(a):
    i=Image.open(arq(a)).convert('RGB');P=[]
    for n,(x0,x1) in enumerate([(0,MEIO),(MEIO,W)]):
        b=io.BytesIO();i.crop((x0,0,x1,H)).save(b,'WEBP',quality=93,method=5);P.append((f"{a['id']}-{n+1}.webp",x0,b.getvalue()))
    return a['id'],walls(a),P,luzes(a)
if __name__=='__main__':
    ids={(a['b'],a['fl']):a['id'] for a in A}
    with ProcessPoolExecutor() as ex: R={r[0]:r for r in ex.map(faz,A)}
    out=[];z=zipfile.ZipFile('Base dos Sobreviventes - andares.zip','w',zipfile.ZIP_STORED)
    for a in A:
        _,ws,P,lz=R[a['id']];L=[]
        for s in a['salas']:
            if not s[0].startswith('esc') or not s[0][3:].isdigit(): continue
            x,y,w,h=s[3:7];r=dict(x=OX+x*Q,y=OY+y*Q,w=w*Q,h=h*Q,px=OX+(x+w/2)*Q,py=OY+(y+3.35)*Q)
            for d,t in((1,'sobe'),(-1,'desce')):
                p=ids.get((a['b'],a['fl']+d))
                if p: L.append(dict(t=t,para=p,**r))
        for i,j,f in PONTES:
            if a['fl']==f and a['b'] in(i,j):
                # vão da ponte: porta na parede da ponta
                leste=a['b']==i;cx=OX+44*Q-12 if leste else OX+12
                d=[s for s in ws if s['d'] and s['x1']==s['x2']==cx];assert len(d)==1,(a['id'],d)
                my=(d[0]['y1']+d[0]['y2'])/2
                L.append(dict(t='ponte',para=ids[(j if leste else i,f)],x=OX+44*Q if leste else 0,y=my-Q*1.5,w=OX+(2*Q if leste else 0),h=3*Q,my=my))
        out.append(dict(id=a['id'],p=a['b'],n=a['fl'],nome=a['titulo'].replace('NPCs','moradores'),paredes=ws,luzes=lz,lig=L,imagens=[dict(arq=n,x=x,y=0) for n,x,_ in P]))
        for n,_,b in P: z.writestr(n,b)

    por={o['id']:o for o in out}
    for o in out:
        for l in o['lig']:
            if l['t']=='ponte':
                q=[k for k in por[l['para']]['lig'] if k['t']=='ponte' and k['para']==o['id']][0]
                l['px']=OX-1.0*Q if q['x']==0 else OX+45.0*Q;l['py']=q['my']
        
    for o in out:
        for l in o['lig']: l.pop('my',None)
    J=dict(formato='openrpg-andares',v=1,id='base-sfl2',nome='Base dos Sobreviventes',grade=Q,grade_m=1.5,W=W,H=H,predios=['Prédio 1','Prédio 2','Prédio 3'],lugar=dict(x0=-1152,z0=84.5,w=400,h=236),andares=out)
    z.writestr('andares.json',json.dumps(J,ensure_ascii=False,separators=(',',':')));z.close();json.dump(J,open('pacote.json','w'),ensure_ascii=False)
    for o in out: print(o['id'],len(o['paredes']),sum(w['d'] for w in o['paredes']),len(o['lig']))
    print(os.path.getsize('Base dos Sobreviventes - andares.zip')/1e6,'MB')
