/* ===== CENTRO COMERCIAL ===== */
const C=(h)=>h; const Z=0;
function canopy(g,x,y,z,w,d,ry,c='#3b3f44',posts=true){const m=mat(c,.6,.3);box(g,w,.3,d,m,x,y,z,ry);if(posts){const s=Math.sin(ry||0),co=Math.cos(ry||0);[-1,1].forEach(k=>{const px=x+k*(w/2-.5)*co+ (d/2-.4)*s,pz=z-k*(w/2-.5)*s+(d/2-.4)*co;box(g,.3,y,.3,m,px,0,pz)})}}
function colonnade(g,x,z,n,sp,r,h,m,rot=0){for(let i=0;i<n;i++){const u=(i-(n-1)/2)*sp;cyl(g,r,r*1.08,h,m,x+Math.cos(rot)*u,0,z-Math.sin(rot)*u,14);cyl(g,r*1.35,r*1.35,.35,m,x+Math.cos(rot)*u,h,z-Math.sin(rot)*u,14)}}
function spire(g,x,y,z,h,r,m){const c=new THREE.Mesh(new THREE.ConeGeometry(r,h,8),m);c.position.set(x,y+h/2,z);c.castShadow=true;g.add(c);return c}
const glassM=()=>mat('#6f95a8',.12,.55,{transparent:true,opacity:.55,side:THREE.DoubleSide});

/* C1 */
defM('c01','com','Torre Sky','Torre de vidro com coroa escalonada',34,'Radisson Blu Sky e Swissôtel, em Tallinn',
 'Lâmina de vidro azulado de 34 andares sobre um pódio de 4, com varanda-terraço, marquise em balanço, aletas verticais nos cantos e coroa escalonada com antena. É o arranha-céu típico do centro de negócios.',g=>{
 const pod=wall(g,{sty:style('shop',{wall:'#5b6068',sign:'#20262b',sign2:'#b8c2c8',tint:'dark'}),w:56,d:38,fl:1});
 const p2=wall(g,{sty:style('ribbon',{wall:'#c8ccd0',band:'#7d8a94',tint:'blue'}),w:56,d:38,fl:3,y0:pod.y1,roof:mat('#8d9096')});
 roofKit(g,p2,{seed:'c1p',n:6,solar:8});canopy(g,0,5.2,21.5,24,6,0,'#2d3338');
 const t=wall(g,{sty:style('curtain',{tint:'sky',spand:'#22303a',fin:'#9fb0ba'}),w:31.2,d:26.4,fl:26,y0:p2.y1,x:-3,z:0});
 const t2=wall(g,{sty:style('curtain',{tint:'blue',spand:'#1f2d38'}),w:22.8,d:19.2,fl:5,y0:t.y1,x:-3,z:0});
 const t3=wall(g,{sty:style('fins',{tint:'dark',fin:'#d9dee1'}),w:14,d:12,fl:3,y0:t2.y1,x:-3,z:0,roof:mat('#4c5258')});
 box(g,16,.5,14,mat('#3c434a',.6,.4),-3,t3.y1,0);roofKit(g,t3,{seed:'c1',n:2,mast:38,mx:3,mz:2,parapet:false});
 for(const sx of [-1,1])for(const sz of [-1,1])box(g,.5,t.h+2,.5,mat('#c3cdd3',.3,.7),-3+sx*15.7,t.y0,sz*13.3);
 sign(g,'SKY',{w:10,h:3.2,x:-3,y:p2.y1+2.4,z:19.3,bg:'#0d1114',fg:'#e8f0f4',sp:10});
 site(g,56,38,{trees:12})});

/* C2 */
defM('c02','com','Torre Oval Hotelli','Torre elíptica de vidro verde com topo inclinado',27,'Swissôtel Tallinn (torre curva) e hotéis do porto',
 'Torre elíptica de faixas contínuas de vidro verde, com disco de restaurante giratório perto do topo e um corte inclinado na cobertura. Pódio curvo com alpendre de táxis e jardins.',g=>{
 const pod=prism(g,{sty:style('shop',{wall:'#4f5b57',sign:'#1e2926',sign2:'#b9d1c7',tint:'dark'}),r:24,n:40,fl:1,bays:44});pod.__=0;
 const mesh0=g.children[g.children.length-1];mesh0.scale.x=1.45;
 const pod2=prism(g,{sty:style('ribbon',{wall:'#d6dcd8',band:'#6a9484',tint:'green'}),r:24,n:40,fl:2,y0:pod.y1,bays:44});g.children[g.children.length-1].scale.x=1.45;
 const t=prism(g,{sty:style('ribbon',{wall:'#c9d6d0',band:'#4f7e6e',tint:'green',frame:'#e6efea'}),r:14,n:40,fl:23,y0:pod.y1+7.2,bays:32});g.children[g.children.length-1].scale.x=1.5;
 const dk=prism(g,{sty:style('curtain',{tint:'dark',spand:'#1d2a30'}),r:17,n:40,fl:1,y0:t.y1-3*3.6,bays:36});g.children[g.children.length-1].scale.x=1.5;
 const rf=new THREE.Mesh(new THREE.CylinderGeometry(14.2,14.2,.8,40),mat('#33403b',.5,.4));rf.scale.x=1.5;rf.position.y=t.y1+.4;rf.rotation.z=.07;rf.castShadow=true;g.add(rf);
 const sl=new THREE.Mesh(new THREE.BoxGeometry(18,.5,.5),mat('#c5d4cc',.4,.5));sl.position.set(0,t.y1+3.4,0);g.add(sl);box(g,.4,12,.4,mat('#9aa6a2',.5,.6),0,t.y1,0);
 canopy(g,0,4.6,30,16,7,0,'#26302d');
 const tr=Inst(new THREE.IcosahedronGeometry(1,1),mat('#3f6f3a',1));for(let i=0;i<10;i++){const a=i/10*6.28;tr.add(Math.cos(a)*28,2.4,Math.sin(a)*22,2.2,2.2,2.2)}tr.build(g);
 site(g,62,52,{trees:6})});

