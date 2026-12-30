"""lote 5: base armada e estádio (barreiras, armas pesadas, ringue, estande de tiro, picape)"""
from moveis4 import *
VD='#4e5636';AC='#2e3234'
def metra(C,y=0,esc=1.):
    """metralhadora pesada no tripé, cano para +z"""
    C.push(0,y,0,k=esc);[C.tubo([(0,.62,0),(x,.02,z)],.022,'#4a4f46','metal',8) for x,z in((-.42,-.3),(.42,-.3),(0,.55))];C.cil(0,.58,0,.06,.08,'#3c413a','metal',seg=14)
    C.b(0,.66,-.1,.13,.14,.62,AC,'metal',r=.012);C.b(0,.79,-.12,.1,.03,.4,'#3e4446','metal',r=.008);C.tubo([(0,.74,.2),(0,.74,1.02)],.027,AC,'metal',10);C.lat(0,.74,.22,[(.04,0),(.045,.02),(.045,.42),(.035,.45)],'#3a3f41','metal',seg=14,rx=PI/2);[C.lat(0,.74,.27+i*.07,[(.048,0),(.048,.02)],'#23272a','metal',seg=12,rx=PI/2) for i in range(6)];C.lat(0,.74,1.0,[(.03,0),(.04,.02),(.04,.09),(.02,.1)],'#22262a','metal',seg=12,rx=PI/2)
    [C.tubo([(s*.05,.73,-.4),(s*.09,.75,-.54)],.014,'#5a4430','madeira',7) for s in(-1,1)];C.b(.21,.52,-.05,.2,.2,.32,'#5a633f','lata',r=.01);C.tubo([(.2,.72,-.05),(.13,.79,-.05),(.05,.77,-.05)],.022,'#b08f4a','cromo',7,4);[C.cil(.13+.02*i,.775-.008*i,-.09+(i%2)*.04,.008,.05,'#c9a250','cromo',seg=7) for i in range(5)];C.pop()
def carcacas(C,w,d,n=30):[C.tubo([(x,.006,z),(x+math.cos(a)*.035,.006,z+math.sin(a)*.035)],.006,'#c9a250','cromo',6) for x,z,a in[(C.rng.uniform(-w/2,w/2),C.rng.uniform(-d/2,d/2),C.rng.uniform(0,6.28)) for _ in range(n)]]
@m('metralhadora')
def _(C,w,d,p):
    """metralhadora no tripé com caixa de munição e cápsulas (1.1 x 1.8, cano para a frente)"""
    metra(C);carcacas(C,1.0,.9,18)
@m('sacos_areia')
def _(C,w,d,p):
    """mureta de sacos de areia (w livre, d .55; alt em fileiras, padrão 4)"""
    r=C.rng;n=max(1,round(w/.52));f=int(p.get('alt',4))
    for k in range(f):
        o=.13 if k%2 else -.13
        for i in range(n+(0 if k%2 else 0)):
            for j in ((-.13,.13) if k<f-1 else (0,)):C.macio(-w/2+(i+.5)*w/n+o*.8*(1 if i<n-1 or not k%2 else .2),k*.165,j,w/n*1.06,.2,.31,r.choice(['#96875f','#8c7d57','#a09168','#857a5c']),'tecido',e=.55,am=.05,ry=r.uniform(-.07,.07),nu=14,nv=9)
@m('ninho')
def _(C,w,d,p):
    """meia-lua de sacos de areia com metralhadora no meio (3 x 2.2)"""
    for a in (-62,-31,0,31,62):t=math.radians(a);C.push(math.sin(t)*1.18,0,math.cos(t)*1.0-.25,t);T['sacos_areia'](C,.72,.55,{'alt':3 if a==0 else 5});C.pop()
    C.push(0,0,-.32);metra(C,.0,1.);C.pop();C.push(-.75,0,-.65,.3);T['caixas_municao'](C,.6,.5,{});C.pop();C.push(0,0,-.8);carcacas(C,1.4,.5,34);C.pop()
