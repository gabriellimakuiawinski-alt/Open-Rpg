"""Estádio dos Renegados: 3 andares por dentro da arquibancada norte. Medidas em quadrados de 1,5 m.
x 0..62 (oeste -> leste; o meio do campo é x=31), y 0 = fachada da rua, y cresce para o gramado."""
import math,random,inspect,numpy as np
import modelos as M, moveis as MV
from modelos import R_,w as W_,T,TAP,faixa,par_porta,corrimao,PANO
from moveis5 import *
S=1.5;CORTE=1.9;wx=lambda x:-33+x*S;wz=lambda y:-7.5+y*S
Q='#ffd08a';F='#cfe8e0';FR='#e8f0d8';VM='#ff6a4a';AM='#ffb45c'
# ---------- quarto com orientação explícita e zonas livres nas portas ----------
class RE(R_):
    def __init__(s,C,sala):
        super().__init__(C,sala);s.sul=bool(sala.get('sul'));s.blq=[];s.pulos=[]
        for x,y,e,l in sala.get('pts',[]):
            u,v=(x-sala['x'])*S,(y-sala['y'])*S
            if s.sul:u,v=s.W-u,s.H-v
            m=l*.75+.12;s.blq.append((u,v,m,.95) if e=='h' else (u,v,.95,m))
    def _bate(s,u,v,a,b):return any(abs(u-x)<a+m-.02 and abs(v-y)<b+n-.02 for x,y,m,n in s.blq)
    def cabe(s,u,v,a,b,m=.04):return super().cabe(u,v,a,b,m) and not s._bate(u,v,a,b)
    def _ext(s,t,g,w,d):w,d=M.REAL_.get(t,(w,d));a=math.radians(g);c,q=abs(math.cos(a)),abs(math.sin(a));return (w*c+d*q)/2,(w*q+d*c)/2
    def p(s,t,u,v,g=0,w=1,d=.6,k=1.1,y=0,**kw):
        if any(abs(u-x)<=a and abs(v-z)<=b for x,z,a,b in s.pulos) and y>.05:return
        if t not in M.CHAO|{'marca_x','tapete_x'} and y<.05:
            a,b=s._ext(t,g,w,d)
            if s._bate(u,v,a,b):s.pulos.append((u,v,a,b));return
        super().p(t,u,v,g,w,d,k,y,**kw)
    def f(s,fn,u,v,g=0,k=1.1,y=0,*a):
        if any(abs(u-x)<=p+.05 and abs(v-z)<=q+.05 for x,z,p,q in s.pulos):return
        n=getattr(fn,'__name__','?')
        if y<.05:
            wd=M.F_.get(n,(.5,.5))
            if s._bate(u,v,*s._ext(n,g,*wd)):return
        super().f(fn,u,v,g,k,y,*a)
    def par(s,lado,itens,ini=.15,fim=None,gap=.08,k=1.1,af=None):
        L=s.W if lado in'NS' else s.H;a=ini;fim=L-.15 if fim is None else fim
        for it in itens:
            t,w=it[:2]
            if t is None:a+=w;continue
            d=it[2];kw=dict(it[3]) if len(it)>3 else {};o=d/2+(af if af is not None else (.3 if lado=='N' and s.s.get('fora') else .14));q=0
            while a+w<=fim+.02 and q<80:
                b=a+w/2;u,v,g={'N':(b,o,0),'S':(b,s.H-o,180),'O':(o,b,270),'L':(s.W-o,b,90)}[lado]
                if not s._bate(u,v,*s._ext(t,g,w,d)):break
                a+=.1;q+=1
            if a+w>fim+.02:continue
            kk=kw.pop('k',k)
            if callable(t):s.f(t,u,v,g,kk,0,*kw.pop('a',()))
            else:s.p(t,u,v,g,w,d,kk,**kw)
            a+=w+gap
    def parede_plana(s,t,lado,a,w,**kw):
        o=.3 if lado=='N' and s.s.get('fora') else .11;u,v,g={'N':(a,o,0),'S':(a,s.H-o,180),'O':(o,a,270),'L':(s.W-o,a,90)}[lado]
        if not s._bate(u,v,*s._ext(t,g,w,.1)):s.p(t,u,v,g,w,.1,1,**kw)
M.R_=RE
def w(f):
    def g(**k):return lambda C,sala:f(RE(C,sala),**k)
    return g
CX=lambda **k:dict(cor='#5a5f4c',**k)
# ---------- salas próprias ----------
@w
def escada2(R,sobe=1,desce=1):
    if sobe:R.p('escada',.82,2.6,0,1.17,3.75,1,cor='#7a7d78')
    else:R.p('pilha_caixas',.75,1.3,0,1.0,1.2);R.f(MV.engradado,.6,2.7)
    if desce:R.p('escada',2.18,2.6,180,1.17,3.75,1,cor='#5a5d58',r=180)
    else:R.p('arame',2.2,1.5,90,2.2,.8);R.p('sacos_areia',2.25,3.0,0,1.1,.55)
    R.p('extintor',2.75,5.6)
@w
def corredor(R,liso=0):
    """corredor de circulação do estádio: pilares, faixa azul e amarela no chão, posto de sacos de areia, armas à mão"""
    r=R.r;W,H=R.W,R.H;pn=[(q[0],-1 if q[1]<1 else 1) for q in R.blq if q[3]>.9];oc=[]
    faixa(R,W/2,H/2-.09,W-.6,.1,'#2f4f8f');faixa(R,W/2,H/2+.09,W-.6,.1,'#b8922e')
    def livre(u,l,s):return .4+l/2<u<W-.4-l/2 and all(t!=s or abs(u-q)>l/2+.95 for q,t in pn) and all(t!=s or abs(u-q)>(l+m)/2+.15 for q,m,t in oc)
    for i in range(1,int(W/12)+1):
        for t in(-1,1):
            u=i*12.0
            if livre(u,.55,t):oc.append((u,.7,t));R.p('pilar',u,.3 if t<0 else H-.3,0,.55,.5,1)
    def poe(l,fn,n=1):
        for _ in range(n):
            for _ in range(40):
                u,t=r.uniform(.6,W-.6),r.choice([-1,1])
                if livre(u,l,t):oc.append((u,l,t));fn(u,t);break
    V=lambda t,o:o if t<0 else H-o
    P=lambda n,w,d,**k:(lambda u,t:R.p(n,u,V(t,d/2+.12),0 if t<0 else 180,w,d,**k))
    f=lambda fn,o=.36:(lambda u,t:R.f(fn,u,V(t,o),0 if t<0 else 180));e=W/90
    for l,fn,n in ((2.0,P('sacos_areia',1.9,.55),4),(1.5,P('rack_armas',1.3,.35),4),(3.1,P('cadeiras_est',2.9,.55),5),(1.0,P('caixas_municao',.9,.5),6),(1.5,P('caixa_fuzis',1.4,.55),3),(.8,P('granadas',.7,.5),2),(1.9,P('locker',1.8,.45,cor='#4f5a48'),4),(.7,f(MV.engradado),6),(.8,P('mochila',.55,.5),5),(.8,P('barril',.62,.62,cor='#8a3a2a'),5),(1.2,P('pilha_caixas',1.1,.7),4),(.6,f(MV.lampiao,.3),4),(1.3,P('entulho',1.1,.7),3),(1.6,P('banco_vest',1.5,.36),4)):poe(l,fn,max(1,round(n*e)))
    for q in(.18,.5,.82):R.p('marca_x',W*q,H/2,0,1.5,1.5,1)
    for q in(.1,.33,.62,.9):R.p('papel_chao',W*q,H/2,0,2,1.2)
    for q in(.27,.7):R.p('mancha',W*q,H/2,0,2.6,1.4)