/* C3 */
defM('c03','com','Hansa Business Center','Escritório em lâmina com núcleo envidraçado',18,'Centros de negócios dos anos 2000 (Maakri, Ülemiste)',
 'Lâmina branca de 18 andares com faixas de janela contínuas, núcleo de escadas e elevadores em vidro que sobe acima do telhado, pódio de granito com marquise e placas solares no terraço.',g=>{
 const pod=wall(g,{sty:style('granite',{wall:'#7a8086',tint:'dark'}),w:70.4,d:24,fl:2,x:0});
 const s=wall(g,{sty:style('ribbon',{wall:'#ecebe4',band:'#8c9aa6',tint:'sky'}),w:64,d:18,fl:16,y0:pod.y1,x:0,roof:mat('#8c8e90')});
 roofKit(g,s,{seed:'c3',n:6,solar:12});
 const core=wall(g,{sty:style('stair',{tint:'blue',frame:'#4a5a66'}),w:9,d:9,fl:19,y0:pod.y1,x:36,z:0,roof:mat('#4a5058')});
 box(g,12,.4,12,mat('#3a3f45',.6,.3),36,core.y1,0);
 for(let i=-4;i<=4;i++)box(g,.18,s.h,.4,mat('#fff',.6),i*7.3,s.y0,9.2);
 canopy(g,-8,5.6,13,22,6,0,'#2f353a');sign(g,'HANSA',{w:12,h:2.4,x:-8,y:6.4,z:15.3,bg:'#13243a',fg:'#e8eef4',sp:7});
 site(g,76,28,{trees:8})});

/* C4 */
defM('c04','com','Edifício Granito-Pirâmide','Pós-moderno soviético tardio',20,'Postimaja e Viru Keskus (fim dos anos 80)',
 'Pós-moderno de granito rosado em três blocos escalonados, torres de canto com cúpulas, átrio coberto por pirâmide de vidro verde e marquise de entrada com colunas.',g=>{
 const st=style('granite',{wall:'#9e5e5c',tint:'green'}),st2=style('granite',{wall:'#8a5250',tint:'bronze'});
 const a=wall(g,{sty:st,w:57.6,d:44.8,fl:8});
 const b=wall(g,{sty:st2,w:44.8,d:35.2,fl:6,y0:a.y1,roof:mat('#5a4140')});
 const c=wall(g,{sty:st,w:32,d:25.6,fl:4,y0:b.y1,roof:mat('#5a4140')});
 const py=new THREE.Mesh(new THREE.ConeGeometry(.7071,1,4),glassM());py.rotation.y=Math.PI/4;const pg=new THREE.Group();pg.add(py);py.position.y=.5;pg.scale.set(28,16,22);pg.position.y=c.y1;g.add(pg);
 for(const [x,z] of [[-30,-24],[30,-24],[-30,24],[30,24]]){const tw=prism(g,{sty:st2,r:5,n:16,fl:11,x,z,bays:16});const co=new THREE.Mesh(new THREE.ConeGeometry(5.4,8,16),mat('#3d6b5a',.4,.4));co.position.set(x,tw.y1+4,z);co.castShadow=true;g.add(co);box(g,.3,5,.3,mat('#999',.5,.5),x,tw.y1+8,z)}
 colonnade(g,0,26,6,4.2,.6,6.5,mat('#cfc7bb',.6),0);box(g,30,.7,5,mat('#8a8176',.7),0,6.85,26.4);roofKit(g,a,{seed:'c4a',n:3,parapet:false});
 sign(g,'KESKUS',{w:14,h:2.6,x:0,y:8.3,z:25,bg:'#1d1818',fg:'#e9dccb',sp:6});
 site(g,66,56,{trees:6})});

