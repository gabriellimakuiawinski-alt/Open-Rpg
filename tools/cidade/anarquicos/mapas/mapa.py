"""mapa.py nivel(patio|f0|f1|f2|sub) saida.png x0 z0 x1 z1 px_por_metro [amostras]: base dos Anárquicos vista de cima no Blender,
com os materiais e os objetos da skill mapas-rpg-realista."""
import sys,os,json,math,random,hashlib,inspect;BASE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,BASE);os.chdir(BASE)
import numpy as np
from rend import *
import rend,modelos as MO,moveis as MV,moveis2,moveis3,moveis4,moveis5
import planos as PL
from kit import TAM
T=MO.T
MAT.update({'terra':(1,0,.6),'pele':(.6,0,.1)});IMG.update({'terra':'concreto','pele':'liso'})
LIN=lambda c:np.where(np.asarray(c)<=.0031308,np.asarray(c)*12.92,1.055*np.maximum(np.asarray(c),1e-6)**(1/2.4)-.055)
def carrega(niv):
    n='sub' if niv=='sub' else 'sup';J=json.load(open(f'ex/{n}.json'));B=np.memmap(f'ex/{n}.bin','u1','r');f=lambda r,t='f4':np.frombuffer(B,t,r[1],r[0]) if r else None
    return n,J,f
def mapamat(k,C,E):
    """material da skill para cada peça"""
    if k in('box','cil','cone','ico','cil2','tubo','cilt','cab','dente','cunha'):
        mx=C.max(1);mn=C.min(1);sat=(mx-mn)/np.maximum(mx,1e-4);r,g,b=C.T;Es=np.sort(E,1);o=np.full(len(C),'lata',object)
        o[(r>g*1.12)&(g>b*1.15)&(sat>.35)&(sat<.93)&(r<.55)]='madeira_gasta';ne=sat<.22;o[ne&(Es[:,1]<.35)]='metal';o[ne&(Es[:,1]>=.35)]='concreto'
        if k=='ico':o[:]='liso'
        if k=='cil2':o[:]='madeira_gasta'
        return o
    q={'ond':'onda','tab':'madeira_gasta','pano':'tecido','tenda':'tecido','domo':'tecido','tij':'concreto','conc':'concreto','asf':'asfalto','azu':'azulejo','pis':'laje','terra':'terra','pneu':'couro','lq':'emite','lf':'emite','luv':'emite_uv','brasa':'emite_brasa','vidA':'liso','vid0':'liso','vid1':'liso','rosa':'liso','rama':'folha','tufo':'folha','couve':'folha','rolo':'metal','serra':'metal','aro':'metal'}
    return np.full(len(C),q.get(k,'concreto'),object)
