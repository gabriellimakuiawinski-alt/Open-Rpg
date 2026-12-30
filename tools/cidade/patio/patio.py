"""Pátio da Base: modelo 3D do mapa da cidade (mod/) renderizado de cima no Blender com materiais e luz de verdade.
patio.py saida.png x0 z0 x1 z1 px_por_metro [amostras]   (metros, centro da Base = 0,0)"""
import sys,os,json,math;BASE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,BASE);os.chdir(BASE)
import numpy as np,bpy
J=json.load(open('mod/geo.json'));BIN=np.memmap('mod/geo.bin','u1','r')
f4=lambda r:np.frombuffer(BIN,'f4',r[1],r[0]) if r else None
hg=np.array(J['hgt']['h']);nx,nz=J['hgt']['n'];W2,D2=200,118;HG=hg.reshape(nz+1,nx+1)
def H(x,z):
    x=np.asarray(x,float);z=np.asarray(z,float);a=np.clip((x+W2)/(2*W2)*nx,0,nx-1e-6);b=np.clip((z+D2)/(2*D2)*nz,0,nz-1e-6);i=a.astype(int);j=b.astype(int);fx=a-i;fz=b-j
    return (HG[j,i]*(1-fx)+HG[j,i+1]*fx)*(1-fz)+(HG[j+1,i]*(1-fx)+HG[j+1,i+1]*fx)*fz
