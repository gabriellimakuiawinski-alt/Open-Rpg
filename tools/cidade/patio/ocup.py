"""mapas de altura do modelo (8 px por metro): chao/alt.npy = topo acima do chão; chao/corte.npy = o que existe entre 1,2 e 1,9 m (parede para a mesa)"""
from patio import *
from PIL import Image,ImageDraw
PM=8;W,Hh=320*PM,172*PM
ALT=np.zeros((Hh,W),'f');COR=np.zeros((Hh,W),'u1')
def casco(p):
    p=sorted(set(map(tuple,p)));
    if len(p)<3:return p
    def m(q):
        h=[]
        for a in q:
            while len(h)>1 and (h[-1][0]-h[-2][0])*(a[1]-h[-2][1])-(h[-1][1]-h[-2][1])*(a[0]-h[-2][0])<=0:h.pop()
            h.append(a)
        return h[:-1]
    return m(p)+m(p[::-1])
if __name__=='__main__':
    fora={int(k):set(v) for k,v in json.load(open('chao/fora.json')).items()}
    for oi,o in enumerate(J['objs']):
        g=J['geos'][o['g']];m=J['mats'][o['m']];k=o['m']
        if m['t']=='MeshBasicMaterial' or k in(44,49,53,55):continue
        v=f4(g['p']).reshape(-1,3);M=f4(o['mt']).reshape(-1,4,4);a,b=v.min(0),v.max(0);cx=np.array([[x,y,z,1] for x in(a[0],b[0]) for y in(a[1],b[1]) for z in(a[2],b[2])])
        if max(b[0]-a[0],b[2]-a[2])*np.linalg.norm(M[0,0,:3])>30 or (len(v)>2000 and len(M)==1):
            ix=np.frombuffer(BIN,'u4',g['ix'][1],g['ix'][0]).reshape(-1,3) if g['ix'] else np.arange(len(v)).reshape(-1,3);w=(np.c_[v,np.ones(len(v))]@M[0])[:,:3];h=w[:,1]-H(w[:,0],w[:,2]);I=Image.new('1',(W,Hh));C2=Image.new('1',(W,Hh));d=ImageDraw.Draw(I);d2=ImageDraw.Draw(C2)
            for t in ix:
                if h[t].max()<.3:continue
                p=[((w[q,0]+160)*PM,(w[q,2]+86)*PM) for q in t]
                if max(q[0] for q in p)-min(q[0] for q in p)>80*PM and h[t].max()<1:continue
                d.polygon(p,fill=1)
                if h[t].min()<1.3 and h[t].max()>1.8:d2.polygon(p,fill=1)
            I=np.array(I);ALT[I]=np.maximum(ALT[I],1.5);COR[np.array(C2)]=1;print('grande',oi,k,o['g'],len(ix),round(float(I.mean()),4));continue
        for qi,Mi in enumerate(M):
            if qi in fora.get(oi,()):continue
            w=(cx@Mi)[:,:3];c=w.mean(0)
            if abs(c[0])>160 or abs(c[2])>86:continue
            h=float(H(c[0],c[2]));t=w[:,1].max()-h;bx=w[:,1].min()-h
            if t<.12:continue
            P=casco([(round((x+160)*PM,1),round((z+86)*PM,1)) for x,_,z in w])
            if len(P)<3:continue
            x0=int(min(p[0] for p in P));y0=int(min(p[1] for p in P));x1=int(max(p[0] for p in P))+2;y1=int(max(p[1] for p in P))+2
            if x0<0 or y0<0 or x1>W or y1>Hh:continue
            I=Image.new('1',(x1-x0,y1-y0));ImageDraw.Draw(I).polygon([(p[0]-x0,p[1]-y0) for p in P],fill=1);I=np.array(I);s=ALT[y0:y1,x0:x1];s[I]=np.maximum(s[I],t)
            if bx<1.3 and t>1.8:COR[y0:y1,x0:x1][I]=1
    np.save('chao/alt.npy',ALT);np.save('chao/corte.npy',COR);A=np.clip(ALT/5,0,1);Image.fromarray((np.stack([A,A*.8+COR*.2,COR.astype('f')],-1)*255).astype('u1')).save('chao/alt.png')
