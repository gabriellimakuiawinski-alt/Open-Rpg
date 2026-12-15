/* ===== utilidades ===== */
const rngf=s=>{let a=s>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const hsh=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const fl01=(a,b,c,d)=>{let h=(a*374761393+b*668265263+c*2147483647+d*40503)|0;h=Math.imul(h^h>>>13,1274126177);h^=h>>>16;return(h>>>0)/4294967296};
const ST={wear:0,night:0};            // wear: 0 conservado, 1 abandonado
let EM=[];                            // materiais que brilham à noite
const MATC={},TEXC={},FMC={};
const col=(c)=>new THREE.Color(c);
function wc(c,k=1){ // cor com desgaste (suja, desbota)
  const o=col(c);if(!ST.wear)return o;const g=(o.r+o.g+o.b)/3;
  o.r=o.r*(1-.28*k)+g*.28*k;o.g=o.g*(1-.28*k)+g*.28*k;o.b=o.b*(1-.28*k)+g*.28*k;o.multiplyScalar(1-.16*k);return o}
function mat(c,r=.85,m=0,o={}){const k=c+'|'+r+'|'+m+'|'+ST.wear+JSON.stringify(o);return MATC[k]||(MATC[k]=new THREE.MeshStandardMaterial(Object.assign({color:wc(c),roughness:r,metalness:m},o)))}
const SIDE=0;
/* ===== pintor de células de fachada ===== */
const TINT={sky:['#a9c3d0','#5f7f90'],dark:['#41596a','#1d3140'],green:['#7aa89a','#3f6e63'],bronze:['#b09a72','#6f5a38'],blue:['#7396c6','#34527f'],grey:['#9aa4aa','#59656c'],night:['#2c3a47','#141d26']};
class Pn{
  constructor(ctx,cw,ch,ppm,mode,wear,seed){this.ctx=ctx;this.cw=cw;this.ch=ch;this.ppm=ppm;this.mode=mode;this.wear=wear;this.seed=seed;this.c=0;this.rw=0;this.k=0}
  q(){return fl01(this.seed,this.c,this.rw,this.k++)}
  m(v){return v*this.ppm}
  bg(c){if(this.mode!=='col')return;this.ctx.fillStyle=c;this.ctx.fillRect(0,0,this.cw,this.ch)}
  R(x,y,w,h,c){if(this.mode!=='col')return;const x_=this.ctx;x_.fillStyle=c;x_.fillRect(this.m(x),this.m(y),this.m(w),this.m(h))}
  G(x,y,w,h,c1,c2){if(this.mode!=='col')return;const x_=this.ctx,g=x_.createLinearGradient(0,this.m(y),0,this.m(y+h));g.addColorStop(0,c1);g.addColorStop(1,c2);x_.fillStyle=g;x_.fillRect(this.m(x),this.m(y),this.m(w),this.m(h))}
  L(x1,y1,x2,y2,c,lw=1){if(this.mode!=='col')return;const x=this.ctx;x.strokeStyle=c;x.lineWidth=lw;x.beginPath();x.moveTo(this.m(x1),this.m(y1));x.lineTo(this.m(x2),this.m(y2));x.stroke()}
  A(a){if(this.mode==='col')this.ctx.globalAlpha=a}
  /* janela: estado fixo por hash (conservada, quebrada, tapada, escura, com cortina) */
  win(x,y,w,h,o={}){
    const q=this.q(),q2=this.q(),q3=this.q(),W=this.wear,x_=this.ctx,m=this.m.bind(this);
    const lit=!W&&q<(o.lit??.28);
    if(this.mode==='emis'){ if(!lit)return;
      x_.globalAlpha=.55+q2*.4;x_.fillStyle=q3<.62?'#ffcf86':(q3<.85?'#ffe7b8':'#bfe3ff');x_.fillRect(m(x),m(y),m(w),m(h));x_.globalAlpha=1;return}
    const tn=TINT[o.tint||'sky'];
    let fr=o.frame||'#d8d6cf';
    if(o.arch){ /* arco: moldura e vidro com topo redondo */ }
    x_.fillStyle=W?'#6c6b66':fr;x_.fillRect(m(x),m(y),m(w),m(h));
    const ins=o.ins??.07,gx=x+ins,gy=y+ins,gw=w-2*ins,gh=h-2*ins;
    const brk=W&&q2<.2,brd=W&&q2>=.2&&q2<.3,opn=W&&q2>=.3&&q2<.55;
    if(brd){x_.fillStyle='#4a3a2a';x_.fillRect(m(gx),m(gy),m(gw),m(gh));x_.strokeStyle='#2c2218';x_.lineWidth=1;for(let i=1;i<4;i++){x_.beginPath();x_.moveTo(m(gx),m(gy+gh*i/4));x_.lineTo(m(gx+gw),m(gy+gh*i/4));x_.stroke()}}
    else{
      const g=x_.createLinearGradient(0,m(gy),0,m(gy+gh));
      if(brk||opn){g.addColorStop(0,'#10161b');g.addColorStop(1,'#05080a')}else{g.addColorStop(0,tn[0]);g.addColorStop(1,tn[1])}
      x_.fillStyle=g;x_.fillRect(m(gx),m(gy),m(gw),m(gh));
      if(!W){x_.globalAlpha=.16;x_.fillStyle='#fff';x_.beginPath();x_.moveTo(m(gx),m(gy+gh*.62));x_.lineTo(m(gx+gw*.55),m(gy));x_.lineTo(m(gx+gw*.8),m(gy));x_.lineTo(m(gx),m(gy+gh));x_.fill();x_.globalAlpha=1}
      else if(!brk&&!opn){x_.globalAlpha=.3;x_.fillStyle='#1c1a14';x_.fillRect(m(gx),m(gy),m(gw),m(gh));x_.globalAlpha=1}
      if(brk){x_.strokeStyle='rgba(220,230,235,.55)';x_.lineWidth=1;const cx=gx+gw*(.3+q3*.4),cy=gy+gh*.5;for(let i=0;i<6;i++){const a=i*1.05+q*2;x_.beginPath();x_.moveTo(m(cx),m(cy));x_.lineTo(m(cx+Math.cos(a)*gw*.5),m(cy+Math.sin(a)*gh*.5));x_.stroke()}}
      if(!W&&o.curt!==0&&q3>.55&&q3<.8){x_.globalAlpha=.9;x_.fillStyle=['#d9c9a8','#b9c7b0','#c98c7a','#e4e0d4'][(q*4|0)%4];x_.fillRect(m(gx),m(gy),m(gw),m(gh*(.35+q2*.6)));x_.globalAlpha=1}
    }
    x_.strokeStyle=W?'#3c3b37':(o.mull||'#9a9a94');x_.lineWidth=Math.max(1,this.ppm*.05);
    const sx=o.sx||1,sy=o.sy||1;
    for(let i=1;i<sx;i++){x_.beginPath();x_.moveTo(m(gx+gw*i/sx),m(gy));x_.lineTo(m(gx+gw*i/sx),m(gy+gh));x_.stroke()}
    for(let i=1;i<sy;i++){x_.beginPath();x_.moveTo(m(gx),m(gy+gh*i/sy));x_.lineTo(m(gx+gw),m(gy+gh*i/sy));x_.stroke()}
    if(o.sill){x_.fillStyle=W?'#77756e':o.sill;x_.fillRect(m(x-.1),m(y+h),m(w+.2),m(.12))}
    if(o.lintel){x_.fillStyle=W?'#77756e':o.lintel;x_.fillRect(m(x-.12),m(y-.2),m(w+.24),m(.2))}
  }
}
const PPMK=.55;
const STY={}; // registro de estilos
function style(id,opts={}){const k=id+JSON.stringify(opts);if(STY[k])return STY[k];const d=STYDEF[id];const s=Object.assign({id,key:k,opts},d);return STY[k]=s}
function getTex(S,mode){
  const k=S.key+'|'+ST.wear+'|'+mode;if(TEXC[k])return TEXC[k];
  const ppm=Math.round((S.ppm||34)*PPMK),cw=Math.round(S.bw*ppm),ch=Math.round(S.fh*ppm),tc=S.tc||4,tr=S.tr||4;
  const cv=document.createElement('canvas');cv.width=cw*tc;cv.height=ch*tr;const x=cv.getContext('2d');
  if(mode==='emis'){x.fillStyle='#000';x.fillRect(0,0,cv.width,cv.height)}
  const seed=hsh(S.key);const P=new Pn(x,cw,ch,ppm,mode,ST.wear,seed);
  for(let r=0;r<tr;r++)for(let c=0;c<tc;c++){x.save();x.translate(c*cw,r*ch);x.beginPath();x.rect(0,0,cw,ch);x.clip();P.c=c;P.rw=r;P.k=0;S.cell(P,S.opts,c,r);x.restore()}
  if(mode==='col'){ // sujeira e escorrimentos
    const rr=rngf(seed^7),W=ST.wear;x.save();
    for(let i=0;i<(W?70:16);i++){const px=rr()*cv.width,py=rr()*cv.height,l=ch*(.4+rr()*1.8);const g=x.createLinearGradient(0,py,0,py+l);g.addColorStop(0,`rgba(20,16,10,${(W?.22:.08)*rr()})`);g.addColorStop(1,'rgba(20,16,10,0)');x.fillStyle=g;x.fillRect(px,py,2+rr()*5,l)}
    if(W)for(let i=0;i<40;i++){x.fillStyle=`rgba(${110+rr()*40|0},${60+rr()*20|0},30,${.1+rr()*.14})`;x.fillRect(rr()*cv.width,rr()*cv.height,1+rr()*3,6+rr()*30)} // ferrugem
    for(let i=0;i<500;i++){x.fillStyle=`rgba(${rr()<.5?0:255},${rr()<.5?0:255},${rr()<.5?0:255},${.02+rr()*.04})`;x.fillRect(rr()*cv.width,rr()*cv.height,1,1)}
    x.restore()}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(THREE.sRGBEncoding&&mode==='col')t.encoding=THREE.sRGBEncoding;if(THREE.sRGBEncoding&&mode==='emis')t.encoding=THREE.sRGBEncoding;
  return TEXC[k]=t}
function faceMat(S,rx,ry){
  const k=S.key+'|'+ST.wear+'|'+rx.toFixed(3)+'|'+ry.toFixed(3);if(FMC[k])return FMC[k];
  const t=getTex(S,'col').clone();t.needsUpdate=true;t.repeat.set(rx,ry);
  const m=new THREE.MeshStandardMaterial({map:t,roughness:S.rough??.78,metalness:S.metal??.02});
  if(!ST.wear){const e=getTex(S,'emis').clone();e.needsUpdate=true;e.repeat.set(rx,ry);m.emissiveMap=e;m.emissive=new THREE.Color(0xffffff);m.emissiveIntensity=ST.night?1.15:0;EM.push(m)}
  return FMC[k]=m}
/* ===== geometria básica ===== */
const UNIT=new THREE.BoxGeometry(1,1,1);
function box(g,w,h,d,m,x,y,z,ry=0){const o=new THREE.Mesh(UNIT,m);o.scale.set(w,h,d);o.position.set(x,y+h/2,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;g.add(o);return o}
function cyl(g,rt,rb,h,m,x,y,z,seg=16){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m);o.position.set(x,y+h/2,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
function Inst(geo,m){const a=[];return{n:()=>a.length,add(x,y,z,sx=1,sy=1,sz=1,ry=0){a.push([x,y,z,sx,sy,sz,ry])},build(g){if(!a.length)return;const im=new THREE.InstancedMesh(geo,m,a.length),o=new THREE.Object3D();a.forEach((t,i)=>{o.position.set(t[0],t[1],t[2]);o.scale.set(t[3],t[4],t[5]);o.rotation.y=t[6];o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.castShadow=im.receiveShadow=true;g.add(im)}}}
const ibox=(m)=>Inst(UNIT,m);
/* parede texturada: caixa com bays inteiros */
function wall(g,o){
  const S=o.sty,nx=Math.max(1,Math.round(o.w/S.bw)),nz=Math.max(1,Math.round(o.d/S.bw)),w=nx*S.bw,d=nz*S.bw,h=o.fl*S.fh,y0=o.y0||0;
  const sM=n=>faceMat(S,n/(S.tc||4),o.fl/(S.tr||4));
  const rf=o.roof||mat('#6d6a64',.9),fm=mat('#55524c',.95);
  const stz=o.stz?o.stz:S;const zM=n=>faceMat(stz,n/(stz.tc||4),o.fl/(stz.tr||4));
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[sM(nz),sM(nz),rf,fm,zM(nx),zM(nx)]);
  m.position.set(o.x||0,y0+h/2,o.z||0);m.rotation.y=o.ry||0;m.castShadow=m.receiveShadow=true;g.add(m);
  return{x:o.x||0,z:o.z||0,w,d,h,y0,y1:y0+h,S,ry:o.ry||0,fl:o.fl}}
/* prisma de n lados / cilindro com bays em volta */
function prism(g,o){
  const S=o.sty,h=o.fl*S.fh,y0=o.y0||0,n=o.n||24,bays=o.bays||Math.max(4,Math.round(2*Math.PI*o.r/S.bw/4)*4);
  const t=S.tc||4,mS=faceMat(S,bays/t,o.fl/(S.tr||4));
  const geo=new THREE.CylinderGeometry(o.r,o.r,h,n,1,false);if(n<=8&&o.flat!==false){} 
  const m=new THREE.Mesh(geo,[mS,o.roof||mat('#6d6a64',.9),mat('#55524c',.95)]);
  m.position.set(o.x||0,y0+h/2,o.z||0);m.rotation.y=o.rot||0;m.castShadow=m.receiveShadow=true;g.add(m);
  return{x:o.x||0,z:o.z||0,r:o.r,h,y0,y1:y0+h,fl:o.fl,S}}
/* coberturas */
function gable(g,o){const w=o.w,d=o.d,h=o.h,s=new THREE.Shape();s.moveTo(-w/2-(o.ov||.4),0);s.lineTo(w/2+(o.ov||.4),0);s.lineTo(0,h);s.closePath();
  const geo=new THREE.ExtrudeGeometry(s,{depth:d+(o.ov||.4)*2,bevelEnabled:false});geo.translate(0,0,-(d/2+(o.ov||.4)));
  const m=new THREE.Mesh(geo,o.m);m.position.set(o.x||0,o.y,o.z||0);m.rotation.y=o.ry||0;m.castShadow=m.receiveShadow=true;g.add(m);return m}
function hip(g,o){const m=new THREE.Mesh(new THREE.ConeGeometry(.7071,1,4),o.m);m.rotation.y=Math.PI/4;const p=new THREE.Group();p.add(m);m.position.y=.5;p.scale.set((o.w+(o.ov||.5)*2)*1,o.h,(o.d+(o.ov||.5)*2)*1);p.position.set(o.x||0,o.y,o.z||0);p.rotation.y=o.ry||0;m.castShadow=m.receiveShadow=true;g.add(p);return p}
/* sacadas em instâncias, para um dos lados de uma parede */
function balcRect(g,wl,o){
  const S=wl.S,sl=ibox(o.slab||mat('#9b9a93',.9)),rl=ibox(o.rail||mat('#4a4e52',.6,.3)),gl=ibox(o.glass||mat('#8fb0bd',.2,.1,{transparent:true,opacity:.45}));
  const dep=o.depth||1.4,bw=(o.bw||S.bw)*(o.span||1),ev=o.every||1;
  for(const side of o.sides){
    const nx=side==='+x'?1:side==='-x'?-1:0,nz=side==='+z'?1:side==='-z'?-1:0,len=nx?wl.d:wl.w,cnt=Math.floor(len/(S.bw*ev));
    for(let f=(o.from||1);f<wl.fl;f+=(o.floorStep||1)){const y=wl.y0+f*S.fh;
      for(let i=0;i<cnt;i++){if(o.skip&&o.skip(f,i,cnt))continue;
        const u=-len/2+(i+.5)*len/cnt;const cx=wl.x+(nx?nx*(wl.w/2+dep/2):u),cz=wl.z+(nz?nz*(wl.d/2+dep/2):u);
        const ry=nx?Math.PI/2:0;
        sl.add(cx,y,cz,nx?dep:bw*.92,.16,nx?bw*.92:dep,0);
        if(o.solid){rl.add(cx+nx*(dep/2-.05),y+.08+.5,cz+nz*(dep/2-.05),nx?.1:bw*.92,1.0,nx?bw*.92:.1,0)}
        else{rl.add(cx+nx*(dep/2-.04),y+.16+.05,cz+nz*(dep/2-.04),nx?.05:bw*.92,.08,nx?bw*.92:.05,0);
          gl.add(cx+nx*(dep/2-.04),y+.16+.52,cz+nz*(dep/2-.04),nx?.04:bw*.92,1.0,nx?bw*.92:.04,0)}
        if(o.sideWalls){for(const s of [-1,1]){rl.add(cx+(nx?0:s*(bw*.46)),y+.16+.5,cz+(nz?0:s*(bw*.46)),nx?dep:.08,1,nx?.08:dep,0)}}
      }}}
  sl.build(g);rl.build(g);gl.build(g)}
/* objetos de telhado: casa de máquinas, tanques, ar-condicionado, antenas, painéis */
function roofKit(g,wl,o={}){
  const r=rngf(hsh((o.seed||'')+wl.w+wl.h)),y=wl.y1,W=ST.wear;
  const pm=o.parapet!==false;
  if(pm){const pc=o.pcol||'#8c8a83',pt=o.pt||.35,ph=o.ph||.9;[[0,wl.d/2-pt/2,wl.w,pt],[0,-wl.d/2+pt/2,wl.w,pt]].forEach(([a,b,c,e])=>box(g,c,ph,e,mat(pc,.9),wl.x+a,y,wl.z+b));
    [wl.w/2-pt/2,-wl.w/2+pt/2].forEach(a=>box(g,pt,ph,wl.d-2*pt,mat(pc,.9),wl.x+a,y,wl.z))}
  const n=o.n??5,ac=ibox(mat('#b4b6b8',.5,.5)),cm=mat('#9a9890',.9);
  for(let i=0;i<n;i++){const px=wl.x+(r()-.5)*(wl.w-3),pz=wl.z+(r()-.5)*(wl.d-3),t=r();
    if(t<.35)ac.add(px,y+.5,pz,1.6+r()*1.4,1,1.2+r(),0);
    else if(t<.55)box(g,2.5+r()*3,2.2,2.5+r()*2,cm,px,y,pz);
    else if(t<.75){cyl(g,1.2,1.2,2.4,mat('#8e5a3c',.8),px,y+1.3,pz,10);for(const[ax,az]of[[-.8,-.8],[.8,.8],[-.8,.8],[.8,-.8]])box(g,.15,1.3,.15,mat('#444',.7),px+ax,y,pz+az)}
    else{box(g,.15,2+r()*5,.15,mat('#777',.6,.4),px,y,pz)}}
  ac.build(g);
  if(o.mast){box(g,.5,o.mast,.5,mat('#8a8d90',.5,.6),wl.x+(o.mx||0),y,wl.z+(o.mz||0));for(let k=1;k<4;k++)box(g,2.2*(1-k*.2),.12,.12,mat('#8a8d90',.5,.6),wl.x+(o.mx||0),y+o.mast*(.3+k*.18),wl.z+(o.mz||0))}
  if(o.solar){const sp=ibox(mat('#1d2b4a',.25,.5));for(let i=0;i<o.solar;i++)sp.add(wl.x-wl.w/3+(i%4)*2.2,y+.9,wl.z+(Math.floor(i/4)-.5)*2.4,2,.08,1.5,0);sp.build(g)}
  if(o.heli){cyl(g,6,6,.25,mat('#3d4146',.9),wl.x,y,wl.z,28);const hm=mat('#e8e0c8',.8);cyl(g,4.6,4.6,.27,hm,wl.x,y,wl.z,28);cyl(g,4.3,4.3,.3,mat('#3d4146',.9),wl.x,y,wl.z,28);box(g,1,.32,3.2,hm,wl.x-1.5,y,wl.z);box(g,1,.32,3.2,hm,wl.x+1.5,y,wl.z);box(g,3,.32,1,hm,wl.x,y,wl.z)}
}
/* letreiros com texto (canvas) */
function sign(g,txt,o){
  const cv=document.createElement('canvas'),pw=o.px||512,ph=Math.round(pw*o.h/o.w);cv.width=pw;cv.height=ph;const x=cv.getContext('2d');
  x.fillStyle=o.bg||'#1b1d20';x.fillRect(0,0,pw,ph);if(o.border){x.strokeStyle=o.fg||'#f4efe2';x.lineWidth=ph*.05;x.strokeRect(ph*.06,ph*.06,pw-ph*.12,ph*.88)}
  x.fillStyle=o.fg||'#f4efe2';x.font=`700 ${Math.round(ph*(o.fs||.56))}px system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';
  if(o.sp){x.letterSpacing=o.sp+'px'}x.fillText(txt,pw/2,ph/2+ph*.03);
  const t=new THREE.CanvasTexture(cv);if(THREE.sRGBEncoding)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
  const m=new THREE.MeshStandardMaterial({map:t,roughness:.6,metalness:.05});
  if(!ST.wear||o.always){m.emissiveMap=t;m.emissive=new THREE.Color(0xffffff);m.emissiveIntensity=ST.night?.9:0;EM.push(m)}
  else{m.color=new THREE.Color(0x666666)}
  const p=new THREE.Mesh(new THREE.PlaneGeometry(o.w,o.h),m);p.position.set(o.x,o.y,o.z);p.rotation.y=o.ry||0;if(o.rx)p.rotation.x=o.rx;g.add(p);return p}
/* vegetação de abandono (blocos de mato) */
function weeds(g,pts,seed=1){if(!ST.wear)return;const r=rngf(seed),gm=mat('#4f6b34',1),gm2=mat('#6f7f3a',1),dm=mat('#3a4b27',1);
  const a=[new THREE.IcosahedronGeometry(1,0)];const I1=Inst(a[0],gm),I2=Inst(a[0],gm2),I3=Inst(a[0],dm);
  for(const [x,y,z,s] of pts){const n=3+(r()*3|0);for(let i=0;i<n;i++){const I=[I1,I2,I3][i%3],k=s*(.5+r()*.7);I.add(x+(r()-.5)*s*1.8,y+k*.5,z+(r()-.5)*s*1.8,k,k*.7,k,r()*3)}}
  I1.build(g);I2.build(g);I3.build(g)}
/* terreno: o mapa já tem chão, ruas, árvores e carros */
function site(){return{aw:0,ad:0}}