@w
def passagem(R,meio=0):
    """corredor de través (norte-sul)"""
    W,H=R.W,R.H;C=R.C;faixa(R,W/2,H/2,.1,H,'#2f4f8f');faixa(R,W/2+.18,H/2,.1,H,'#b8922e')
    if meio:
        R.p('marca_x',W/2,H/2,0,2.0,2.0,1)
        for s,v in((0,2.2),(1,H-2.2)):R.p('jersey',.95 if s==0 else W-.95,v,0,1.5,.6,1)
        for u,v,g in((.42,4.4,270),(W-.42,H-4.4,90)):R.p('rack_armas',u,v,g,1.3,.4)
        R.p('caixas_municao',W-.5,4.3,90,.9,.5);R.p('caixas_municao',.5,H-4.3,270,.9,.5)
    else:
        R.p('pilha_caixas',.6,H*.3,90,1.4,.8);R.p('sacos_areia',W-.45,H*.55,90,1.8,.55);R.p('barril',.5,H*.7,0,.62,.62,cor='#8a3a2a');R.f(MV.engradado,.5,H*.8);R.p('entulho',W-.6,H*.2,0,.9,.8)
@w
def entrada(R):
    """portão principal: chicane, ninho de metralhadora, luz UV e mesa de registro"""
    W,H=R.W,R.H;m=W/2;R.p('marca_x',m,H-1.5,0,2.4,2.4,1)
    R.p('jersey',m-1.0,1.75,0,2.2,.6,1);R.p('jersey',m+2.0,3.3,0,2.2,.6,1);R.p('ninho',2.1,H-2.45,180,2.6,2.2,1);R.p('sacos_areia',m+3.0,H-1.3,0,2.0,.55,1.05)
    for u,g in((.45,90),(W-.45,90)):R.p('lampada_uv',u,1.7,g,1.3,.2);R.p('lampada_uv',u,3.1,g,1.3,.2)
    R.p('holofote',m+3.7,H-.6,180,.8,.8);R.p('mesa',W-.75,4.6,90,1.3,.7,itens=4);R.f(MV.engradado,.5,5.5);R.p('arame',.95,.75,0,1.6,.8,1);R.p('arame',W-.95,.75,0,1.6,.8,1)
@w
def revista(R):
    W,H=R.W,R.H;R.p('mesa_oficio',W*.5,2.3,0,2.4,1.0,com='roupas');R.p('mesa_armas',W*.5,3.9,0,2.2,.95) if 0 else None;R.p('cadeira',W*.5,1.4,0);R.par('N',[('gaiola',2.2,.8,dict(carga=['armas','eletronicos'])),('gaiola',2.2,.8,dict(carga=['remedios','botas']))]);R.par('O',[('rack',1.9,.5,dict(carga=['caixas','tecidos']))],ini=1.9,fim=H-.8);R.par('L',[('locker',1.7,.46,dict(cor='#4f5a48'))],ini=1.9,fim=H-.8);R.p('caixa_papelao',W*.2,H-1.2,10,.65,.55,aberta=1);R.solto(3)
@w
def armazem_guerra(R):
    """munição e explosivos: paletes de caixas verdes, granadas, foguetes, faixa de perigo"""
    W,H=R.W,R.H;[faixa(R,W/2,v,W-.6,.09,'#b5483c') for v in(1.55,H-1.6)]
    R.par('N',[('pilha_caixas',1.6,.9,dict(alt=1.4)),('foguetes',2.2,.8),('pilha_caixas',1.6,.9,dict(alt=1.1)),('foguetes',2.2,.8),('granadas',.7,.5),('granadas',.7,.5),('pilha_caixas',1.4,.9)])
    n=max(1,int((W-1.6)/2.2))
    for i in range(n):
        u=.8+(i+.5)*(W-1.6)/n
        if i%2:R.p('palete',u,H*.5,R.r.uniform(-4,4),1.2,1,1,carga='armas',alt=.9)
        else:R.p('caixa_fuzis',u,H*.5-.35,0,1.4,.55);R.p('caixas_municao',u,H*.5+.45,0,1.2,.5)
    R.par('S',[('caixas_municao',1.2,.5),('granadas',.7,.5),('pilha_caixas',1.3,.8),('caixas_municao',1.2,.5),('barril',.62,.62,dict(cor='#8a3a2a')),('caixa_fuzis',1.4,.55)],ini=.4)
@w
def pesadas(R):
    """armas pesadas: metralhadoras no tripé alinhadas, morteiros, lança-foguetes e bancada"""
    W,H=R.W,R.H;R.par('N',[('foguetes',2.4,.8),('bancada',2.2,.8,dict(com='mec')),('foguetes',2.4,.8),('bancada',2.0,.8,dict(com='mun'))]);n=int((W-1.4)/1.7)
    for i in range(n):R.p('metralhadora' if i%3<2 else 'morteiro',.9+(i+.5)*(W-1.8)/n,2.75,180 if i%3<2 else 0,1.1,1.8,1)
    R.par('O',[('rack',1.8,.5,CX(carga=['armas','ferro']))],ini=1.6,fim=H-.6);R.par('L',[('rack',1.8,.5,CX(carga=['armas','ferro']))],ini=1.6,fim=H-.6);par_porta(R,[('caixas_municao',1.2,.5),('caixa_fuzis',1.4,.55),('granadas',.7,.5),('caixas_municao',.9,.5),(MV.caixaferr,.5,.35)])
@w
def coletes(R):
    W,H=R.W,R.H;R.par('N',[('coletes',2.2,.5),('rack',2.0,.5,CX(carga=['botas','tecidos'])),('coletes',2.2,.5),('rack',2.0,.5,CX(carga=['tecidos','botas'])),('coletes',2,.5)]);n=max(1,int((W-1.5)/2.6))
    for i in range(n):u=.8+(i+.5)*(W-1.6)/n;R.p('arara' if i%2 else 'mesa_oficio',u,2.7,0,1.9,.6 if i%2 else 1.0,**({} if i%2 else dict(com='roupas')))
    [R.p('manequim',u,H-1.5,180) for u in(W*.2,W*.35,W*.65,W*.8)];R.par('L',[('rack',1.7,.5,CX(carga=['tecidos']))],ini=1.7);R.par('O',[('locker',1.8,.46,dict(cor='#4f5a48'))],ini=1.7)
@w
def estande(R):
    """estande de tiro: 6 raias de leste para oeste, alvos no fundo contra sacos de areia"""
    W,H=R.W,R.H;n=6;h=(H-1.2)/n;C=R.C;u0=W-5.4
    for i in range(n):
        v=.6+(i+.5)*h;R.p('baia_tiro',u0,v,270,h,1.0,1);q=1.9+[0,5.2,2.4,7.6,.9,4.0][i];R.p('alvo_papel',q,v,90,.9,1.0,1.05)
        if q>4:R.p('alvo_papel',1.9,v,90,.9,1.0,1.05)
        faixa(R,(u0-1.2)/2+.8,.6+(i+1)*h,u0-2.4,.06,'#b8922e') if i<n-1 else None;R.em(u0+1.1,v,0,1);C.cil(0,0,0,.2,.45,'#4a3a2c','madeira_gasta',seg=16)
        R.em(u0-1.6,v,0,1);carcacas(C,1.2,h*.6,14)
    for k in range(int(H/2)):R.p('sacos_areia',.55,1.0+k*2.0,90,1.95,.6,1.0,alt=6)
    R.par('L',[('rack_armas',1.8,.4),('caixas_municao',1.1,.5),('mesa_armas',2.2,.95),('caixas_municao',1.1,.5),('rack_armas',1.8,.4),('locker',1.8,.46,dict(cor='#4f5a48'))],ini=.5)
    [R.p('caixa_papelao',W-5.0+3.0,.6+i*1.1,7*i,.6,.5) for i in range(1)];R.p('mesa_oficio',W-2.6,H*.5,90,1.9,.9,com='armas')
    R.p('banco_vest',W-2.3,H*.3,90,1.8,.38);R.p('banco_vest',W-2.3,H*.72,90,1.8,.38);R.p('mancha',3,H*.5,0,3,6);R.parede_plana('quadro','S',W-3.0,2.0)
