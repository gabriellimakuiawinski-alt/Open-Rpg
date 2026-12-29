/* Mapa pronto do estádio (vista de cima). Roda dentro do cidade.html de teste, com o kit do cidade-mesa.js; ver gerar.py.
   Metros: x para a direita, z para baixo, centro do gramado em 0,0. A planta segue o acampamento do modelo 3D do estádio. */
window.ESTADIO=async function(op){
const K=CidadeMesa.kit,T=AREA_CTX.THREE,{U,mat,cv,tex}=K,R=K.rng(2026),rr=(a,b)=>a+(b-a)*R(),pick=a=>a[R()*a.length|0];
const LX=159,LZ=123,A=60,B=42,RC=14,PPQ=op.ppq||72;K.escala(PPQ);
await K.texturas(()=>{});const TX=K.TX();U.tGrama.value=TX.grama;U.tTerra.value=TX.terra;U.tBrita.value=TX.brita;const M=K.materiais();
const cena=new T.Scene(),desc=[],luzes=[],paredes=[];
const sd=(x,z)=>{const qx=Math.abs(x)-(A-RC),qz=Math.abs(z)-(B-RC);return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-RC};
/* acessos abertos na arquibancada: [eixo, lado, centro, meia largura] */
const ACESSO=[['x',-1,2,3.2],['z',1,-3,2.2],['x',1,2,2.2]];
const noAcesso=(x,z,m=0)=>ACESSO.some(([e,s,c,w])=>e==='x'?x*s>0&&Math.abs(z-c)<w+m:z*s>0&&Math.abs(x-c)<w+m);
const alt=(x,z)=>{const d=sd(x,z);if(d<=0||noAcesso(x,z))return 0;if(d<15.3)return 1.2+.494*d;if(d<18.3)return 8.76;return 11.6+.55*(d-18.3)};

/* ---------- máscara do gramado: R terra pisada, G horta, B palha, A concreto ---------- */
const Q=10,mw=LX*Q,mh=LZ*Q,PX=x=>(x+LX/2)*Q,PZ=z=>(z+LZ/2)*Q;
const canal=f=>{const c=document.createElement('canvas');c.width=mw;c.height=mh;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,mw,mh);g.lineCap=g.lineJoin='round';f(g);return g.getImageData(0,0,mw,mh).data};
const via=(g,p,w,a=1)=>{for(const [k,o] of [[1.5,.25],[1.15,.5],[.8,1]]){g.strokeStyle=`rgba(255,255,255,${o*a})`;g.lineWidth=w*k*Q;g.beginPath();p.forEach((q,i)=>{if(!i)g.moveTo(PX(q[0]),PZ(q[1]));else{const b=p[i-1],mx=(b[0]+q[0])/2,mz=(b[1]+q[1])/2;g.quadraticCurveTo(PX(b[0]),PZ(b[1]),PX(mx),PZ(mz));if(i===p.length-1)g.lineTo(PX(q[0]),PZ(q[1]))}});g.stroke()}};
const mancha=(g,x,z,r,q=1,a=1)=>{g.save();g.translate(PX(x),PZ(z));g.scale(1,q);const h=g.createRadialGradient(0,0,0,0,0,r*Q);h.addColorStop(0,`rgba(255,255,255,${a})`);h.addColorStop(.6,`rgba(255,255,255,${a*.85})`);h.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=h;g.beginPath();g.arc(0,0,r*Q,0,7);g.fill();g.restore()};
const CAMPOS=[[-28,-22,18,14,'couve'],[-8,-22,18,14,'milho'],[12,-22,18,14,'tomate'],[31,-22,14,14,'abobora']];
const CURRAL=[[-14,20,18,14,1],[8,20,18,14,-1]];
const FOGOS=[[6,-8,1],[-38,15.2,0],[-38,28,0],[38,-4.5,0],[23,9.5,0]];
const terra=canal(g=>{via(g,[[-79,2],[-56,2],[-44,2.2],[-30,3.2],[-10,1.4],[10,2.6],[30,1.4],[44,2.2],[79,2]],3.6);via(g,[[-3,2],[-2.6,14],[-3.2,30],[-3,61]],2.6);
  for(const x of [-18,2,21.6])via(g,[[x,2],[x+.3,-12],[x,-30]],1.9);via(g,[[-40,2],[-38.4,10],[-38,30]],1.8);via(g,[[38,2],[37,14],[36,26]],2);via(g,[[-45,-33],[0,-32],[44,-33]],1.5,.7);via(g,[[-50,34],[0,36.5],[48,35]],2.4,.8);via(g,[[6,-8],[6,2]],2.2);via(g,[[-34,-6],[-34,3]],2);via(g,[[29,-7],[29,2]],2);
  for(const [x,z,b] of FOGOS)mancha(g,x,z,b?7.6:4.2);for(const [x,z,r] of [[-34,-6,7],[30,-6.5,6.4],[-12,-7,6],[16.5,-8,5.6],[30,22,6.5],[30,8,5.5],[36,29,4],[-48.8,0,5],[-40,20,9],[-36,28,8],[14,37.5,8],[34,37.5,7],[-26,37.6,7],[0,-37.6,9],[-24,-38,6],[26,-38,6]])mancha(g,x,z,r,.8,.9);
  for(let i=0;i<90;i++)mancha(g,rr(-56,56),rr(-38,38),rr(.8,3.2),rr(.5,1),rr(.2,.55))});
const horta=canal(g=>{g.fillStyle='#fff';for(const [x,z,w,d] of CAMPOS)g.fillRect(PX(x-w/2),PZ(z-d/2),w*Q,d*Q);g.fillRect(PX(42.4),PZ(-25),8.6*Q,51*Q)});
const palha=canal(g=>{for(const [x,z,w,d] of CURRAL){g.fillStyle='rgba(255,255,255,.42)';g.fillRect(PX(x-w/2),PZ(z-d/2),w*Q,d*Q);for(let i=0;i<26;i++)mancha(g,x+rr(-w/2+1,w/2-1),z+rr(-d/2+1,d/2-1),rr(1,2.8),rr(.6,1),.7)}mancha(g,-22.6,30.5,3);mancha(g,17,29.8,2.6)});
{const D=new Uint8Array(mw*mh*4);for(let i=0;i<mw*mh;i++){D[i*4]=terra[i*4];D[i*4+1]=horta[i*4];D[i*4+2]=palha[i*4];D[i*4+3]=255}
 const t=new T.DataTexture(D,mw,mh,T.RGBAFormat,T.UnsignedByteType);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;U.uMasc.value=t}
U.uOrg.value=new T.Vector2(-128,-128);U.uAltR.value=new T.Vector4();U.uAltH.value=new T.Vector2();
{const h=new T.DataTexture(new Uint8Array(4),1,1,T.RGBAFormat,T.UnsignedByteType);h.needsUpdate=true;U.uSd.value=h;U.uDir.value=h;U.uTam.value=new T.Vector2(1,1)}

/* ---------- chão: gramado, linhas do campo, horta, palha e a borda de concreto; e a arquibancada com assentos ---------- */
const FUNC=`
float sdE(vec2 p){vec2 q=abs(p)-vec2(${A-RC}.,${B-RC}.);return length(max(q,0.))+min(max(q.x,q.y),0.)-${RC}.;}
float lin(float d){return 1.-smoothstep(.055,.085,abs(d));}
float sdR(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float campo(vec2 p){vec2 a=abs(p);float l=lin(sdR(p,vec2(0.),vec2(52.5,34.)));l=max(l,lin(p.x)*step(a.y,34.));l=max(l,lin(length(p)-9.15));l=max(l,1.-smoothstep(.2,.24,length(p)));
 l=max(l,lin(sdR(a,vec2(44.25,0.),vec2(8.25,20.16)))*step(a.x,52.6));l=max(l,lin(sdR(a,vec2(49.75,0.),vec2(2.75,9.16)))*step(a.x,52.6));l=max(l,1.-smoothstep(.18,.22,length(a-vec2(41.5,0.))));l=max(l,lin(length(a-vec2(41.5,0.))-9.15)*step(a.x,36.));l=max(l,lin(length(a-vec2(52.5,34.))-1.)*step(a.x,52.5)*step(a.y,34.));return l;}
`;
const CHAO=`
 vec2 p=vFXW.xz;float d=sdE(p);vec2 um=(p+vec2(${LX/2},${LZ/2}))/vec2(${LX}.,${LZ}.);vec4 mk=texture2D(uMasc,um);float n=fb(w*.55),f=vn(w*7.),n2=fb(w*2.1+5.),ff=vn(w*46.);
 vec3 te=terraC(w);
 if(d<0.||mk.a<.0){
  vec3 gr=gramaC(w);float fx=step(.5,fract((p.x+52.5)/14.));gr*=.86+.3*fx*step(abs(p.x),52.5)*step(abs(p.y),34.);gr=mix(gr,gr*vec3(1.35,1.18,.7),smoothstep(.45,.7,fb(w*.12+3.))*.7);
  float tr=smoothstep(.36,.62,mk.r+(n-.5)*.75+(f-.5)*.2-dot(gr,vec3(.33))*.3);float bt=smoothstep(.62,.9,mk.r+(n-.5)*.4);
  col=mix(gr,te*mix(.95,1.22,bt),tr);
  float l=campo(p)*(smoothstep(.3,.62,fb(w*1.1+11.)*.7+f*.32))*(1.-mk.g);col=mix(col,vec3(.62,.62,.56)*(.8+.3*ff),l*(.78-.5*tr));
  float hg=texture2D(uMasc,um+(vec2(fb(w*1.3),fb(w*1.3+20.))-.45)*vec2(.0052,.0068)+(vec2(vn(w*6.),vn(w*6.+9.))-.5)*.0016).g;if(hg>.01){float hb=smoothstep(.42,.58,hg);float ly=p.y;if(p.x<41.)ly=(p.y+29.)/1.4;else ly=p.y*0.+.5;float lv=.5-.5*cos(6.2831*fract(ly));vec3 so=terraC(w*1.3)*vec3(.62,.55,.5);so*=p.x<41.?(.55+.75*lv):1.;so*=.8+.4*vn(w*13.);col=mix(col,so,hb);}
  if(mk.b>.01){float pl=smoothstep(.25,.7,mk.b+(n2-.5)*.7);float a1=dot(rep(tGrama,w/3.1),vec3(.4)),a2=dot(rep(tGrama,w/1.9+5.3),vec3(.4));float a3=max(a1,a2*.92);vec3 pa=mix(vec3(.12,.08,.03),vec3(.62,.46,.2),smoothstep(.03,.19,a3))*(.72+.55*n);col=mix(mix(col,te*.85,.6*step(.2,mk.b)),pa,pl*.94);}
  float bo=smoothstep(-2.5,-2.38,d+.35*(fb(w*1.3)-.5));if(bo>0.){vec3 lj=lajeC(w);lj=mix(lj,te*1.1,smoothstep(.55,.72,mk.r+(n-.5)*.5));col=mix(col,lj,bo);}
  col*=1.-.45*smoothstep(-.7,0.,d);
 }
 bool ac=(abs(p.y-2.)<3.2&&p.x<-${A}.+.1)||(abs(p.y-2.)<2.2&&p.x>${A}.-.1)||(abs(p.x+3.)<2.2&&p.y>${B}.-.1);
 if(d>=0.&&ac){col=asfaltoC(w,1.6);col=mix(col,te*1.05,smoothstep(.4,.7,mk.r+(n-.5)*.9)*.7);float es=smoothstep(15.,19.,d);col*=1.-.93*es;}
 else if(d>=0.){
  vec2 a=abs(p),q=a-vec2(${A-RC}.,${B-RC}.);bool cn=q.x>0.&&q.y>0.;bool up=d>18.3;float d0=up?d-18.3:d,ps=up?.9:.85;float k=floor(d0/ps),fr=fract(d0/ps);
  float rad=${RC}.+(up?18.3:0.)+(k+.6)*ps;float s,tot;float cor;
  if(cn){float an=atan(q.y,q.x)/1.5708;tot=floor(rad*1.5708/.52);s=an*tot;cor=min(abs(an-.5)*rad*1.5708,min(an,1.-an)*rad*1.5708+99.);}
  else if(q.x>q.y){s=(p.y+${B-RC}.)/.52;cor=min(abs(p.y-${B-RC}.),abs(p.y+${B-RC}.));cor=min(cor,abs(p.y)>9.?99.:99.);}
  else{s=(p.x+${A-RC}.)/.52;cor=min(abs(a.x-23.),min(abs(p.x)+(p.y>0.?99.:0.),abs(a.x-46.)));}
  vec3 cc=vec3(.2,.195,.18)*(.7+.45*n)*(.85+.25*ff);cc=mix(cc,cc*.55,smoothstep(.55,.75,fb(w*.35+9.)));
  if(!up&&d<.3){col=cc*1.35;}
  else if(!up&&d>15.3){col=lajeC(w)*1.05;float ln=(1.-smoothstep(.05,.07,abs(d-15.6)))*smoothstep(.35,.6,n2);col=mix(col,vec3(.55,.4,.05),ln);col*=.55+.45*smoothstep(18.3,17.2,d);col*=.7+.3*smoothstep(15.3,15.5,d);}
  else{
   vec2 id=vec2(floor(s),k+(up?90.:0.)+(cn?31.:0.)+step(0.,p.x)*7.+step(0.,p.y)*13.);float h=h21(id),fs=fract(s)-.5;
   col=cc*(.62+.38*smoothstep(.0,.16,fr));col*=1.+.3*(1.-smoothstep(.02,.07,abs(fr-.97)));
   if(cor<.75){float dg=fract(d0/ps*2.);col=cc*1.25*(.6+.4*smoothstep(0.,.18,dg));float am=(1.-smoothstep(.06,.1,abs(dg-.1)))*smoothstep(.3,.6,n2+.12);col=mix(col,vec3(.55,.4,.05),am*.8);col*=.7+.3*smoothstep(.75,.62,cor);}
   else{
    float falta=step(h,.13+.5*smoothstep(.58,.74,fb(p*.09+17.)));vec2 e=vec2(abs(fs)*.52,abs(fr-.62)*ps);float as=max(e.x-.205,e.y-.225);as=length(max(vec2(e.x-.13,e.y-.15),0.))-.08;
    vec3 azul=up?(mod(floor((s*.52+k*1.7)/7.),2.)<.5?vec3(.018,.05,.19):vec3(.33,.46,.035)):vec3(.035,.105,.36);if(!up&&mod(k,6.)>4.5)azul=vec3(.62,.42,.02);
    vec3 st=azul*(.55+.75*h21(id+3.3));st=mix(st,vec3(dot(st,vec3(.4))),.06+.26*h21(id+9.));st*=.8;st*=.75+.5*ff;st=mix(st,te*.7,.35*smoothstep(.45,.75,n2));
    float enc=smoothstep(.70,.78,fr);st*=mix(1.12,.62,enc);st*=1.+.5*(1.-smoothstep(.0,.03,abs(as+.03)));st*=1.-.35*smoothstep(.12,.0,length(vec2(fs*.52,(fr-.55)*ps)));
    if(falta<.5){float so=smoothstep(.09,.0,length(max(vec2(e.x-.13-.03,e.y-.15-.03),0.))-.06);col*=1.-.5*so;col=mix(col,st,1.-smoothstep(-.012,.012,as));}
    else{float pf=1.-smoothstep(.02,.035,length(vec2(abs(fs)*.52-.12,(fr-.62)*ps)));col=mix(col,vec3(.13,.06,.03),pf);col=mix(col,gramaC(w)*1.2,smoothstep(.6,.72,fb(w*1.3+31.))*.9);}
   }
   float mt=smoothstep(.66,.74,fb(w*.55+61.))*(1.-smoothstep(.0,.3,abs(fr-.12)));col=mix(col,gramaC(w)*1.15,mt);
  }
 }
 col*=1.24;ao=oclusao(vFXW);`;