/* C5 */
defM('c05','com','Hotell Kesk','Laje de hotel com varandas azuis',23,'Hotell Viru (1972) e hotéis soviéticos de Intourist',
 'Laje de 23 andares com varandas corridas, volume horizontal de salão no pódio com marquise gigante, letreiro luminoso vertical no topo e restaurante panorâmico no último piso.',g=>{
 const ba=wall(g,{sty:style('shop',{wall:'#585c61',tint:'dark',sign:'#2a2d33',sign2:'#9fb6c6'}),w:64,d:24,fl:1,x:6});
 const ba2=wall(g,{sty:style('ribbon',{wall:'#e2dfd6',tint:'sky',band:'#5f7e9b'}),w:64,d:24,fl:2,y0:ba.y1,x:6});
 canopy(g,-14,5.2,14.5,22,8,0,'#a62a2a');
 const lam=wall(g,{sty:style('balcony',{wall:'#d4d2c7',bal:'#4b7aa8',btint:'sky'}),w:62.4,d:13.6,fl:20,y0:ba2.y1,x:-3,z:2,roof:mat('#7b7e82')});
 balcRect(g,lam,{sides:['+z'],depth:1.3,slab:mat('#bdbab0'),rail:mat('#2f5f8d',.6,.2),every:1,solid:true});
 const rs=wall(g,{sty:style('curtain',{tint:'dark'}),w:40,d:10,fl:1,y0:lam.y1,x:-3,z:2});roofKit(g,rs,{seed:'c5',n:2,mast:10,parapet:false});
 sign(g,'HOTELL',{w:20,h:4,x:-3,y:rs.y1+2,z:7.2,bg:'#a02323',fg:'#fff',sp:8,always:true});
 const wing=wall(g,{sty:style('balcony',{wall:'#d4d2c7',bal:'#4b7aa8'}),w:13.6,d:30,fl:9,y0:ba2.y1,x:-27,z:-16,roof:mat('#7b7e82')});
 site(g,72,40,{trees:6})});

/* C6 */
defM('c06','com','Quarteirão de Tijolo Rotermann','Restauro industrial de tijolo com anexos de vidro',7,'Quarteirão Rotermann (antigas fábricas de Tallinn)',
 'Antigas fábricas de tijolo aparente com janelões em arco e frisos de pedra, ligadas por passarelas de vidro e uma chaminé de 40 m preservada. Pátio interno com cafés e alpendres de aço.',g=>{
 const br=style('brick',{brick:'#8c4f3b',tint:'sky'}),br2=style('brick',{brick:'#a35c43',tint:'blue'});
 const a=wall(g,{sty:br,w:60.8,d:15.2,fl:5,x:0,z:-20});const b=wall(g,{sty:br2,w:15.2,d:38,fl:6,x:-30,z:0});const c=wall(g,{sty:br,w:15.2,d:38,fl:4,x:30,z:0});
 const gl=wall(g,{sty:style('curtain',{tint:'sky',spand:'#1d2a33'}),w:30.4,d:14.4,fl:3,y0:0,x:0,z:14});
 for(const w of [a,b,c])roofKit(g,w,{seed:'c6'+w.w,n:3,parapet:false});
 gable(g,{w:15.2,d:38,h:5.5,y:b.y1,x:-30,z:0,m:mat('#41464c',.8),ov:.5});
 const ch=cyl(g,1.5,2.1,40,mat('#85492f',.95),44,0,-28,12);cyl(g,2.2,2,.9,mat('#4c3023',.9),44,40,-28,12);for(let i=0;i<4;i++)cyl(g,2.3,2.3,.25,mat('#5b3a29',.9),44,6+i*10,-28,12);
 const br_=wall(g,{sty:style('curtain',{tint:'sky',spand:'#2b3840'}),w:14.4,d:4.8,fl:2,y0:b.y0+3*4.3,x:-15,z:-10});
 canopy(g,10,4,-2,16,3.2,0,'#2b2f34');const st=mat('#4a4f55',.7,.4);for(let i=0;i<6;i++)box(g,.2,3.4,.2,st,3+i*4,0,-3.8);
 const tb=Inst(new THREE.CylinderGeometry(.55,.55,.08,10),mat('#bba',.6));const sf=Inst(new THREE.CylinderGeometry(.05,.05,1,5),mat('#555',.6));for(let i=0;i<10;i++){tb.add(-6+i*2.4,1,4+(i%2)*2);sf.add(-6+i*2.4,.5,4+(i%2)*2)}tb.build(g);sf.build(g);
 site(g,78,64,{trees:8,pave:'#8a7f72'})});

/* C7 */
defM('c07','com','Centro de Compras Kesk-Mall','Shopping com átrio, garagem anexa e pilono',5,'Viru Keskus, Ülemiste e Solaris (shoppings de Tallinn)',
 'Shopping de 4 pisos com faixas de vitrine e painéis coloridos, átrio de entrada com cobertura de vidro inclinada, pilono de letreiro, garagem anexa de 6 níveis e estacionamento no teto com claraboias.',g=>{
 const a=wall(g,{sty:style('shop',{wall:'#8b8f94',tint:'dark',sign:'#1e232a',sign2:'#e8c34d',awn:'#b8352c'}),w:112,d:68,fl:1});
 const b=wall(g,{sty:style('ribbon',{wall:'#d9d6cc',band:'#d04a3a',tint:'dark',frame:'#ececec'}),w:112,d:68,fl:3,y0:a.y1,roof:mat('#6e6f70')});
 const at=new THREE.Mesh(new THREE.BoxGeometry(24,14,10),glassM());at.position.set(0,7,39);at.castShadow=false;g.add(at);
 const rm=new THREE.Mesh(new THREE.BoxGeometry(24,.5,13),mat('#9fb4bd',.2,.5,{transparent:true,opacity:.6}));rm.position.set(0,14.4,38.5);rm.rotation.x=-.18;g.add(rm);
 for(let i=-2;i<=2;i++)box(g,.4,14,.4,mat('#3a4046',.5,.5),i*6,0,43.8);
 const pc=wall(g,{sty:style('garage'),w:40,d:60,fl:6,x:76,z:-4,roof:mat('#8e8b82')});
 for(let i=0;i<5;i++)box(g,.25,3,.25,mat('#444',.6,.5),62+i*8,pc.y1,-30+i*12);
 const sk=Inst(new THREE.BoxGeometry(5,.8,5),mat('#7f9fae',.2,.4,{transparent:true,opacity:.6}));for(let i=0;i<6;i++)sk.add(-40+i*16,b.y1+.4,-10+((i%2)*14));sk.build(g);
 box(g,2.4,26,2.4,mat('#cfd0cc',.5,.2),-30,0,48);sign(g,'KESKUS',{w:6.5,h:3,x:-30,y:22,z:49.3,bg:'#d83a2e',fg:'#fff',sp:3,always:true});sign(g,'MALL',{w:6.5,h:3,x:-30,y:18,z:49.3,bg:'#1a1d22',fg:'#ffd75e',sp:6,always:true});
 canopy(g,-30,4.3,40,20,7,0,'#d04a3a');
 for(let i=0;i<4;i++)sign(g,['H&M','APTEEK','KINO','SPORT'][i],{w:9,h:2.4,x:-42+i*14,y:3.6,z:34.3,bg:['#c01c1c','#1d6e4a','#2a2c33','#1c4a8c'][i],fg:'#fff',always:true});
 site(g,150,84,{trees:8,cars:10})});