@w
def arena(R):
    """arena de luta com ringue, cadeiras do estádio nos quatro lados, banca de apostas"""
    W,H=R.W,R.H;m,n=W*.5,H*.5;R.p('ringue',m,n,0,5.4,5.4,1)
    for i,o in enumerate((3.55,4.4,5.25)):
        R.p('cadeiras_est',m-o,n,90,5.6-i*.3,.55,1);R.p('cadeiras_est',m+o,n,270,5.6-i*.3,.55,1)
        if o<4.9 and n-o>.5:R.p('cadeiras_est',m-1.5,n-o,0,2.6,.55,1);R.p('cadeiras_est',m+1.8,n-o,0,2.6,.55,1);R.p('cadeiras_est',m,n+o,180,5.4,.55,1)
    R.p('balcao',1.7,H-1.5,0,2.4,.6,cor='#5a3420');R.p('banco',1.4,H-.8);R.p('cofre',.6,H-.55,180,.7,.6);R.p('rack',1.6,.5,0,2,.5,carga=['potes'],cor='#6a4a32');[R.p('saco_box',W-1.0,v,0) for v in(1.4,3.0)];R.p('locker',W-.4,H-2.0,90,1.9,.46,cor='#4f5a48');R.p('barril',W-1.0,H-.6,0,.62,.62,cor='#2f5f8a');R.f(MV.bacia,W-1.8,H-.6)
    for u,v,g in((3.0,2.3,38),(W-3.0,2.3,-38),(3.0,H-2.6,142),(W-3.0,H-2.6,-142)):R.p('cadeiras_est',u,v,g,2.0,.55,1)
    R.p('mesa_redonda',1.5,5.2,0,1,1);[R.p('banco',1.5+a,5.2+b) for a,b in((-.75,0),(.75,.1),(0,.8))];R.p('mesa_redonda',W-1.5,5.6,0,1,1);[R.p('banco',W-1.5+a,5.6+b) for a,b in((-.75,0),(.7,-.2),(0,.8))];[R.p('barril',W-1.3,q,0,.62,.62,cor='#7a5a3a') for q in(7.6,8.3)];R.par('O',[('pilha_caixas',1.4,.9),('banco_vest',1.6,.38)],ini=6.6,fim=H-2.2)
    for u,v,g in((.9,1.6,310),(W-.9,H-4.0,120)):R.p('holofote',u,v,g,.8,.8)
@w
def tiro_pitch(R):
    """posto de tiro com vista para o gramado"""
    W,H=R.W,R.H;k=int(W/3.2)
    for i in range(k):R.p('ninho',W*(i+.5)/k,1.55,180,3,2.4,1)
    R.par('O',[('mesa_armas',2.0,.95),('locker',1.6,.46,dict(cor='#4f5a48'))],ini=2.6,fim=H-.6);R.par('L',[('rack_armas',1.7,.4),('caixas_municao',1.0,.5),('caixas_municao',1.0,.5)],ini=2.6,fim=H-.6)
    R.p('mesa',W*.5,4.4,0,1.6,.8,itens=2);R.p('mapa',W*.5,4.4,0,1.2,.75,y=.77);R.p('cadeira',W*.5-.4,5.2,180);R.p('cadeira',W*.5+.5,5.15,170);R.p('saco_dormir',W*.25,H-1.0,90,.8,1.9);R.f(MV.lampiao,W*.7,H-1.5);R.p('radio_base',W*.5+.5,4.4,180,y=.77,_mesa=1);R.p('holofote',W*.85,3.4,180,.8,.8)
@w
def cabine(R):
    """antiga cabine de narração: som do estádio, metralhadora no vidro central e rádio"""
    W,H=R.W,R.H;R.p('ninho',W*.5,1.55,180,3,2.4,1);R.p('console',1.9,.75,0,2.8,.8);R.p('console',W-1.9,.75,0,2.8,.8);[R.p('cadeira',u,1.6,180) for u in(1.5,2.4,W-1.5,W-2.4)];R.par('O',[('rack_radio',1.4,.5),('rack',1.7,.5,dict(carga=['eletronicos','baterias']))],ini=2.6,fim=H-.5);R.par('L',[('rack_armas',1.6,.4),('caixas_municao',1.0,.5)],ini=2.6,fim=H-.5);R.p('tapete_x',W*.5,4.5,0,2.4,2.0,1);R.p('mesa_redonda',W*.5,4.6,0,1,1);R.p('cadeira',W*.5-.8,4.6,90);R.p('cadeira',W*.5+.8,4.6,270)
@w
def saida(R):
    """saída para a arquibancada: porta vigiada"""
    W,H=R.W,R.H;faixa(R,W/2,H/2,.1,H,'#2f4f8f');faixa(R,W/2+.18,H/2,.1,H,'#b8922e');R.p('sacos_areia',.55,2.9,90,1.7,.55,1);R.p('rack_armas',W-.42,3.2,90,1.3,.4);R.p('caixas_municao',W-.5,4.7,90,.9,.5);R.f(MV.engradado,.45,4.9)
@w
def tunel(R):
    """túnel de entrada em campo"""
    W,H=R.W,R.H;faixa(R,W/2,H/2,.1,H,'#2f4f8f');R.p('marca_x',W/2,H*.5,0,1.7,1.7,1);R.p('jersey',.95,H*.3,0,1.4,.6,1);R.p('sacos_areia',W-.8,H*.72,0,1.4,.55,1);[R.p('lampada_uv',u,H*.5,90,1.2,.2) for u in(.22,W-.22)]
@w
def comando(R):
    """sala do comando: mesa de reunião, tapete com o X, maquete do estádio e armas na parede"""
    W,H=R.W,R.H;R.p('tapete_x',W*.42,H*.5,0,3.4,3.0,1);R.p('mesa_reuniao',W*.42,H*.48,0,4.4,1.6,1.05);R.p('mapa',W*.42-.8,H*.48,3,1.5,1.0,y=.79);R.p('maquete',W-3.0,H*.32,0,2.2,1.4);R.p('poltrona',W-3.6,H*.72,200,.9,.9,cor='#6a1f1c');R.p('caixa_fuzis',W-2.1,H*.74,8,1.4,.55);R.par('N',[('rack_armas',1.9,.35),('estante',1.5,.38),('bandeira',1.8,.3,dict(cor='#7a1f1c')),('estante',1.5,.38),('rack_armas',1.9,.35)],ini=.6);R.parede_plana('quadro','O',H*.5,3.0,fios=1);R.par('L',[('cofre',.8,.7)],ini=3.6);par_porta(R,[('arquivo',.9,.6),('sofa',2.0,.9),(MV.bau,1,.5)]);R.f(lambda C:planta(C,1),W-.6,H-.7)
@w
def suite(R):
    """quarto do comandante"""
    W,H=R.W,R.H;R.p('tapete_x',W*.3,2.6,0,2.6,2.2,1);R.p('cama_casal',W*.3,1.65,0,1.9,2.4,1.05,cobertor='#6a1f1c',manta=5);[R.f(MV.criado,W*.3+q,.6) for q in(-1.35,1.35)];R.p('escrivaninha',W-1.6,1.9,180,1.9,.85,itens=5);R.p('cadeira',W-1.6,1.1,0);R.p('mapa',W-1.6,1.9,0,1.0,.6,y=.79);R.par('L',[('cofre',.8,.7),('rack_armas',1.5,.4)],ini=2.8,fim=H-.6);R.par('O',[('armario',1.3,.6),(MV.bau,1,.5)],ini=3.0,fim=H-.5);R.p('sofa',W*.52,H-.7,180,1.9,.9);R.p('mesa_redonda',W*.52,H-1.9,0,.9,.9);R.f(MV.vitrola,W-.6,H-.6,180);R.p('garrafa',W*.52,H-1.9,0,y=.76)
@w
def oficiais(R,n=3):
    """camarote virado quarto de oficiais: camas, armários, vista para o campo"""
    W,H=R.W,R.H;r=R.r;p=(W-.6)/n
    for i in range(n):
        u=.3+(i+.5)*p;R.p('cama',u-p*.12,1.75,0,1.15,2.2,1.05,cobertor=r.choice(PANO),manta=r.randrange(7),cor='#4a5256');R.f(MV.criado,u+p*.32,.75)
        if i:R.em(.3+i*p,1.6,90,1);R.C.b(0,0,0,2.6,1.6,.05,'#7a6a4c','madeira_gasta',r=.006)
    R.p('mesa_redonda',W*.45,4.6,0,1.1,1.1);[R.p('cadeira',W*.45+math.sin(a)*.85,4.6-math.cos(a)*.85,math.degrees(a)) for a in(.6,2.7,4.8)];R.p('cigarros',W*.45,4.6,0,y=.76);R.tap(W*.45,4.6,2.8,2.0,'#3f4a63')
    par_porta(R,[('locker',1.8,.46,dict(cor='#4f5a48')),('rack_armas',1.3,.4),(MV.bau,1,.5),('locker',1.4,.46,dict(cor='#6a6f58')),('mochila',.6,.5)])