const mChao=mat('estadio-chao'+(op.v||''),CHAO.replace(/\$\{/g,'$ {'),{vc:false,plano:1},FUNC);
{const st=.5,nx=LX/st+16,nz=LZ/st+16,g=new T.PlaneGeometry(nx*st,nz*st,nx,nz).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,alt(p.getX(i),p.getZ(i)));g.computeVertexNormals();const m=new T.Mesh(g,mChao);m.receiveShadow=true;m.castShadow=true;m.frustumCulled=false;cena.add(m)}

/* ---------- peças: caixas, cilindros, telhados e desenhos ---------- */
const PE={},ncol=(c,j=.12)=>{const k=1+(R()-.5)*2*j;return c.map(v=>v*k)};
const e4=new T.Matrix4(),q4=new T.Quaternion(),p3=new T.Vector3(),s3=new T.Vector3(),eu=new T.Euler(0,0,0,'YXZ');
const poe=(tp,x,y,z,sx,sy,sz,a,c,k,tx=0,tz=0)=>{(PE[tp]=PE[tp]||[]).push([x,y,z,sx,sy,sz,a,c,k,tx,tz])};
const cx=(x,y,z,sx,sy,sz,a,c,k=0,tx=0,tz=0)=>poe('caixa',x,y,z,sx,sy,sz,a,c,k,tx,tz);
const cl=(x,y,z,r,h,c,k=0)=>poe('cil',x,y,z,r,h,r,R()*6,c,k);
const lona=(x,y,z,w,h,d,a,c)=>poe('telha',x,y,z,w,h,d,a,c,1);
const MAD=[.27,.17,.09],MADC=[.42,.28,.15],MADE=[.13,.08,.05],FER=[.2,.09,.04],ZIN=[.42,.43,.43],CON=[.36,.35,.32],PRE=[.03,.03,.035],SACO=[.42,.35,.22];
const LON=[[.05,.13,.3],[.38,.12,.04],[.1,.13,.05],[.45,.43,.36],[.25,.05,.04],[.3,.24,.12],[.06,.22,.2]];
const gx=(x,z,a,u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)];
/* desenhos em canvas: cada um vira uma folha própria */
const DE={},desenho=(nome,w,h,f,o={})=>{DE[nome]={m:new T.MeshStandardMaterial({map:tex(cv(w,h,f)),roughness:.95,metalness:0,transparent:true,depthWrite:false,side:T.DoubleSide,shadowSide:T.DoubleSide,alphaTest:o.at??.35}),L:[],o}};
const fig=(nome,x,y,z,s,a=0,c=[1,1,1],sz)=>DE[nome].L.push([x,y,z,s,sz||s*(DE[nome].o.r||1),a,c]);
const G=K.rng(88),hs=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
const pano=(g,x,y,w,h,cor,n=9)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();for(let i=0;i<n;i++){const X=x+G()*w,q=g.createLinearGradient(X-w*.12,0,X+w*.12,0);const v=G()<.5?'0,0,0':'255,255,255';q.addColorStop(0,`rgba(${v},0)`);q.addColorStop(.5,`rgba(${v},${.06+G()*.13})`);q.addColorStop(1,`rgba(${v},0)`);g.fillStyle=q;g.save();g.translate(0,(G()-.5)*20);g.transform(1,0,(G()-.5)*.3,1,0,0);g.fillRect(X-w*.12,y-30,w*.24,h+60);g.restore()}for(let i=0;i<w*h/90;i++){g.fillStyle=G()<.6?'rgba(30,22,12,.16)':'rgba(255,255,255,.08)';g.fillRect(x+G()*w,y+G()*h,1+G()*3,1+G()*2)}for(let i=0;i<7;i++){const X=x+G()*w,Y=y+G()*h,r=8+G()*w*.12,q=g.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,'rgba(50,36,20,.3)');q.addColorStop(1,'rgba(50,36,20,0)');g.fillStyle=q;g.fillRect(X-r,Y-r,2*r,2*r)}g.restore()};
/* barraca militar grande: cumeeira na horizontal */
desenho('barracao',1024,760,(g,w,h)=>{const m=56,x=m,y=m,W=w-2*m,H=h-2*m;g.strokeStyle='#cdbf9c';g.lineWidth=3;for(let i=0;i<=6;i++)for(const s of [0,1]){const X=x+W*i/6;g.beginPath();g.moveTo(X,s?y+H-2:y+2);g.lineTo(X+(i-3)*5,s?h-10:10);g.stroke();g.fillStyle='#4a3826';g.fillRect(X+(i-3)*5-4,s?h-14:6,8,9)}
  g.fillStyle='#c9c9c9';g.beginPath();g.moveTo(x,y);for(let i=1;i<=6;i++)g.quadraticCurveTo(x+W*(i-.5)/6,y+11,x+W*i/6,y);for(let i=5;i>=0;i--){}g.lineTo(x+W,y+H);for(let i=5;i>=0;i--)g.quadraticCurveTo(x+W*(i+.5)/6,y+H-11,x+W*i/6,y+H);g.closePath();g.fill();
  const q=g.createLinearGradient(0,y,0,y+H);q.addColorStop(0,'rgba(255,255,255,.12)');q.addColorStop(.47,'rgba(255,255,255,.42)');q.addColorStop(.5,'rgba(255,255,255,.6)');q.addColorStop(.53,'rgba(0,0,0,.18)');q.addColorStop(1,'rgba(0,0,0,.42)');g.globalCompositeOperation='source-atop';g.fillStyle=q;g.fillRect(x,y,W,H);pano(g,x,y,W,H,0,26);
  for(let i=1;i<6;i++){const X=x+W*i/6;g.strokeStyle='rgba(0,0,0,.38)';g.lineWidth=2.5;g.beginPath();g.moveTo(X,y);g.lineTo(X,y+H);g.stroke();g.strokeStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(X+3,y);g.lineTo(X+3,y+H);g.stroke()}
  g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;g.setLineDash([9,7]);g.strokeRect(x+9,y+9,W-18,H-18);g.setLineDash([]);
  for(const [X,Y,a] of [[x+W*.24,y+H*.26,.1],[x+W*.7,y+H*.74,-.2],[x+W*.55,y+H*.2,.3]]){g.save();g.translate(X,Y);g.rotate(a);g.fillStyle='rgba(120,100,70,.75)';g.fillRect(-28,-20,56,40);g.strokeStyle='rgba(240,230,200,.7)';g.lineWidth=2;g.setLineDash([5,4]);g.strokeRect(-24,-16,48,32);g.setLineDash([]);g.restore()}g.globalCompositeOperation='source-over'},{r:.742});