/* C8 */
defM('c08','com','Banco Nordic Pank','Cubo corporativo com contraventamento em X',15,'Sedes de bancos nórdicos (Swedbank, SEB, Luminor)',
 'Cubo escuro de 15 andares com aletas metálicas nas fachadas laterais, grandes contraventos em X de aço na frente, átrio de entrada recuado e escultura na praça.',g=>{
 const bs=wall(g,{sty:style('shop',{wall:'#363b41',tint:'dark',sign:'#171a1e',sign2:'#8ea6b5'}),w:44,d:44,fl:1});
 const m=wall(g,{sty:style('fins',{tint:'dark',spand:'#242d35',fin:'#b6c0c7'}),w:40,d:40,fl:14,y0:bs.y1,roof:mat('#30363c')});
 const fr=wall(g,{sty:style('curtain',{tint:'blue',spand:'#1e2a35',mull:'#2a333b'}),w:40,d:4.8,fl:14,y0:bs.y1,z:22.4,x:0});
 const st=mat('#c9d1d6',.3,.7);const hh=m.h;for(const k of [-1,1]){const L=Math.hypot(20,hh/2);for(let j=0;j<2;j++){const d=box(g,.6,L,.6,st,k*10,j*hh/2+bs.y1,24.8);d.rotation.z=k*Math.atan2(20,hh/2);d.position.y=bs.y1+j*hh/2+hh/4;
   const d2=box(g,.6,L,.6,st,k*10,j*hh/2+bs.y1,24.8);d2.rotation.z=-k*Math.atan2(20,hh/2);d2.position.y=bs.y1+j*hh/2+hh/4}}
 roofKit(g,m,{seed:'c8',n:4,solar:6,pcol:'#2e343a'});sign(g,'PANK',{w:12,h:2.6,x:0,y:m.y1-2.2,z:25.1,bg:'#0f1216',fg:'#e9eef2',sp:12});
 canopy(g,0,5.4,25.5,14,5,0,'#1f2529');
 const sc=mat('#b9a56a',.3,.8);box(g,2,5,2,sc,-26,0,26,.6);cyl(g,1.2,1.2,.5,sc,-26,5,26,12);
 site(g,56,56,{trees:6,pave:'#7e7d79'})});

/* C9 */
defM('c09','com','Torres Gêmeas com Passarela','Duas torres de alturas diferentes ligadas por ponte',27,'Torres gêmeas de escritórios no Ülemiste e Maakri',
 'Duas torres de vidro (22 e 27 andares) sobre pódio comum de jardim, ligadas por passarela fechada no 13º andar. Coroas distintas: uma com viseira, outra com mastro.',g=>{
 const pod=wall(g,{sty:style('shop',{wall:'#555c60',tint:'dark',sign:'#222a2d',sign2:'#9fc0c0'}),w:60,d:38,fl:1,x:0});
 const p2=wall(g,{sty:style('ribbon',{wall:'#c2c9c9',band:'#6f8d8d',tint:'green'}),w:60,d:38,fl:2,y0:pod.y1,roof:mat('#5b7a4a')});
 const gp=Inst(new THREE.IcosahedronGeometry(1,1),mat('#4a7a42',1));for(let i=0;i<12;i++)gp.add(-24+(i%6)*9.6,p2.y1+1,-10+(i<6?0:16),1.8,1.4,1.8);gp.build(g);
 const A=wall(g,{sty:style('curtain',{tint:'blue',spand:'#1c2a38',fin:'#c4ced4'}),w:24,d:24,fl:22,y0:p2.y1,x:-17,z:0});
 const B=wall(g,{sty:style('curtain',{tint:'green',spand:'#1a2f2a'}),w:24,d:24,fl:27,y0:p2.y1,x:17,z:0});
 const br=wall(g,{sty:style('curtain',{tint:'dark',spand:'#2a3238'}),w:10.4,d:7.2,fl:2,y0:p2.y1+12*3.9,x:0,z:0,roof:mat('#444')});
 box(g,26,1.2,26,mat('#2c3238',.5,.4),-17,A.y1,0);roofKit(g,A,{seed:'c9a',n:2,parapet:false});
 box(g,30,.5,12,mat('#a4b4bc',.2,.5),17,B.y1+3,-6);for(const x of [-14,14])box(g,.4,3,.4,mat('#8a949b',.5,.6),17+x,B.y1,-11);
 roofKit(g,B,{seed:'c9b',n:2,mast:34,mx:6,mz:4,parapet:false});
 sign(g,'TWIN',{w:11,h:2.4,x:-17,y:p2.y1+6,z:12.2,bg:'#0f1c2a',fg:'#cfe5f5',sp:6});
 site(g,68,44,{trees:8})});