@w
def trofeus(R):
    """saque exposto: vitrines, estantes e o X no tapete"""
    W,H=R.W,R.H;R.p('tapete_x',W*.5,H*.5,0,3.0,2.6,1);[R.p('vitrine',W*.5+q,H*.5,90,2.0,.6,com=c) for q,c in((-2.3,'joias'),(2.3,'armas'))];R.p('vitrine',W*.5,H*.5,0,1.8,.6,com='misc');R.par('O',[('estante',1.5,.38),('manequim',.5,.5),('estante',1.5,.38)],ini=.7);R.par('L',[('estante',1.5,.38),('manequim',.5,.5),('estante',1.5,.38)],ini=.7);R.par('N',[('poltrona',.9,.9),('mesa_redonda',.9,.9),('poltrona',.9,.9),('sofa',1.9,.9)],ini=1.4);par_porta(R,[('armario',1.3,.55),('cofre',.8,.65),(MV.vitrola,.55,.5)])
@w
def carga(R):
    """caixas cinza sem marca, contadas em mesa"""
    W,H=R.W,R.H;[R.p('caixas_neutras',W*.5,v,0,W-1.6,.7,1) for v in(.95,2.5)];R.p('mesa_oficio',1.6,4.7,0,2.0,.9,com='remedio');R.p('cadeira',1.6,5.5,180);R.p('caixas_neutras',W-2.2,4.4,0,2.6,.7,1);R.par('O',[('gaiola',1.6,.8,dict(carga=['remedios','eletronicos']))],ini=2.7,fim=H-1.6);R.p('lampada_uv',W-.4,3.2,90,1.3,.2);R.p('cofre',W-.6,H-.6,180,.8,.65)
@w
def garagem(R):
    """garagem: duas picapes armadas, caminhonete em conserto, bancadas e pneus"""
    W,H=R.W,R.H;p=W/3
    for i in range(3):
        u=p*(i+.5)-.1;[faixa(R,u+q*1.7,H*.46,.08,6.0,'#c9a13a') for q in(-1,1)]
        if i<2:R.p('picape',u,3.4,180,2,5,1.05,cor=['#5d5a48','#6a3a2c'][i])
        else:R.p('carro',u,3.5,2,1.8,4.2,1.05,cor='#5f7480');R.p('motor',u+2.0,1.2,0,1.2,.9);R.f(MV.caixaferr,u-1.6,3.9,30)
        R.p('poca',u+.9,6.2,0,1,.6,tipo='oleo')
    par_porta(R,[('bancada',2.2,.8),('pneu',.8,.8),('pneu',.8,.8),('barril',.7,.7,dict(cor='#8a3a2a')),('rack',2.0,.55,dict(carga=['ferro','galoes'])),('compressor',1.3,.6),('bancada',2.2,.8),('armario',1.2,.55),('pneu',.8,.8)],passo=.25);R.par('L',[('rack',1.9,.55,dict(carga=['ferro','caixas'])),('solda',.8,.7),('rack',1.9,.55,dict(carga=['galoes','ferro']))],ini=1.0,fim=H-1.2);R.p('mancha',W*.4,H*.7,0,4,2)
# ---------- plantas ----------
AND={}
def sala(id,nome,x,y,ww,h,fn,piso='concreto',luz=Q,sul=0,porta='porta',larg=.95,du=None,**k):return dict(id=id,nome=nome,x=x,y=y,w=ww,h=h,fn=fn,piso=piso,luz=luz,sul=sul,porta=porta,larg=larg,du_=du,dono=nome,**k)
WC=dict(piso='azulejo',luz=F,az=1,cor='#b9c6be')
ESC=lambda **k:[sala('esc%d'%(i+1),'Escada %d'%(i+1),x,0,2,4,escada2(**k),luz=F,porta='metal',larg=1.2,sobe=k.get('sobe',1),desce=k.get('desce',1)) for i,x in enumerate((12,26,48))]
MT='#8f927f';VE='#7f8a72';AZ='#8593a3';OC='#b0a07c'
AND['terreo']=dict(id='terreo',fl=0,titulo='Térreo: portão, garagem e logística',W=62,H=20,salas=ESC(desce=0)+[
 sala('gar','Garagem',0,0,12,6,garagem(),luz=F,porta=None,cor=MT,portoes=1),
 sala('ofi','Oficina mecânica',14,0,6,4,M.oficina(),luz=F,cor=MT,porta='metal',larg=1.2),
 sala('comb','Combustível',20,0,6,4,M.combustivel(),luz=AM,cor=OC,porta='metal',larg=1.2),
 sala('ent','Portão principal',28,0,6,4,entrada(),porta='vazio',larg=3.6,cor=MT,barra=1),
 sala('rev','Revista',34,0,4,4,revista(),luz=F,cor=AZ),
 sala('gua','Posto da guarda',38,0,6,4,M.posto(),cor=VE),
 sala('int','Interrogatório',44,0,4,4,M.interrog(),luz=F,cor='#9a948a',porta='metal'),
 sala('cel','Celas',50,0,12,4,M.celas(),luz=F,cor='#a19b90',porta='metal',larg=1.1,du=10.6),
 sala('corr','Corredor da rua',12,4,50,2,corredor(),porta=None,barra=1,cor='#a8a594'),
 sala('pasO','Passagem oeste',0,6,2,8,passagem(),porta=None,barra=1,cor='#a8a594'),
 sala('saq','Triagem do saque',2,6,10,4,M.sucata(),sul=1,cor=OC,porta='metal',larg=1.3),
 sala('coz','Cozinha',12,6,6,4,M.cozinha(),sul=1,**WC),
 sala('ref','Refeitório',18,6,12,8,M.refeitorio(colunas=4,filas=3,comp=3.4),porta=None,cor=OC,piso='cimento_q',barra=1),
 sala('eixo','Passagem central',30,6,2,8,passagem(meio=1),porta=None,barra=1,cor='#a8a594'),
 sala('enf','Enfermaria',32,6,10,4,M.enfermaria(),sul=1,**WC),
 sala('ars','Arsenal',42,6,12,4,M.arsenal(),sul=1,cor=VE,porta='grade',larg=1.3,luz=F),
 sala('apr','Bens tomados',54,6,6,4,M.armazem(carga=['tecidos','caixas','eletronicos']),sul=1,cor=OC),
 sala('pasL','Passagem leste',60,6,2,8,passagem(),porta=None,barra=1,cor='#a8a594'),
 sala('arm','Armazém geral',2,10,10,4,M.armazem(carga=['sacos','caixas','comida']),cor=OC,porta='metal',larg=1.3),
 sala('des','Despensa',12,10,6,4,M.despensa(carga=['sacos','legumes','latas']),luz=FR,cor=OC),
 sala('cir','Centro cirúrgico',32,10,5,4,M.cirurgia(),**WC),
 sala('far','Farmácia',37,10,5,4,M.farmacia(),luz=FR,cor='#aebba6',piso='azulejo'),
 sala('mun','Munição e explosivos',42,10,9,4,armazem_guerra(),porta=None,cor=VE,luz=AM),
 sala('arme','Armeiro',51,10,9,4,M.armeiro(),cor=VE,porta='metal'),
 sala('corr2','Corredor do campo',0,14,62,2,corredor(),porta=None,barra=1,cor='#a8a594'),
 sala('fer','Ferramentas da horta',0,16,6,4,M.armazem(carga=['cordas','ferro'],pal=0),sul=1,cor=OC),
 sala('aba','Abate e câmara fria',6,16,8,4,M.despensa(carga=['caixas','comida'],frio=1),sul=1,**WC),
 sala('lav','Lavanderia',14,16,6,4,M.lavanderia(),sul=1,**WC),
 sala('ves','Vestiário da casa',20,16,6,4,M.vestiario(),sul=1,cor='#8ea0bd',piso='cimento_q'),
 sala('ban','Banhos',26,16,4,4,M.banheiro(),sul=1,**WC),
 sala('tun','Túnel do campo',30,16,2,4,tunel(),sul=1,porta='vazio',larg=1.8,barra=1,cor='#a8a594'),
 sala('wc','Banheiros',32,16,6,4,M.banheiro(),sul=1,**WC),
 sala('ves2','Vestiário dos combatentes',38,16,10,4,M.vestiario(equip=1),sul=1,cor='#8ea0bd',piso='cimento_q'),
 sala('pes','Pesos',48,16,6,4,M.treino(tipo='pesos'),sul=1,cor=MT),
 sala('agu','Água e bombas',54,16,8,4,M.agua(),sul=1,luz=F,cor=AZ,porta='metal')],
 portas=[(12,5,'v',1.8,'vazio'),(1,6,'h',1.6,'vazio'),(1,14,'h',1.8,'vazio'),(31,6,'h',1.8,'vazio'),(31,14,'h',1.8,'vazio'),(61,6,'h',1.8,'vazio'),(61,14,'h',1.8,'vazio'),(24,6,'h',2.0,'metal'),(24,14,'h',2.0,'metal'),(18,8,'v',1.6,'vazio'),(15,10,'h',.9,'porta'),(46,10,'h',1.3,'metal'),(35,10,'h',1.2,'metal'),(14,2,'v',.0,'')][:-1],
 ext=[('N',2,3.0,'portao'),('N',6,3.0,'portao'),('N',10,3.0,'portao'),('N',31,3.4,'portao'),('S',31,1.8,'vazio')]+[('N',x,.9,'fresta') for x in(16,18,22,24,36,40,42,52,54.4,56.8,59.2)])