/* cruz do hospital, por cima da barraca clara */
desenho('cruz',256,256,(g)=>{g.fillStyle='rgba(168,28,24,.9)';g.fillRect(92,20,72,216);g.fillRect(20,92,216,72);g.globalCompositeOperation='destination-out';for(let i=0;i<260;i++){g.fillStyle=`rgba(0,0,0,${G()*.6})`;g.fillRect(G()*256,G()*256,G()*9,G()*4)}});
/* barraca de acampar (iglu) */
desenho('iglu',420,560,(g,w,h)=>{const cxx=w/2,cy=h/2;g.strokeStyle='#d8cfb4';g.lineWidth=2.5;for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){g.beginPath();g.moveTo(cxx+a*w*.36,cy+b*h*.38);g.lineTo(cxx+a*w*.48,cy+b*h*.48);g.stroke()}
  g.fillStyle='#d4d4d4';g.beginPath();g.roundRect(w*.08,h*.06,w*.84,h*.88,[120,120,70,70]);g.fill();g.globalCompositeOperation='source-atop';const q=g.createRadialGradient(w*.4,h*.36,10,cxx,cy,h*.55);q.addColorStop(0,'rgba(255,255,255,.65)');q.addColorStop(.5,'rgba(255,255,255,.05)');q.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=q;g.fillRect(0,0,w,h);pano(g,0,0,w,h,0,16);
  g.strokeStyle='rgba(20,20,20,.65)';g.lineWidth=5;g.beginPath();g.moveTo(w*.14,h*.12);g.quadraticCurveTo(cxx+20,cy-10,w*.86,h*.9);g.moveTo(w*.86,h*.12);g.quadraticCurveTo(cxx-20,cy-10,w*.14,h*.9);g.stroke();g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=2;g.stroke();
  g.fillStyle='rgba(12,11,9,.92)';g.beginPath();g.moveTo(w*.32,h*.94);g.quadraticCurveTo(cxx,h*.66,w*.68,h*.94);g.fill();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.moveTo(w*.3,h*.94);g.quadraticCurveTo(w*.36,h*.72,cxx,h*.74);g.lineTo(w*.4,h*.94);g.fill();g.globalCompositeOperation='source-over'},{r:1.333});
/* plantas */
const folha=(g,x,y,a,L,W,c1,c2)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c1;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(L*.25,-W,L*.75,-W*.9,L,0);g.bezierCurveTo(L*.75,W*.9,L*.25,W,0,0);g.fill();g.strokeStyle=c2;g.lineWidth=Math.max(1,W*.09);g.beginPath();g.moveTo(0,0);g.lineTo(L*.92,0);for(let i=1;i<5;i++){g.moveTo(L*i/5.5,0);g.lineTo(L*(i+.9)/5.5,-W*.55);g.moveTo(L*i/5.5,0);g.lineTo(L*(i+.9)/5.5,W*.55)}g.stroke();g.restore()};
for(let v=0;v<3;v++){
 desenho('couve'+v,200,200,g=>{for(let k=0;k<5;k++){const n=9-k,L=92-k*17;for(let i=0;i<n;i++)folha(g,100,100,(i+k*.4+G()*.3)/n*6.283,L*(.85+G()*.2),L*.36,hs(92+G()*22-k*3,34+G()*10,20+k*8+G()*5),hs(88,30,48+k*6,.65))}g.fillStyle=hs(82,42,60);g.beginPath();g.arc(100,100,15,0,7);g.fill()});
 desenho('milho'+v,240,240,g=>{for(let k=0;k<3;k++){const n=7;for(let i=0;i<n;i++){const a=(i+k*.33+G()*.5)/n*6.283,L=112-k*24;g.save();g.translate(120,120);g.rotate(a);g.strokeStyle=hs(86+G()*18,42,22+k*9+G()*6);g.lineWidth=15-k*2;g.lineCap='round';g.beginPath();g.moveTo(4,0);g.quadraticCurveTo(L*.55,(G()-.5)*44,L*.94,(G()-.5)*50);g.stroke();g.strokeStyle=hs(76,45,52,.6);g.lineWidth=2;g.stroke();g.restore()}}for(let i=0;i<12;i++){g.save();g.translate(120,120);g.rotate(G()*6.283);g.fillStyle=hs(44,55,52+G()*14);g.fillRect(2,-2,20+G()*15,4);g.restore()}});
 desenho('tomate'+v,210,210,g=>{for(let i=0;i<54;i++){const a=G()*6.283,d=Math.sqrt(G())*74*(1-i/54*.4);folha(g,105+Math.cos(a)*d,105+Math.sin(a)*d,G()*6.283,26+G()*14,9+G()*4,hs(98+G()*24,38,17+i/54*17+G()*6),hs(90,30,46,.5))}for(let i=0;i<8+v*2;i++){const a=G()*6.283,d=G()*62,x=105+Math.cos(a)*d,y=105+Math.sin(a)*d,r=8+G()*4;g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(x+2,y+3,r,0,7);g.fill();g.fillStyle=G()<.25?hs(34,75,48):hs(6+G()*8,78,42);g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x-r*.35,y-r*.35,r*.25,0,7);g.fill()}g.fillStyle='#8a6a42';g.fillRect(101,101,8,8)});
 desenho('abobora'+v,280,280,g=>{g.strokeStyle=hs(84,34,28);g.lineWidth=5;for(let i=0;i<5;i++){g.beginPath();let x=140,y=140,a=i/5*6.283+G();g.moveTo(x,y);for(let k=0;k<5;k++){a+=(G()-.5)*1.1;x+=Math.cos(a)*25;y+=Math.sin(a)*25;g.lineTo(x,y)}g.stroke()}for(let i=0;i<24;i++){const a=G()*6.283,d=22+G()*94,x=140+Math.cos(a)*d,y=140+Math.sin(a)*d,r=17+G()*13;g.fillStyle=hs(88+G()*24,34,20+G()*15);g.beginPath();for(let k=0;k<=20;k++){const q=k/20*6.283,l=r*(.82+.2*Math.cos(q*5));g.lineTo(x+Math.cos(q)*l,y+Math.sin(q)*l)}g.fill();g.strokeStyle=hs(80,30,46,.6);g.lineWidth=1.6;for(let k=0;k<5;k++){const q=k/5*6.283;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(q)*r*.8,y+Math.sin(q)*r*.8);g.stroke()}}
  for(let i=0;i<2+v%2;i++){const a=G()*6.283,d=34+G()*44,x=140+Math.cos(a)*d,y=140+Math.sin(a)*d,r=22+G()*9;g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x+4,y+6,r,0,7);g.fill();for(let k=0;k<8;k++){const q=k/8*6.283;g.fillStyle=hs(24+G()*7,80,k%2?42:49);g.beginPath();g.ellipse(x+Math.cos(q)*r*.42,y+Math.sin(q)*r*.42,r*.6,r*.36,q,0,7);g.fill()}g.fillStyle='rgba(255,230,170,.3)';g.beginPath();g.ellipse(x-r*.35,y-r*.4,r*.34,r*.2,.7,0,7);g.fill();g.fillStyle='#4c5a24';g.beginPath();g.arc(x,y,r*.18,0,7);g.fill()}});
}
desenho('flores',220,220,g=>{for(let i=0;i<46;i++){const a=G()*6.283,d=Math.sqrt(G())*84;folha(g,110+Math.cos(a)*d*.7,110+Math.sin(a)*d*.7,a+(G()-.5),24+G()*16,6,hs(96+G()*24,34,20+G()*16),hs(90,30,42,.4))}for(let i=0;i<20;i++){const a=G()*6.283,d=Math.sqrt(G())*88,x=110+Math.cos(a)*d,y=110+Math.sin(a)*d,c=pick([[48,85,58],[350,60,55],[285,40,60],[40,20,88]]);for(let k=0;k<6;k++){const q=k/6*6.283;g.fillStyle=hs(c[0],c[1],c[2]-8+G()*14);g.beginPath();g.ellipse(x+Math.cos(q)*5,y+Math.sin(q)*5,5.5,3.6,q,0,7);g.fill()}g.fillStyle='#7a4a12';g.beginPath();g.arc(x,y,3.4,0,7);g.fill()}});
/* bichos */
for(let v=0;v<3;v++)desenho('ovelha'+v,190,280,(g,w,h)=>{const x=w/2;g.fillStyle='#2a2521';for(const [a,b] of [[-34,90],[34,90],[-32,196],[32,196]]){g.beginPath();g.ellipse(x+a,b,9,14,0,0,7);g.fill()}for(let i=0;i<150;i++){const a=G()*6.283,d=Math.sqrt(G()),k=i/150;g.fillStyle=hs(40,16+G()*8,58+k*24+G()*8);const X=x+Math.cos(a)*d*54*(1-k*.25)-k*5,Y=148+Math.sin(a)*d*82*(1-k*.2)-k*6;g.beginPath();g.arc(X,Y,13+G()*5,0,7);g.fill();g.strokeStyle='rgba(110,96,74,.22)';g.lineWidth=1.4;g.beginPath();g.arc(X,Y,8,G()*6,G()*6+3);g.stroke()}
  g.fillStyle=v===1?'#4a4038':'#1f1b18';g.beginPath();g.ellipse(x+(v-1)*8,42,19,28,(v-1)*.2,0,7);g.fill();for(const s of [-1,1]){g.beginPath();g.ellipse(x+(v-1)*8+s*24,52,14,7,s*.5,0,7);g.fill()}g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.ellipse(x+(v-1)*8-5,34,7,14,.1,0,7);g.fill()},{r:1.47});
for(let v=0;v<2;v++)desenho('galinha'+v,120,170,(g,w,h)=>{const b=v?[24,50,34]:[42,22,84];g.fillStyle=hs(b[0],b[1],b[2]-22);g.beginPath();g.moveTo(60,112);g.lineTo(32,164);g.lineTo(60,150);g.lineTo(88,164);g.fill();for(let i=0;i<46;i++){const a=G()*6.283,d=Math.sqrt(G());g.fillStyle=hs(b[0],b[1],b[2]-14+G()*16);g.beginPath();g.ellipse(60+Math.cos(a)*d*24,92+Math.sin(a)*d*34,10,6,1.57+(G()-.5),0,7);g.fill()}g.fillStyle=hs(b[0],b[1],b[2]);g.beginPath();g.arc(60,44,15,0,7);g.fill();g.fillStyle='#b8231a';g.fillRect(56,28,8,26);g.fillStyle='#d99a2a';g.beginPath();g.moveTo(54,30);g.lineTo(60,14);g.lineTo(66,30);g.fill()},{r:1.42});
/* fogueira */
desenho('fogo',400,400,g=>{const c=200;let q=g.createRadialGradient(c,c,0,c,c,190);q.addColorStop(0,'rgba(14,11,9,.95)');q.addColorStop(.6,'rgba(24,19,15,.75)');q.addColorStop(1,'rgba(24,19,15,0)');g.fillStyle=q;g.fillRect(0,0,400,400);for(let i=0;i<300;i++){g.fillStyle=`rgba(${120+G()*60|0},${114+G()*50|0},${106+G()*40|0},${G()*.5})`;const a=G()*6.283,d=Math.sqrt(G())*120;g.fillRect(c+Math.cos(a)*d,c+Math.sin(a)*d,2+G()*4,2+G()*3)}
  for(let i=0;i<15;i++){const a=i/15*6.283,x=c+Math.cos(a)*142,y=c+Math.sin(a)*142;g.save();g.translate(x,y);g.rotate(a+G()*.5);g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.ellipse(5,7,29,23,0,0,7);g.fill();g.fillStyle=hs(30,6,32+G()*20);g.beginPath();g.ellipse(0,0,27+G()*4,20+G()*5,0,0,7);g.fill();g.fillStyle='rgba(255,170,80,.22)';g.beginPath();g.ellipse(-9,0,13,13,0,0,7);g.fill();g.fillStyle='rgba(255,250,240,.2)';g.beginPath();g.ellipse(-3,-7,14,6,0,0,7);g.fill();g.restore()}
  for(let i=0;i<7;i++){g.save();g.translate(c,c);g.rotate(i/7*6.283+.2);g.fillStyle='#1a110b';g.fillRect(4,-15,108,30);g.fillStyle='#4a3020';g.fillRect(34,-13,76,24);g.fillStyle='rgba(255,120,30,.8)';for(let k=0;k<9;k++)g.fillRect(6+G()*38,-11+G()*20,5+G()*9,2+G()*3);g.fillStyle='#8a6a48';g.beginPath();g.ellipse(111,0,6,13,0,0,7);g.fill();g.restore()}
  for(const [r,c1,n] of [[78,'rgba(226,72,12,.62)',12],[58,'rgba(255,140,24,.8)',11],[36,'rgba(255,214,92,.92)',9],[17,'rgba(255,250,214,1)',7]]){g.fillStyle=c1;for(let i=0;i<n;i++){const a=i/n*6.283+G(),d=r*(.55+G()*.55);g.beginPath();g.moveTo(c+Math.cos(a+1.4)*r*.4,c+Math.sin(a+1.4)*r*.4);g.quadraticCurveTo(c+Math.cos(a+.4)*d*.9,c+Math.sin(a+.4)*d*.9,c+Math.cos(a)*d*1.2,c+Math.sin(a)*d*1.2);g.quadraticCurveTo(c+Math.cos(a-.5)*d*.7,c+Math.sin(a-.5)*d*.7,c+Math.cos(a-1.4)*r*.4,c+Math.sin(a-1.4)*r*.4);g.fill()}}},{at:0});
