"""objetos da skill espalhados pelo pátio: (nome,x,z,giro,larg,prof,params). Só entram onde o chão está livre."""
import numpy as np,math
L=[]
def a(n,x,z,g=0,w=1,d=1,**k):L.append((n,x,z,g,w,d,k))
# feira
a('mesa_roupas',13.2,42,90,1.6,.8);a('sapatos',13,47,90,1.6,.4);a('banca',18.7,46.5,90,2.2,.9,com='legumes');a('balde_varas',13,51.5,0,.5,.5);a('mesa_livros',19,52,90,1.6,.8);a('sacos_abertos',12.8,56.8,90,1.8,.5);a('banca',18.8,57.5,90,2,.9,com='comida');a('carrinho_mao',16,61,30,.7,1.4,com='sacos');a('pilha_caixas',26.2,36.5,0,1.6,.9);a('banca',9.5,35.5,0,2.4,.9,com='ferragens');a('banca',21,35.7,180,2.2,.9,com='roupas');a('cordas',16.2,36,0,1.2,.5)
# cozinha ao ar livre
for x,z,g in((59,14.5,20),(62.5,16.2,20),(66,17.6,20),(61,19.5,20)):a('mesa_ref',x,z,g,2.2,1.5)
a('caldeirao',69.5,9.6,0,.9,.9);a('forno_lenha',74,9,-90,1.5,1.3);a('pia_tripla',59,3.5,0,2.2,.75);a('sacos_abertos',57.5,8.6,90,1.6,.5);a('ilha_cozinha',68.2,5.6,0,2,1);a('pilha_caixas',75.3,13,90,1.6,.8);a('carrinho_louca',57.5,11.6,0,.9,.55)
# enfermaria
a('maca_rodas',13.8,7.5,0,.7,2.1);a('cadeira_rodas',22.8,4.5,40,.65,.9);a('carrinho_med',14.8,4,0,.75,.5);a('cilindros',6.6,7.6,0,.6,.4);a('maca_rodas',24.2,12.5,90,.7,2.1);a('cadeira_rodas',20.8,15.6,-20,.65,.9)
# oficina
a('solda',93,17,0,.8,.7);a('compressor',96,16.4,0,1.3,.6);a('motor_talha',101,17.5,0,1.6,1);a('cavaletes',105.5,17,0,1.8,.75);a('serra_mesa',109.8,17,0,1.2,.9);a('tabuas',113,15.6,90,2.6,.6);a('tambores',88.6,3,0,1.2,1.2);a('palete',118.5,17.5,0,1.2,1,carga='ferro');a('palete',121,17.8,8,1.2,1,carga='pecas' if 0 else 'galoes');a('carrinho_plat',116,20.5,20,1.2,.75);a('bancada',98.6,22,180,2.2,.7,com='mec')
# depósito
for i,(x,z,c) in enumerate(((112.6,51.5,'caixas'),(114.4,51.7,'sacos'),(110.6,55,'latas'),(131,52.5,'tambor'),(131.2,54.6,'comida'),(131,57,'potes'))):a('palete',x,z,i*4-8,1.2,1,carga=c,lona=1 if i==1 else 0)
a('pilha_sacos',96.6,57,0,1.5,1);a('pilha_caixas',88,58.4,0,2.4,1.2);a('carrinho_mao',91.6,57,60,.7,1.4,com='tijolos');a('gaiola',101.5,54.5,0,2.4,.8);a('lonas',106.8,54.4,0,1.5,.7);a('carrinho_plat',98.5,52.7,-15,1.2,.75)
# obras na frente dos prédios
for u in(-98,0,98):
    a('betoneira',u-26,-18,20,1,1.3);a('monte_areia',u-23.6,-18.2,0,1.4,1.1);a('palete',u+24.5,-18.2,5,1.2,1,carga='tijolos');a('cavaletes',u+27.4,-18.2,0,1.8,.75);a('tabuas',u-12.5,-17.4,0,2.8,.6);a('carrinho_mao',u+12.2,-17.4,70,.7,1.4,com='terra')
# hortas
for x,z,c in((-122,0,'terra'),(-103.5,33,'terra'),(-84,-1,'vazio'),(-86.8,42,'terra')):a('carrinho_mao',x,z,x*3,.7,1.4,com=c)
a('pilha_sacos',-103.4,8,0,1.5,1);a('balde_varas',-122.4,33,0,.5,.5);a('sacos_abertos',-85,30,90,1.6,.5);a('tambores',-137.6,30,0,1.2,1.2);a('pilha_caixas',-103.6,56,0,1.6,.8)
# praça, biblioteca de rua, música
a('mesa_livros',-31,-5,0,1.6,.8);a('mesa_livros',-28.6,-5,0,1.6,.8);a('mesa_cha',-8,-4.4,0,1.6,.7);a('mesa_cha',-5.6,3,90,1.6,.7);a('mesa_ref',-34,17,0,2.2,1.5);a('mesa_ref',-29,17.2,0,2.2,1.5);a('tribuna',-37.2,5.4,90,.6,.5)
# acampamentos
for x,z in((-70,12),(-69,53),(-50,54.5),(-34.6,58),(40.2,58.6),(57,59.8)):
    a('caldeirao',x+2.6,z-2.4,0,.9,.9);a('mesa_cha',x-3.6,z+1.6,35,1.6,.7);a('sacos_abertos',x+3.4,z+2.6,50,1.2,.5);a('toalhas',x-2,z-4.4,10,1.4,.45);a('pilha_caixas',x+.6,z+4.6,-10,1.2,.7)