/* C10 */
defM('c10','com','Ministério Estalinista','Neoclássico soviético com torre central e pináculo',20,'Edifícios estalinistas de Tallinn (Tammsaare, Kreenholmi) e o Ministério na praça',
 'Bloco simétrico de 12 andares com torre central de 8 andares e pináculo com estrela, colunata de entrada com frontão, pavilhões laterais com telhados de cobre, janelas com molduras e cornijas.',g=>{
 const st=style('punched',{wall:'#d9c48a',trim:'#f1e9d2',tint:'sky',pedim:true}),st2=style('punched',{wall:'#cdb77a',trim:'#e9dfc2',tint:'sky'});
 const m=wall(g,{sty:st,w:68.4,d:25.2,fl:10,roof:mat('#6d6a64')});
 const w1=wall(g,{sty:st2,w:25.2,d:25.2,fl:7,x:-46.8,z:0}),w2=wall(g,{sty:st2,w:25.2,d:25.2,fl:7,x:46.8,z:0});
 hip(g,{w:25.2,d:25.2,h:7,y:w1.y1,x:-46.8,m:mat('#3f6b57',.5,.4),ov:.8});hip(g,{w:25.2,d:25.2,h:7,y:w2.y1,x:46.8,m:mat('#3f6b57',.5,.4),ov:.8});
 const t=wall(g,{sty:st,w:21.6,d:21.6,fl:7,y0:m.y1,roof:mat('#6d6a64')});
 const t2=wall(g,{sty:st2,w:14.4,d:14.4,fl:3,y0:t.y1});
 hip(g,{w:14.4,d:14.4,h:9,y:t2.y1,m:mat('#3f6b57',.5,.4),ov:1});spire(g,0,t2.y1+9,0,22,.45,mat('#caa64a',.3,.8));box(g,3,3,.4,mat('#d4392c',.5,.2),0,t2.y1+28,0);
 colonnade(g,0,15.5,8,5.2,.85,13,mat('#eee6d1',.6));box(g,40,1.2,6,mat('#e8dfc6',.7),0,13.35,15.5);gable(g,{w:40,d:6,h:4,y:14.55,x:0,z:15.5,m:mat('#e8dfc6',.7),ov:.3});
 for(let i=0;i<7;i++)box(g,48-i*2.6,.45,8,mat('#bdb59f',.9),0,i*.45,17.5+i*.4);
 roofKit(g,m,{seed:'c10',n:3,parapet:false});site(g,110,46,{trees:10,pave:'#9a9684'})});

/* C11 */
defM('c11','com','Hotel Art Nouveau Viru','Hotel eclético com torreão de esquina e mansarda',11,'Hotéis do começo do século XX na Cidade Velha e Kadriorg',
 'Hotel de 9 andares com torreão de esquina, janelas salientes (bay windows), frisos de estuque, mansarda com lucarnas e letreiro luminoso.',g=>{
 const st=style('punched',{wall:'#d9a9a0',trim:'#f4ebe0',tint:'sky',shutters:'#6f8b84'}),sh=style('shop',{wall:'#8a6f66',tint:'dark',sign:'#2f2420',sign2:'#d9c487',awn:'#8f2f2f'});
 const g1=wall(g,{sty:sh,w:36.8,d:18.4,fl:1,x:-6,z:0}),a=wall(g,{sty:st,w:36,d:18,fl:6,y0:g1.y1,x:-6,z:0,roof:mat('#6a6560')});
 const g2=wall(g,{sty:sh,w:18.4,d:18.4,fl:1,x:20.7,z:-0}),b=wall(g,{sty:st,w:18,d:18,fl:6,y0:g2.y1,x:20.7,z:0});
 const ms=wall(g,{sty:style('mansard',{roof:'#4a525a'}),w:36,d:18,fl:2,y0:a.y1,x:-6,z:0,roof:mat('#3f464d')});
 const ms2=wall(g,{sty:style('mansard',{roof:'#4a525a'}),w:18,d:18,fl:2,y0:b.y1,x:20.7,z:0,roof:mat('#3f464d')});
 gable(g,{w:36,d:18,h:2.5,y:ms.y1,x:-6,z:0,ry:Math.PI/2,m:mat('#343b41',.8)});
 const tw=prism(g,{sty:style('punched',{wall:'#d9a9a0',trim:'#f4ebe0'}),r:5.5,n:12,fl:9,x:11.7,z:9.6,bays:12,y0:g1.y1-0});
 const co=new THREE.Mesh(new THREE.ConeGeometry(6,10,12),mat('#3d4a52',.5,.5));co.position.set(11.7,tw.y1+5,9.6);co.castShadow=true;g.add(co);spire(g,11.7,tw.y1+10,9.6,4,.12,mat('#caa64a',.3,.8));
 const oy=ibox(mat('#e9dfd0',.8));for(let f=1;f<6;f++)for(let i=0;i<4;i++){oy.add(-20+i*9,g1.y1+f*3.8+1.6,9.7,2.4,2.6,1.1)}oy.build(g);
 sign(g,'HOTELL VIRU',{w:14,h:2.4,x:-12,y:6,z:9.3,bg:'#2a1d18',fg:'#f3d79a',sp:4,always:false});
 roofKit(g,b,{seed:'c11',n:0,parapet:false});site(g,62,38,{trees:6,pave:'#8c8678'})});