desenho('brilho',256,256,g=>{const q=g.createRadialGradient(128,128,0,128,128,128);q.addColorStop(0,'rgba(255,168,70,.5)');q.addColorStop(.4,'rgba(255,140,50,.2)');q.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=q;g.fillRect(0,0,256,256)},{at:0});
desenho('caldeirao',200,200,g=>{g.strokeStyle='#2a1c10';g.lineWidth=11;for(let i=0;i<3;i++){const a=i/3*6.283+.5;g.beginPath();g.moveTo(100,100);g.lineTo(100+Math.cos(a)*96,100+Math.sin(a)*96);g.stroke()}g.fillStyle='#0e0e10';g.beginPath();g.arc(100,100,60,0,7);g.fill();g.strokeStyle='#4b4d52';g.lineWidth=7;g.beginPath();g.arc(100,100,56,0,7);g.stroke();const q=g.createRadialGradient(88,84,4,100,100,50);q.addColorStop(0,'#b0672c');q.addColorStop(1,'#6a3413');g.fillStyle=q;g.beginPath();g.arc(100,100,49,0,7);g.fill();for(let i=0;i<16;i++){const a=G()*6.283,d=G()*40;g.fillStyle=pick(['#d98a2e','#7f9a3a','#caa06a','#8c2a18']);g.beginPath();g.ellipse(100+Math.cos(a)*d,100+Math.sin(a)*d,7,5,a,0,7);g.fill()}g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.ellipse(84,80,20,9,-.6,0,7);g.fill();g.fillStyle='#7a5a34';g.save();g.translate(100,100);g.rotate(-.7);g.fillRect(10,-5,78,10);g.restore()});
/* mesa comunitária posta */
desenho('mesa',760,300,(g,w,h)=>{const tb=(x,y,W,H,l)=>{g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+5,y+7,W,H);const n=Math.max(1,Math.round(H/28));for(let i=0;i<n;i++){g.fillStyle=hs(27+G()*5,34+G()*8,l+G()*9);g.fillRect(x,y+H*i/n,W,H/n-2);g.strokeStyle='rgba(30,16,6,.3)';g.lineWidth=1;for(let k=0;k<5;k++){const Y=y+H*(i+G())/n;g.beginPath();g.moveTo(x,Y);g.bezierCurveTo(x+W*.3,Y+G()*6-3,x+W*.7,Y+G()*6-3,x+W,Y);g.stroke()}}};tb(24,14,w-48,34,27);tb(24,h-50,w-48,34,27);tb(8,78,w-22,140,34);
  for(let i=0;i<7;i++)for(const s of [0,1]){if(G()<.18)continue;const x=66+i*104+G()*12,y=s?190+G()*6:106+G()*6;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(x+2,y+4,21,0,7);g.fill();g.fillStyle=pick(['#d8d4c8','#b7c2c4','#c9b48a','#8b9aa6']);g.beginPath();g.arc(x,y,20,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=2;g.beginPath();g.arc(x,y,13,0,7);g.stroke();if(G()<.6){g.fillStyle=pick(['#a55a25','#7a8c34','#c9a25a']);g.beginPath();g.arc(x+G()*4-2,y+G()*4-2,9,0,7);g.fill()}g.fillStyle='#9a9a98';g.fillRect(x+25,y-12,3,24)}
  for(let i=0;i<5;i++){const x=100+i*140,y=148;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(x+3,y+4,15,0,7);g.fill();g.fillStyle=pick(['#7c4a22','#45606e','#8a2f22','#c59a4e']);g.beginPath();g.arc(x,y,14,0,7);g.fill();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(x-4,y-5,5,0,7);g.fill()}},{r:.395});