b3=lambda a:np.stack([a[:,0],-a[:,2],a[:,1]],1)
# ---------- materiais ----------
def nos(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;return m,N,L,N['Principled BSDF']
def tex(N,L,arq,esc=1,uv='UV',box=False):
    i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(BASE+'/'+arq,check_existing=True);mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(esc,)*3
    if box:g=N.new('ShaderNodeNewGeometry');L.new(g.outputs['Position'],mp.inputs[0]);i.projection='BOX';i.projection_blend=.25
    else:u=N.new('ShaderNodeUVMap');u.uv_map='UV';L.new(u.outputs[0],mp.inputs[0])
    L.new(mp.outputs[0],i.inputs[0]);return i
def mul(N,L,a,b,f=1,t='MULTIPLY'):
    x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=t;x.inputs[0].default_value=f
    for k,v in((6,a),(7,b)):
        if isinstance(v,tuple):x.inputs[k].default_value=v
        else:L.new(v,x.inputs[k])
    return x.outputs[2]
def ruido(N,L,esc,det=6,rug=.62,pos=True):
    n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=esc;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rug
    if pos:g=N.new('ShaderNodeNewGeometry');L.new(g.outputs['Position'],n.inputs['Vector'])
    return n.outputs[0]
def faixa(N,L,s,a,b,c=0,d=1):
    r=N.new('ShaderNodeMapRange');L.new(s,r.inputs[0])
    for k,v in zip((1,2,3,4),(a,b,c,d)):r.inputs[k].default_value=v
    return r.outputs[0]
#           textura, escala, rug, metal, relevo, sujeira
TIPO=dict(lata=('lata',.8,.5,.15,.25,.5),metal=('metal',.9,.42,.7,.15,.45),madeira=('madeira_gasta',.65,.75,0,.6,.45),tabuas=('madeira_gasta',.65,.8,0,.7,.5),concreto=('concreto',.33,.9,0,.5,.5),
 tecido=('tecido',1.4,.95,0,.5,.4),onda=('lata',.8,.5,.3,.2,.55),cab=('lata',.45,.3,.3,.05,.3),pneu=('couro',1.2,.8,0,.4,.3),pedra=('concreto',.6,.95,0,.8,.5),lixo=('tecido',1.1,.8,0,.6,.4))
MM={}
def material(t):
    if t in MM:return MM[t]
    m,N,L,p=nos(t);at=N.new('ShaderNodeAttribute');at.attribute_name='Cor';cor=at.outputs['Color']
    if t in TIPO:
        a,e,ru,me,bu,su=TIPO[t];i=tex(N,L,'tex/%s.png'%a,e);c=mul(N,L,cor,i.outputs[0],.95);d=ruido(N,L,.9);s=faixa(N,L,d,.38,.72,1.12,1-su);v=N.new('ShaderNodeCombineColor')
        for k in range(3):L.new(s,v.inputs[k])
        c=mul(N,L,c,v.outputs[0]);L.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=ru;p.inputs['Metallic'].default_value=me
        h=i.outputs[0]
        if t in('tecido','lixo'):h=ruido(N,L,3.2,4,.6)
        b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=bu;b.inputs['Distance'].default_value=.05 if t in('tecido','lixo') else .012;L.new(h,b.inputs['Height']);nn=b.outputs[0]
        if t=='onda':
            u=N.new('ShaderNodeUVMap');u.uv_map='UV';sp=N.new('ShaderNodeSeparateXYZ');L.new(u.outputs[0],sp.inputs[0]);w=N.new('ShaderNodeMath');w.operation='MULTIPLY';w.inputs[1].default_value=2*math.pi/.17;L.new(sp.outputs[1],w.inputs[0]);q=N.new('ShaderNodeMath');q.operation='SINE';L.new(w.outputs[0],q.inputs[0])
            b2=N.new('ShaderNodeBump');b2.inputs['Strength'].default_value=1;b2.inputs['Distance'].default_value=.022;L.new(q.outputs[0],b2.inputs['Height']);L.new(nn,b2.inputs['Normal']);nn=b2.outputs[0]
        elif t in('lata','madeira','tabuas','concreto','metal'):
            bv=N.new('ShaderNodeBevel');bv.samples=2;bv.inputs['Radius'].default_value=.018;L.new(bv.outputs[0],b.inputs['Normal'])
        L.new(nn,p.inputs['Normal'])
    elif t=='planta':
        i=tex(N,L,'tex/folha.png',1);c=mul(N,L,cor,i.outputs[0],.5);h=N.new('ShaderNodeHueSaturation');oi=N.new('ShaderNodeObjectInfo');L.new(c,h.inputs['Color']);r=faixa(N,L,oi.outputs['Random'],0,1,.7,1.25);L.new(r,h.inputs['Value']);L.new(faixa(N,L,oi.outputs['Random'],0,1,.485,.515),h.inputs['Hue']);L.new(h.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.55;p.inputs['Subsurface Weight'].default_value=0;p.inputs['Transmission Weight'].default_value=0
    elif t=='vidro':
        L.new(cor,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.08
    elif t=='filme':
        L.new(cor,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.25;tr=N.new('ShaderNodeBsdfTransparent');mx=N.new('ShaderNodeMixShader');mx.inputs[0].default_value=.3;L.new(tr.outputs[0],mx.inputs[1]);L.new(p.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],N['Material Output'].inputs[0])
    elif t.startswith('emite'):
        L.new(cor,p.inputs['Base Color']);L.new(cor,p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=dict(emite=5,emite_uv=8,emite_brasa=6)[t]
    elif t.startswith('img'):
        k=int(t[3:]);u=tex(N,L,'mod/m%d.png'%k,1);c=mul(N,L,cor,u.outputs[0]);L.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.85
        if J['mats'][k]['tr']:L.new(u.outputs[1],p.inputs['Alpha'])
        if k in(9,10,11):
            i=tex(N,L,'tex/concreto.png',.3,box=True);c=mul(N,L,c,i.outputs[0],.9);L.new(c,p.inputs['Base Color'])
            b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.5;b.inputs['Distance'].default_value=.01;L.new(i.outputs[0],b.inputs['Height']);L.new(b.outputs[0],p.inputs['Normal'])
    MM[t]=m;return m
def malha(nome,mat,V,N,U,C,F,liso=None):
    me=bpy.data.meshes.new(str(nome));me.vertices.add(len(V));me.vertices.foreach_set('co',V.astype('f').ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.astype('i').ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype='i'));me.polygons.foreach_set('loop_total',np.full(len(F),3,'i'));me.update(calc_edges=True)
    uv=me.uv_layers.new(name='UV');uv.data.foreach_set('uv',U[F.ravel()].astype('f').ravel());a=me.color_attributes.new('Cor','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.concatenate([np.clip(C,0,1),np.ones((len(C),1))],1).astype('f').ravel())
    me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.normals_split_custom_set_from_vertices(N.astype('f'));me.materials.append(material(mat));return me
def poe(nome,me):o=bpy.data.objects.new(nome,me);bpy.context.scene.collection.objects.link(o);return o
SR=lambda c:np.where(np.asarray(c)<=.04045,np.asarray(c)/12.92,((np.asarray(c)+.055)/1.055)**2.4)
def classe(mi,g,C,E):
    """material de cada peça da caixa genérica, pela cor e pelo formato"""
    mx=C.max(1);mn=C.min(1);sat=(mx-mn)/np.maximum(mx,1e-4);r,g_,b=C.T;Es=np.sort(E,1);out=np.full(len(C),'lata',object)
    marrom=(r>g_*1.12)&(g_>b*1.15)&(sat>.35)&(sat<.93)&(r<.55);out[marrom]='madeira'
    neutro=sat<.22;out[neutro&(Es[:,1]<.35)]='metal';out[neutro&(Es[:,1]>=.35)]='concreto'
    return out
def carrega(x0,z0,x1,z1,q=0):
    """junta as peças do recorte por material; plantas viram instâncias mais detalhadas"""
    P={};plantas={};ICO.clear()
    for oi,o in enumerate(J['objs']):
        g=J['geos'][o['g']];m=J['mats'][o['m']];k=o['m']
        if m['t']=='MeshBasicMaterial':continue
        v=f4(g['p']).reshape(-1,3);n=f4(g['n']).reshape(-1,3);ix=np.frombuffer(BIN,'u4',g['ix'][1],g['ix'][0]).reshape(-1,3) if g['ix'] else np.arange(len(v)).reshape(-1,3);uv=f4(g['uv']);uv=uv.reshape(-1,2) if uv is not None else np.zeros((len(v),2));gc=f4(g['c']);gc=gc.reshape(-1,g['ci'])[:,:3] if gc is not None and m['vc'] else np.ones((len(v),3))
        M=(EXTRA[oi] if oi in EXTRA else f4(o['mt'])).reshape(-1,4,4);A=M[:,:3,:3];T=M[:,3,:3];C=f4(o['col']).reshape(-1,3) if o['col'] else np.ones((len(M),3));C=C*np.array(m['c'] or [1,1,1]);E=np.linalg.norm(A,axis=2);ra=np.abs(v).max()*np.linalg.norm(E,axis=1)
        alt=np.clip(T[:,1]+(E*(v.max(0)-v.min(0))).max(1)/2-H(T[:,0],T[:,2]),0,40)  # sombra que chega de fora do recorte
        d=(T[:,0]+ra+alt*.32>x0)&(T[:,0]-ra<x1)&(T[:,2]+ra>z0)&(T[:,2]-ra-alt*.47<z1)
        if not d.any():continue
        A,T,C,E=A[d],T[d],C[d],E[d];ext=E*(v.max(0)-v.min(0))
        if k==44:ICO.append((A,T,C,E));continue
        if k==49:plantas.setdefault(o['g'],[]).append((A,T,C,E));continue
        if k in(0,57,59,60):
            if o['g']==16 or o['g']==82:cl=np.full(len(C),'pneu' if o['g']==16 else 'metal',object)
            else:cl=classe(k,o['g'],C,ext)
        else:
            t={2:'onda',3:'tabuas',4:'tecido',39:'lata',41:'vidro',44:'pedra',46:'vidro',48:'terra',50:'filme',51:'emite',52:'emite',53:'emite_brasa',54:'tecido',55:'emite_uv',56:'cab',58:'pedra'}.get(k,'img%d'%k if m['map'] else 'lata');cl=np.full(len(C),t,object)
            if t=='emite_brasa':C=np.tile([[1,.12,.02]],(len(C),1))
            if t=='emite_uv':C=np.tile([[.28,.1,1]],(len(C),1))
        for t in set(cl):
            s=cl==t;a,tt,c,e=A[s],T[s],C[s],E[s]
            if t=='terra':P.setdefault('_terra',[]).append((a,tt,c,e));continue
            for i in range(0,len(a),4000):
                aa,ti,ci,ei=a[i:i+4000],tt[i:i+4000],c[i:i+4000],e[i:i+4000];K=len(aa)
                V=np.einsum('kj,ijl->ikl',v,aa)+ti[:,None];Nn=np.einsum('kj,ijl->ikl',n,aa/np.maximum(ei,1e-6)[:,:,None]**2);Nn/=np.maximum(np.linalg.norm(Nn,axis=2,keepdims=True),1e-9)
                if t.startswith('img'):U=np.broadcast_to(uv,(K,len(v),2))
                else:
                    L=v[None]*ei[:,None];ax=np.abs(n).argmax(1);U=np.zeros((K,len(v),2));lg=(ei*(v.max(0)-v.min(0))).argmax(1);of=np.stack([np.sin(ti[:,0]*7.1+ti[:,2]*3.3),np.cos(ti[:,2]*5.7)],1)*3
                    for q_ in range(3):
                        o1,o2=[w for w in range(3) if w!=q_];w=ax==q_
                        if not w.any():continue
                        tr=(lg==o2)[:,None];U[:,w,0]=np.where(tr,L[:,w,o2],L[:,w,o1]);U[:,w,1]=np.where(tr,L[:,w,o1],L[:,w,o2])
                    U=U+of[:,None]
                CC=ci[:,None]*gc[None]
                F=(ix[None]+np.arange(K)[:,None,None]*len(v)).reshape(-1,3)
                if (np.linalg.det(aa)<0).any():pass
                P.setdefault(t,[]).append((b3(V.reshape(-1,3)),b3(Nn.reshape(-1,3)),U.reshape(-1,2),CC.reshape(-1,3),F))
    return P,plantas
# ---------- chão ----------
CX=(-160,-86,160,86)
def chao(x0,z0,x1,z1):
    p=3;a,b=max(CX[0],x0-p),min(CX[2],x1+p);c,d=max(CX[1],z0-p),min(CX[3],z1+p);nu,nv=int((b-a)*2)+1,int((d-c)*2)+1;u=np.linspace(a,b,nu);v=np.linspace(c,d,nv);X,Z=np.meshgrid(u,v);Y=H(X,Z)
    V=np.stack([X,-Z,Y],-1).reshape(-1,3);I=np.arange(nu*nv).reshape(nv,nu);F=np.concatenate([np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:]],-1).reshape(-1,3),np.stack([I[:-1,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,3)])
    dy=np.gradient(Y,v,axis=0);dx=np.gradient(Y,u,axis=1);N=np.stack([-dx,dy,np.ones_like(Y)],-1).reshape(-1,3);N/=np.linalg.norm(N,axis=1,keepdims=True);U=np.stack([(X-CX[0])/(CX[2]-CX[0]),1-(Z-CX[1])/(CX[3]-CX[1])],-1).reshape(-1,2)
    m,Nn,L,pb=nos('chao');MM['chao']=m;i=tex(Nn,L,'chao/cor.png');k=tex(Nn,L,'chao/masc.png');k.image.colorspace_settings.name='Non-Color';sp=Nn.new('ShaderNodeSeparateColor');L.new(k.outputs[0],sp.inputs[0])
    f=ruido(Nn,L,5.5,9,.7);gr=ruido(Nn,L,34,4,.7);e=Nn.new('ShaderNodeCombineColor');s=faixa(Nn,L,f,.32,.7,.72,1.22);[L.new(s,e.inputs[q]) for q in range(3)];cor=mul(Nn,L,i.outputs[0],e.outputs[0]);e2=Nn.new('ShaderNodeCombineColor');s2=faixa(Nn,L,gr,.3,.72,.68,1.3);[L.new(s2,e2.inputs[q]) for q in range(3)];cor=mul(Nn,L,cor,e2.outputs[0])
    vo=Nn.new('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=9;g=Nn.new('ShaderNodeNewGeometry');L.new(g.outputs['Position'],vo.inputs['Vector']);pe=faixa(Nn,L,vo.outputs['Distance'],.16,.3,1,0);pm=Nn.new('ShaderNodeMath');pm.operation='MULTIPLY';L.new(pe,pm.inputs[0]);pg=Nn.new('ShaderNodeSeparateColor');L.new(vo.outputs['Color'],pg.inputs[0]);L.new(faixa(Nn,L,pg.outputs[0],.62,.7),pm.inputs[1]);pm2=Nn.new('ShaderNodeMath');pm2.operation='MULTIPLY';L.new(pm.outputs[0],pm2.inputs[0]);L.new(faixa(Nn,L,sp.outputs[2],.1,.5,.25,1),pm2.inputs[1])
    x=Nn.new('ShaderNodeMix');x.data_type='RGBA';L.new(pm2.outputs[0],x.inputs[0]);L.new(cor,x.inputs[6]);x.inputs[7].default_value=(.27,.245,.205,1);cor=x.outputs[2]
    w=Nn.new('ShaderNodeMix');w.data_type='RGBA';L.new(sp.outputs[0],w.inputs[0]);L.new(cor,w.inputs[6]);w.inputs[7].default_value=(.085,.066,.048,1);L.new(w.outputs[2],pb.inputs['Base Color']);L.new(faixa(Nn,L,sp.outputs[0],.3,1,.93,.12),pb.inputs['Roughness'])
    h=Nn.new('ShaderNodeMath');h.operation='ADD';L.new(f,h.inputs[0]);h2=Nn.new('ShaderNodeMath');h2.operation='MULTIPLY_ADD';L.new(gr,h2.inputs[0]);h2.inputs[1].default_value=.35;L.new(pm2.outputs[0],h2.inputs[2]);L.new(h2.outputs[0],h.inputs[1]);b=Nn.new('ShaderNodeBump');b.inputs['Distance'].default_value=.045;L.new(faixa(Nn,L,sp.outputs[0],0,.6,.9,0),b.inputs['Strength']);L.new(h.outputs[0],b.inputs['Height']);L.new(b.outputs[0],pb.inputs['Normal'])
    poe('chao',malha('chao','chao',V,N,U,np.ones((len(V),3)),F))
def terra(lst):
    if 'terra' not in MM:
        m,N,L,p=nos('terra');MM['terra']=m;at=N.new('ShaderNodeAttribute');at.attribute_name='Cor';f=ruido(N,L,7,8,.7);g=ruido(N,L,38,3,.7);c=at.outputs['Color']
        for s,a,b in((f,.6,1.35),(g,.6,1.4)):
            e=N.new('ShaderNodeCombineColor');q=faixa(N,L,s,.3,.7,a,b);[L.new(q,e.inputs[k]) for k in range(3)];c=mul(N,L,c,e.outputs[0])
        L.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=1;b=N.new('ShaderNodeBump');b.inputs['Strength'].default_value=1;b.inputs['Distance'].default_value=.06;a=N.new('ShaderNodeMath');a.operation='ADD';L.new(f,a.inputs[0]);L.new(g,a.inputs[1]);L.new(a.outputs[0],b.inputs['Height']);L.new(b.outputs[0],p.inputs['Normal'])
    g=J['geos'][11];v=f4(g['p']).reshape(-1,3);n=f4(g['n']).reshape(-1,3);ix=np.frombuffer(BIN,'u4',g['ix'][1],g['ix'][0]).reshape(-1,3)
    for A,T,C,E in lst:
        K=len(A);V=np.einsum('kj,ijl->ikl',v,A)+T[:,None];Nn=np.einsum('kj,ijl->ikl',n,A/np.maximum(E,1e-6)[:,:,None]**2);Nn/=np.linalg.norm(Nn,axis=2,keepdims=True);F=(ix[None]+np.arange(K)[:,None,None]*len(v)).reshape(-1,3);poe('terra',malha('terra','terra',b3(V.reshape(-1,3)),b3(Nn.reshape(-1,3)),np.zeros((K*len(v),2)),np.repeat(C,len(v),0),F))
# ---------- plantas e pedras detalhadas (instâncias) ----------
def moldes():
    from kit import Cena,hx
    R=np.random.default_rng(5);out={}
    def fecha(nome,C,mat='planta'):
        V=[];N=[];U=[];K=[];F=[];n0=0
        for l in C.d.values():
            for v,n,u,c,f in l:
                V.append(v);N.append(n);U.append(u);K.append(c);F.append(np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]])+n0);n0+=len(v)
        V,N,U,K,F=map(np.concatenate,(V,N,U,K,F));out.setdefault(nome,[]).append(malha(nome,mat,b3(V),b3(N),U,SR(K),F))
    for var in range(3):
        C=Cena()
        for i in range(17):q=i/17;C.folha(0,.02+.05*q,0,i*2.4+R.uniform(-.2,.2),.38-.2*q,.27-.13*q,.35+.95*q,['#6f9350','#7ea05a','#8fb068','#b4c98a'][min(3,int(q*4))],.55-.2*q)
        fecha(73,C);C=Cena()
        for i in range(26):C.folha(R.uniform(-.06,.06),0,R.uniform(-.06,.06),i*2.4,R.uniform(.3,.62),.04,R.uniform(.7,1.35),['#5f8a40','#79a052','#8aa65a','#6f9a48'][i%4],.5)
        fecha(75,C);C=Cena()
        for i in range(26):a=i*2.4;d=.05+.024*i;C.folha(math.cos(a)*d,.05+.04*(i%4),math.sin(a)*d,a+R.uniform(-.5,.5),R.uniform(.17,.27),R.uniform(.15,.22),R.uniform(.05,.6),['#4f7a36','#5f8a40','#6c9448','#47702f'][i%4],.45)
        fecha(74,C);C=Cena();C.tubo([(0,0,0),(.01,.9,0),(0,1.8,.02)],[.02,.012],'#86a050','folha',6)
        for i in range(13):C.folha(0,.2+i*.125,0,i*2.6,R.uniform(.65,.9),.1,R.uniform(.75,1.05),['#6f9440','#7fa04c','#5e8436'][i%3],.95)
        for i in range(9):C.folha(0,1.75,0,i*.7,.24,.025,.9,'#d8bd72',.4)
        fecha(76,C);C=Cena();C.tubo([(0,0,0),(.01,.8,0),(0,1.6,.03)],[.018,.012],'#7c9648','folha',6)
        for i in range(8):C.folha(0,.3+i*.15,0,i*2.4,.36,.25,.45,'#6a9040',.5)
        for i in range(20):C.folha(0,1.63,.05,i*.314,.25,.085,.06,'#f2c038',.05)
        C.lat(0,1.6,.05,[(0,0),(.12,0),(.13,.03),(0,.055)],'#5a3a1c','papelao',14);fecha(77,C)
        # moita e capim
        C=Cena()
        for i in range(46):a=R.uniform(0,6.28);d=R.uniform(0,.5)**.8;C.folha(math.cos(a)*d,R.uniform(.05,.55),math.sin(a)*d,a+R.uniform(-.8,.8),R.uniform(.22,.4),R.uniform(.12,.2),R.uniform(0,.8),['#ffffff','#e4ecd0','#cfd8b8'][i%3],.5)
        fecha('moita',C);C=Cena()
        for i in range(34):C.folha(R.normal()*.11,0,R.normal()*.11,R.uniform(0,6.28),R.uniform(.12,.34),.017,R.uniform(.6,1.4),['#69803c','#7f9248','#8f9a55','#a39a5c','#5c7434'][i%5],.7)
        fecha('capim',C)
        C=Cena();C.macio(0,-.85,0,1.7,1.7,1.7,'#ffffff','concreto',.75,.09,nu=20,nv=12,sem=var);fecha('pedra',C,'pedra');C=Cena();C.lat(0,-.85,0,[(0,.04),(.3,.05),(.6,.24),(.83,.6),(.85,.95),(.68,1.4),(.35,1.62),(.12,1.62),(0,1.54)],'#ffffff','liso',16);fecha('fruta',C,'fruta')
    return out
def instancia(me,A,T,C,cor=True):
    from mathutils import Matrix
    P=np.array([[1,0,0],[0,0,-1],[0,1,0]],float);col=bpy.context.scene.collection
    for i in range(len(A)):
        m=P@A[i].T@P.T;o=bpy.data.objects.new('i',me[i%len(me)]);M=np.eye(4);M[:3,:3]=m;M[:3,3]=(T[i,0],-T[i,2],T[i,1]);o.matrix_world=Matrix(M);o.color=(*C[i],1);col.objects.link(o)
def usa_cor():
    """planta, pedra e fruta multiplicam pela cor do objeto"""
    for t in('planta','pedra','fruta'):
        if t=='fruta' and t not in MM:
            m,N,L,p=nos(t);oi=N.new('ShaderNodeObjectInfo');L.new(oi.outputs['Color'],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.4;MM[t]=m;continue
        m=material(t);N=m.node_tree.nodes;L=m.node_tree.links;p=N['Principled BSDF'];l=p.inputs['Base Color'].links[0].from_socket;oi=N.new('ShaderNodeObjectInfo');c=mul(N,L,l,oi.outputs['Color']);L.new(c,p.inputs['Base Color'])
def cena(x0,z0,x1,z1):
    from mathutils import Matrix
    bpy.ops.wm.read_factory_settings(use_empty=True);MM.clear();fora={int(k):v for k,v in json.load(open('chao/fora.json')).items()}
    for oi,v in fora.items():
        o=J['objs'][oi]
        if '_f' not in o:
            o['_f']=1;M=f4(o['mt']).copy().reshape(-1,16);M[v,12]=1e5;EXTRA[oi]=M
    p=3;P,pl=carrega(x0-p,z0-p,x1+p,z1+p);usa_cor();MO=moldes();chao(x0,z0,x1,z1)
    if '_terra' in P:terra(P.pop('_terra'))
    for t,l in P.items():
        if t=='pedra':
            continue
        V,N,U,C,F=[],[],[],[],[];n=0
        for v,nn,u,c,f in l:V.append(v);N.append(nn);U.append(u);C.append(c);F.append(f+n);n+=len(v)
        poe(t,malha(t,t,*map(np.concatenate,(V,N,U,C,F))))
    for g,l in pl.items():
        for A,T,C,E in l:instancia(MO[g],A,T,C)
    for A,T,C,E in ICO:
        r,g,b=C.T;s=E.max(1);verde=(g>r*1.08)&(g>b*1.5);mx=C.max(1);sat=(mx-C.min(1))/np.maximum(mx,1e-3);fr=~verde&(sat>.7)&(s<.35);pe=~verde&~fr
        if verde.any():a=A[verde].copy()*1.75;tt=T[verde].copy();tt[:,1]-=E[verde][:,1]*.6;instancia(MO['moita'],a,tt,C[verde]*1.15)
        if fr.any():instancia(MO['fruta'],A[fr],T[fr],C[fr])
        if pe.any():instancia(MO['pedra'],A[pe],T[pe],C[pe])
    # capim solto onde o mapa do chão é verde
    from PIL import Image
    K=np.asarray(Image.open('chao/masc.png'));r=np.random.default_rng(11);n=int(320*172*5.5);X=r.uniform(CX[0],CX[2],n);Z=r.uniform(CX[1],CX[3],n);Q=r.random(n);S=r.uniform(.55,1.25,n);G=r.uniform(0,6.28,n);d=(X>x0-1)&(X<x1+1)&(Z>z0-1)&(Z<z1+1);X,Z,Q,S,G=X[d],Z[d],Q[d],S[d],G[d];k=K[((Z-CX[1])*16).astype(int).clip(0,K.shape[0]-1),((X-CX[0])*16).astype(int).clip(0,K.shape[1]-1),1]/255.;d=Q<k*.95-.12;X,Z,S,G=X[d],Z[d],S[d],G[d];A=np.zeros((len(X),3,3));A[:,0,0]=np.cos(G)*S;A[:,0,2]=-np.sin(G)*S;A[:,1,1]=S;A[:,2,0]=np.sin(G)*S;A[:,2,2]=np.cos(G)*S;instancia(MO['capim'],A,np.stack([X,H(X,Z)-.01,Z],1),np.repeat(np.array([[.95,.9,.8]]),len(X),0)*(.8+.4*Q[d][:,None]))
    import props;props.monta(x0,z0,x1,z1,H)
    luz(x0,z0,x1,z1)
COR=dict(q=(1,.6,.27),f=(.8,.92,1),uv=(.3,.09,1),fogo=(1,.42,.12),r=(1,.12,.08),v=(.3,1,.5))
def luz(x0,z0,x1,z1):
    sc=bpy.context.scene;w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(.62,.72,.9,1);b.inputs[1].default_value=CEU
    s=bpy.data.lights.new('sol','SUN');s.energy=SOL;s.angle=.05;s.color=(1,.84,.64);o=bpy.data.objects.new('sol',s);o.rotation_euler=(math.radians(24),math.radians(-17),0);sc.collection.objects.link(o)
    for l in J['luz']:
        x,y,z=l['p'];r=l['r']
        if l['i']<=0 or not(x0-r<x<x1+r and z0-r<z<z1+r):continue
        a=bpy.data.lights.new('l','POINT');a.energy=dict(q=95,f=80,uv=150,fogo=330,r=40,v=60)[l['t']]*l['i']*(r/9)**1.3*LAMP;a.color=COR[l['t']];a.shadow_soft_size=.12 if l['t']!='fogo' else .3;q=bpy.data.objects.new('l',a);q.location=(x,-z,y+(.45 if l['t']=='fogo' else 0));q.visible_camera=False;sc.collection.objects.link(q)
CEU,SOL,LAMP=.95,2.35,1.
def render(sai,x0,z0,x1,z1,pm,spp=8):
    cena(x0,z0,x1,z1);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=False;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=4;c.diffuse_bounces=2;c.glossy_bounces=2;c.transparent_max_bounces=6;c.sample_clamp_indirect=3;c.sample_clamp_direct=12;c.use_light_tree=True;c.caustics_reflective=c.caustics_refractive=False
    s.render.resolution_x=round((x1-x0)*pm);s.render.resolution_y=round((z1-z0)*pm);s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.5;s.render.use_persistent_data=False
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(x1-x0,z1-z0);c.clip_end=120;o=bpy.data.objects.new('c',c);o.location=((x0+x1)/2,-(z0+z1)/2,80);s.collection.objects.link(o);s.camera=o;s.render.filepath=os.path.abspath(sai);bpy.ops.render.render(write_still=True);print('FEITO',sai,flush=True)
EXTRA={};ICO=[]
if __name__=='__main__':
    a=sys.argv;render(a[1],*map(float,a[2:6]),float(a[6]),int(a[7]) if len(a)>7 else 8)