# treino
a('rack_pesos',55.5,28,-90,1.6,.55);a('supino',57.5,31.5,90,1.6,1.4);a('tatame',57,37,0,3,3);a('saco_box',55,41.5,0,.9,.9);a('banco_vest',26.6,30.4,90,1.8,.5)
# estacionamento, bombas
a('pilha_caixas',58.8,30.6,0,1.6,.9);a('tambores',124.2,27.6,0,1.6,1.2);a('compressor',118,28,0,1.3,.6);a('cordas',90,29,0,1.4,.5);a('palete',87.4,29,-6,1.2,1,carga='galoes')
# ferro-velho e norte
a('carrinho_mao',45,-55.5,20,.7,1.4,com='sucata');a('carrinho_mao',64.5,-64.5,-60,.7,1.4,com='sucata');a('cavaletes',30.6,-56.4,0,1.8,.75);a('gaiola',72,-56,0,2.4,.8);a('tambores',34,-65,0,1.6,1.2);a('palete',60.6,-55.4,0,1.2,1,carga='ferro')
a('pilha_caixas',-126,-61.5,0,2,.9);a('tambores',-93,-59,0,1.4,1.2);a('compressor',-49,-63.5,0,1.3,.6);a('tambores',-34.6,-61,0,1.2,1.2);a('alvo_papel',119.5,-65,0,.9,1)
# defesa nos portões
for s in(-1,1):a('jersey',s*8.6,60.6,s*12,2,.6);a('sacos_areia',s*10.6,65,0,2.6,.55,alt=4)
a('ninho',12.6,68.5,180,3,2.4);a('jersey',138,-37.6,90,2,.6);a('sacos_areia',140.6,-24.4,0,2.4,.55,alt=4);a('jersey',-138,12,90,2,.6);a('sacos_areia',-140.6,24.4,0,2.4,.55,alt=4);a('jersey',103,-64.6,0,2,.6);a('sacos_areia',117,-66,0,2.4,.55,alt=4);a('caixas_municao',15.6,65.8,0,.9,.5);a('holofote',-13.6,66.4,180,.8,.8);a('morteiro',-20.6,67.5,180,1,1.2)
def coloca(ALT,H):
    """acha o lugar livre mais perto (até 3,5 m); quem não couber fica de fora"""
    O=ALT>.33;R=[];S=0
    for n,x,z,g,w,d,k in L:
        c,s=math.cos(math.radians(g)),math.sin(math.radians(g));u=np.linspace(-w/2-.12,w/2+.12,max(3,int(w*9)));v=np.linspace(-d/2-.12,d/2+.12,max(3,int(d*9)));A,B=np.meshgrid(u,v);px=A*c+B*s;pz=-A*s+B*c;ok=None
        for r in np.arange(0,3.6,.3):
            for t in range(1 if r==0 else 14):
                q=t/14*6.283;X,Z=x+r*math.cos(q),z+r*math.sin(q);i=((Z+pz+86)*8).astype(int);j=((X+px+160)*8).astype(int)
                if not O[i.clip(0,1375),j.clip(0,2559)].any():ok=(X,Z,i,j);break
            if ok:break
        if not ok:S+=1;print('sem lugar',n,x,z);continue
        O[ok[2],ok[3]]=1;R.append((n,ok[0],ok[1],g,w,d,k))
    print('objetos',len(R),'fora',S);return R
def monta(x0,z0,x1,z1,H):
    import rend,random;from moveis2 import T;import modelos
    ALT=np.load('chao/alt.npy');rend.MATS.clear();n=0;C=rend.Cena(1.);C.luz=[];C.uv=[];C.manchas=[];C.oclu=[]
    for n_,(nome,x,z,g,w,d,k) in enumerate(coloca(ALT,H)):
        if not(x0-4<x<x1+3 and z0-3<z<z1+5):continue
        rg=getattr(__import__('moveis'),'rg',None)
        if hasattr(rg,'seed'):rg.seed(int(abs(x*31+z*7)))
        C.M=[np.eye(4)];C.push(x,float(H(x,z))+.01,z,math.radians(g))
        try:T[nome](C,w,d,dict(k,sala='fora'));n+=1
        except Exception as e:print('ERRO',nome,repr(e))
    for (t,m),l in C.d.items():rend.obj(m,m,l)
    print('postos',n);return C.luz
