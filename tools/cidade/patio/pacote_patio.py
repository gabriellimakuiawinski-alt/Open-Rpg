"""Junta o pátio ao pacote dos 28 andares: base menor (1/4) + 24 pedaços nítidos."""
import io,json,zipfile,os,sys
from PIL import Image
D='/home/claude/base/';P=json.load(open(D+'pacote.json'));Y=json.load(open('patio.json'));Q,OX,OY=152,456,304;VEL=D+'Base dos Sobreviventes - andares.zip';NOVO=sys.argv[1];PASTA=sys.argv[2]
por={a['id']:a for a in P['andares']};PORT=(-22.5,-1.5,1.5,22.5)
for a in P['andares']:a['lig']=[l for l in a['lig'] if l['para']!='patio']
L=[]
for l in Y['lig']:
    o=l.pop('_o');b=por[l['para']]
    if o=='t':
        e=[k for k in b['lig'] if k['t']=='desce'][2];l['px'],l['py']=e['px'],e['py'];L.append(l)
        for k in [k for k in b['lig'] if k['t']=='desce']:b['lig'].append(dict(t='sobe',para='patio',r='Telhado',x=k['x'],y=k['y'],w=k['w'],h=k['h'],px=l['x']+l['w']//2,py=l['y']+l['h']//2+20))
    else:
        c=OX+(o+33)/1.5*Q;l['px'],l['py']=round(c),OY+10*Q-round(.9*Q);L.append(l)
        x0=c-150 if o!=1.5 else c-130;w=300 if abs(o)>2 else 280
        b['lig'].append(dict(t='sai',para='patio',r='Pátio',x=round(x0),y=OY+10*Q,w=w,h=2*Q,px=l['x']+l['w']//2,py=l['y']+round(2.1*64)))
T={(i,j):Image.open(f'{PASTA}/{i}_{j}.png').convert('RGB') for i in range(6) for j in range(4)};w,h=T[0,0].size;k=3264/w
I=Image.new('RGB',(4896,2496));imgs=[dict(arq='patio-0.webp',x=0,y=0,s=4)];blobs={}
def webp(im,q):b=io.BytesIO();im.save(b,'WEBP',quality=q,method=5);return b.getvalue()
for (i,j),t in T.items():
    I.paste(t.resize((816,624),Image.LANCZOS),(i*816,j*624));n=f'patio-{j*6+i+1}.webp';blobs[n]=webp(t,88);imgs.append(dict(arq=n,x=i*3264,y=j*2496,w=3264,h=2496,**({} if k==1 else dict(s=k))))
blobs['patio-0.webp']=webp(I,90)
P['predios']=['Prédio 1','Prédio 2','Prédio 3','Pátio'];P['W'],P['H']=19584,9984
P['andares']=[a for a in P['andares'] if a['id']!='patio']+[dict(id='patio',p=3,n=0,nome='Pátio e telhados',rot='Pátio',grade=96,paredes=Y['paredes'],luzes=Y['luzes'],lig=L,imagens=imgs)]
ids=set(a['id'] for a in P['andares']);assert all(l['para'] in ids for a in P['andares'] for l in a['lig']);assert all(len(a['lig'])<=40 for a in P['andares'])
with zipfile.ZipFile(NOVO,'w',zipfile.ZIP_STORED) as z:
    v=zipfile.ZipFile(VEL)
    for n in v.namelist():
        if n!='andares.json':z.writestr(n,v.read(n))
    for n,b in blobs.items():z.writestr(n,b)
    z.writestr('andares.json',json.dumps(P,ensure_ascii=False,separators=(',',':')))
print(len(P['andares']),os.path.getsize(NOVO)/1e6,'MB; pátio',sum(map(len,blobs.values()))/1e6)