AND['andar1']=dict(id='andar1',fl=1,titulo='1º andar: alojamento e treino',W=62,H=14,salas=ESC()+[
 sala('d1','Alojamento A',0,0,12,4,M.dormitorio(),cor=VE,piso='madeira_cinza'),
 sala('wc1','Banheiros',14,0,6,4,M.banheiro(),**WC),
 sala('sar','Sargentos',20,0,6,4,M.dormitorio(),cor=AZ,piso='madeira_cinza'),
 sala('ins','Sala de instrução',28,0,10,4,M.briefing(),cor=OC,piso='cimento_q'),
 sala('d2','Alojamento B',38,0,10,4,M.dormitorio(),cor=VE,piso='madeira_cinza'),
 sala('d3','Alojamento C',50,0,12,4,M.dormitorio(),cor=AZ,piso='madeira_cinza'),
 sala('corr','Corredor',0,4,62,2,corredor(),porta=None,barra=1,cor='#a8a594'),
 sala('est','Estande de tiro',0,6,16,8,estande(),porta=None,cor=MT,luz=F),
 sala('pes','Armas pesadas',16,6,8,4,pesadas(),sul=1,cor=VE,porta='grade',larg=1.4,luz=F),
 sala('rec','Recarga de munição',16,10,8,4,M.armeiro(),porta=None,cor=VE,sul=1),
 sala('col','Coletes e uniformes',24,6,6,4,coletes(),sul=1,cor=OC),
 sala('cos','Costura',24,10,6,4,M.costura(),porta=None,cor=OC,piso='madeira_cinza',sul=1),
 sala('are','Arena',30,6,12,8,arena(),porta=None,cor='#8a6a5a',luz=AM,piso='cimento_q'),
 sala('bar','Bar da arena',42,6,8,4,M.bar(),sul=1,cor='#7a5a48',piso='madeira_escura'),
 sala('apo','Jogos e apostas',42,10,8,4,M.jogos(),porta=None,cor='#8a6a5a',piso='madeira_escura',sul=1),
 sala('doj','Treino de combate',50,6,12,4,M.treino(tipo='dojo'),sul=1,cor=MT),
 sala('ves','Vestiário',50,10,6,4,M.vestiario(),porta=None,cor='#8ea0bd',sul=1,piso='cimento_q'),
 sala('bnh','Banhos',56,10,6,4,M.banhos(),porta=None,sul=1,**WC)],
 portas=[(14.4,6,'h',1.4,'metal'),(20,10,'h',1.2,'metal'),(27,10,'h',1.0,'porta'),(36,6,'h',2.2,'metal'),(42,8,'v',1.3,'vazio'),(46,10,'h',1.0,'vazio'),(53,10,'h',1.0,'porta'),(56,12.6,'v',1.0,'vazio')],
 ext=[('N',x,1.5,'janela') for x in(1.5,4.5,7.5,10.5,15.5,18.5,21.5,24.5,29.5,32,34,36.5,39.5,42,44.5,47,51.5,54.5,57.5,60.5)])
AND['andar2']=dict(id='andar2',fl=2,titulo='2º andar: comando e postos de tiro',W=62,H=11,salas=ESC(sobe=0)+[
 sala('rad','Central de rádio',0,0,8,4,M.radio(),cor=AZ,luz=F),
 sala('bat','Baterias',8,0,4,4,M.armazem(carga=['baterias','eletronicos'],pal=0),cor=MT,luz=F,porta='metal'),
 sala('map','Sala de mapas',14,0,8,4,M.conselho(mapas=1),cor=OC,piso='taco'),
 sala('arq','Arquivo',22,0,4,4,M.arquivo(),cor=OC,piso='madeira_cinza'),
 sala('ped','Contas do pedágio',28,0,6,4,M.gabinete(),cor='#b59d78',piso='madeira'),
 sala('com','Sala do comando',34,0,8,4,comando(),cor='#8f4a48',piso='madeira_escura'),
 sala('sui','Quarto do comandante',42,0,6,4,suite(),cor='#8f5a50',piso='madeira_escura',porta=None),
 sala('cof','Cofre',50,0,5,4,M.armazem(carga=['eletronicos','remedios','armas'],pal=0,cor='#5a5f4c'),cor=MT,porta='grade',larg=1.2,luz=F),
 sala('ene','Geradores e luz UV',55,0,7,4,M.energia(),cor=MT,luz=F,porta='metal',larg=1.2),
 sala('corr','Corredor dos camarotes',0,4,62,2,corredor(),porta=None,barra=1,cor='#a8a594'),
 sala('nio','Posto de tiro oeste',0,6,7,5,tiro_pitch(),sul=1,cor=VE,porta='metal'),
 sala('sa1','Saída 1',7,6,2,5,saida(),sul=1,porta='vazio',larg=1.8,barra=1,cor='#a8a594'),
 sala('car','Depósito 3',9,6,7,5,carga(),sul=1,cor='#a4a9a6',luz=F,porta='metal',larg=1.2),
 sala('of1','Oficiais 1',16,6,6,5,oficiais(),sul=1,cor=AZ,piso='madeira'),
 sala('sa2','Saída 2',22,6,2,5,saida(),sul=1,porta='vazio',larg=1.8,barra=1,cor='#a8a594'),
 sala('cab','Cabine de som',24,6,7,5,cabine(),sul=1,cor=MT,piso='madeira_cinza'),
 sala('bar','Salão dos oficiais',31,6,7,5,M.bar(),sul=1,cor='#7a5a48',piso='madeira_escura'),
 sala('sa3','Saída 3',38,6,2,5,saida(),sul=1,porta='vazio',larg=1.8,barra=1,cor='#a8a594'),
 sala('of2','Oficiais 2',40,6,6,5,oficiais(),sul=1,cor=VE,piso='madeira'),
 sala('tro','Sala de troféus',46,6,7,5,trofeus(),sul=1,cor='#8a6a5a',piso='taco'),
 sala('sa4','Saída 4',53,6,2,5,saida(),sul=1,porta='vazio',larg=1.8,barra=1,cor='#a8a594'),
 sala('nil','Posto de tiro leste',55,6,7,5,tiro_pitch(),sul=1,cor=VE,porta='metal')],
 portas=[(42,2.6,'v',1.0,'porta')],
 ext=[('N',x,1.5,'janela') for x in(1.5,4,6.5,10,15.5,18,20.5,24,29.5,32.5,35.5,38,40.5,43.5,46.5,57,60)]+[('S',x,l,'vao') for x,l in((1.8,2.2),(5.2,2.2),(56.8,2.2),(60.2,2.2),(27.5,3.4))]+[('S',x,2.0,'janela') for x in(11,14,17.5,20.5,33,36,41.5,44.5,48,51,25,30)]+[('S',x,1.6,'porta') for x in(8,23,39,54)])