@m('jersey')
def _(C,w,d,p):
    """barreira de concreto de estrada (w 2, d .6), listrada se listra=1"""
    w=w or 2;P=[(-.3,0),(-.3,.12),(-.13,.34),(-.09,.82),(.09,.82),(.13,.34),(.3,.12),(.3,0)]
    for (a,b),(e,f) in zip(P,P[1:]):C.malha(lambda u,v:((u-.5)*w,b+(f-b)*v,a+(e-a)*v),max(3,int(w/.2)),2,'#9d988c','concreto',cor=lambda u,v:.8+.2*np.sin(u*w*3+v)**2)
    for s in(-1,1):C.b(s*w/2,0,0,.02,.8,.2,'#8d887c','concreto',r=.004)
    if p.get('listra',1):[C.b(-w/2+.2+i*.4,.822,0,.2,.006,.17,'#b8922e' if i%2 else '#2a2a28','pintada',r=.001,seg=1) for i in range(int(w/.4))]
@m('ourico')
def _(C,w,d,p):
    """ouriço de trilhos contra carro (1.2 x 1.2)"""
    for a,b in(((-.55,.0,-.4),(.55,1.0,.4)),((.55,.0,-.4),(-.55,1.0,.4)),((0,.05,.62),(0,.95,-.62))):
        A_,B=np.array(a),np.array(b);C.tubo([A_,B],.05,'#6e4a36','metal',5);C.tubo([A_+[.05,0,.05],B+[.05,0,.05]],.03,'#7a5640','metal',5)
@m('arame')
def _(C,w,d,p):
    """rolo de arame farpado esticado (w livre, d .8)"""
    n=int(w/.2);t=np.linspace(0,1,n*12);C.tubo(np.stack([(t-.5)*w,.36+.33*np.sin(t*n*6.28),.34*np.cos(t*n*6.28)],1),.006,'#8f9494','metal',5)
    for i in range(int(w*9)):k=C.rng.random();a=k*n*6.28;C.b((k-.5)*w,.36+.33*math.sin(a),.34*math.cos(a),.07,.004,.012,'#b4b9b9','cromo',r=.001,ry=C.rng.uniform(0,3),seg=1)
@m('foguetes')
def _(C,w,d,p):
    """cavalete com lança-foguetes deitados e granadas-foguete (w 1.6-3, d .8)"""
    r=C.rng;[C.b(x,0,0,.07,.62,.7,'#5a4630','madeira_gasta',r=.006) for x in(-w*.36,w*.36)]
    for i in range(3):
        z=-.24+i*.24;C.push(r.uniform(-.05,.05),.64,z,PI if i%2 else 0);C.tubo([(-.48,.05,0),(.48,.05,0)],.05,VD,'lata',12);C.lat(-.48,.05,0,[(.05,0),(.085,.1),(.08,.1),(.03,0)],'#3c4232','metal',seg=14,rz=PI/2);C.b(.05,-.06,0,.05,.12,.03,'#5a4030','madeira',r=.01);C.b(-.12,-.05,0,.05,.1,.03,'#26282a','liso',r=.01);C.lat(.46,.05,0,[(.05,0),(.055,.05),(.05,.2),(.0,.34)],'#6a7048','lata',seg=14,rz=-PI/2);C.pop()
    for i in range(int(w/.17)):x=-w/2+.1+i*.17;C.tubo([(x,.05,-.2),(x,.05,.12)],.022,'#8a7a50','madeira',7);C.lat(x,.05,.1,[(.022,0),(.045,.05),(.045,.12),(0,.24)],'#5d6640','lata',seg=12,rx=PI/2)
