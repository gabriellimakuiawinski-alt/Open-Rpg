"""pacote.py andar pasta_do_site [pasta_mestre notas.json]
junta fim/<andar>_*.png, corta em pedaços de até 16 milhões de pixels e grava N.webp, previa.webp e mapa.json (paredes, portas, luzes).
Com pasta_mestre, faz também a versão do mestre com nomes e notas (não vai para o repositório)."""
import sys,os,json,math
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import estadio as E
PX=152;Y={'terreo':(-3,23),'andar1':(-1,15),'andar2':(-1,14)}
def paredes(D,y0):
    seg={};L=lambda k,a,b:seg.setdefault(k,[]).append((a,b));WW,HH=D['W'],D['H'];out=[];P=lambda x,y:(round((x+1)*PX,1),round((y-y0)*PX,1))
    for s in D['salas']:
        x,y,w,h=s['x'],s['y'],s['w'],s['h'];L(('h',y),x,x+w);L(('h',y+h),x,x+w);L(('v',x),y,y+h);L(('v',x+w),y,y+h)
    abre=[(d['eixo'],d['x'] if d['eixo']=='v' else d['y'],(d['y'] if d['eixo']=='v' else d['x']),d['larg'],d['tipo']) for d in D['portas'] if d['tipo']!='ext']+[('h',0 if l=='N' else HH,x,g,t) for l,x,g,t in D['ext'] if t not in('janela','fresta')]
    def poe(e,n,a,b,d=0):
        p,q=(P(a,n),P(b,n)) if e=='h' else (P(n,a),P(n,b));out.append(dict(x1=p[0],y1=p[1],x2=q[0],y2=q[1],d=d,o=0))
    for (e,n),iv in seg.items():
        u=[]
        for a,b in sorted(iv):
            if u and a<=u[-1][1]+.001:u[-1][1]=max(u[-1][1],b)
            else:u.append([a,b])
        for ee,nn,c,l,t in sorted(abre,key=lambda q:q[2]):
            if ee!=e or abs(nn-n)>.01:continue
            a0,b0=c-l*.47,c+l*.47;u=[z for a,b in u for z in([[a,b]] if b<=a0 or a>=b0 else [[a,a0],[b0,b]]) if z[1]-z[0]>.02]
            if t not in('vazio','vao'):poe(e,n,a0,b0,1)
        for a,b in u:poe(e,n,a,b)
    for s in D['salas']:
        if s['id']=='cel':
            k=int(s['w']*1.5/2.9)
            for i in range(1,k):x=s['x']+i*s['w']/k;poe('v',x,0,2.3)
    return out
def luzes(D,y0):
    o=[]
    for s in D['salas']:
        c=s['id'].startswith('corr');n=max(1,round(s['w']/(10 if c else 7)))
        for i in range(n):o.append(dict(x=round((s['x']+(i+.5)*s['w']/n+1)*PX),y=round((s['y']+s['h']/2-y0)*PX),R=6 if c else 5 if s['w']/n<5 else 7,c={'#cfe8e0':'#dff0ee','#e8f0d8':'#eef2dc'}.get(s['luz'],s['luz']),a=.85 if c else .95,b=.18,t='l',la=60,d=0))
    return o
def quebra(t,f,w):
    L=['']
    for p in t.split():
        if f.getlength((L[-1]+' '+p).strip())<=w:L[-1]=(L[-1]+' '+p).strip()
        else:L.append(p)
    return L
def mestre(M,D,y0,pasta,notas):
    FT='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf';FT=FT if os.path.exists(FT) else '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';F=lambda t:ImageFont.truetype(FT,t);K=M.resize((M.width//2,M.height//2),Image.LANCZOS);d=ImageDraw.Draw(K);p=PX//2;n=0;leg=[]
    for s in D['salas']:
        if s['id'][:4] in('corr','pasO','pasL','eixo'):continue
        X,Y_=(s['x']+1.2)*p,(s['y']-y0+.12)*p;f=F(30 if s['w']>3 else 22);LN=quebra(s['nome'],f,(s['w']-.4)*p)
        for i,t in enumerate(LN):d.text((X,Y_+i*34),t,font=f,fill='white',stroke_width=5,stroke_fill='black')
        if notas.get(s['id']):
            n+=1;x,y=(s['x']+1+s['w']-.4)*p,(s['y']-y0+s['h']-.5)*p;d.ellipse((x-24,y-24,x+24,y+24),fill=(178,42,32),outline='white',width=3);d.text((x,y+1),str(n),font=F(28),fill='white',anchor='mm');leg.append('%d. %s: %s'%(n,s['nome'],notas[s['id']]))
    fl=F(26);cw=(K.width-120)//3;cols=[[],[],[]];alt=[0]*3
    for b in leg:b=quebra(b,fl,cw-50);c=alt.index(min(alt));cols[c].append(b);alt[c]+=len(b)*36+22
    R=Image.new('RGB',(K.width,K.height+max(alt)+110),(16,18,18));d=ImageDraw.Draw(R);d.text((60,18),D['titulo']+'  (só mestre)',font=F(36),fill=(242,182,74));R.paste(K,(0,70))
    for c in range(3):
        y=K.height+95
        for b in cols[c]:
            for t in b:d.text((60+c*cw,y),t,font=fl,fill=(232,228,214));y+=36
            y+=22
    os.makedirs(pasta,exist_ok=True);R.save('%s/Estadio - %s - mestre.jpg'%(pasta,{'terreo':'terreo','andar1':'1 andar','andar2':'2 andar'}[D['id']]),quality=88)
if __name__=='__main__':
    id,site=sys.argv[1:3];D=E.andar(id);y0,y1=Y[id];W,H=64*PX,(y1-y0)*PX;M=Image.new('RGB',(W,H))
    for i,x in enumerate((-1,15,31,47)):a=Image.open('fim/%s_%d.png'%(id,x)).convert('RGBA');b=Image.new('RGBA',a.size,(0,0,0,255));b.alpha_composite(a);M.paste(b.convert('RGB'),(i*16*PX,0))
    M=M.filter(ImageFilter.UnsharpMask(2.2,55,1)).filter(ImageFilter.UnsharpMask(.8,110,1)) # devolve a nitidez que o redutor de ruído do render tira
    os.makedirs(site,exist_ok=True);n=math.ceil(W*H/16e6);im=[];c=[round(64*i/n)*PX for i in range(n+1)]
    for i in range(n):q=M.crop((c[i],0,c[i+1],H));assert q.width*q.height<=16e6;q.save('%s/%d.webp'%(site,i+1),quality=94,method=5);im.append(dict(arq='%d.webp'%(i+1),x=c[i],y=0,w=q.width,h=H))
    M.resize((3200,round(3200*H/W)),Image.LANCZOS).save(site+'/previa.webp',quality=86,method=5)
    w=paredes(D,y0);l=luzes(D,y0);json.dump(dict(W=W,H=H,grade=PX,imagens=im,paredes=w,luzes=l),open(site+'/mapa.json','w'),separators=(',',':'));print(id,W,H,n,len(w),sum(q['d'] for q in w),len(l),[os.path.getsize('%s/%d.webp'%(site,i+1))//1000 for i in range(n)])
    if len(sys.argv)>3:mestre(M,D,y0,sys.argv[3],json.load(open(sys.argv[4]))[id])