/* C12 */
defM('c12','com','Escritório Construtivista','Fita branca com esquina curva e escada de vidro',9,'Funcionalismo estoniano dos anos 30 (Kaarli puiestee, Pärnu)',
 'Edifício branco de 8 andares com janelas em fita, esquina arredondada em vidro, torre de escada envidraçada e pergolado no terraço. Fachadas limpas e horizontais.',g=>{
 const st=style('ribbon',{wall:'#f0eee6',band:'#b9b5a6',tint:'sky',frame:'#ffffff'});
 const a=wall(g,{sty:st,w:44,d:16,fl:8,x:0,z:-10,roof:mat('#9a9890')});const b=wall(g,{sty:st,w:16,d:36,fl:8,x:-14,z:10});
 const cr=prism(g,{sty:style('curtain',{tint:'sky',spand:'#d9d6cb',frame:'#ffffff',mull:'#c5c2b6'}),r:8,n:24,fl:8,x:-14,z:-10,bays:20});
 const sc=wall(g,{sty:style('stair',{tint:'sky',wall:'#eae8de',frame:'#cfcdc0'}),w:6,d:6,fl:10,x:14,z:-2,roof:mat('#8d8b84')});
 const pg=ibox(mat('#6e6a60',.9));for(let i=0;i<8;i++)pg.add(-10+i*3.2,a.y1+3.2,-10,.2,.2,12);pg.build(g);for(const x of [-10,14])for(const z of [-15,-5])box(g,.25,3.2,.25,mat('#6e6a60',.9),x,a.y1,z);
 canopy(g,-14,4,28.5,10,4,0,'#44484c');
 roofKit(g,a,{seed:'c12',n:3,mast:12,mx:12});sign(g,'KONTOR',{w:9,h:1.8,x:-14,y:5,z:28.2,bg:'#fff',fg:'#2a2c30',sp:4});
 site(g,52,52,{trees:8})});

/* C13 */
defM('c13','com','Torre de Telecomunicações','Fuste de concreto com anel panorâmico e mastro',24,'Torre de TV de Tallinn (Pirita) e torres de rádio soviéticas',
 'Fuste de concreto de 80 m com anel envidraçado de observação e restaurante, plataformas de antenas, mastro de aço com luzes e pavilhão circular de base.',g=>{
 const pv=prism(g,{sty:style('punched',{wall:'#c9c4b2',trim:'#e6e0cf',tint:'sky'}),r:24,n:36,fl:2,bays:32});
 const base=prism(g,{sty:style('curtain',{tint:'dark',spand:'#2a2e33'}),r:20,n:36,fl:1,y0:pv.y1,bays:28});
 cyl(g,24.5,24.5,.5,mat('#6e6a60',.9),0,pv.y1,0,36);
 const sh=cyl(g,5,6.8,66,mat('#a7a49a',.95),0,pv.y1,0,24);
 for(let i=0;i<12;i++)cyl(g,5+.08,5+.08,.3,mat('#85837a',.9),0,pv.y1+i*5.5+3,0,24);
 const ring=prism(g,{sty:style('curtain',{tint:'dark',spand:'#2b3036'}),r:12,n:32,fl:3,y0:pv.y1+54,bays:28});
 cyl(g,10.5,15,2.6,mat('#868379',.9),0,pv.y1+51.4,0,32);cyl(g,13,13,1,mat('#4b4f54',.6,.4),0,ring.y1,0,32);cyl(g,8,10,.8,mat('#6e6c64',.9),0,ring.y1+1,0,32);
 cyl(g,2.4,3,9,mat('#9c9a90',.9),0,ring.y1+1.8,0,16);cyl(g,.9,1.3,26,mat('#d8d6d0',.5,.4),0,ring.y1+10.8,0,12);
 for(let k=0;k<4;k++)cyl(g,.9,.9,.35,mat(k%2?'#c9302c':'#f2f0ea',.6),0,ring.y1+14+k*5,0,12);
 for(let a=0;a<6;a++){const x=Math.cos(a)*3.8,z=Math.sin(a)*3.8;box(g,.7,.2,2.4,mat('#8c9aa4',.5,.5),x,ring.y1+8,z,a)}
 const fl=new THREE.Mesh(new THREE.SphereGeometry(.7,10,8),new THREE.MeshBasicMaterial({color:ST.wear?0x444444:0xff3b2c}));fl.position.set(0,ring.y1+37,0);g.add(fl);
 site(g,66,66,{trees:10})});