desenho('barril',160,160,g=>{g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(85,88,70,0,7);g.fill();g.fillStyle='#a5a5a5';g.beginPath();g.arc(80,80,70,0,7);g.fill();g.strokeStyle='#e4e4e4';g.lineWidth=6;g.beginPath();g.arc(80,80,64,2.6,5.2);g.stroke();g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=5;g.beginPath();g.arc(80,80,56,0,7);g.stroke();for(let i=0;i<30;i++){const a=G()*6.283,d=G()*56,r=4+G()*15;g.fillStyle=`rgba(${96+G()*40|0},46,16,${.15+G()*.35})`;g.beginPath();g.arc(80+Math.cos(a)*d,80+Math.sin(a)*d,r,0,7);g.fill()}g.fillStyle='#3a3a3a';g.beginPath();g.arc(112,64,10,0,7);g.arc(48,96,6,0,7);g.fill()});
desenho('caixadagua',300,300,g=>{g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(156,160,138,0,7);g.fill();const q=g.createRadialGradient(118,112,10,150,150,140);q.addColorStop(0,'#5e97c8');q.addColorStop(.7,'#2c639a');q.addColorStop(1,'#1b4169');g.fillStyle=q;g.beginPath();g.arc(150,150,138,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=5;for(let i=0;i<12;i++){const a=i/12*6.283;g.beginPath();g.moveTo(150+Math.cos(a)*52,150+Math.sin(a)*52);g.lineTo(150+Math.cos(a)*126,150+Math.sin(a)*126);g.stroke()}g.fillStyle='#234f7c';g.beginPath();g.arc(150,150,46,0,7);g.fill();g.strokeStyle='#7fb0d8';g.lineWidth=4;g.stroke();for(let i=0;i<40;i++){g.fillStyle='rgba(50,44,30,.25)';const a=G()*6.283,d=G()*130;g.beginPath();g.arc(150+Math.cos(a)*d,150+Math.sin(a)*d,3+G()*9,0,7);g.fill()}});
desenho('feno',240,190,(g,w,h)=>{g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(18,20,214,162,20);g.fill();g.fillStyle='#a98436';g.beginPath();g.roundRect(8,8,214,162,18);g.fill();g.globalCompositeOperation='source-atop';for(let i=0;i<900;i++){g.strokeStyle=hs(38+G()*10,45+G()*18,32+G()*34,.8);g.lineWidth=1.5;const x=G()*w,y=G()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(G()-.5)*34,y+(G()-.5)*10);g.stroke()}g.fillStyle='rgba(70,48,18,.8)';g.fillRect(66,0,6,h);g.fillRect(158,0,6,h)},{r:.79});
desenho('alvo',200,200,g=>{g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(106,109,90,0,7);g.fill();for(const [r,c] of [[90,'#b89252'],[76,'#e8e0cc'],[60,'#1f2a3a'],[45,'#2f69a6'],[30,'#a92c20'],[14,'#e6bd35']]){g.fillStyle=c;g.beginPath();g.arc(100,100,r,0,7);g.fill()}for(let i=0;i<16;i++){const a=G()*6.283,d=G()*66;g.fillStyle='#0c0a08';g.beginPath();g.arc(100+Math.cos(a)*d,100+Math.sin(a)*d,2.6,0,7);g.fill()}for(let i=0;i<3;i++){g.save();g.translate(80+G()*40,80+G()*40);g.rotate(G()*6);g.fillStyle='#6b4a28';g.fillRect(0,-2,44,4);g.fillStyle='#c33';g.fillRect(36,-6,12,12);g.restore()}});
desenho('cama',180,340,(g,w,h)=>{g.fillStyle='rgba(0,0,0,.35)';g.fillRect(12,14,164,320);g.fillStyle='#6d7278';g.fillRect(4,4,164,320);g.fillStyle='#d9d5c9';g.fillRect(12,12,148,304);g.fillStyle='#efece2';g.beginPath();g.roundRect(30,22,112,54,16);g.fill();g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=2;g.stroke();g.fillStyle='#8f8f8f';g.fillRect(12,108,148,208);pano(g,12,108,148,208,0,12);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(12,108,148,22)},{r:1.889});
desenho('bandeira',420,660,(g,w,h)=>{g.fillStyle='#5d1512';g.fillRect(8,8,w-16,h-16);g.fillStyle='#141210';g.fillRect(8,8,w-16,58);g.fillRect(8,h-66,w-16,58);g.strokeStyle='#e0a916';g.lineWidth=46;g.lineCap='round';g.beginPath();g.moveTo(104,196);g.lineTo(316,464);g.moveTo(316,196);g.lineTo(104,464);g.stroke();g.lineWidth=11;g.strokeStyle='#d8cfb0';g.strokeRect(48,104,w-96,h-208);pano(g,8,8,w-16,h-16,0,30);g.globalCompositeOperation='destination-out';for(let i=0;i<13;i++){g.beginPath();const s=pick([0,1,2,3]),q=G();g.arc(s<2?s*w:q*w,s<2?q*h:(s-2)*h,6+G()*20,0,7);g.fill()}for(let i=0;i<5;i++){g.beginPath();g.ellipse(40+G()*(w-80),80+G()*(h-160),4+G()*8,5+G()*14,G()*3,0,7);g.fill()}},{r:1.571});
desenho('escada',300,190,(g,w,h)=>{g.fillStyle='#6e6a62';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){const v=78-i*10.5;g.fillStyle=`rgb(${v},${v*.97},${v*.92})`;g.fillRect(18,16+i*21,w-36,21);g.fillStyle=`rgba(210,160,30,${.65-i*.085})`;g.fillRect(18,16+i*21,w-36,3.5)}g.fillStyle='rgba(0,0,0,.6)';g.fillRect(18,150,w-36,40);g.fillStyle='#b99a2c';g.fillRect(10,8,7,h-8);g.fillRect(w-17,8,7,h-8)},{r:.633});
desenho('tapete',320,220,(g,w,h)=>{g.fillStyle='#8a2f22';g.fillRect(10,10,w-20,h-20);g.strokeStyle='#d9b45a';g.lineWidth=7;g.strokeRect(26,26,w-52,h-52);for(let i=0;i<5;i++)for(let j=0;j<3;j++){g.save();g.translate(62+i*49,62+j*48);g.rotate(.785);g.fillStyle=(i+j)%2?'#23415e':'#d9b45a';g.fillRect(-11,-11,22,22);g.restore()}g.strokeStyle='#d8cfb0';g.lineWidth=2;for(let y=12;y<h-10;y+=7){g.beginPath();g.moveTo(1,y);g.lineTo(11,y);g.moveTo(w-11,y);g.lineTo(w-1,y);g.stroke()}pano(g,10,10,w-20,h-20,0,10)},{r:.6875});
desenho('roupa',200,240,(g,w,h)=>{g.fillStyle='#d2d2d2';g.beginPath();g.moveTo(52,12);g.lineTo(84,20);g.lineTo(116,20);g.lineTo(148,12);g.lineTo(196,58);g.lineTo(168,92);g.lineTo(150,76);g.lineTo(152,230);g.lineTo(48,230);g.lineTo(50,76);g.lineTo(32,92);g.lineTo(4,58);g.fill();g.globalCompositeOperation='source-atop';pano(g,0,0,w,h,0,14)},{r:1.2});
desenho('bola',90,90,g=>{g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(49,51,38,0,7);g.fill();g.fillStyle='#eae7dc';g.beginPath();g.arc(44,44,38,0,7);g.fill();g.save();g.clip();g.fillStyle='#1b1b1b';for(const [x,y] of [[44,44],[14,26],[72,24],[20,72],[70,70]]){g.beginPath();for(let k=0;k<5;k++){const a=k/5*6.283;g.lineTo(x+Math.cos(a)*12,y+Math.sin(a)*12)}g.fill()}g.restore()});
desenho('rede',260,760,(g,w,h)=>{g.strokeStyle='rgba(235,235,230,.75)';g.lineWidth=2;for(let y=8;y<h;y+=17){g.beginPath();g.moveTo(14,y);g.quadraticCurveTo(w*.5,y+(G()-.5)*12,w-8,y);g.stroke()}for(let x=14;x<w;x+=17){g.beginPath();g.moveTo(x,8);g.quadraticCurveTo(x+(G()-.5)*10,h/2,x,h-8);g.stroke()}g.fillStyle='#f0efe8';g.fillRect(4,0,14,h);g.fillRect(4,0,w-8,9);g.fillRect(4,h-9,w-8,9);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(16,0,3,h)},{r:2.923,at:.2});
desenho('carrinho',190,330,(g,w,h)=>{g.strokeStyle='#6a4a2a';g.lineWidth=11;g.beginPath();g.moveTo(44,322);g.lineTo(62,120);g.moveTo(146,322);g.lineTo(128,120);g.stroke();g.fillStyle='#191919';g.beginPath();g.roundRect(82,4,26,62,10);g.fill();g.fillStyle='#2f6a4a';g.beginPath();g.moveTo(40,54);g.lineTo(150,54);g.lineTo(166,206);g.lineTo(24,206);g.fill();g.fillStyle='#4a3522';g.beginPath();g.moveTo(54,68);g.lineTo(136,68);g.lineTo(150,192);g.lineTo(40,192);g.fill();for(let i=0;i<90;i++){g.fillStyle=hs(28,30,14+G()*24);g.beginPath();g.arc(52+G()*88,76+G()*110,2+G()*6,0,7);g.fill()}},{r:1.737});
desenho('grafite',900,300,(g,w,h)=>{g.font='bold 170px Impact,Arial Black,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=16;g.strokeStyle='rgba(20,20,24,.85)';g.strokeText('LAR',w/2,h/2);g.fillStyle='rgba(236,186,40,.95)';g.fillText('LAR',w/2,h/2);g.globalCompositeOperation='destination-out';for(let i=0;i<500;i++){g.fillStyle=`rgba(0,0,0,${G()*.6})`;g.fillRect(G()*w,G()*h,G()*12,G()*5)}},{r:.333,at:.05});
desenho('luzinha',64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,248,214,1)');q.addColorStop(.22,'rgba(255,214,120,.95)');q.addColorStop(.4,'rgba(255,180,70,.35)');q.addColorStop(1,'rgba(255,170,60,0)');g.fillStyle=q;g.fillRect(0,0,64,64)},{at:0});
desenho('fantoche',260,200,(g,w,h)=>{g.fillStyle='#5a3c20';g.fillRect(6,92,248,14);g.fillStyle='#8f6f36';for(const s of [0,1])for(let i=0;i<20;i++){g.save();g.translate(s?232:28,99);g.rotate((G()-.5)*1.4+(s?0:3.14));g.fillRect(0,-1.5,24+G()*8,3);g.restore()}g.fillStyle='#8a3b28';g.beginPath();g.roundRect(48,62,164,76,18);g.fill();pano(g,48,62,164,76,0,8);g.fillStyle='#c29a4c';g.beginPath();g.arc(130,96,46,0,7);g.fill();g.fillStyle='#a27c38';g.beginPath();g.arc(130,94,25,0,7);g.fill();g.strokeStyle='rgba(60,40,10,.5)';g.lineWidth=2;for(let r=8;r<46;r+=7){g.beginPath();g.arc(130,95,r,0,7);g.stroke()}},{r:.77});

/* ---------- montagem ---------- */
const parede=(...p)=>{for(let i=2;i<p.length;i+=2)paredes.push([p[i-2],p[i-1],p[i],p[i+1],0])},porta=(a,b,c,d)=>paredes.push([a,b,c,d,1]);
const cont=(x,z,a,c,y=0)=>{cx(x,y,z,12.2,2.6,2.44,a,c,3)};
const ret=(x,z,w,d,a,porta_)=>{const P=(u,v)=>gx(x,z,a,u,v),q=[P(-w/2,-d/2),P(w/2,-d/2),P(w/2,d/2),P(-w/2,d/2)];for(let i=0;i<4;i++){const s=q[i],e=q[(i+1)%4];if(porta_===i){const m=(k)=>[s[0]+(e[0]-s[0])*k,s[1]+(e[1]-s[1])*k],L=Math.hypot(e[0]-s[0],e[1]-s[1]),k=.7/L,a0=m(.5-k),a1=m(.5+k);parede(...s,...a0);porta(...a0,...a1);parede(...a1,...e)}else parede(...s,...e)}};
const fogo=(x,z,g)=>{fig('fogo',x,.12,z,g?4.4:2.3,R()*6);fig('brilho',x,3.2,z,g?17:10);luzes.push({x,z,R:g?9:6,c:'#ff9a3c'})};
const lamp=(x,y,z,s=.8,r=0)=>{fig('luzinha',x,y,z,s);if(r)luzes.push({x,z,R:r,c:'#ffc873'})};
const caixote=(x,z,n=5,r=1.6,y=0)=>{for(let i=0;i<n;i++){const s=rr(.55,1),a=R()*3;cx(x+rr(-r,r),y+(i>3?.6:0),z+rr(-r,r),s,s*.8,s*rr(.8,1.2),a,ncol(pick([MAD,MADC,[.13,.15,.07]]),.2),1)}};
const barris=(x,z,n=4,r=1)=>{for(let i=0;i<n;i++){const a=i/n*6.283+R(),d=n>1?r*(.55+R()*.5):0;const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;cl(X,0,Z,.3,.88,[.1,.1,.1]);fig('barril',X,.92,Z,.68,R()*6,pick([[.25,.42,.62],[.75,.3,.16],[.5,.55,.36],[.85,.72,.3],[.6,.6,.6]]))}};
const sacos=(x,z,a,L,h=2)=>{for(let k=0;k<h;k++)for(let u=-L/2+.3+(k%2)*.3;u<L/2-.1;u+=.62){const [X,Z]=gx(x,z,a,u,0);cx(X,k*.3,Z,.6,.34,.38,a+rr(-.12,.12),ncol(SACO,.18),7)}};
const pneus=(x,z,n=3)=>{for(let i=0;i<n;i++){const X=x+rr(-.9,.9),Z=z+rr(-.9,.9);for(let k=0;k<1+(R()*2|0);k++)poe('miudo',X,.14+k*.26,Z,.82,1,.82,R()*6,[1,1,1],12)}};
const varal=(x0,z0,x1,z1,y=2.1,b=0)=>{const L=Math.hypot(x1-x0,z1-z0),a=-Math.atan2(z1-z0,x1-x0);for(const [x,z] of [[x0,z0],[x1,z1]])cl(x,b,z,.07,y,MADE);cx((x0+x1)/2,b+y-.05,(z0+z1)/2,L,.03,.03,a,[.5,.5,.46]);for(let u=.7;u<L-.4;u+=rr(.8,1.15)){const X=x0+(x1-x0)*u/L,Z=z0+(z1-z0)*u/L;fig('roupa',X+Math.sin(a)*.28,b+y-.3,Z+Math.cos(a)*.28,rr(.62,.85),a+rr(-.12,.12),pick([[.9,.86,.76],[.35,.5,.72],[.7,.28,.2],[.45,.52,.32],[.8,.62,.3],[.35,.33,.36]]))}};
const cerca=(...p)=>{for(let i=2;i<p.length;i+=2){const [x0,z0,x1,z1]=[p[i-2],p[i-1],p[i],p[i+1]],L=Math.hypot(x1-x0,z1-z0),a=-Math.atan2(z1-z0,x1-x0),n=Math.max(1,Math.round(L/2));for(let k=0;k<=n;k++)cl(x0+(x1-x0)*k/n,0,z0+(z1-z0)*k/n,.1,1.35,ncol(MAD,.2));for(let k=0;k<n;k++)for(const [y,o] of [[.55,.07],[1.05,-.05]]){const u=(k+.5)/n;cx(x0+(x1-x0)*u+Math.sin(a)*o,y,z0+(z1-z0)*u+Math.cos(a)*o,L/n+.18,.1,.13,a+rr(-.02,.02),ncol(MADC,.25),1)}}};
const vaso=(x,z,s=1,y=0)=>{cl(x,y,z,.36*s,.42*s,[.33,.13,.07]);fig('flores',x,y+.6*s,z,1.15*s,R()*6)};
const barracao=(x,z,w,d,a,c,nome)=>{fig('barracao',x,2.4,z,w*1.12,a,c,d*1.17);ret(x,z,w,d,a,nome)};
/* casinha de madeira com telhado de zinco remendado */
const casinha=(x,z,w,d,a,y=0,o={})=>{cx(x,y,z,w,2.2,d,a,ncol(MAD),1);const n=Math.max(2,Math.round(w/.95));for(let i=0;i<n;i++){const [X,Z]=gx(x,z,a,-w/2+(i+.5)*w/n,rr(-.08,.08));cx(X,y+2.25+(i%2)*.05,Z,w/n+.12,.05,d+.5+rr(-.1,.25),a+rr(-.025,.025),ncol(R()<.25?FER.map(v=>v*1.6):pick([ZIN,ZIN,[.2,.3,.3],[.36,.17,.1]]),.15),2)}
  if(o.sol){const [X,Z]=gx(x,z,a,w*.1,d*.12);cx(X,y+2.45,Z,1.7,.07,1.05,a,[.03,.05,.14],5)}if(o.cha){const [X,Z]=gx(x,z,a,-w*.32,-d*.3);cl(X,y+2.2,Z,.17,.9,[.12,.12,.12])}for(let i=0;i<2;i++){const [X,Z]=gx(x,z,a,rr(-w/2,w/2)*.8,rr(-d/2,d/2)*.8);poe('miudo',X,y+2.5,Z,.7,1,.7,R()*6,[1,1,1],pick([5,12,4]))}
  if(!y)ret(x,z,w,d,a,o.p??2)};
/* galpão aberto: metade telhado, metade à mostra */
const banca=(x,z,w,d,a,f)=>{const P=(u,v)=>gx(x,z,a,u,v);for(const [u,v] of [[-w/2,-d/2],[w/2,-d/2],[-w/2,d/2],[w/2,d/2],[0,-d/2],[0,d/2]])cl(...(([X,Z])=>[X,0,Z])(P(u,v)),.12,2.5,MADE);const n=Math.round(w/1);for(let i=0;i<n;i++){const [X,Z]=P(-w/2+(i+.5)*w/n,-d*.24+rr(-.07,.07));cx(X,2.55+(i%2)*.05,Z,w/n+.14,.05,d*.56+rr(-.1,.2),a+rr(-.02,.02),ncol(pick([ZIN,ZIN,[.34,.16,.09],[.2,.3,.3]]),.15),2)}f&&f(P)};

/* acampamento (sudoeste) */
[[-42.4,11.6,1.5],[-34.6,11.4,-1.45],[-42.8,18.4,1.6],[-33.6,17.6,-1.6],[-42.6,24.8,1.5],[-33.7,24.6,-1.5],[-42.4,31.4,1.75],[-33.4,31.2,-1.9],[-28.6,14,-1.2],[-28.2,28.2,-1.8]].forEach(([x,z,a],i)=>{fig('iglu',x,1.35,z,rr(2.6,3.1),a,pick([[.16,.3,.55],[.62,.25,.09],[.27,.34,.13],[.5,.42,.22],[.19,.38,.33],[.42,.13,.1]]));vaso(x+rr(-.4,.4),z+2.3*(i%2?1:-1),.7);if(i%2)caixote(x+(i%4===1?2:-1.8),z-1.6,3,.7)});
fogo(-38,15.2);fogo(-38,28);
for(const [x,z] of [[-38,15.2],[-38,28]])for(let i=0;i<4;i++){const a=i/4*6.283+.5;cx(x+Math.cos(a)*2.3,0,z+Math.sin(a)*2.3,1.9,.42,.42,-a+1.57,ncol(MADC),1)}
for(const [x,z,a] of [[-40.4,13.4,.3],[-35.9,17.6,1.2],[-40.6,26.2,-.4],[-35.6,29.6,.9]]){fig('tapete',x,.1,z,rr(1.5,1.9),a);poe('miudo',x+1.1,.12,z+.7,.7,1,.7,R()*6,[1,1,1],13)}barris(-31,12,2,.5);barris(-31.2,30.6,1);fig('caldeirao',-36.3,.8,14.4,.9);
varal(-44.5,7.2,-37.5,6.8);varal(-31,20.8,-25.4,21.4);
/* muro de contêineres do oeste, com portão na estrada */
for(const [z,c] of [[-19.2,[.33,.09,.05]],[-6.8,[.07,.16,.2]],[10.8,[.1,.12,.055]],[23.2,[.2,.21,.22]]])cont(-48.4,z,Math.PI/2,c);cont(-48.6,-7.4,Math.PI/2+.05,[.36,.27,.08],2.6);cont(-48.2,23.6,Math.PI/2-.04,[.33,.09,.05],2.6);
parede(-49.6,-25.3,-47.2,-25.3,-47.2,-.7,-49.6,-.7,-49.6,-25.3);parede(-49.6,4.7,-47.2,4.7,-47.2,29.3,-49.6,29.3,-49.6,4.7);porta(-48.4,-.7,-48.4,4.7);
for(const z of [-.5,4.5])cx(-48.4,0,z,.4,3.4,.4,0,MADE,1);cx(-48.1,.1,.9,.18,2.6,2.5,.12,ncol(ZIN),2);cx(-48.1,.1,3.1,.18,2.6,2.5,-.12,ncol([.34,.16,.09]),2);sacos(-51.4,-1.6,1.57,3.2,3);sacos(-51.4,5.8,1.57,3.2,3);lamp(-47,3.6,-.4,1,5);lamp(-47,3.6,4.5,1);
/* depósito atrás do muro */
caixote(-54,-10,9,2.2);caixote(-54.5,12,8,2);barris(-54.6,-16.4,6,1.5);barris(-54.5,18.6,5,1.3);pneus(-53.6,23.6,5);fig('rede',-56,.5,-23,2.5,.3);cx(-54.4,0,-20.6,1.5,1.1,3,.15,[.11,.13,.06],2);
/* lavouras */
const PLA={couve:[.95,1.4,.92],milho:[.95,1.4,1.35],tomate:[1.15,1.4,1.08],abobora:[2.1,2.8,2.1]};
for(const [x,z,w,d,k] of CAMPOS){const [du,dv,s]=PLA[k];for(let v=.7;v<d-.2;v+=dv)for(let u=.8;u<w-.4;u+=du){if(R()<.045)continue;fig(k+(R()*3|0),x-w/2+u+rr(-.1,.1),k==='milho'?1.5:.42,z-d/2+v+rr(-.09,.09),s*rr(.82,1.14),R()*6,(q=>[q,q,q*.96])(rr(.82,1.08)))}
  if(k==='tomate')for(let v=.7;v<d;v+=dv){for(let u=.4;u<w;u+=3.4)cl(x-w/2+u,0,z-d/2+v,.05,1.5,MADC)}}
for(const z of [-29.4,-14.6])cx(2,.06,z,79,.1,.1,0,[.05,.05,.05]);for(const x of [-37.4,-18,2,21.6,38.4])cx(x+1,.06,-22,.1,.1,14.8,0,[.05,.05,.05]);
fig('fantoche',-28,1.9,-22,2,.1);fig('fantoche',12.4,1.9,-20.7,2,-.15);fig('carrinho',-17.6,.6,-13,.95,.5);fig('carrinho',21.9,.6,-27,.95,2.6);
for(const [x,z] of [[-38.6,-28],[-38.7,-26],[-38.5,-17.5]])barris(x,z,1);for(let i=0;i<5;i++)caixote(-17.9+i*.1,-15.3-i*.7,1,.3);
/* composteira e ferramentas */
cx(-41.4,0,-20,2.6,.9,.12,1.57,MADC,1);cx(-43.9,0,-20,2.6,.9,.12,1.57,MADC,1);cx(-42.6,0,-21.3,2.6,.9,.12,0,MADC,1);cx(-42.6,0,-20,2.3,.7,2.3,.1,[.07,.05,.03],6);
/* hospital de campanha e oficina de costura */
barracao(-34,-6,10,7,0,[1,.98,.92],2);fig('cruz',-36.6,2.55,-7.4,1.9,0);for(const [x,z,a] of [[-41.2,-9.4,.1],[-41.1,-4.6,-.06]])fig('cama',x,.55,z,1,a,[.8,.9,1]);caixote(-41.4,-1.6,4,.8);vaso(-37.8,-1.6);vaso(-30.2,-1.6);
barracao(30,-6.5,9,6,0,[.56,.6,.36],2);varal(24.4,-12.2,35.4,-12.4);fig('tapete',30,.1,-2.4,2.6,.05);vaso(26.6,-2.4);vaso(33.4,-2.5);
/* cozinha, fogueira grande e mesas */
fogo(6,-8,1);fig('caldeirao',2.4,.9,-10.4,1.5,.4);for(let i=0;i<7;i++){const a=i/7*6.283+.2;if(i===5)continue;cx(6+Math.cos(a)*4.3,0,-8+Math.sin(a)*4.3,2.5,.45,.5,-a+1.57,ncol(MADC),1)}
fig('mesa',-3.8,.85,-3.2,4.6,.03);fig('mesa',-3.6,.85,-6.3,4.6,-.03);fig('mesa',12.6,.85,-1.7,4.6,.04);
banca(-12,-8,8,5,0,P=>{const [a,b]=P(0,1.2);cx(a,0,b,6,.9,.9,0,MADC,1);for(let i=0;i<6;i++){const [X,Z]=P(-2.6+i*1.05,1.2);i%2?fig('caldeirao',X,1.1,Z,.62,i):cl(X,.9,Z,.17,.2,pick(LON))}caixote(...P(3,2.6),3,.5)});casinha(-14.4,-2.4,3.4,3,0,0,{sol:1,cha:1});parede(-16,-10.5,-8,-10.5);
banca(16.6,-8.4,7.4,4.6,0,P=>{const [a,b]=P(0,1.1);cx(a,0,b,5.6,.85,1,0,MADC,1);for(let i=0;i<9;i++){const [X,Z]=P(-2.4+i*.6,1.1+rr(-.2,.2));fig(pick(['couve0','abobora1','tomate2']),X,1.05,Z,.62,R()*6)}});parede(13,-10.7,20.2,-10.7);
/* postes com fio de lâmpadas em volta da praça da fogueira */
{const P=[[-1.4,-13],[13.4,-13],[14.4,-3.6],[6,.1],[-1,-1.4]];P.forEach(([x,z],i)=>{cl(x,0,z,.11,3.6,MADE);const [a,b]=P[(i+1)%P.length],n=Math.round(Math.hypot(a-x,b-z)/1.05);for(let k=0;k<=n;k++){const u=k/n,X=x+(a-x)*u,Z=z+(b-z)*u+Math.sin(u*3.14)*.7;lamp(X,3.3,Z,.62);if(k<n){const u2=(k+1)/n,X2=x+(a-x)*u2,Z2=z+(b-z)*u2+Math.sin(u2*3.14)*.7;cx((X+X2)/2,3.3,(Z+Z2)/2,Math.hypot(X2-X,Z2-Z),.03,.035,-Math.atan2(Z2-Z,X2-X),PRE)}}});luzes.push({x:13.4,z:-3,R:5,c:'#ffc873'},{x:-1.2,z:-13,R:5,c:'#ffc873'})}
/* currais */
for(const [x,z,w,d,p] of CURRAL){const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;if(p>0){cerca(b,z-1.3,b,c,a,c,a,e,b,e,b,z+1.3);cx(b+.7,.5,z-1.9,1.6,.9,.1,.7,MADC,1)}else{cerca(a,z-1.3,a,c,b,c,b,e,a,e,a,z+1.3);cx(a-.7,.5,z-1.9,1.6,.9,.1,-.7,MADC,1)}
  cx(x-p*4,0,c+.9,4,.45,.8,0,MADC,1);cx(x-p*4,.36,c+.9,3.7,.1,.55,0,[.1,.16,.18]);cx(x-p*7.6,0,z+2,3.4,.6,1,1.57,MADC,1);fig('feno',x-p*7.6,.75,z+2,1.2,.2);
  casinha(x-p*6.6,e-1.7,4,2.6,0,.001,{});for(let i=0;i<(p>0?16:9);i++){let X,Z,t=0;do{X=x+rr(-w/2+1.6,w/2-1.6);Z=z+rr(-d/2+2.2,d/2-1.2)}while(t++<30&&(Math.hypot(X-(x-p*7),Z-(z+3))<4));fig('ovelha'+(R()*3|0),X,.85,Z,1.05,R()*6.28,(q=>[q,q,q])(rr(.85,1.05)))}}
for(let i=0;i<15;i++)fig('galinha'+(R()<.6?0:1),rr(2,16),.35,rr(18,25.6),.42,R()*6.28);
for(const [x,z,a] of [[-23.8,29.6,.1],[-23.6,31.2,-.05],[-22,30.4,1.5],[17.8,28.8,.2],[18,30.3,0]])fig('feno',x,.7,z,1.7,a);fig('feno',-23.6,1.35,30.4,1.7,.3);
/* horta de temperos (leste) e água */
for(let i=0;i<13;i++){const z=-22.6+i*3.75;if(Math.abs(z-2)<3.2)continue;for(const x of [44.5,48.9]){cx(x,0,z,3.4,.45,1.9,0,MADC,1);cx(x,.4,z,3.1,.1,1.6,0,[.07,.045,.03],6);const k=pick(['flores','couve1','tomate0','flores','couve2','tomate1']);for(let u=-1.1;u<1.3;u+=.72)for(const v of [-.38,.38])fig(k,x+u,.72,z+v,.86,R()*6,(q=>[q,q,q])(rr(.85,1.12)))}}
for(const [x,z] of [[54.2,-25.6],[54.2,-22],[54.3,25],[54.2,28.8]]){for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])cl(x+a*.95,0,z+b*.95,.1,1.6,MADE);fig('caixadagua',x,3,z,2.7,R()*6);cx(x-1.9,.1,z,2,.1,.1,.1,[.3,.3,.3]);parede(x-1,z-1,x+1,z+1);parede(x-1,z+1,x+1,z-1)}
/* oficina, casas e criação (sudeste) */
banca(30,8,7,4.6,.1,P=>{const [a,b]=P(-.4,1);cx(a,0,b,4.6,.9,.95,.1,MADC,1);for(let i=0;i<8;i++){const [X,Z]=P(-2.3+i*.55,1+rr(-.25,.25));cx(X,.9,Z,rr(.15,.5),.14,rr(.08,.2),R()*3,pick([FER,ZIN,PRE,[.5,.1,.06]]),2)}});fogo(23,9.5);pneus(26,13,3);barris(35,11.6,3);casinha(35.6,3.9,3.4,2.6,Math.PI,0,{cha:1,p:2});parede(26.6,5.4,33.4,4.8);
banca(30,22,8,5,0,P=>{for(let i=0;i<4;i++){const [X,Z]=P(-2.8+i*1.9,1.2);cx(X,0,Z,1.6,1,.95,0,MADC,1);cx(X,1,Z,1.5,.05,.85,0,ZIN,2)}});parede(26,19.5,34,19.5);casinha(37,29.4,3.8,3.2,0,0,{sol:1,cha:1,p:0});casinha(27.4,30,3.6,3,0,0,{sol:1,p:0});varal(29.8,28,34.6,28.2);vaso(35.2,27);vaso(38.6,27);vaso(26,27.8);fig('tapete',37,.1,26.6,2,.03);
for(const [x,z] of [[24.6,17.6],[24.4,26.6],[41,34]])poe('copa',x,2.6,z,rr(3.2,4),1,0,R()*6,[.34,.42,.2],R()*4|0);
/* campinho no centro: crianças jogam bola aqui */
fig('bola',-1.2,.3,6.4,.42);for(const z of [5.2,8.2])for(const x of [-13.4,13.8]){cx(x,0,z,.14,1,.14,0,[.7,.7,.66]);}
/* traves originais */
fig('rede',-53.6,1.9,0,2.6,Math.PI,[.95,.95,.92],7.6);fig('rede',53.6,1.9,-2,2.6,0,[.95,.95,.92],7.6);
/* norte: treino, bancos de reserva (rádio e enfermaria), túnel dos jogadores */
for(const [x,n] of [[-14,0],[14,1]]){cx(x,0,-39.2,9,2.2,.14,0,[.4,.42,.42],2);cx(x,2.2,-38.9,9.3,.1,1.3,0,[.5,.5,.47],2);for(const s of [-1,1])cx(x+s*4.5,0,-38.3,.14,2.2,1.9,0,[.4,.42,.42],2);if(n){for(let i=0;i<4;i++)fig('cama',x-3.2+i*2.1,.5,-36.9,.86,Math.PI,pick([[.8,.9,1],[1,.9,.8]]))}else{cx(x,0,-37.2,4,.8,.9,0,MADC,1);cx(x-1,.8,-37.2,.8,.5,.5,.1,PRE,2);cx(x+.4,.8,-37.3,.6,.35,.4,-.1,[.12,.14,.08],2);for(let i=0;i<3;i++)cx(x-1.5+i*1.4,0,-36,.5,.45,.5,R(),MAD,1);cl(x+3.6,2.3,-38.8,.06,5,ZIN)}parede(x-4.5,-37.4,x-4.5,-39.2,x+4.5,-39.2,x+4.5,-37.4)}
for(let i=0;i<4;i++){fig('alvo',-36+i*3.2,1,-38.6,1.35,0);cx(-36+i*3.2,0,-38.9,.12,1.6,.12,0,MADE,1)}for(let i=0;i<3;i++)fig('fantoche',29+i*3.4,1.7,-37.6,1.8,rr(-.3,.3));sacos(-31,-33.6,0,8,2);sacos(33,-33.8,0,6,2);cx(41.6,0,-36.6,3,1,1,.2,[.11,.13,.06],2);
cx(0,0,-41.4,4.6,2.7,1.4,0,CON,0);cx(0,.01,-40.4,3.6,.02,1.6,0,[.004,.004,.005]);fig('escada',0,.06,-40.5,3.6,Math.PI);parede(-2.3,-42,-2.3,-40.6);parede(2.3,-42,2.3,-40.6);porta(-1.8,-40.6,1.8,-40.6);
/* sul: garagem, lenha e combustível */
const carro=(k,x,z,a,c)=>poe('carro_'+k,x,k[0]==='c'?1.35:2.6,z,k[0]==='c'?2.4:3,1,k[0]==='c'?4.6:9.6,a,c);carro('truck0',14,37.6,1.57,[.5,.52,.4]);carro('car0',24.4,37.4,1.5,[.2,.24,.14]);carro('car0',30.6,37.8,1.66,[.42,.36,.24]);carro('car1',37.4,37.2,1.2,[.42,.3,.22]);parede(9.4,36.2,18.6,36.2,18.6,39,9.4,39,9.4,36.2);
barris(6.4,38.6,6,1.4);pneus(42,37.8,5);caixote(20.6,40,3,.6);
for(let i=0;i<34;i++){const x=-33+(i%17)*.62,z=37+Math.floor(i/17)*1.7;cx(x,rr(0,.4),z,.42,.42,1.55,rr(-.04,.04),ncol(pick([MADC,MAD]),.25),1)}cl(-20.6,0,38,.5,.5,MADC);cx(-20.6,.5,38,.9,.06,.12,.6,ZIN,2);fig('carrinho',-18,.6,37,.95,-.7);
barris(-44,36.4,4);caixote(-41,38,5,1);