def andar(id):
    a=dict(AND[id]);P=[];sl=[]
    for s in a['salas']:
        s=dict(s);d=s['du_'] if s['du_'] is not None else (s['w']/2 if s['w']<7 else s['w']*(.36 if len(s['id'])%2 else .62));s['du']=d*S;s['tom']=s.get('cor') or '#888888';s['fora']=s['y']==0 or (s['sul'] and s['y']+s['h']==a['H'])
        if s['id'].startswith('esc'):d=1;s['du']=1.5
        if s['porta']:P.append(dict(x=s['x']+(s['w']-d if s['sul'] else d),y=s['y'] if s['sul'] else s['y']+s['h'],eixo='h',larg=s['larg'],tipo=s['porta']))
        else:s['du']=-9
        sl.append(s)
    for x,y,e,l,t in a['portas']:P.append(dict(x=x,y=y,eixo=e,larg=l,tipo=t))
    for l,x,g,t in a['ext']:
        if t in('portao','porta','vazio'):P.append(dict(x=x,y=0 if l=='N' else a['H'],eixo='h',larg=g,tipo='ext'))
    for s in sl:
        s['pts']=[(d['x'],d['y'],d['eixo'],d['larg']) for d in P if (s['x']<=d['x']<=s['x']+s['w'] and s['y']<=d['y']<=s['y']+s['h']) and ((d['eixo']=='h' and d['y'] in(s['y'],s['y']+s['h']) and s['x']<d['x']<s['x']+s['w']) or (d['eixo']=='v' and d['x'] in(s['x'],s['x']+s['w']) and s['y']<d['y']<s['y']+s['h']))]
        if s['id']=='gar':s['pts']=[q for q in s['pts'] if q[1]]
    a['salas']=sl;a['portas']=P;return a
def confere(a):
    g=np.zeros((a['H'],a['W']),int)
    for s in a['salas']:g[s['y']:s['y']+s['h'],s['x']:s['x']+s['w']]+=1
    r=np.argwhere(g!=1);print(a['id'],'planta',len(r),r[:4].tolist())