/* C14 */
defM('c14','com','Edifício-Garagem','Estacionamento de 7 níveis com rampa e telas perfuradas',8,'Garagens do centro de Tallinn e estacionamentos de shoppings',
 'Garagem aberta de 7 níveis com lajes e pilares aparentes, rampa externa em espiral quadrada, telas perfuradas coloridas numa fachada, escada de vidro e andar de teto com postes de luz.',g=>{
 const gr=wall(g,{sty:style('garage'),w:50,d:30,fl:7,x:0,z:0,roof:mat('#8d8a82')});
 const sc=wall(g,{sty:style('stair',{tint:'sky',wall:'#b3b1a6'}),w:6,d:6,fl:8,x:-28,z:-9,roof:mat('#5c5f63')});
 const rp=new THREE.Mesh(new THREE.BoxGeometry(20,.6,9),mat('#7d7b73',.9));rp.rotation.z=-.145;rp.position.set(34,3.5,10);rp.castShadow=true;g.add(rp);
 for(let i=0;i<5;i++)box(g,.4,3.5-i*.2,.4,mat('#7a786f',.9),26+i*4,0,6);
 const sc2=ibox(mat('#d9582c',.6,.3));for(let i=0;i<10;i++)for(let f=0;f<7;f++)sc2.add(-22.5+i*5,f*3+1.5,15.25,4.6,2.2,.12);sc2.build(g);
 const pl=Inst(new THREE.CylinderGeometry(.08,.1,5,6),mat('#53585c',.6,.5));for(let i=0;i<6;i++){pl.add(-20+i*8,gr.y1+2.5,-8);pl.add(-20+i*8,gr.y1+2.5,8)}pl.build(g);
 const cs=['#a02b2b','#2b4f7c','#d8d6cf','#2a2d30'];for(let i=0;i<10;i++)box(g,4.2,.9,1.8,mat(cs[i%4],.5,.3),-22+(i%5)*9,gr.y1,-5+Math.floor(i/5)*9);
 sign(g,'PARKLA',{w:10,h:2.6,x:0,y:gr.y1-1.5,z:15.3,bg:'#1d58a8',fg:'#fff',sp:6,always:true});
 roofKit(g,gr,{seed:'c14',n:0,parapet:true,pcol:'#9a978e',ph:1.1});
 site(g,64,42,{trees:5,cars:9})});

/* C15 */
defM('c15','com','Torre em Terraços Verdes','Torre contemporânea com recuos e telhados-jardim',16,'Edifícios sustentáveis de Noblessner e Rotermanni',
 'Torre de 16 andares com recuos alternados a cada dois pisos, cada terraço com jardim e árvores, fachadas de madeira e vidro, núcleo de circulação em concreto e painéis solares.',g=>{
 let y=0;const sty=style('balcony',{wall:'#cfc4a4',bal:'#a67b4b',btint:'green'}),sty2=style('curtain',{tint:'green',spand:'#243b33'});
 const rows=[[40,28,0,0],[36,26,-2,1],[32,24,2,-1],[28,22,-1,2],[24,20,1,-2],[20,18,0,1],[16,16,-1,0],[12,12,0,0]];
 const gm=mat('#5a8a3e',1),tr=Inst(new THREE.IcosahedronGeometry(1,1),mat('#3f7a3a',1));
 rows.forEach(([w,d,x,z],i)=>{const wl=wall(g,{sty:i%2?sty2:sty,w,d,fl:2,y0:y,x,z,roof:gm});y=wl.y1;
   for(let k=0;k<5;k++)tr.add(x-w/2+3+k*(w-6)/4,y+1.2,z+((k%2)?d/2-2:-d/2+2),1.4,1.4,1.4)});tr.build(g);
 const core=wall(g,{sty:style('stair',{tint:'sky',wall:'#a9a79c'}),w:6,d:6,fl:15,x:-8,z:-6});roofKit(g,core,{seed:'c15',n:2,solar:6,mast:8,mz:2});
 const bw=wall(g,{sty:style('shop',{wall:'#8a7b60',tint:'dark',sign:'#3a3226',sign2:'#d9c487'}),w:44,d:32,fl:1,x:0,z:0});
 site(g,56,40,{trees:12})});

/* C16 */
defM('c16','com','Cubo Tech Park','Bloco em balanço sobre praça com átrio de vidro',10,'Tehnopol e Ülemiste City (parques de tecnologia)',
 'Dois blocos justapostos: um de aletas metálicas e outro de vidro em balanço de 14 m sobre a praça, sustentado por duas colunas, com átrio de vidro inclinado entre eles.',g=>{
 const a=wall(g,{sty:style('fins',{tint:'sky',spand:'#2d3d46',fin:'#c9d2d8'}),w:34,d:30,fl:10,x:-14,z:0,roof:mat('#6a7077')});
 const b=wall(g,{sty:style('curtain',{tint:'blue',spand:'#1f2f3d'}),w:34,d:30,fl:6,y0:4*3.8,x:22,z:0,roof:mat('#6a7077')});
 const cB=wall(g,{sty:style('shop',{wall:'#3d444b',tint:'dark',sign:'#171b20',sign2:'#8fb0c0'}),w:20,d:30,fl:1,x:12,z:0});
 const at=new THREE.Mesh(new THREE.BoxGeometry(12,16,28),glassM());at.position.set(3,8+0,0);g.add(at);const ar=new THREE.Mesh(new THREE.BoxGeometry(12,.4,29),mat('#b4c7cf',.2,.5,{transparent:true,opacity:.7}));ar.position.set(3,16.2,0);ar.rotation.z=.25;g.add(ar);
 for(const z of [-10,10])box(g,1.6,4*3.8,1.6,mat('#c0c6ca',.4,.5),34,0,z);box(g,.6,.6,30,mat('#444',.5,.5),34,4*3.8-.3,0);
 roofKit(g,a,{seed:'c16a',n:3,solar:10});roofKit(g,b,{seed:'c16b',n:3,solar:6});
 sign(g,'TEHNOPARK',{w:14,h:2,x:-14,y:6,z:15.3,bg:'#0d1722',fg:'#8fe0ff',sp:5,always:true});
 site(g,70,44,{trees:8})});

