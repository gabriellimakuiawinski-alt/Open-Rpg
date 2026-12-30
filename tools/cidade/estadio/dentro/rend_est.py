"""rend_est.py andar saida.png x0 y0 x1 y1 px_por_quadrado [amostras] [q]   (quadrados)"""
import sys,os;BASE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,BASE);os.chdir(BASE)
import inspect
from rend import *
import rend,estadio as E
exec(inspect.getsource(rend.manchas).replace('range(150)','range(0)'),globals())
def luz(C,D,x0,x1,kl=2.3):
    sc=bpy.context.scene;wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];bg.inputs[0].default_value=(.86,.84,.8,1);bg.inputs[1].default_value=.95
    def ponto(x,y,z,c,e,r=.12,tipo='POINT'):
        l=bpy.data.lights.new('l',tipo);l.energy=e;l.color=SR(np.array(c))
        if tipo=='POINT':l.shadow_soft_size=r
        else:l.shape='DISK';l.size=r*2;l.spread=2.6
        o=bpy.data.objects.new('l',l);o.location=(x,-z,y);sc.collection.objects.link(o);o.visible_camera=False
    s=bpy.data.lights.new('sol','SUN');s.energy=1.3;s.angle=.18;s.color=(1,.92,.8);o=bpy.data.objects.new('sol',s);o.rotation_euler=(math.radians(26),math.radians(-24),0);sc.collection.objects.link(o)
    for s in D['salas']:
        nx=max(1,round(s['w']/(5.2 if not s['id'].startswith('corr') else 6.2)));ny=max(1,round(s['h']/5)) if s['h']>5 else 1
        for i in range(nx):
            for j in range(ny):
                x,y=s['x']+(i+.5)*s['w']/nx,s['y']+(j+.5)*s['h']/ny
                if not x0-7<x<x1+7:continue
                q=hx(s['luz']);q=q*.75+.25*np.array([1,.9,.75]) if s['luz']!='#cfe8e0' else q;f=.62 if not s['id'].startswith('esc') else .42
                ponto(E.wx(x),3.25,E.wz(y),q,(46 if s['luz']=='#cfe8e0' else 78)*f*kl*((4.3 if s['w']>3 else 3.2)/4.2)**1.2*1.3,.3,'AREA')
    if D['fl']==0:
        for i in range(8):
            x=3+i*8
            if x0-7<x<x1+7:ponto(E.wx(x),4.2,E.wz(-1.7),(.95,.93,.86),190,.6,'AREA')
        if x0-7<31<x1+7:ponto(E.wx(31),4.5,E.wz(21.7),(1,.96,.86),170,.6,'AREA')
    if D['fl']==2:
        for i in range(9):
            x=3.5+i*7
            if x0-7<x<x1+7:ponto(E.wx(x),4.5,E.wz(12.3),(.95,.94,.88),90,.6,'AREA')
    for p in C.luz:ponto(*p,(1,.72,.4),9*kl,.05)
    for x,y,z in C.uv:ponto(x,y+.12,z,(.5,.2,1),15*kl,.08)
def faz(id,sai,x0,y0,x1,y1,px,spp=8,q=.7):
    bpy.ops.wm.read_factory_settings(use_empty=True);MATS.clear();C,D=E.monta(id,q,x0-1.5,x1+1.5);E.sujeira(C,D,x0,x1);manchas(C)
    for (t,m),l in C.d.items():obj(t+'|'+m,m,l)
    luz(C,D,x0,x1);oclusores(C);s=cycles(spp,round((x1-x0)*px),round((y1-y0)*px));topo(E.wx(x0),E.wz(y0),E.wx(x1),E.wz(y1));s.render.filepath=os.path.abspath(sai);bpy.ops.render.render(write_still=True);print('FEITO',sai,flush=True)
if __name__=='__main__':
    a=sys.argv;faz(a[1],a[2],*map(float,a[3:7]),float(a[7]),int(a[8]) if len(a)>8 else 8,float(a[9]) if len(a)>9 else .7)