# ---------- estrutura ----------
def monta(id,q=.7,x0=-9,x1=99):
    """monta só o que aparece entre x0 e x1 (quadrados)"""
    D=andar(id);WW,HH=D['W'],D['H'];C=Cena(q);C.luz=[];C.manchas=[];C.uv=[];C.oclu=[];rg=C.rng;ve=lambda a,b:b>x0 and a<x1
    for s in D['salas']:
        if not ve(s['x'],s['x']+s['w']):continue
        C.tag=s['id'];C.M=[np.eye(4)];rg.seed(sum(ord(c)*(i+3) for i,c in enumerate(id+s['id'])));s['fn'](C,s)
    C.M=[np.eye(4)];C.tag='paredes';TH=.18
    COR={s['id']:s.get('cor','#a9a594') for s in D['salas']};tile={s['id'] for s in D['salas'] if s.get('az')};barra={s['id'] for s in D['salas'] if s.get('barra')}
    def uniao(iv):
        u=[]
        for a,b in sorted(iv):
            if u and a<=u[-1][1]+.001:u[-1][1]=max(u[-1][1],b)
            else:u.append([a,b])
        return u
    def corta(u,v):
        for a,b in v:u=[z for x,y in u for z in ([[x,y]] if b<=x or a>=y else [[x,a],[b,y]]) if z[1]-z[0]>.02]
        return u
    def lado(x,y):
        for s in D['salas']:
            if s['x']<x<s['x']+s['w'] and s['y']<y<s['y']+s['h']:return s
    from kit import TAM,Ruido
    def painel(ax,az,bx,bz,h0,h1,nx,nz,c,mat='reboco'):
        rg.seed(int(abs(ax*70+az*130+h0*11))%99991);l=math.hypot(bx-ax,bz-az);n=max(1,int(l/.3));R=Ruido(int(abs(ax*7+az*13))%991,f=1.5)
        fn=lambda u,v:(ax+(bx-ax)*u,h0+(h1-h0)*v,az+(bz-az)*u)
        def cc(u,v):y=h0+(h1-h0)*v;return 1-.34*np.exp(-y*6)-.14*np.clip(R(u*l,y*1.2),0,1)
        inv=(nx*(bz-az)-nz*(bx-ax))<0;C.malha(fn if not inv else (lambda u,v:fn(1-u,v)),n,max(2,int((h1-h0)/.2)),c,mat,cor=cc if not inv else (lambda u,v:cc(1-u,v)))
        k=C.d[(C.tag,mat)][-1];Q_=k[0];C.d[(C.tag,mat)][-1]=(Q_,np.repeat(np.array([[nx,0,nz]],float),len(Q_),0),np.stack([(Q_[:,0]+Q_[:,2])/TAM[mat],Q_[:,1]/TAM[mat]],1),k[3],k[4])
    def veste(ar,nn,s,h0=0,h1=CORTE):
        c=COR[s['id']];az=s['id'] in tile;b=s['id'] in barra
        if h0==0 and az and h1>1.35:painel(*ar,0,1.35,*nn,'#dfe4dc','azulejo');painel(*ar,1.35,h1,*nn,c)
        elif h0==0 and b and h1>1:painel(*ar,0,.95,*nn,'#3d5a92','pintada');painel(*ar,.95,1.06,*nn,'#c2a040','pintada');painel(*ar,1.06,h1,*nn,c)
        else:painel(*ar,h0,h1,*nn,c)
    def topo(x,z,w,d):rg.seed(5);C.b(x,CORTE-.012,z,w,.014,d,'#26241f','concreto',r=.003,seg=1,var=.02)
    seg={};L=lambda k,a,b:seg.setdefault(k,[]).append((a,b))
    for s in D['salas']:
        X,Y,w_,h=s['x'],s['y'],s['w'],s['h'];L(('h',Y),X,X+w_);L(('h',Y+h),X,X+w_);L(('v',X),Y,Y+h);L(('v',X+w_),Y,Y+h)
    for (e,n),iv in seg.items():
        if n in((0,HH) if e=='h' else (0,WW)):continue
        if e=='v' and not ve(n-.5,n+.5):continue
        vs=[((d['x'] if e=='h' else d['y'])-d['larg']*.45,(d['x'] if e=='h' else d['y'])+d['larg']*.45) for d in D['portas'] if d['eixo']==e and abs((d['y'] if e=='h' else d['x'])-n)<.01]
        for a,b in corta(uniao(iv),vs):
            if e=='h' and not ve(a,b):continue
            cs=sorted({a,b}|{q for s in D['salas'] for q in ((s['x'],s['x']+s['w']) if e=='h' else (s['y'],s['y']+s['h'])) if a<q<b})
            for p0,p1 in zip(cs,cs[1:]):
                if e=='h' and not ve(p0-1,p1+1):continue
                for sg in(-1,1):
                    s=lado((p0+p1)/2,n+sg*.3) if e=='h' else lado(n+sg*.3,(p0+p1)/2)
                    if not s:continue
                    f0,f1=(wx,wx) if e=='h' else (wz,wz);A0,A1,N0=f0(p0),f1(p1),(wz(n) if e=='h' else wx(n))+sg*TH/2;veste((A0,N0,A1,N0) if e=='h' else (N0,A0,N0,A1),(0,sg) if e=='h' else (sg,0),s)
                    m,g=(A0+A1)/2,abs(A1-A0);rg.seed(3);C.b(*((m,0,N0+sg*.007,g,.09,.016) if e=='h' else (N0+sg*.007,0,m,.016,.09,g)),'#4a4a44','concreto',r=.004,seg=1)
            A0,A1=(wx(a),wx(b)) if e=='h' else (wz(a),wz(b));N0=wz(n) if e=='h' else wx(n)
            if e=='h':topo((A0+A1)/2,N0,A1-A0,TH+.012);C.oclu.append(((A0+A1)/2,N0,A1-A0,TH))
            else:topo(N0,(A0+A1)/2,TH+.012,A1-A0+TH);C.oclu.append((N0,(A0+A1)/2,TH,A1-A0))
            for qq,sg in((a,-1),(b,1)):
                Q_=wx(qq) if e=='h' else wz(qq)
                if e=='h':painel(Q_,N0-TH/2,Q_,N0+TH/2,0,CORTE,sg,0,'#a8a08c')
                else:painel(N0-TH/2,Q_,N0+TH/2,Q_,0,CORTE,0,sg,'#a8a08c')
    # portas internas
    for i,d in enumerate(D['portas']):
        e=d['eixo'];t=d['tipo']
        if t=='ext' or not ve(d['x']-2,d['x']+2):continue
        rg.seed(i+70);w_=d['larg']*S*.9;me=t in('metal','grade');C.push(wx(d['x']),0,wz(d['y']),0 if e=='h' else PI/2);c='#59625f' if me or t=='vazio' else '#6a5038'
        for s in(-1,1):C.b(s*(w_/2-.01),0,0,.08,CORTE-.005,TH+.06,c,'lata' if c=='#59625f' else 'madeira',r=.006,grao=1)
        C.b(0,.0,0,w_,.014,TH,'#6e7272','metal',r=.004,grao=0)
        if t!='vazio':
            fl=2 if w_>1.3 else 1;lw=(w_-.1)/fl;sd=1 if any(s['sul'] and s['y']==d['y'] and s['x']<d['x']<s['x']+s['w'] for s in D['salas']) else -1
            for s in((-1,1) if fl==2 else (1,)):
                ab=rg.choice([0,0,.5,.9,1.2]) if t!='grade' else rg.choice([0,.7]);C.push(-s*(w_/2-.05),0,0,(-ab*sd)*s)
                k=rg.choice(['#6f7c7a','#5d6a74','#7a5a40']) if me else rg.choice(['#8a6848','#74563c','#6f7f72'])
                if t=='grade':
                    nb=max(4,int(lw/.11));[C.tubo([(s*(.03+j*(lw-.06)/nb),.03,0),(s*(.03+j*(lw-.06)/nb),CORTE-.03,0)],.012,'#7d8486','metal',6) for j in range(nb+1)];[C.b(s*lw/2,y,0,lw-.01,.05,.045,'#656c6e','metal',r=.004) for y in(.03,.9,CORTE-.07)]
                else:
                    C.b(s*lw/2,.02,0,lw-.006,CORTE-.035,.05,k,'lata' if me else 'madeira',r=.005,grao=1)
                    if me:[C.b(s*lw/2,.95,f*.029,lw*.92,.16,.006,'#a5832c','lata',r=.002) for f in(-1,1)]
                    C.b(s*lw/2,CORTE-.016,0,lw-.006,.006,.052,'#33302a','concreto',r=.002,seg=1);[C.cil(s*(lw-.08),.95,f*.026,.022,.05,'#a9adae','cromo',rx=f*PI/2,seg=10) for f in(-1,1)]
                C.pop()
        C.pop()
    # ---------- casca de concreto, com aberturas ----------
    Zi={'N':wz(0)+.26,'S':wz(HH)-.26}
    for l,nn in(('N',1),('S',-1)):
        zi=Zi[l];ze=zi-nn*.62;zm=(zi+ze)/2;ab=[(x-g/2*.95,x+g/2*.95,g,t,x) for l2,x,g,t in D['ext'] if l2==l]
        for a,b in corta([[0,WW]],[q[:2] for q in ab]):
            if not ve(a,b):continue
            cs=sorted({a,b}|{q for s in D['salas'] for q in(s['x'],s['x']+s['w']) if a<q<b})
            for p0,p1 in zip(cs,cs[1:]):
                s=lado((p0+p1)/2,.3 if l=='N' else HH-.3)
                if s and ve(p0-1,p1+1):veste((wx(p0),zi,wx(p1),zi),(0,nn),s)
            A0,A1=wx(a)-(.36 if a==0 else 0),wx(b)+(.36 if b==WW else 0);topo((A0+A1)/2,zm,A1-A0,.62);C.oclu.append(((A0+A1)/2,zm,A1-A0,.6));C.tag='fachada';C.b((A0+A1)/2,-.3,zm-nn*.005,A1-A0,CORTE+.28,.6,'#8f897b','concreto',r=.003,seg=1);C.tag='paredes'
        for a,b,g,t,x in ab:
            if not ve(a-1,b+1):continue
            rg.seed(int(x*10)+7);X,hw=wx(x),(b-a)*S/2;s=lado(x+.01,.3 if l=='N' else HH-.3);y0={'janela':1.0,'vao':.95,'fresta':1.45}.get(t,0)
            for sg in(-1,1):painel(X+sg*hw,zi,X+sg*hw,ze,y0,CORTE,-sg,0,'#a8a08c')
            if y0:veste((X-hw,zi,X+hw,zi),(0,nn),s,0,y0) if y0<1.4 else painel(X-hw,zi,X+hw,zi,0,y0,0,nn,COR[s['id']]);C.b(X,-.3,zm,hw*2,y0+.3,.6,'#8f897b','concreto',r=.004,seg=1)
            if t in('janela','fresta'):
                C.b(X,y0,zm,hw*2,.06,.07,'#5b6468','metal',r=.004);C.b(X,y0+.05,zm,hw*2-.04,CORTE-y0-.07,.01,'#a9c0c4','vidro',r=.001,seg=1);[C.b(X+q,y0,zm,.06,CORTE-y0,.06,'#5b6468','metal',r=.004) for q in(-hw+.03,0,hw-.03)]
                if t=='janela' and rg.random()<.55:[C.b(X+rg.uniform(-.1,.1),y0+.12+j*.27,zi-nn*.03,hw*2+.25,.17,.035,rg.choice(['#8f7049','#7c6140','#a08258']),'madeira_gasta',r=.004,rz=rg.uniform(-.07,.07)) for j in range(3)]
            elif t=='vao':[C.b(X,y0,zi-nn*q,hw*2-.05,.12,.24,'#96875f','tecido',r=.05) for q in(.1,.36)]
            elif t=='portao':
                for sg in(-1,1):
                    gx=X+sg*hw/2;C.b(gx,.02,zm-nn*.05,hw-.04,CORTE-.05,.08,'#5a4a3e' if x!=31 else '#50575a','lata',r=.006,grao=1);[C.b(gx,y,zm-nn*.05+f*.05,hw-.12,.09,.03,'#3c4144','metal',r=.004) for y in(.3,1.0,1.65) for f in(-1,1)];C.b(gx,CORTE-.03,zm-nn*.05,hw-.04,.012,.1,'#4d4a42','lata',r=.002,seg=1)
                C.b(X,.95,zm+nn*.12,hw*1.9,.14,.12,'#6a4a32','madeira_gasta',r=.01)
            elif t=='porta':
                for sg in(-1,1):C.push(X+sg*hw,0,zm+nn*.0,0);C.push(0,0,0,sg*nn*1.15 if 1 else 0);C.b(-sg*hw/2,.02,0,hw-.02,CORTE-.04,.055,'#5d6a74','lata',r=.005,grao=1);C.b(-sg*hw/2,CORTE-.018,0,hw-.02,.008,.057,'#33302a','concreto',r=.002,seg=1);C.pop();C.pop()
                C.b(X,.0,zm,hw*2,.012,.6,'#8b8778','concreto',r=.003)
            elif t=='vazio':C.b(X,.0,zm,hw*2,.012,.62,'#8b8778','concreto',r=.003)
            if t in('janela','fresta','vao'):C.oclu.append((X,zm,hw*2,.5))
    for X,nn in((0,1),(WW,-1)):
        if not ve(X-1,X+1):continue
        xi=wx(X)+nn*.26;xm=xi-nn*.31;cs=sorted({q for s in D['salas'] if s['x']<=X<=s['x']+s['w'] for q in(s['y'],s['y']+s['h'])})
        for a,b in zip(cs,cs[1:]):
            s=lado(X+nn*.3,(a+b)/2)
            if s:veste((xi,wz(a),xi,wz(b)),(nn,0),s)
        topo(xm,(wz(0)+wz(HH))/2,.62,(HH)*S+.7);C.oclu.append((xm,(wz(0)+wz(HH))/2,.6,HH*S+.7))
        # corredor fechado: laje caída e entulho
        for s in D['salas']:
            if s['id'].startswith('corr') and s['x']<=X<=s['x']+s['w']:
                rg.seed(X+s['y']);C.push(xi+nn*.75,0,wz(s['y']+1),PI/2);T['entulho'](C,2.6,1.5,{});C.pop();[C.b(xi+nn*rg.uniform(.2,1.1),rg.uniform(0,.35),wz(s['y']+1)+rg.uniform(-1.1,1.1),rg.uniform(.5,1.1),.2,rg.uniform(.4,.9),'#98917f','concreto',ry=rg.uniform(0,3),rx=rg.uniform(-.3,.3),rz=rg.uniform(-.3,.3),r=.02) for _ in range(6)];[C.tubo([(xi+nn*.1,rg.uniform(.3,1.3),wz(s['y']+1)+z),(xi+nn*rg.uniform(.7,1.4),rg.uniform(.2,1.1),wz(s['y']+1)+z+rg.uniform(-.3,.3))],.014,'#7a4a34','metal',5) for z in(-.9,-.4,.2,.8)]
    fora(C,D,ve);pisos(C,D,ve);C.M=[np.eye(4)];return C,D