/* C17 */
defM('c17','com','Correios e Telégrafo','Tijolo neogótico com arcada e torre do relógio',6,'Correios de Tallinn e prédios da Hansa, em tijolo e pedra',
 'Edifício institucional de 5 andares em tijolo com pedra, arcada no térreo, janelas ogivais, torre do relógio de 40 m com pináculo de cobre e frontão com brasão.',g=>{
 const br=style('brick',{brick:'#8a3f33',tint:'sky'}),pt=style('punched',{wall:'#a6564a',trim:'#dccbb0',tint:'sky'});
 const a=wall(g,{sty:style('shop',{wall:'#8a3f33',tint:'dark',sign:'#5a3028',sign2:'#d5c18a'}),w:52,d:20,fl:1,x:0});
 const b=wall(g,{sty:pt,w:50.4,d:18,fl:4,y0:a.y1,x:0,roof:mat('#6d6a64')});
 for(let i=0;i<9;i++)cyl(g,.45,.5,4.2,mat('#d9ceb6',.7),-22.4+i*5.6,0,10.6,10);box(g,52,.5,2,mat('#d9ceb6',.7),0,4.6,10.7);
 const t=wall(g,{sty:pt,w:10.8,d:10.8,fl:5,y0:b.y1,x:-20,z:0,roof:mat('#6d6a64')});
 const t2=wall(g,{sty:style('punched',{wall:'#a6564a',trim:'#dccbb0',tint:'dark'}),w:10.8,d:10.8,fl:2,y0:t.y1,x:-20,z:0});
 hip(g,{w:10.8,d:10.8,h:12,y:t2.y1,x:-20,m:mat('#3d6b5a',.5,.4),ov:.6});spire(g,-20,t2.y1+12,0,7,.2,mat('#caa64a',.3,.8));
 sign(g,'12',{w:3.6,h:3.6,x:-20,y:t.y1+3,z:5.5,bg:'#f0e8d2',fg:'#2a2a2a',fs:.6});sign(g,'12',{w:3.6,h:3.6,x:-14.5,y:t.y1+3,z:0,ry:Math.PI/2,bg:'#f0e8d2',fg:'#2a2a2a',fs:.6});
 gable(g,{w:12,d:18,h:4,y:b.y1,x:12,z:0,ry:0,m:mat('#3d6b5a',.5,.4),ov:.3});
 sign(g,'POSTKONTOR',{w:12,h:1.6,x:0,y:3.7,z:10.9,bg:'#e8d9a8',fg:'#2d2118',sp:3});
 roofKit(g,b,{seed:'c17',n:2,parapet:false});site(g,62,44,{trees:6,pave:'#8f8a7d'})});

/* C18 */
defM('c18','com','Palácio da Cultura','Auditório soviético com colunata e vitral-mosaico',9,'Palácio de Cultura e Teatro Estoniano da era soviética (Kultuurikatel, Linnahall)',
 'Auditório monumental com colunata de 10 colunas, marquise plana, mural de mosaico na empena do palco, escadaria e torre cênica atrás, em concreto aparente.',g=>{
 const m=wall(g,{sty:style('mural'),w:48,d:30,fl:5,x:0,z:0,roof:mat('#8a8780')});
 const sh=wall(g,{sty:style('panel',{wall:'#b6b3a8',tint:'dark'}),w:30,d:24,fl:9,x:0,z:-22,roof:mat('#6a6862')});
 colonnade(g,0,18,10,4.4,.9,14,mat('#d2cdc0',.6));box(g,50,1.4,10,mat('#c7c2b4',.7),0,14.35,17);
 for(let i=0;i<9;i++)box(g,54-i*2.4,.4,10,mat('#a09b8d',.9),0,i*.4,22+i*.5);
 const w1=wall(g,{sty:style('curtain',{tint:'sky',spand:'#c4bfae'}),w:10,d:30,fl:3,x:-29,z:0});const w2=wall(g,{sty:style('curtain',{tint:'sky',spand:'#c4bfae'}),w:10,d:30,fl:3,x:29,z:0});
 sign(g,'KULTUURIPALEE',{w:22,h:2.4,x:0,y:17.1,z:22.5,bg:'#1c1c1c',fg:'#f0e0a0',sp:4});
 const fl=Inst(new THREE.CylinderGeometry(.06,.06,9,5),mat('#b0b0b0',.5,.5));for(let i=0;i<4;i++)fl.add(-30+i*4,4.5,28);fl.build(g);
 roofKit(g,sh,{seed:'c18',n:3,parapet:false});site(g,70,54,{trees:8,pave:'#8f8d85'})});