/* mureta com placas de propaganda */
{const cor=[[.32,.03,.03],[.02,.02,.02],[.04,.12,.34],[.62,.42,.02]];const lado=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/3.8),a=-Math.atan2(z1-z0,x1-x0);for(let i=0;i<n;i++){const u=(i+.5)/n,x=x0+(x1-x0)*u,z=z0+(z1-z0)*u;if(noAcesso(x,z,1.6)||(Math.abs(x)<3&&z<0)||R()<.2)continue;const cai=R()<.16;cx(x+(cai?Math.sin(a)*0:0),cai?.05:.1,z+(z<-40?(cai?1.1:.25):z>40?(cai?-1.1:-.25):0),L/n-.15,cai?.08:1,cai?.95:.09,a+(cai?rr(-.15,.15):0),ncol(cor[i%4]),2)}};lado(-45,-42,45,-42);lado(-45,42,45,42);for(const s of [-1,1])lado(s*59.75,-27,s*59.75,27)}
/* paredes dos acessos e escuro no fundo */
for(const [e,s,c,w] of ACESSO)for(const k of [-1,1]){for(let d=.5;d<19;d+=1.5){const h=alt(e==='x'?s*(60+d):c+k*(w+1.5),e==='x'?c+k*(w+1.5):s*(42+d))+.35;if(e==='x')cx(s*(60+d),0,c+k*(w+.2),1.52,h,.45,0,ncol(CON,.06),0);else cx(c+k*(w+.2),0,s*(42+d),.45,h,1.52,0,ncol(CON,.06),0)}if(e==='x')parede(s*60,c+k*w,s*79.5,c+k*w);else parede(c+k*w,s*42,c+k*w,s*61.5)}
for(const [x,z,a] of [[-62.5,-2.4,1.57],[62.4,5.2,1.57],[.6,44.4,0]])lamp(x,4,z,1,5);sacos(-57.4,-2.6,1.57,2.6,3);sacos(-57.4,6.6,1.57,2.6,3);cx(-60.4,0,2,.25,.9,6.2,0,[.5,.38,.04],2);
/* escadas de saída no corredor do anel, com parede do anel de cima */
const anel=[];for(let i=0;i<4;i++){}
const pt=(lado,t,d)=>{ // ponto na arquibancada: lado n,s,l,o ou canto
  if(lado==='n')return [t,-42-d,0];if(lado==='s')return [t,42+d,Math.PI];if(lado==='o')return [-60-d,t,Math.PI/2];if(lado==='l')return [60+d,t,-Math.PI/2];
  const [sx,sz]={ne:[1,-1],no:[-1,-1],se:[1,1],so:[-1,1]}[lado],a=t*Math.PI/2;return [sx*(46+Math.cos(a)*(14+d)),sz*(28+Math.sin(a)*(14+d)),Math.atan2(-sx*Math.cos(a),-sz*Math.sin(a))]};