def fora(C,D,ve):
    """o que se vê do lado de fora: rua no térreo, boca do campo e corredor da arquibancada"""
    rg=C.rng;WW,HH=D['W'],D['H'];C.tag='fora';C.M=[np.eye(4)]
    def chao(a,b,c,d,cor,mat,y=-.012):
        rg.seed(9);x0,x1,z0,z1=wx(a),wx(c),wz(b),wz(d);C.malha(lambda u,v:(x0+(x1-x0)*u,y+0*u,z0+(z1-z0)*v),2,2,cor,mat,var=0);q=C.d[(C.tag,mat)][-1];P=q[0];r=TAM[mat];C.d[(C.tag,mat)][-1]=(P,q[1],np.stack([P[:,0]/r,-P[:,2]/r],1),q[3],q[4])
    from kit import TAM
    P=lambda n,x,y,g,w_,d,**k:(rg.seed(int(x*31+y*7)),C.push(wx(x),0,wz(y),-math.radians(g)),T[n](C,w_,d,dict(k,sala='fora')),C.pop()) if ve(x-3,x+3) else None
    if D['fl']==0:
        chao(-1,-3,WW+1,-.2,'#8a887f','concreto')
        for x in(26.5,35.5):P('ninho',x,-1.7,180,3,2.4)
        for x in(28.6,33.4):P('jersey',x,-1.4,0,2,.6);P('ourico',x,-2.3,20,1.2,1.2)
        for x in(14,17,20,23,39,42,45,51,54,57,60):P('arame',x,-1.0,0,4.2,.8)
        for x in(18.5,47,55.5):P('ourico',x,-2.2,40,1.2,1.2)
        P('picape',13.2,-1.6,90,2,5,cor='#4f5648') ;P('sacos_areia',.4,-1.4,0,2,.55);P('barril',4,-.9,0,.65,.65,cor='#8a3a2a');P('barril',8,-.8,0,.65,.65,cor='#6a5a3a');P('pneu',8.6,-1.0,0,.8,.8);P('entulho',49,-1.2,0,1.6,1.0);P('holofote',30,-.9,180,.8,.8);P('holofote',32.2,-.9,180,.8,.8);P('entulho',61.5,-1.3,0,1.5,1)
        chao(28.6,HH-.05,33.4,HH+3,'#5b4a36','concreto');chao(28.6,HH+.7,30,HH+3,'#4b5a30','tapetes' if 0 else 'trico',y=-.006);chao(32,HH+.7,33.4,HH+3,'#4b5a30','trico',y=-.006)
        rg.seed(44)
        for _ in range(1300):
            x=rg.choice([rg.uniform(28.7,30.1),rg.uniform(31.9,33.3)]);y=rg.uniform(HH+.6,HH+2.95)
            if ve(x-1,x+1):C.folha(wx(x),0,wz(y),rg.uniform(0,6.28),rg.uniform(.08,.2),.03,1.0,rg.choice(['#5d7a34','#6f8a3c','#48652c','#8a8a44']))
        for x in(29.6,32.4):P('sacos_areia',x,HH+.75,0,1.4,.55)
    elif D['fl']==2:
        chao(-.2,HH+.1,WW+.2,HH+2.35,'#8f897b','concreto')
        y=HH+2.0;i=-.0
        while i<WW:
            if ve(i-3,i+3) and not any(abs(i+1-x)<1.6 for x in(8,23,39,54)):P('cadeiras_est',i+1,y,180 if 0 else 0,2.9,.55)
            i+=2
        for x in(8,23,39,54):
            if ve(x-2,x+2):[C.b(wx(x),-.02-.0*k,wz(HH+1.6)+k*.3,2.4,.012,.05,'#c2a040','pintada',r=.001,seg=1) for k in range(4)]
        z=wz(HH+1.45)
        for a,b in((0,7),(9,22),(24,38),(40,53),(55,62)):
            if ve(a,b):C.tubo([(wx(a),1.0,z),(wx(b),1.0,z)],.03,'#5a6a7a','lata',8);[C.tubo([(wx(q),0,z),(wx(q),1.0,z)],.022,'#5a6a7a','lata',7) for q in np.arange(a,b+.1,1.0) if ve(q,q+1)]
        for x,g in((3.5,0),(15,0),(27.5,0),(45,0),(58.5,0)):P('entulho',x+1.5,HH+.7,0,1.1,.7);P('sacos_areia',x-1,HH+1.05,0,2.4,.55)
def pisos(C,D,ve):
    PI_={'madeira':('tabuas','#b98552'),'madeira_escura':('tabuas','#855a3c'),'madeira_cinza':('tabuas_gastas','#a3937c'),'azulejo':('azulejo','#e4e4d8'),'concreto':('concreto','#a3a095'),'metal':('metal','#8b9090'),'taco':('tabuas','#9a6e48'),'cimento_q':('concreto','#8d8a80')};C.M=[np.eye(4)];C.tag='piso'
    from kit import TAM
    for s in D['salas']:
        if not ve(s['x'],s['x']+s['w']):continue
        mat,c=PI_[s['piso']];c=hx(c)*.86+hx(s['tom'])*.14;x,y,w_,h=s['x'],s['y'],s['w'],s['h'];R=[(x,y,w_,h)]
        if s['id'].startswith('esc') and s['desce']:
            R=[(x,y,.95,h),(x+.95,y,1.05,.46),(x+.95,y+3.02,1.05,h-3.02)]
            for a,b,e,f in((x+.95,y+.46,x+2,y+.46),(x+.95,y+3.02,x+2,y+3.02),(x+.95,y+.46,x+.95,y+3.02)):C.malha(lambda u,v:(wx(a+(e-a)*u),-3*v,wz(b+(f-b)*u)),2,2,'#6e6a60','concreto')
            C.malha(lambda u,v:(wx(x+.95+1.05*u),-3+0*u,wz(y+.46+2.56*v)),2,2,'#4a4740','concreto')
        for a,b,ww,hh in R:
            C.rng.seed(1);p0,p1,q0,q1=wx(a),wx(a+ww),wz(b),wz(b+hh);C.malha(lambda u,v:(p0+(p1-p0)*u,0*u,q0+(q1-q0)*v),2,2,c,mat,var=0);q=C.d[('piso',mat)][-1];Q_=q[0];r=TAM[mat];of=(sum(map(ord,s['id']))%17)/17;C.d[('piso',mat)][-1]=(Q_,q[1],np.stack([Q_[:,0]/r+of,-Q_[:,2]/r+of*.625],1),q[3],q[4])
def sujeira(C,D,x0,x1):
    r=random.Random(12+D['fl'])
    for _ in range(int(D['W']*D['H']*.28)):
        x,z=wx(r.uniform(0,D['W'])),wz(r.uniform(0,D['H']));w_,d,c,a=r.uniform(.4,1.6),r.uniform(.35,1.3),r.choice(['#241c14','#1a1512','#3a3022','#2c2a20']),r.uniform(.12,.34)
        if wx(x0)-2<x<wx(x1)+2:C.manchas.append(((x,0,z),w_,d,c,a))