@m('morteiro')
def _(C,w,d,p):
    """morteiro com bipé, placa e granadas em volta (1 x 1.2)"""
    C.cil(0,0,-.3,.24,.05,'#3c4232','metal',seg=20);C.tubo([(0,.05,-.3),(0,1.0,.25)],.055,VD,'metal',12);C.tubo([(0,1.0,.25),(0,1.02,.262)],.042,'#101010','liso',12);[C.tubo([(0,.7,.08),(s*.3,.0,.42)],.018,'#4a4f46','metal',7) for s in(-1,1)]
    for i in range(5):x=.32+(i%3)*.12;z=-.35+(i//3)*.16;C.lat(x,0,z,[(.02,0),(.03,.04),(.02,.1),(.045,.18),(.045,.26),(0,.36)],'#5d6640','lata',seg=12)
@m('granadas')
def _(C,w,d,p):
    """caixote aberto de granadas (.7 x .5)"""
    C.b(0,0,0,.7,.03,.5,VD,'madeira_gasta');[C.b(0,0,s*.24,.7,.24,.025,'#5a633f','madeira_gasta',r=.004) for s in(-1,1)];[C.b(s*.34,0,0,.025,.24,.5,'#5a633f','madeira_gasta',r=.004) for s in(-1,1)];C.b(0,.03,0,.64,.1,.44,'#b59d6a','trico',r=.01)
    for i in range(5):
        for j in range(3):x,z=-.25+i*.125,-.14+j*.14;C.lat(x,.12,z,[(0,0),(.035,.015),(.045,.05),(.035,.09),(.014,.1),(.014,.13),(0,.13)],'#4a5436','lata',seg=12);C.b(x+.015,.235,z,.05,.008,.014,'#a9adae','cromo',r=.002)
@m('holofote')
def _(C,w,d,p):
    """holofote em tripé apontado para a frente (.8 x .8), acende"""
    [C.tubo([(0,1.1,0),(x,0,z)],.018,'#3c4144','metal',7) for x,z in((-.35,-.25),(.35,-.25),(0,.4))];C.lat(0,1.2,-.12,[(0,0),(.12,.02),(.24,.2),(.26,.22)],'#54595c','lata',seg=22,rx=PI/2+.25);C.lat(0,1.17,.05,[(0,0),(.23,.01)],'#fff0c4','emite',seg=22,rx=PI/2+.25)
@m('ringue')
def _(C,w,d,p):
    """ringue de luta com cordas, lona gasta e X dourado (6 x 6)"""
    C.b(0,0,0,w,.55,d,'#3a3634','madeira_gasta',r=.02);C.malha(lambda u,v:((u-.5)*(w-.06),.556+0*u,(v-.5)*(d-.06)),20,20,'#a49a86','tecido',cor=lambda u,v:.82+.18*np.sin(u*7+v*3)*np.cos(v*9))
    for s in(-1,1):C.b(0,.56,s*(d/2-.13),w-.05,.012,.22,'#7a2320','couro',r=.004);C.b(s*(w/2-.13),.561,0,.22,.012,d-.05,'#7a2320','couro',r=.004);C.b(0,.562+.002*s,0,2.9,.006,.42,'#c29a34','pintada',ry=s*PI/4,r=.001,seg=1)
    for x in(-1,1):
        for z in(-1,1):C.cil(x*(w/2-.22),.55,z*(d/2-.22),.06,1.3,'#4a4f52','metal',seg=14);C.b(x*(w/2-.33),.9,z*(d/2-.33),.2,.8,.12,'#8a2a24' if x*z>0 else '#2f4f8a','couro',ry=x*z*PI/4+PI/2*0,r=.04)
    for h,c in((.95,'#b8b0a0'),(1.3,'#8a2a24'),(1.65,'#b8b0a0')):e,f=w/2-.22,d/2-.22;C.tubo([(-e,h,-f),(e,h,-f)],.02,c,'trico',8);C.tubo([(-e,h,f),(e,h,f)],.02,c,'trico',8);C.tubo([(-e,h,-f),(-e,h,f)],.02,c,'trico',8);C.tubo([(e,h,-f),(e,h,f)],.02,c,'trico',8)
    r=C.rng
    for _ in range(9):x,z=r.uniform(-w*.33,w*.33),r.uniform(-d*.33,d*.33);C.lat(x,.558,z,[(r.uniform(.04,.2),0),(0,.002)],'#5a1512','liso',seg=11,sx=r.uniform(.5,1.4))
@m('cadeiras_est')
def _(C,w,d,p):
    """fileira de cadeiras de plástico do estádio num trilho (w livre, d .55); cor"""
    r=C.rng;n=max(1,int(w/.5));C.tubo([(-w/2,.3,0),(w/2,.3,0)],.03,'#4a4f52','metal',7);[C.b(x,0,0,.05,.3,.4,'#4a4f52','metal') for x in(-w/2+.2,w/2-.2)]
    for i in range(n):
        if r.random()<.07:continue
        c=p.get('cor') or r.choice(['#2f4f8f','#2f4f8f','#35588f','#c2a03a']);C.push(-w/2+(i+.5)*w/n,.32,0);C.b(0,0,.04,.43,.05,.42,c,'liso',r=.02);C.b(0,.05,-.19,.43,.36,.05,c,'liso',r=.02,rx=-.18);C.pop()
@m('baia_tiro')
def _(C,w,d,p):
    """baia do estande: bancada com arma, abafador e divisórias (w 1.8, d 1.0; atira para -z)"""
    r=C.rng;C.b(0,.0,-.2,w,.95,.5,'#5a4a38','madeira_gasta',r=.01,grao=0);C.b(0,.95,-.2,w,.02,.55,'#3f4a3c','tecido',r=.004)
    for s in(-1,1):C.b(s*w/2,0,0,.07,1.7,1.0,'#6b675c','madeira_gasta',r=.006,grao=1);C.b(s*w/2,1.7,0,.09,.02,1.02,'#b8922e','pintada',r=.002)
    fuzil(C,-.1,.975,-.25,PI/2+r.uniform(-.2,.2),r.choice([0,1,2])) if r.random()<.75 else pistola(C,-.2,.975,-.2,1.5);[C.b(.35+i*.09,.97,-.15+r.uniform(-.05,.05),.06,.03,.16,AC,'metal',r=.004,ry=r.uniform(-.3,.3)) for i in range(3)];C.tubo([(-.6,1.0,-.3),(-.6,1.08,-.2),(-.6,1.0,-.1)],.014,'#b8462e','liso',7,3);[C.cil(-.6,.97,z,.045,.05,'#26282a','liso',seg=12) for z in(-.3,-.1)];C.push(0,0,.45);carcacas(C,w*.8,.7,26);C.pop()
@m('alvo_papel')
def _(C,w,d,p):
    """silhueta em moldura de madeira, furada de bala, um pouco deitada para ler de cima (.9 x .7)"""
    r=C.rng;C.push(0,.1,0,0,-.85);C.b(0,0,0,.86,1.25,.03,'#a08258','madeira_gasta',r=.004);C.b(0,.06,.02,.76,1.14,.008,'#d8d0b8','papelao',r=.001);C.b(0,.2,.027,.42,.55,.004,'#1f2224','liso',r=.001);C.lat(0,.92,.027,[(.13,0),(0,.004)],'#1f2224','liso',seg=18,rx=PI/2);[C.lat(0,.52,.032+k*.002,[(a,0),(0,.002)],c,'liso',seg=20,rx=PI/2) for k,(a,c) in enumerate(((.16,'#c8bfa8'),(.11,'#1f2224'),(.05,'#b03a2a')))];[C.cil(r.gauss(0,.13),.55+r.gauss(0,.18),.04,.012,.003,'#0c0c0c','liso',rx=PI/2,seg=7) for _ in range(16)];C.pop();[C.tubo([(s*.36,0,-.3),(s*.36,.55,.0)],.02,'#7a603f','madeira_gasta',6) for s in(-1,1)]
@m('picape')
def _(C,w,d,p):
    """picape blindada com metralhadora na caçamba, frente para +z (2 x 5)"""
    r=C.rng;c=p.get('cor','#5d5a48');W_=1.8
    [(C.lat(sx*.82,.38,z,[(0,-.12),(.3,-.12),(.38,-.06),(.38,.06),(.3,.12),(0,.12)],'#1c1c1c','liso',rz=PI/2,seg=22),C.lat(sx*.96,.38,z,[(.0,0),(.17,0)],'#6e7476','metal',rz=-sx*PI/2,seg=14)) for sx in(-1,1) for z in(-1.45,1.55)]
    C.b(0,.42,0,W_,.4,4.8,c,'lata',r=.08);C.malha(lambda u,v:((u-.5)*W_*.97,.98+.05*np.cos((u-.5)*3)-.16*np.clip(v-.1,0,1),1.05+v*1.33),14,10,c,'lata');C.b(0,.75,1.7,W_*.98,.2,1.36,c,'lata',r=.06)
    C.b(0,.8,.2,W_*.96,.66,1.55,c,'lata',r=.12);C.b(0,1.455,.2,W_*.82,.04,1.25,A(c,1.12),'lata',r=.03)
    C.malha(lambda u,v:((u-.5)*W_*(.78+.1*v),1.44-.42*v,.95+.32*v),8,5,'#1d2528','ceramica');[C.b(x,1.06-.01*i,1.13,.05,.045,.62,'#4a4f52','metal',r=.004,rx=.9) for i,x in enumerate((-.6,-.3,0,.3,.6))]
    [C.b(s*W_*.485,.95,.2,.03,.36,1.2,'#4a4f4a','metal',r=.004) for s in(-1,1)];[C.b(s*W_*.5,1.0,.2+q,.02,.06,.4,'#15181a','liso',r=.003) for s in(-1,1) for q in(-.3,.35)]
    C.b(0,.72,-1.55,W_*.9,.05,1.75,'#3b3a36','metal',r=.01);[C.b(s*W_*.46,.72,-1.55,.09,.44,1.8,c,'lata',r=.02) for s in(-1,1)];[C.b(0,.72,z,W_*.94,.44,.09,c,'lata',r=.02) for z in(-2.42,-.66)]
    C.push(0,.77,-1.55);metra(C,0,1.);C.pop();C.push(-.6,.77,-2.1);T['caixas_municao'](C,.5,.4,{});C.pop();C.b(0,.42,2.42,1.95,.3,.12,'#5a4a3c','metal',r=.02);[C.lat(-.8+i*.32,.6,2.48,[(.05,0),(0,.32)],'#7a6a58','metal',seg=8,rx=PI/2) for i in range(6)];[C.lat(s*.68,.78,2.38,[(0,0),(.1,.0),(.09,.03),(0,.04)],'#e8dfb8','ceramica',seg=16,rx=PI/2) for s in(-1,1)]
    C.b(0,1.0,1.75,.5,.006,.12,'#c29a34','pintada',ry=PI/4,r=.001,seg=1,rx=.12);C.b(0,1.002,1.75,.5,.006,.12,'#c29a34','pintada',ry=-PI/4,r=.001,seg=1,rx=.12)
@m('marca_x')
def _(C,w,d,p):
    """X dourado pintado no chão (w); fundo=1 pinta o quadrado vermelho"""
    if p.get('fundo',1):C.b(0,.002,0,w,.004,w,'#641a18','pintada',r=.001,seg=1)
    [C.b(0,.0065+.002*i,0,w*1.12,.003,w*.15,'#bd9430','pintada',ry=s*PI/4,r=.001,seg=1) for i,s in enumerate((-1,1))]
@m('tapete_x')
def _(C,w,d,p):
    """tapete vermelho com X dourado e barra (w x d)"""
    T['tapete'](C,w,d,{'cor':'#6a1a18'});e=min(w,d);[C.b(0,.028+.002*i,0,e*.92,.006,e*.13,'#c29a34','tecido',ry=s*PI/4,r=.002,seg=1) for i,s in enumerate((-1,1))]
@m('pilar')
def _(C,w,d,p):
    """pilar de concreto do estádio, cortado na altura das paredes"""
    C.b(0,0,0,w,1.885,d,'#a19b8d','concreto',r=.02);C.b(0,1.884,0,w+.01,.014,d+.01,'#26241f','concreto',r=.003,seg=1);C.b(0,.0,0,w+.03,.35,d+.03,'#2f4a86','pintada',r=.01);C.b(0,.35,0,w+.032,.06,d+.032,'#bfa040','pintada',r=.006)
@m('caixas_neutras')
def _(C,w,d,p):
    """caixas cinza iguais, sem marca, com lacre (w livre, d 1)"""
    r=C.rng;n=max(1,int(w/.85))
    for i in range(n):
        for k in range(r.choice([1,2,2])):x=-w/2+(i+.5)*w/n;C.push(x,k*.44,0,r.uniform(-.04,.04));C.b(0,0,0,.78,.42,.62,'#8d9496','lata',r=.03);C.b(0,.42,0,.72,.018,.56,'#a2a9ab','lata',r=.02);[C.b(q*.3,.1,.32,.07,.1,.03,'#2b2f31','metal') for q in(-1,1)];C.b(.18,.439,.1,.2,.004,.12,'#d9dcd8','papelao',r=.001);C.b(-.2,.439,-.12,.12,.006,.05,'#b03a2a','liso',r=.002);C.pop()