const SAI=[['n',-34.5],['n',-11.5],['n',11.5],['n',34.5],['s',-34.5],['s',-14],['s',11.5],['s',34.5],['o',-14],['o',18],['l',-14],['l',18]];
for(const [l,t] of SAI){const [x,z,a]=pt(l,t,17.4);fig('escada',x,8.9,z,2.8,a+Math.PI);const [xa,za]=pt(l,t-1.4,18.3),[xb,zb]=pt(l,t+1.4,18.3);porta(xa,za,xb,zb);lamp(...(([X,Z])=>[X,12,Z])(pt(l,t+1.9,17.9)),.8,0)}
{const vao=l=>SAI.filter(s=>s[0]===l).map(s=>s[1]).sort((a,b)=>a-b);for(const [l,h] of [['n',46],['s',46],['o',28],['l',28]]){let de=-h;const cortes=[...vao(l).map(t=>[t-1.4,t+1.4]),...ACESSO.filter(q=>(q[0]==='x'?(q[1]<0?'o':'l'):'s')===l).map(q=>[q[2]-q[3],q[2]+q[3]])].sort((a,b)=>a[0]-b[0]);for(const [a,b] of [...cortes,[h,h]]){if(a>de)parede(...pt(l,de,18.3).slice(0,2),...pt(l,a,18.3).slice(0,2));de=b}}
 for(const c of ['ne','no','se','so'])for(let i=0;i<8;i++)parede(...pt(c,i/8,18.3).slice(0,2),...pt(c,(i+1)/8,18.3).slice(0,2))}