_mt=rend.material
def material(n):
    if n=='emite_brasa':
        m=bpy.data.materials.new(n);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Emission Color'].default_value=(1,.22,.03,1);p.inputs['Emission Strength'].default_value=2.6;return m
    if n.startswith('arte:'):
        m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;p=N['Principled BSDF'];i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(BASE+'/ex/'+n[5:],check_existing=True);L.new(i.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.85
        # tinta gasta: falha onde o ruído é alto
        no=N.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=5;no.inputs['Detail'].default_value=8;no.inputs['Roughness'].default_value=.75;g=N.new('ShaderNodeNewGeometry');L.new(g.outputs['Position'],no.inputs['Vector']);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.36;r.inputs[2].default_value=.52;r.inputs[3].default_value=.25;r.inputs[4].default_value=.95;L.new(no.outputs[0],r.inputs[0]);q=N.new('ShaderNodeMath');q.operation='MULTIPLY';L.new(i.outputs[1],q.inputs[0]);L.new(r.outputs[0],q.inputs[1]);L.new(q.outputs[0],p.inputs['Alpha']);return m
    if n in('laje','terra','onda','asfalto'):
        m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;p=N['Principled BSDF'];at=N.new('ShaderNodeAttribute');at.attribute_name='Cor';g=N.new('ShaderNodeNewGeometry')
        def rui(e,d=7,r=.65,dist=0):q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=e;q.inputs['Detail'].default_value=d;q.inputs['Roughness'].default_value=r;q.inputs['Distortion'].default_value=dist;L.new(g.outputs['Position'],q.inputs['Vector']);return q.outputs[0]
        def fx(x,a,b,c,d):q=N.new('ShaderNodeMapRange');[setattr(q.inputs[k],'default_value',v) for k,v in((1,a),(2,b),(3,c),(4,d))];L.new(x,q.inputs[0]);return q.outputs[0]
        def ma(op,a,b=None):
            q=N.new('ShaderNodeMath');q.operation=op
            for k,v in((0,a),(1,b)):
                if v is None:continue
                if isinstance(v,(int,float)):q.inputs[k].default_value=v
                else:L.new(v,q.inputs[k])
            return q.outputs[0]
        def vezes(c,f):
            e=N.new('ShaderNodeCombineColor');[L.new(f,e.inputs[k]) for k in range(3)];x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L.new(c,x.inputs[6]);L.new(e.outputs[0],x.inputs[7]);return x.outputs[2]
        c=at.outputs['Color'];b=N.new('ShaderNodeBump')
        if n=='onda':
            u=N.new('ShaderNodeUVMap');sp=N.new('ShaderNodeSeparateXYZ');L.new(u.outputs[0],sp.inputs[0]);w=ma('SINE',ma('MULTIPLY',sp.outputs[0],2*math.pi/.19));fe=rui(1.6,4,.72);c=vezes(c,fx(w,-1,1,.62,1.12));c=vezes(c,fx(fe,.35,.68,.6,1.25));x=N.new('ShaderNodeMix');x.data_type='RGBA';L.new(fx(rui(.9,5,.78),.52,.66,0,.75),x.inputs[0]);L.new(c,x.inputs[6]);x.inputs[7].default_value=(.13,.055,.025,1);L.new(x.outputs[2],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.62;p.inputs['Metallic'].default_value=.12;b.inputs['Strength'].default_value=.9;b.inputs['Distance'].default_value=.03;L.new(w,b.inputs['Height'])
        else:
            a=rui(.13,2,.6);q=rui(.75,4,.72);f=rui(6,4,.72);gr=rui(46,1,.7);c=vezes(c,fx(a,.32,.68,.78,1.2));c=vezes(c,fx(q,.3,.7,.7,1.25));c=vezes(c,fx(f,.3,.7,.76,1.2));c=vezes(c,fx(gr,.3,.7,.72 if n!='laje' else .86,1.3 if n!='laje' else 1.12))
            h=ma('ADD',ma('MULTIPLY',f,1.),ma('MULTIPLY',gr,.5))
            if n!='terra': # trincas
                vo=N.new('ShaderNodeTexVoronoi');vo.feature='DISTANCE_TO_EDGE';vo.inputs['Scale'].default_value=.33;mv=N.new('ShaderNodeVectorMath');mv.operation='ADD';nn=N.new('ShaderNodeTexNoise');nn.inputs['Scale'].default_value=.9;nn.inputs['Detail'].default_value=3;L.new(g.outputs['Position'],nn.inputs['Vector']);sc=N.new('ShaderNodeVectorMath');sc.operation='SCALE';sc.inputs[3].default_value=1.7;L.new(nn.outputs[1],sc.inputs[0]);L.new(g.outputs['Position'],mv.inputs[0]);L.new(sc.outputs[0],mv.inputs[1]);L.new(mv.outputs[0],vo.inputs['Vector']);tr=fx(vo.outputs['Distance'],.0,.011,.35,1);on=fx(rui(.21,1),.47,.55,1,0);t2=ma('MAXIMUM',tr,on);c=vezes(c,t2);h=ma('ADD',h,ma('MULTIPLY',t2,.8))
            else:
                vo=N.new('ShaderNodeTexVoronoi');vo.inputs['Scale'].default_value=7;L.new(g.outputs['Position'],vo.inputs['Vector']);so=N.new('ShaderNodeSeparateColor');L.new(vo.outputs['Color'],so.inputs[0]);pe=ma('MULTIPLY',fx(vo.outputs['Distance'],.14,.27,1,0),fx(so.outputs[0],.8,.84,0,1));x=N.new('ShaderNodeMix');x.data_type='RGBA';L.new(pe,x.inputs[0]);L.new(c,x.inputs[6]);x.inputs[7].default_value=(.115,.095,.07,1);c=x.outputs[2];h=ma('ADD',h,pe)
            L.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.93;b.inputs['Strength'].default_value=.6 if n!='terra' else .9;b.inputs['Distance'].default_value=.014 if n=='laje' else .035;L.new(h,b.inputs['Height'])
        L.new(b.outputs[0],p.inputs['Normal']);return m
    return _mt(n)
rend.material=material
def junta(nome,mat,l):
    V=[];N=[];U=[];C=[];F=[];n=0
    for v,nn,u,c,f in l:V.append(v);N.append(nn);U.append(u);C.append(c);F.append(f+n);n+=len(v)
    V,N,U,C,F=map(np.concatenate,(V,N,U,C,F));b3=lambda a:np.stack([a[:,0],-a[:,2],a[:,1]],1)
    me=bpy.data.meshes.new(nome);me.vertices.add(len(V));me.vertices.foreach_set('co',b3(V).astype('f').ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.astype('i').ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,F.size,3,dtype='i'));me.update(calc_edges=True)
    uv=me.uv_layers.new(name='UV');uv.data.foreach_set('uv',U[F.ravel()].astype('f').ravel());a=me.color_attributes.new('Cor','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.concatenate([np.clip(C,0,1),np.ones((len(C),1))],1).astype('f').ravel())
    me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.normals_split_custom_set_from_vertices(b3(N).astype('f'))
    if mat not in MATS:MATS[mat]=material(mat)
    me.materials.append(MATS[mat]);o=bpy.data.objects.new(nome,me);bpy.context.scene.collection.objects.link(o)
FORA=('te_','al_','at_','front','portal','rosa','dente','cunha')
def pecas(niv,J,f,x0,z0,x1,z1):
    P={};Y=-5.7 if niv=='sub' else .14;teto=Y+(2.6 if niv=='sub' else 2.85);sombra=0 if niv!='patio' else 1
    fb=PL.FAB[int(niv[1])] if niv[0]=='f' else None
    for o in J['objs']:
        k=o['k']
        if fb and(o['u']=='telhado' or k.startswith(FORA)):continue
        g=J['geos'][o['g']];v=f(g['p']).reshape(-1,3);nn=f(g['n']).reshape(-1,3);ix=f(g['ix'],'u4');ix=ix.reshape(-1,3) if ix is not None else np.arange(len(v)).reshape(-1,3)
        gc=f(g['c']);gc=gc.reshape(-1,3) if gc is not None and gc.size==v.size else np.ones((len(v),3));M=f(o['m']).reshape(-1,4,4);A=M[:,:3,:3];t=M[:,3,:3];C=f(o['c']).reshape(-1,3);E=np.linalg.norm(A,axis=2);mi,ma=v.min(0),v.max(0);ext=E*(ma-mi)
        W8=np.array([[x,y,z] for x in(mi[0],ma[0]) for y in(mi[1],ma[1]) for z in(mi[2],ma[2])]);W=np.einsum('kj,ijl->ikl',W8,A)+t[:,None];lo,hi=W.min(1),W.max(1)
        alt=np.clip(hi[:,1],0,60)*sombra;d=(hi[:,0]+alt*.36>x0)&(lo[:,0]<x1)&(hi[:,2]+alt*.42>z0)&(lo[:,2]<z1)
        if niv!='patio':
            d&=lo[:,1]<teto;alto=hi[:,1]-lo[:,1]
            if niv=='sub':
                if k in('tij','conc','azu'):d&=~((alto>3.4)&(hi[:,1]>Y+3.4))
                d&=~((alto>3.4)&(k=='box')&(np.minimum(hi[:,0]-lo[:,0],hi[:,2]-lo[:,2])<.12)&False)
            else:
                u=np.abs(t[:,0]-fb[0])-fb[2]/2;w=np.abs(t[:,2]-fb[1])-fb[3]/2;q=np.maximum(u,w);por=(niv=='f1')&(np.abs(t[:,0]-8)<13.5)&(t[:,2]>20)&(t[:,2]<37.5);d&=(q<.7)|por
                if k in('tij','conc','vidA','vid0','vid1','pir'):d&=~((q>-1.5)&(alto>.7)&~((alto<1.2)&por))
        if not d.any():continue
        A,t,C,E,ext=A[d],t[d],C[d],E[d],ext[d];cl=mapamat(k,C,ext)
        if k=='conc':cl[(ext[:,1]<.7)&(np.minimum(ext[:,0],ext[:,2])>2.2)]='laje'
        if k in('pis','conc','asf','terra'):C=C*(.62 if k!='pis' else .55)
        if k=='brasa':C=np.ones_like(C)
        if k in('lq','lf'):C=C*np.array([1,.8,.5]) if k=='lq' else C*np.array([.85,.95,1])
        if k=='luv':C=np.tile([[.3,.1,1.]],(len(C),1))
        if k in('vid0','vid1'):C=C*.12
        if k=='vidA':C=C*np.array([.55,.38,.16])
        for mt in set(cl):
            s=cl==mt;a,tt,c,e,ex=A[s],t[s],C[s],E[s],ext[s];tm=TAM.get(mt,3.2 if mt=='terra' else 1.2)
            for i in range(0,len(a),3000):
                aa,ti,ci,ei,xi=a[i:i+3000],tt[i:i+3000],c[i:i+3000],e[i:i+3000],ex[i:i+3000];K=len(aa)
                ti=ti+np.stack([0*ti[:,0],.007*np.modf(np.abs(ti[:,0]*3.17+ti[:,2]*7.31+ti[:,1]*1.7))[0],0*ti[:,0]],1)
                if mt in('terra','asfalto'):ti=ti+np.stack([0*ti[:,0],.012*np.modf(np.abs(ti[:,0]*3.17+ti[:,2]*7.31))[0],0*ti[:,0]],1)
                V=np.einsum('kj,ijl->ikl',v,aa)+ti[:,None];Nn=np.einsum('kj,ijl->ikl',nn,aa/np.maximum(ei,1e-6)[:,:,None]**2);Nn/=np.maximum(np.linalg.norm(Nn,axis=2,keepdims=True),1e-9)
                L=v[None]*ei[:,None];ax=np.abs(nn).argmax(1);U=np.zeros((K,len(v),2));lg=xi.argmax(1);of=np.stack([np.sin(ti[:,0]*7.1+ti[:,2]*3.3),np.cos(ti[:,2]*5.7+ti[:,0])],1)*3
                gr=xi.max(1)>7 # peça grande: textura presa ao mundo
                for q in range(3):
                    a1,a2=[z for z in range(3) if z!=q];w=ax==q
                    if not w.any():continue
                    tr=(lg==a2)[:,None];U[:,w,0]=np.where(tr,L[:,w,a2],L[:,w,a1]);U[:,w,1]=np.where(tr,L[:,w,a1],L[:,w,a2])
                U=U/tm+of[:,None]
                if mt=='onda':U=np.stack([np.broadcast_to(L[...,0],(K,len(v))),np.broadcast_to(L[...,2],(K,len(v)))],-1)+of[:,None]
                if gr.any() and mt!='onda':U[gr]=np.stack([V[gr][...,0],-V[gr][...,2]],-1)/tm
                F=(ix[None]+np.arange(K)[:,None,None]*len(v)).reshape(-1,3);P.setdefault(mt,[]).append((V.reshape(-1,3),Nn.reshape(-1,3),U.reshape(-1,2),(ci[:,None]*gc[None]).reshape(-1,3),F))
    for mt,l in P.items():junta('p_'+mt,mt,l)
def artes(niv,n,J,f,x0,z0,x1,z1):
    Y=-5.7 if niv=='sub' else .14
    for q,a in enumerate(J['artes']):
        if niv[0]=='f' and a['u']=='telhado':continue
        g=J['geos'][a['g']];v=f(g['p']).reshape(-1,3).copy();nn=f(g['n']).reshape(-1,3);u=f(g['uv']).reshape(-1,2);F=f(g['ix'],'u4').reshape(-1,3);c=v[F].mean(1);lo=v[F].min(1);hi=v[F].max(1);d=(hi[:,0]>x0-1)&(lo[:,0]<x1+1)&(hi[:,2]>z0-1)&(lo[:,2]<z1+1)
        if niv!='patio':
            d&=c[:,1]<Y+2.6
            if niv[0]=='f':fb=PL.FAB[int(niv[1])];d&=(np.maximum(np.abs(c[:,0]-fb[0])-fb[2]/2,np.abs(c[:,2]-fb[1])-fb[3]/2)<-.9)
        if d.any():v[:,1]+=.012*(nn[:,1]>.7);junta('arte%d'%q,'arte:%s_a%d.png'%(n,a['im']),[(v,nn,u,np.ones((len(v),3)),F[d])])
CORES=['#7a5638','#5a6a62','#6d7f86','#7a3a32','#4a4d50','#5f6b48'];PANO=['#7a3a32','#3a3f46','#8a7a5a','#5a3a55','#8a7440','#4d5f78','#5b6b4a','#6b2a28'];VAR={}
def objetos(J,niv,x0,z0,x1,z1,q):
    from mathutils import Matrix
    col=bpy.context.scene.collection;PM=np.array([[1,0,0],[0,0,-1],[0,1,0]],float);nt=0
    for i,t in enumerate(J['troca']):
        M=np.array(t['m'],float).reshape(4,4);x,y,z=M[3,:3];R=max(t['w'],t['d'])
        if not(x0-R<x<x1+R and z0-R<z<z1+R):continue
        if niv[0]=='f':
            fb=PL.FAB[int(niv[1])]
            if max(abs(x-fb[0])-fb[2]/2,abs(z-fb[1])-fb[3]/2)>0:continue
        h=int(hashlib.md5(('%.1f %.1f'%(x,z)).encode()).hexdigest()[:8],16);var=h%3;p={k:v for k,v in t['p'].items()}
        for k,v in list(p.items()):
            if v=='?':p[k]=PANO[h//7%len(PANO)] if k=='cobertor' or t['n']=='sofa' else (h//5%7 if k=='manta' else CORES[h//11%len(CORES)] if t['n']!='barril' else ['#3a6090','#4f6b52','#8f3a30','#37506e','#8a6a3a'][h//3%5])
        w=round(t['w']*5)/5 if t['n'] in('rack','painel_armas','rack_armas','mesa','banco_vest','sacos_areia') else t['w'];ch=(t['n'],round(w,2),round(t['d'],2),json.dumps(p,sort_keys=True),var)
        if ch not in VAR:
            C=Cena(q);C.luz=[];C.manchas=[];C.uv=[];C.oclu=[];C.rng.seed(h%9973);random.seed(h%997)
            try:
                if t['n'][:2]=='f:':getattr(MV,t['n'][2:])(C)
                else:T[t['n']](C,w,t['d'],{'sala':'zz','h':2,**p})
            except Exception as e:print('falhou',t['n'],w,t['d'],p,repr(e)[:120])
            ms=[]
            for (tg,m),l in C.d.items():
                o=rend.obj('v',m,l);ms.append(o.data);bpy.data.objects.remove(o)
            VAR[ch]=ms
        k=np.array(t['k'],float);k[0]*=t['w']/w;A=(M[:3,:3].T)@np.diag(k);m=PM@A@PM.T;X=np.eye(4);X[:3,:3]=m;X[:3,3]=(x,-z,y)
        for me in VAR[ch]:o=bpy.data.objects.new('t',me);o.matrix_world=Matrix(X);col.objects.link(o)
        nt+=1
    print('objetos',nt,'modelos',len(VAR),flush=True)
def paredes(niv,x0,z0,x1,z1):
    C=Cena(1.);C.tag='par'
    if niv=='sub':S=PL.subsolo();Y,H,TH=-5.7,2.5,.5;pil=[];tor=[];cor='#8a7f72'
    else:S,pil=PL.fabrica(int(niv[1]));Y,H,TH=.0,3.0,.85;tor=PL.torres(int(niv[1]));cor='#7d5a4c'
    for a,b,c,d,t in S:
        if max(a,c)<x0-2 or min(a,c)>x1+2 or max(b,d)<z0-2 or min(b,d)>z1+2:continue
        L=math.hypot(c-a,d-b);C.rng.seed(int(abs(a*31+b*17)*10)%99991);C.push((a+c)/2,Y,(b+d)/2,-math.atan2(d-b,c-a));e=TH if t=='parede' else 0
        if t=='parede':C.b(0,-.1,0,L+(TH*.98 if niv=='sub' else 0),H+.1,TH,cor,'reboco',r=.03,var=.03);C.b(0,H-.01+(.006 if abs(d-b)>abs(c-a) else 0)+.0013*C.rng.random(),0,L+(TH if niv=='sub' else .02),.03,TH+.02,'#26241f','concreto',r=.004,seg=1,var=.02)
        elif t=='janela':
            C.b(0,-.1,0,L+.02,1.45,TH,'#8f897e','concreto',r=.02);C.b(0,1.35,0,L,.05,TH+.2,'#a49d90','concreto',r=.01)
            for s in(-1,1):C.b(s*(L/2-.04),1.4,-.05,.08,H-1.4,.12,'#3a3633','metal')
            C.b(0,H-.08,-.05,L,.08,.12,'#3a3633','metal')
            for k in range(C.rng.randint(1,4)):C.b(C.rng.uniform(-L*.4,L*.4),1.42,C.rng.uniform(-.2,.2),C.rng.uniform(.1,.4),.012,C.rng.uniform(.05,.2),'#9fb4b0','cromo',ry=C.rng.uniform(0,3))
        elif niv!='sub':
            C.b(0,-.06,0,L,.12,TH+.3,'#5a5650','concreto',r=.01)
            if t=='portao':
                for k in range(int(L/.5)):C.b(-L/2+.25+k*.5,.062,TH*.5,.26,.006,.16,'#b8922e' if k%2 else '#22211f','pintada',r=.001,seg=1)
            else:C.push(-L/2,0,.1,-1.0);C.b(L/2,.05,0,L-.05,2.2,.07,'#5a4636','madeira_gasta');C.pop()
        C.pop()
    for a,b,l in pil:
        if x0-2<a<x1+2 and z0-2<b<z1+2:o=dict(S=(0,1),N=(0,-1),L=(1,0),O=(-1,0))[l];C.b(a+o[0]*.3,-.1,b+o[1]*.3,1.2,H+.25,1.2,'#94705e','reboco',r=.04);C.b(a+o[0]*.3,H+.15,b+o[1]*.3,1.3,.1,1.3,'#9a9388','concreto',r=.02)
    for a,b,w in tor:
        if x0-9<a<x1+9 and z0-9<b<z1+9:C.b(a,-.1,b,w,H+.2,w,cor,'reboco',r=.04);C.b(a,H+.09,b,w-.9,.03,w-.9,'#201e1a','concreto',r=.01)
        for s in(-1,1):
            for q in(-1,1):C.b(a+s*w/2,-.1,b+q*w/2,1.3,H+.5,1.3,'#94705e','reboco',r=.04)
    for (tg,m),l in C.d.items():rend.obj('w_'+m,m,l)
def luz(niv,J,x0,z0,x1,z1):
    sc=bpy.context.scene;wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];Y=-5.7 if niv=='sub' else .14
    amb,cor,sol,ang=dict(patio=(1.35,(.7,.76,.88),3.3,(23,-19))).get(niv,(1.15 if niv=='sub' else 1.2,(.86,.84,.8),1.0 if niv=='sub' else 1.3,(14,-12)));bg.inputs[0].default_value=(*cor,1);bg.inputs[1].default_value=amb
    s=bpy.data.lights.new('sol','SUN');s.energy=sol;s.angle=.05 if niv=='patio' else .3;s.color=(1,.86,.68) if niv=='patio' else (1,.93,.82);o=bpy.data.objects.new('sol',s);o.rotation_euler=(math.radians(ang[0]),math.radians(ang[1]),0);sc.collection.objects.link(o)
    COR=dict(q=(1,.63,.32),f=(.8,.92,1),uv=(.32,.1,1),fogo=(1,.42,.12),r=(1,.14,.09),v=(.3,1,.5),m=(1,.2,.6));n=0
    for l in J['luz']:
        x,y,z=l['p'];r=l['r']
        if l['i']<=0 or not(x0-r<x<x1+r and z0-r<z<z1+r):continue
        if niv!='patio' and y>Y+9:continue
        a=bpy.data.lights.new('l','POINT');k=dict(patio=1.,sub=2.6).get(niv,3.);a.energy=(1 if niv=='patio' or l['t'] not in('fogo','m') else .34)*dict(q=120,f=95,uv=170,fogo=260,r=60,v=80,m=70)[l['t']]*l['i']*(r/9)**1.3*k;a.color=COR[l['t']];a.shadow_soft_size=.3;b=bpy.data.objects.new('l',a);b.location=(x,-z,min(y,Y+3.1) if niv!='patio' else y+.3);b.visible_camera=False;sc.collection.objects.link(b);n+=1
    print('luzes',n,flush=True)
def chao(J,x0,z0,x1,z1):
    h=np.array(J['hgt']['h']);nx,nz=J['hgt']['n'];G=h.reshape(nz+1,nx+1);W2,D2=140,284
    def H(x,z):
        a=np.clip((x+W2)/(2*W2)*nx,0,nx-1e-6);b=np.clip((z+D2)/(2*D2)*nz,0,nz-1e-6);i=a.astype(int);j=b.astype(int);p=a-i;q=b-j;return (G[j,i]*(1-p)+G[j,i+1]*p)*(1-q)+(G[j+1,i]*(1-p)+G[j+1,i+1]*p)*q
    u=np.arange(x0-3,x1+3.01,.4);v=np.arange(z0-3,z1+3.01,.4);X,Z=np.meshgrid(u,v);Yy=H(X,Z);V=np.stack([X,Yy,Z],-1).reshape(-1,3);I=np.arange(X.size).reshape(X.shape);a,b,c,d=[q.ravel() for q in(I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:])];cx=(V[a]+V[c])/2;ok=~((abs(cx[:,0]+61)<4.6)&(abs(cx[:,2]-61)<11.4));F=np.concatenate([np.stack([a,b,c],1)[ok],np.stack([a,c,d],1)[ok]])
    n=Ruido(7,f=.12);m=Ruido(9,f=.5);g=np.clip(n(V[:,0],V[:,2])*1.3+.5,0,1)[:,None];C=np.array([.12,.085,.055])*(1-g)+np.array([.068,.066,.032])*g;C=C*(1+.35*m(V[:,0],V[:,2])[:,None]);junta('chao','terra',[(V,np.tile([[0,1,0.]],(len(V),1)),np.stack([V[:,0],-V[:,2]],1)/3.2,C,F)])
def fundo(niv,x0,z0,x1,z1):
    """piso das fábricas por baixo da laje do modelo"""
    if niv=='sub':
        C=Cena();C.tag='pi'
        for a,b,c,d,co in((-44,-209,-35,-205.9,'#575247'),(35,26.5,50,34.5,'#4a3524')):C.b((a+c)/2,-5.96,(b+d)/2,c-a,.235,d-b,co,'laje' if co[1]=='5' else 'madeira_gasta',r=.004)
        for (t,m),l in C.d.items():rend.obj('fu',m,l)
        return
    if niv[0]!='f':return
    fb=PL.FAB[int(niv[1])];C=Cena();C.tag='pi';a,b,c,d=max(x0-3,fb[0]-fb[2]/2-.6),max(z0-3,fb[1]-fb[3]/2-.6),min(x1+3,fb[0]+fb[2]/2+.6),min(z1+3,fb[1]+fb[3]/2+.6)
    if niv=='f1' and z1>24:C.b(8,-.3,29.8,27.5,.355,12.5,'#575247','laje',r=.01)
    C.b((a+c)/2,-.3,(b+d)/2,c-a,.36,d-b,'#575247','laje',r=.01)
    for (t,m),l in C.d.items():rend.obj('fu',m,l)
exec(inspect.getsource(rend.manchas).replace('range(150)','range(0)'),globals())
def sujeira(niv,x0,z0,x1,z1,q):
    C=Cena(q);C.tag='suj';C.luz=[];C.uv=[];C.oclu=[];C.manchas=[];Y=-5.7 if niv=='sub' else .152;g=6
    for i in range(int(x0//g)-1,int(x1//g)+2):
        for j in range(int(z0//g)-1,int(z1//g)+2):
            r=random.Random(i*7919+j*104729);x,z=(i+r.random())*g,(j+r.random())*g;mancha=((x,0,z),r.uniform(.8,3.4),r.uniform(.7,2.8),r.choice(['#241c14','#1a1512','#3a3022','#2c2a20','#3a1410' if r.random()<.35 else '#1c1814']),r.uniform(.16,.42))
            if niv=='patio':C.manchas.append(mancha);continue
            if niv[0]=='f':
                fb=PL.FAB[int(niv[1])]
                if max(abs(x-fb[0])-fb[2]/2,abs(z-fb[1])-fb[3]/2)>-1.5:continue
            elif not dentro(x,z):continue
            C.manchas.append(mancha);t=r.random();C.M=[np.eye(4)];C.push(x,Y,z,r.uniform(0,6));C.rng.seed(i*31+j)
            if t<.13:T['papel_chao'](C,1.8,1.2,{'sala':'zz'})
            elif t<.24:T['poca'](C,1.0,.6,{'sala':'zz','tipo':r.choice(['oleo','agua'])})
    for (t,m),l in C.d.items():rend.obj('s_'+m,m,l)
    ant=set(bpy.data.objects);C.manchas=[((c[0],0,c[2]),w,d,co,a) for c,w,d,co,a in C.manchas];manchas(C)
    for o in bpy.data.objects:
        if o not in ant:o.location.z+=Y+.004
def dentro(x,z):
    S=json.load(open('ex/sub.json'))['S'] if not DS else DS
    if not DS:DS.extend(S)
    return any(s['x0']+1<x<s['x1']-1 and s['z0']+1<z<s['z1']-1 for s in S if s['id']!='assembleia')
DS=[]
def monta(niv,x0,z0,x1,z1,q):
    bpy.ops.wm.read_factory_settings(use_empty=True);MATS.clear();VAR.clear();n,J,f=carrega(niv)
    pecas(niv,J,f,x0,z0,x1,z1);artes(niv,n,J,f,x0,z0,x1,z1);objetos(J,niv,x0,z0,x1,z1,q)
    if niv=='patio':chao(J,x0,z0,x1,z1)
    else:paredes(niv,x0,z0,x1,z1);fundo(niv,x0,z0,x1,z1)
    if niv!='patio':sujeira(niv,x0,z0,x1,z1,q)
    luz(niv,J,x0,z0,x1,z1)
def render(niv,sai,x0,z0,x1,z1,pm,spp=8,q=.7):
    monta(niv,x0,z0,x1,z1,q);s=cycles(spp,round((x1-x0)*pm),round((z1-z0)*pm));c=s.cycles;c.max_bounces=3;c.diffuse_bounces=1;c.glossy_bounces=1;c.transparent_max_bounces=6;c.use_light_tree=True;c.use_adaptive_sampling=False;s.render.film_transparent=niv!='patio'
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.55
    o=topo(x0,z0,x1,z1);o.location.z=130 if niv=='patio' else 30;o.data.clip_end=200;s.render.image_settings.color_mode='RGB' if niv=='patio' else 'RGBA';s.render.filepath=os.path.abspath(sai);bpy.ops.render.render(write_still=True);print('FEITO',sai,flush=True)
if __name__=='__main__':
    a=sys.argv;render(a[1],a[2],*map(float,a[3:7]),float(a[7]),int(a[8]) if len(a)>8 else 8)