/* casas, hortinhas, varais e barracas nos assentos */
const deck=(l,t,d,k)=>{const [x,z,a]=pt(l,t,d);if(noAcesso(x,z,3.4))return;const y=alt(...pt(l,t,d+1.8).slice(0,2))+.7,P=(u,v)=>gx(x,z,a,u,-v);
  for(let i=0;i<12;i++){const [X,Z]=P(-2.6+i*.47,rr(-.05,.05));cx(X,y,Z,.45,.12,3.7,a+rr(-.01,.01),ncol(pick([MAD,MADC]),.22),1)}for(const [u,v,w,dp] of [[0,-1.95,5.5,.09],[-2.8,0,.09,3.9],[2.8,0,.09,3.9]]){const [X,Z]=P(u,v);cx(X,y+.85,Z,w,.08,dp,a,MADE,1)}for(const u of [-2.8,0,2.8]){const [X,Z]=P(u,-1.95);cl(X,y,Z,.08,.95,MADE)}
  if(k===0){const [X,Z]=P(-.7,.55);casinha(X,Z,3.2,2.3,a,y+.1,{sol:R()<.6,cha:1});const [A,B]=P(1.9,-.7);vaso(A,B,.8,y+.1);const [E,F]=P(2,.9);cx(E,y+.1,F,.8,.7,.7,a,pick(LON),7);lamp(...(([X,Z])=>[X,y+2.6,Z])(P(1.1,-.9)),.8,4)}
  else if(k===1){for(const u of [-1.4,1.3]){const [X,Z]=P(u,.9);cx(X,y+.1,Z,2,.45,1.1,a,MADC,1);cx(X,y+.5,Z,1.8,.08,.9,a,[.07,.045,.03],6);const q=pick(['couve0','tomate1','flores']);for(const w of [-.55,0,.55]){const [E,F]=P(u+w,.9);fig(q,E,y+.8,F,.75,R()*6)}}const [X,Z]=P(0,-.8);cx(X,y+.1,Z,1.6,.42,.45,a,MADC,1);const [E,F]=P(2,-.9);vaso(E,F,.8,y+.1)}
  else{const [X,Z]=P(-1.2,.7);fig('cama',X,y+.5,Z,1.05,a+1.57,pick([[.5,.65,.9],[.9,.6,.4],[.6,.75,.5]]));const [q,r]=P(1.4,.6);cx(q,y+.1,r,1.3,.6,.8,a,MADC,1);const [p0,p1]=P(-2.4,-.9),[p2,p3]=P(2.4,-.9);varal(p0,p1,p2,p3,1.8,y+.1);const [lx,lz]=P(.9,1.2);lona(lx,y+2.1,lz,3,.35,2,a,ncol(pick(LON)))}};
let kd=0;for(const [l,ts] of [['n',[-40,-28.5,-17.5,-5.8,6.2,17,29,40]],['s',[-40.5,-28,-18.4,6.4,17.4,29,40.5]],['o',[-22,-11,9.6,21]],['l',[-22,-12,9.4,21]],['no',[.22,.78]],['ne',[.24,.8]],['so',[.2,.76]],['se',[.24,.78]]])for(const t of ts){const d=kd%2?4.6:11;deck(l,t,d,[0,1,0,2,1,0,2][kd%7]);if(R()<.62){const [x,z,a]=pt(l,l.length>1?t+(t<.5?-.12:.1):t+rr(-3,3),kd%2?12:4.2);if(!noAcesso(x,z,2.4))fig('iglu',x,alt(x,z)+1.6,z,rr(2.4,2.9),a+Math.PI,pick([[.16,.3,.55],[.27,.34,.13],[.5,.42,.22],[.19,.38,.33],[.55,.22,.08]]))}kd++}
/* bandeiras penduradas nos assentos e o recado pintado */
for(const [l,t] of [['n',-23],['n',23],['s',-23.4],['s',23.4]]){const [x,z,a]=pt(l,t,7.2);fig('bandeira',x,alt(x,z)+.9,z,4.4,a)}
{const [x,z,a]=pt('n',0,8);fig('grafite',x,alt(x,z)+.7,z,15,a)}{const [x,z,a]=pt('l',-3.4,9);fig('grafite',x,alt(x,z)+.7,z,1,a)}
/* vida no corredor do anel */
for(let i=0;i<30;i++){const l=pick(['n','s','o','l']),t=l==='n'||l==='s'?rr(-44,44):rr(-26,26),[x,z]=pt(l,t,rr(16,17.6));if(noAcesso(x,z,1)||SAI.some(s=>s[0]===l&&Math.abs(s[1]-t)<2.6))continue;const q=R();if(q<.35)cx(x,8.8,z,rr(.6,1.1),rr(.5,.9),rr(.6,1),R()*3,ncol(pick([MAD,MADC]),.2),1);else if(q<.6)fig('barril',x,9.7,z,.7,R()*6,pick([[.25,.42,.62],[.75,.3,.16],[.5,.55,.36]]));else poe('miudo',x,8.9,z,rr(.8,1.4),1,rr(.8,1.4),R()*6,[1,1,1],pick([4,5,6,11,12]))}
/* miudezas espalhadas */
for(let i=0;i<2600;i++){const x=rr(-79,79),z=rr(-61,61),d=sd(x,z);const mk=(Math.floor(PZ(z))*mw+Math.floor(PX(x)))*4,te=terra[mk]/255,ho=horta[mk],pa=palha[mk];if(noAcesso(x,z)&&d>0)continue;const y=alt(x,z)+(d>0?.55:.05)+i*.00002,t=R(),v=rr(.75,1.1);let c=-1,s=1;
  if(d>0){if(d>15.3||t>.42)continue;c=t<.16?4:t<.22?6:t<.3?R()*4|0:t<.36?5:14;s=rr(.4,.9)}
  else if(ho>100){if(t<.06){c=4;s=.6}else continue}else if(pa>60){if(t<.12){c=5;s=.4}else continue}
  else if(te>.55){if(t<.2){c=5;s=rr(.3,.7)}else if(t<.26){c=15;s=rr(1.4,2.8)}else if(t<.275){c=8;s=rr(1.2,2.2)}else if(t<.31){c=6;s=.5}else if(t<.35){c=4;s=.8}else continue}
  else{if(t<.6){c=R()*4|0;s=rr(.45,1.3)}else if(t<.7){c=4;s=rr(.6,1.2)}else if(t<.74){c=5;s=.5}else continue}
  poe('miudo',x,y,z,s,1,s,R()*6,[v,v,v*.96],c)}

/* ---------- vira malha ---------- */
const PL=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const GE={caixa:new T.BoxGeometry(1,1,1).translate(0,.5,0),cil:new T.CylinderGeometry(1,1,1,20).translate(0,.5,0)};
{const p=[-.5,0,-.5,.5,0,-.5,.5,1,0,-.5,1,0,-.5,0,.5,.5,0,.5],g=new T.BufferGeometry(),v=[];for(const i of [3,2,1,3,1,0,4,5,2,4,2,3])v.push(p[i*3],p[i*3+1],p[i*3+2]);g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();GE.telha=g}
for(const k in GE){const g=GE[k],n=g.attributes.position.count,c=new Float32Array(n*3).fill(1);g.setAttribute('color',new T.BufferAttribute(c,3))}
const lote=(g,m,L,f,ord,somb)=>{const o=new T.InstancedMesh(g,m,L.length);o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(L.length*3),3);L.forEach((p,i)=>f(p,i,o));o.renderOrder=ord;o.castShadow=somb;o.receiveShadow=true;o.frustumCulled=false;cena.add(o)};
const tr=(o,i,x,y,z,sx,sy,sz,a,c,tx=0,tz=0)=>{eu.set(tx,a,tz);o.setMatrixAt(i,e4.compose(p3.set(x,y,z),q4.setFromEuler(eu),s3.set(sx,sy,sz)));o.instanceColor.array.set(c,i*3)};
for(const k of ['caixa','cil','telha'])if(PE[k]){const g=GE[k].clone(),L=PE[k];g.setAttribute('aS',new T.InstancedBufferAttribute(Float32Array.from(L.flatMap(p=>[p[3],p[4],p[5],p[8]||0])),4));lote(g,M[k],L,(p,i,o)=>tr(o,i,...p.slice(0,8),p[9],p[10]),0,true)}
if(PE.miudo){const L=PE.miudo.sort((a,b)=>a[1]-b[1]),g=PL.clone();g.setAttribute('aCel',new T.InstancedBufferAttribute(Float32Array.from(L,p=>p[8]),1));lote(g,M.miudo,L,(p,i,o)=>tr(o,i,...p.slice(0,8)),12,false)}
if(PE.copa)for(let q=0;q<4;q++){const L=PE.copa.filter(p=>p[8]===q);if(L.length)lote(PL,M.copas[q],L.map(p=>[p[0],p[1],p[2],p[3],1,p[3],p[6],p[7]]),(p,i,o)=>tr(o,i,...p),40,true)}
for(const k in PE)if(k.startsWith('carro_'))lote(PL,M.carro[k.slice(6)],PE[k],(p,i,o)=>tr(o,i,...p.slice(0,8)),20,true);
const ORD={escada:11,tapete:11,cruz:26,barracao:25,fogo:14,brilho:60,luzinha:59,grafite:12,bandeira:13,iglu:22,caixadagua:23,rede:24,milho0:18,milho1:18,milho2:18,caldeirao:21,roupa:27,feno:16};
for(const k in DE){const L=DE[k].L.sort((a,b)=>a[1]-b[1]);if(!L.length)continue;const som=!['brilho','luzinha','escada','tapete','fogo','cruz','grafite'].includes(k);if(k==='brilho'||k==='luzinha'){DE[k].m=new T.MeshBasicMaterial({map:DE[k].m.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending})}lote(PL,DE[k].m,L,(p,i,o)=>tr(o,i,p[0],p[1],p[2],p[3],1,p[4],p[5],p[6]),ORD[k]||15,som)}
const cu=new T.HemisphereLight(0xcdd6e0,0x5a5044,2.05),sol=new T.DirectionalLight(0xffe2ba,2.25);sol.castShadow=true;sol.shadow.mapSize.set(8192,8192);Object.assign(sol.shadow.camera,{left:-105,right:105,top:105,bottom:-105,near:10,far:900});sol.shadow.bias=-.0006;sol.shadow.normalBias=.05;sol.shadow.radius=1.6;sol.position.set(-170,360,-150);cena.add(cu,sol,sol.target);
const area={x0:-LX/2,z0:-LZ/2,w:LX,h:LZ,altura:4096};const m={cena,desc,sol,ymin:-2,ymax:26,X0:-LX/2-4,Z0:-LZ/2-4,X1:LX/2+4,Z1:LZ/2+4};
const corte=op.corte?{...area,x0:op.corte[0],z0:op.corte[1],w:op.corte[2],h:op.corte[3]}:area;
const canvas=await K.desenha(m,corte,()=>{});
const f=PPQ/1.5,px=v=>Math.round(v*f*10)/10,W=LX*f,H=LZ*f,ok=(x,z)=>x>=-1&&z>=-1&&x<=W+1&&z<=H+1;
return {canvas,W,H,ppq:PPQ,paredes:paredes.map(p=>({x1:px(p[0]+LX/2),y1:px(p[1]+LZ/2),x2:px(p[2]+LX/2),y2:px(p[3]+LZ/2),d:p[4],o:0})).filter(p=>ok(p.x1,p.y1)||ok(p.x2,p.y2)),luzes:luzes.map(l=>({x:Math.round(px(l.x+LX/2)),y:Math.round(px(l.z+LZ/2)),R:l.R,c:l.c,a:.9,t:'l',la:60,d:0}))};
};
