/* ===== BAIRRO RESIDENCIAL ===== */
function entr(g,wl,n,side,col='#7a4a3a'){ // entradas de escada: marquise + porta
  const z=side*(wl.d/2);const m=mat(col,.7,.2),dm=mat('#2d3338',.6,.3);
  for(let i=0;i<n;i++){const x=wl.x-wl.w/2+(i+.5)*wl.w/n;box(g,3.2,.22,2,m,x,3.1,wl.z+z+side*1,0);box(g,.18,3.1,.18,m,x-1.4,0,wl.z+z+side*1.9);box(g,.18,3.1,.18,m,x+1.4,0,wl.z+z+side*1.9);box(g,1.6,2.3,.12,dm,x,0,wl.z+z+side*.08)}}
function lamps(g,pts){const pl=Inst(new THREE.CylinderGeometry(.07,.09,5,6),mat('#53585c',.6,.5));pts.forEach(([x,z])=>pl.add(x,2.5,z));pl.build(g)}
function playground(g,x,z){const m=mat('#c0392b',.6),b=mat('#2a6bb0',.6),y=mat('#d9a82c',.6);box(g,.2,2.4,.2,m,x,0,z);box(g,.2,2.4,.2,m,x+3,0,z);box(g,3.2,.2,.2,m,x+1.5,2.4,z);box(g,.1,1.6,.1,b,x+1.5,.8,z);box(g,.8,.15,.4,y,x+1.5,.8,z);
  const sb=new THREE.Mesh(new THREE.CylinderGeometry(2,2,.3,16),mat('#c9b27a',.9));sb.position.set(x+7,.15,z+1);g.add(sb);}
const TREEG=new THREE.IcosahedronGeometry(1,1);
function trees(g,pts,seed=1){const r=rngf(seed),tr=Inst(new THREE.CylinderGeometry(.14,.2,2,6),mat('#5b4630',.9)),cr=Inst(TREEG,mat(ST.wear?'#5d6b35':'#477a3d',1));pts.forEach(([x,z])=>{const h=2.4+r()*2.4;tr.add(x,1,z);cr.add(x,2+h*.5,z,h*.55,h*.5,h*.55,r()*3)});tr.build(g);cr.build(g)}

/* R1 */
defM('r01','res','Panelák de 9 andares (série clássica)','Painel de concreto soviético com loggias',9,'Mustamäe e Lasnamäe: milhares de blocos 1-464 de 9 andares',
 'O bloco mais comum do bairro: 9 andares de painéis pré-fabricados, 4 escadas com marquises, loggias em recuo, empenas cegas e casa de máquinas no telhado com antenas e varais.',g=>{
 const a=wall(g,{sty:style('panel',{wall:'#b9b7ac',loggia:true,band:'#8da0a8'}),w:72,d:12,fl:9,x:0,z:0,roof:mat('#6a6a66'),stz:style('panel',{wall:'#b9b7ac',joint:'#8b8980',tint:'grey'})});
 entr(g,a,4,1);entr(g,a,4,-1);roofKit(g,a,{seed:'r1',n:6,mast:8,mx:-20,pcol:'#9a9890'});
 for(let i=0;i<4;i++)box(g,3,2.8,3,mat('#8d8b82',.9),-27+i*18,a.y1,0);
 lamps(g,[[-30,12],[0,12],[30,12]]);trees(g,[[-24,12],[-8,13],[12,12],[30,13],[-28,-12],[4,-13],[24,-12]],4);playground(g,-6,-18);
 site(g,80,42,{trees:2,pave:'#8a8a82'})});

/* R2 */
defM('r02','res','Khrushchyovka de 5 andares','Bloco baixo com telhado de duas águas',5,'Blocos dos anos 60 (série 1-317) em Kopli e Nõmme',
 'O prédio de 5 andares sem elevador: reboco claro, 4 escadas com pequenas cobertas, janelas pareadas, varandas apenas no andar térreo e telhado de duas águas com chaminés de ventilação.',g=>{
 const a=wall(g,{sty:style('panel',{wall:'#d6d1b6',joint:'#b3ad92',tint:'sky'}),w:60,d:11,fl:5,x:0,z:0,roof:mat('#5a5a56')});
 gable(g,{w:11,d:60,h:3.2,y:a.y1,x:0,z:0,ry:Math.PI/2,m:mat('#6e5648',.8),ov:.6});
 entr(g,a,4,1,'#8a6a52');entr(g,a,4,-1,'#8a6a52');
 const ch=Inst(new THREE.BoxGeometry(.9,2.2,.9),mat('#9a8f80',.9));for(let i=0;i<8;i++)ch.add(-24+i*7,a.y1+3.4,(i%2)*1.2-.6);ch.build(g);
 const vr=ibox(mat('#7a7a74',.7,.3));for(let i=0;i<20;i++)vr.add(-28+i*3,.6,6.9,1.2,.1,.5);vr.build(g);
 const bn=ibox(mat('#8a6a4a',.9));for(let i=0;i<8;i++){bn.add(-26+i*7.4,.45,8.2,1.6,.1,.45)}bn.build(g);
 lamps(g,[[-25,10],[0,10],[25,10]]);trees(g,[[-28,11],[-14,12],[6,12],[22,11],[-20,-10],[0,-11],[18,-10],[30,-9]],6);
 site(g,68,36,{trees:2,pave:'#8d8c80'})});

/* R3 */
defM('r03','res','Torre-ponto cruciforme de 16 andares','Torre residencial em cruz com varandas',16,'Torres de Lasnamäe e Mustamäe dos anos 70-80',
 'Planta em cruz: núcleo central de elevadores e quatro alas de apartamentos, loggias empilhadas, empenas coloridas por ala e casa de máquinas coroando o telhado.',g=>{
 const st=style('balcony',{wall:'#c9c5b2',bal:'#c18a5a',btint:'sky'}),st2=style('balcony',{wall:'#b7c0b7',bal:'#5b8fa8'});
 const c=wall(g,{sty:st,w:12,d:12,fl:16,x:0,z:0,roof:mat('#6a6a66')});
 const w1=wall(g,{sty:st,w:12,d:9,fl:16,x:0,z:10.5,roof:mat('#6a6a66')}),w2=wall(g,{sty:st2,w:12,d:9,fl:16,x:0,z:-10.5}),w3=wall(g,{sty:st2,w:9,d:12,fl:16,x:10.5,z:0}),w4=wall(g,{sty:st,w:9,d:12,fl:16,x:-10.5,z:0});
 box(g,7,3.2,7,mat('#8d8a82',.9),-1,c.y1,0);roofKit(g,c,{seed:'r3',n:3,mast:10,parapet:false});
 for(const w of [w1,w2,w3,w4])box(g,w.w,.5,w.d,mat('#8c8a82',.9),w.x,w.y1,w.z);
 lamps(g,[[16,16],[-16,16],[16,-16]]);trees(g,[[18,0],[-18,0],[0,18],[0,-18],[16,14],[-16,-14]],8);
 site(g,44,44,{trees:2,pave:'#8a8a82'})});

/* R4 */
defM('r04','res','Lâmina de 12 andares com sacadas coloridas','Prédio de painéis reformado com sacadas envidraçadas',12,'Reformas de blocos soviéticos em Lasnamäe',
 'Lâmina de 12 andares de painéis reformada: isolamento em azul-acinzentado, faixas vivas por andar alternado, sacadas envidraçadas instanciadas na fachada sul e torre de escada mais alta numa ponta.',g=>{
 const a=wall(g,{sty:style('panel',{wall:'#8fa4b0',joint:'#6f8490',band:'#e0b13a',tint:'sky'}),w:60,d:12,fl:12,x:0,z:0,roof:mat('#5c5f62')});
 balcRect(g,a,{sides:['+z'],depth:1.5,slab:mat('#c9ccc8'),every:1,from:1,floorStep:1,span:.6,skip:(f,i)=>(i+f)%3!==0});
 const sc=wall(g,{sty:style('stair',{tint:'sky',wall:'#6f8490',frame:'#d0d6da'}),w:6,d:6,fl:13,x:-33,z:0,roof:mat('#3e444a')});
 entr(g,a,4,-1,'#e0b13a');roofKit(g,a,{seed:'r4',n:5,solar:6,pcol:'#aab4ba'});
 lamps(g,[[-26,10],[0,10],[26,10]]);trees(g,[[-22,11],[-8,12],[8,11],[24,12],[-20,-11],[10,-12]],12);
 site(g,76,36,{trees:2,pave:'#8a8c88'})});

/* R5 */
defM('r05','res','Torre Noblessner','Torre contemporânea com sacadas em madeira alternadas',14,'Noblessner e Rotermanni (habitação nova no porto)',
 'Torre de 14 andares com sacadas de madeira alternadas, fachada de reboco claro e painéis de aço corten, térreo de lojas, cobertura-jardim e guarda-corpos de vidro.',g=>{
 const sh=wall(g,{sty:style('shop',{wall:'#7b6c58',tint:'dark',sign:'#3a2e22',sign2:'#d9c487'}),w:30,d:20,fl:1,x:0,z:0});
 const a=wall(g,{sty:style('balcony',{wall:'#e1dccf',bal:'#a9784a',btint:'green',balf:'#3c3a36'}),w:28.8,d:18.7,fl:13,y0:sh.y1,x:0,z:0,roof:mat('#6e6a64')});
 balcRect(g,a,{sides:['+z','-z'],depth:1.6,slab:mat('#a9784a',.8),rail:mat('#3c3a36',.6,.2),every:1,span:.9,skip:(f,i,c)=>((f+i)%2===0)});
 const co=wall(g,{sty:style('ribbon',{wall:'#8c4f33',band:'#6b3a26',tint:'dark'}),w:16,d:12,fl:1,y0:a.y1,x:3,z:0,roof:mat('#5b7a3e')});
 const gt=Inst(new THREE.IcosahedronGeometry(1,1),mat('#4a7a42',1));for(let i=0;i<9;i++)gt.add(-9+(i%5)*4,a.y1+1,(i<5?-5:5),1.3,1.1,1.3);gt.build(g);
 roofKit(g,co,{seed:'r5',n:2,solar:6,parapet:true});box(g,5,.18,2,mat('#8c4f33',.5),-12,5,10.4);
 lamps(g,[[-15,14],[15,14]]);trees(g,[[-14,14],[0,15],[14,14],[-16,-14],[14,-14]],20);
 site(g,42,38,{trees:4,pave:'#8f8a7f'})});

/* R6 */
defM('r06','res','Quadra em U estalinista','Bloco de 6 andares em torno de pátio com arco',6,'Bairros operários estalinistas (Kopli, Sitsi)',
 'Três alas de 6 andares em U ao redor de um pátio com árvores e playground, portal em arco com pórtico, fachada de reboco verde-claro com molduras, telhados de quatro águas e chaminés.',g=>{
 const st=style('punched',{wall:'#b9d1b0',trim:'#f1ecd8',tint:'sky',shutters:'#6a7f6a'});
 const a=wall(g,{sty:st,w:50.4,d:14.4,fl:6,x:0,z:-21,roof:mat('#6a6a66')});
 const b=wall(g,{sty:st,w:14.4,d:50.4,fl:6,x:-18,z:0,roof:mat('#6a6a66')}),c=wall(g,{sty:st,w:14.4,d:50.4,fl:6,x:18,z:0,roof:mat('#6a6a66')});
 const ar=wall(g,{sty:style('punched',{wall:'#b9d1b0',trim:'#f1ecd8',tint:'sky',pedim:true}),w:21.6,d:14.4,fl:6,x:0,z:21.6,roof:mat('#6a6a66')});
 const pas=box(g,7,5.4,15,mat('#05080a',.9),0,0,21.6);box(g,9,.8,15.4,mat('#e0d8c0',.7),0,5.4,21.6);
 hip(g,{w:50.4,d:14.4,h:5,y:a.y1,x:0,z:-21,m:mat('#7a3f33',.8),ov:.6});hip(g,{w:14.4,d:50.4,h:5,y:b.y1,x:-18,z:0,m:mat('#7a3f33',.8),ov:.6});hip(g,{w:14.4,d:50.4,h:5,y:c.y1,x:18,z:0,m:mat('#7a3f33',.8),ov:.6});hip(g,{w:21.6,d:14.4,h:5,y:ar.y1,x:0,z:21.6,m:mat('#7a3f33',.8),ov:.6});
 colonnade(g,0,29.5,4,3,.5,5.4,mat('#efe7d0',.6));
 const ch=Inst(new THREE.BoxGeometry(1,3,1),mat('#a07a62',.9));for(let i=0;i<8;i++)ch.add(-16+i*4.6,a.y1+4.2,-21+(i%2)*2-1);ch.build(g);
 trees(g,[[-8,-6],[6,-4],[-4,8],[8,10],[-9,14],[10,-12]],30);playground(g,-6,2);
 const bn=ibox(mat('#7a5a3a',.9));[[-8,-12],[8,-12],[0,16]].forEach(([x,z])=>bn.add(x,.45,z,2,.1,.5));bn.build(g);
 site(g,60,64,{trees:2,pave:'#8c8a7e'})});

/* R7 */
defM('r07','res','Bloco em Z escalonado','Painéis em três volumes deslocados',9,'Mustamäe, série 121 de volumes deslocados',
 'Três volumes de 9 andares deslocados entre si formam um Z; cada módulo com escada própria, faixas rosa nos andares e jardins entre as alas.',g=>{
 const st=style('panel',{wall:'#d6cbb8',band:'#c9798a',joint:'#a99f8c',tint:'sky'}),s2=style('panel',{wall:'#c3c9c2',band:'#c9798a',loggia:true,joint:'#99a099'});
 const a=wall(g,{sty:st,w:27,d:12,fl:9,x:-22,z:6,roof:mat('#6a6a66')}),b=wall(g,{sty:s2,w:27,d:12,fl:9,x:0,z:-6,roof:mat('#6a6a66')}),c=wall(g,{sty:st,w:27,d:12,fl:9,x:22,z:6,roof:mat('#6a6a66')});
 for(const w of [a,b,c]){roofKit(g,w,{seed:'r7'+w.x,n:3,mast:6});entr(g,w,1,w.z>0?1:-1)}
 box(g,3,3.4,3,mat('#7b7a72',.9),0,b.y1,-6);
 lamps(g,[[-30,14],[0,2],[30,14]]);trees(g,[[-16,16],[8,-14],[-8,-14],[14,14],[30,-4],[-34,-4]],14);
 site(g,76,40,{trees:2,pave:'#8a8a82'})});

/* R8 */
defM('r08','res','Torre em Y de 22 andares','Torre residencial de três alas a 120°',22,'Torres residenciais em Y de Lasnamäe e Mustamäe',
 'Planta em Y com três alas de apartamentos a 120°, núcleo central de elevadores e escadas, sacadas envidraçadas em cada ponta, fachada lisa em branco e cinza.',g=>{
 const st=style('balcony',{wall:'#d8d6cd',bal:'#7ba0b8',btint:'sky'});
 const core=prism(g,{sty:style('stair',{tint:'sky',wall:'#b9b7ac'}),r:5,n:12,fl:23,bays:12});
 for(let k=0;k<3;k++){const a=k*Math.PI*2/3+.3,x=Math.cos(a)*12,z=Math.sin(a)*12;wall(g,{sty:st,w:12,d:21,fl:22,x,z,ry:-a+Math.PI/2,roof:mat('#6a6a66')})}
 roofKit(g,{x:0,z:0,w:12,d:12,y1:core.y1,h:core.h},{seed:'r8',n:2,mast:14,parapet:false});
 trees(g,[[24,0],[-12,21],[-12,-21],[0,26],[-24,2]],16);lamps(g,[[22,12],[-22,12],[0,-26]]);
 site(g,56,56,{trees:3,pave:'#8a8a84'})});

/* R9 */
defM('r09','res','Terraços Escalonados 8→4','Edifício em degraus com jardins suspensos',8,'Habitação coletiva moderna de Tallinn (Kalamaja)',
 'Edifício que desce em degraus de 8 a 4 andares, com varandas profundas e jardins em cada terraço, escada panorâmica na lateral e térreo comercial.',g=>{
 const st=style('balcony',{wall:'#d9cfb6',bal:'#a86f3a',btint:'green'});
 let x=-24;const hs=[8,7,6,5,4];const gm=mat('#5a8a3e',1),tr=Inst(new THREE.IcosahedronGeometry(1,1),mat('#3f7a3a',1));
 hs.forEach((n,i)=>{const w=wall(g,{sty:st,w:12,d:14,fl:n,x:x+i*12,z:0,roof:gm});for(let k=0;k<3;k++)tr.add(w.x-4+k*4,w.y1+1.2,(k%2?-3:3),1.2,1.1,1.2);
   balcRect(g,w,{sides:['+z'],depth:1.8,slab:mat('#e6ddc6'),solid:true,rail:mat('#c9b28a',.7),every:1,from:1})});tr.build(g);
 const sc=wall(g,{sty:style('stair',{tint:'sky'}),w:6,d:6,fl:9,x:-33,z:0,roof:mat('#4a4f55')});
 const sh=wall(g,{sty:style('shop',{wall:'#7b6a55',tint:'dark',sign:'#3a2e22',sign2:'#d9c487',awn:'#3a6a4a'}),w:36,d:6,fl:1,x:-4,z:10.5});
 lamps(g,[[-30,14],[8,14]]);trees(g,[[-26,14],[-6,15],[14,14],[22,-12]],24);
 site(g,76,36,{trees:3,pave:'#8f8a80'})});

/* R10 */
defM('r10','res','Panelák reformado em cores','Bloco isolado em cores pastel por escada',9,'Programa de renovação de painéis (Mustamäe, Annelinn)',
 'O mesmo painel de 9 andares depois da reforma: cada escada pintada de uma cor, sacadas envidraçadas coloridas, telhado de duas águas em chapa vermelha e entradas redesenhadas.',g=>{
 const cs=[['#e6b8b0','#c9796d'],['#e6dca4','#c9ae4a'],['#b4d4c4','#4e8f78'],['#aec7e0','#4a7aa6']];
 cs.forEach(([w,b],i)=>{const x=-22.5+i*15;const a=wall(g,{sty:style('balcony',{wall:w,bal:b,btint:'sky',balf:'#f6f3ea'}),w:13.6,d:13,fl:9,x,z:0,roof:mat('#6a6a66')});entr(g,a,1,1,b);entr(g,a,1,-1,b)});
 gable(g,{w:13,d:62,h:3.5,y:9*3+0,x:0,z:0,ry:Math.PI/2,m:mat('#a23a2e',.7,.2),ov:.5});
 trees(g,[[-26,12],[-10,13],[8,12],[24,13],[-20,-12],[14,-13]],26);lamps(g,[[-28,10],[0,10],[28,10]]);
 site(g,74,34,{trees:2,pave:'#8d8c84'})});

/* R11 */
defM('r11','res','Dormitório Estudantil','Laje de 10 andares com mural e escada cilíndrica',10,'Dormitórios universitários de Tallinn e Tartu',
 'Laje com circulação em fita contínua, mural geométrico enorme na empena, torre de escada cilíndrica de vidro e térreo recuado com bicicletário coberto.',g=>{
 const a=wall(g,{sty:style('ribbon',{wall:'#dcdad0',band:'#4f7ea0',tint:'sky'}),stz:style('mural'),w:56,d:14,fl:10,x:0,z:0,roof:mat('#6a6a66')});
 prism(g,{sty:style('stair',{tint:'sky',frame:'#6a7f8f'}),r:4.4,n:16,fl:11,x:-31,z:0,bays:12});
 box(g,10,.5,6,mat('#3f4a55',.6,.3),-31,11*2.8+.5,0);cyl(g,3.6,3.6,.4,mat('#3f4a55',.6),-31,11*2.8,0,16);
 roofKit(g,a,{seed:'r11',n:4,solar:8});
 const bk=ibox(mat('#2a2c30',.7,.3));for(let i=0;i<14;i++)bk.add(-6+i*.9,.5,13,.1,1,1.6);bk.build(g);box(g,14,.2,3.5,mat('#5a6a78',.6),0,2.9,13);for(const x of [-6,6])box(g,.2,2.9,.2,mat('#444',.6),x,0,14.6);
 sign(g,'ÜLIÕPILASKÜLA',{w:16,h:1.6,x:0,y:2.6,z:7.2,bg:'#1e3a5a',fg:'#e8eef4',sp:3});
 lamps(g,[[-20,10],[10,10],[30,10]]);trees(g,[[-26,12],[26,12],[-30,-12],[18,-12]],28);
 site(g,68,36,{trees:2,pave:'#8a8a84'})});

/* R12 */
defM('r12','res','Casa de Renda Art Nouveau de Esquina','Quarteirão eclético com lojas e torreão',6,'Casas de renda de Tallinn (Tatari, Kalamaja, Pärnu mnt)',
 'Prédio em L de 5 andares sobre lojas, com torreão de esquina de cúpula metálica, janelas salientes, relevos de estuque, cornija saliente e mansarda com lucarnas.',g=>{
 const st=style('punched',{wall:'#d8b45a',trim:'#f3ead3',tint:'sky',shutters:'#6a5a44'}),sh=style('shop',{wall:'#6b5a46',tint:'dark',sign:'#2f2418',sign2:'#e3c478',awn:'#7a2f2f'});
 const f1=wall(g,{sty:sh,w:36.8,d:14,fl:1,x:-8,z:0}),a=wall(g,{sty:st,w:36,d:14,fl:5,y0:f1.y1,x:-8,z:0,roof:mat('#6a6a66')});
 const f2=wall(g,{sty:sh,w:14,d:36.8,fl:1,x:17,z:-11}),b=wall(g,{sty:st,w:14,d:36,fl:5,y0:f2.y1,x:17,z:-11,roof:mat('#6a6a66')});
 const tw=prism(g,{sty:style('punched',{wall:'#d8b45a',trim:'#f3ead3'}),r:6.2,n:12,fl:7,x:17,z:0,bays:12,y0:f1.y1-0});
 const dm=new THREE.Mesh(new THREE.SphereGeometry(6.4,16,10,0,Math.PI*2,0,Math.PI/2),mat('#4c6a5c',.4,.5));dm.position.set(17,tw.y1,0);dm.castShadow=true;g.add(dm);spire(g,17,tw.y1+6,0,6,.15,mat('#caa64a',.3,.8));
 const ms=wall(g,{sty:style('mansard',{roof:'#5a4a40'}),w:36,d:14,fl:1,y0:a.y1,x:-8,z:0,roof:mat('#4a3c34')});const ms2=wall(g,{sty:style('mansard',{roof:'#5a4a40'}),w:14,d:36,fl:1,y0:b.y1,x:17,z:-11,roof:mat('#4a3c34')});
 const oy=ibox(mat('#efe5cf',.8));for(let f=1;f<5;f++)for(let i=0;i<3;i++){oy.add(-18+i*11.5,f2.y1+f*3.8+1.6,7.7,2.6,2.6,1.2)}oy.build(g);
 sign(g,'APTEEK',{w:6,h:1.4,x:-18,y:3.4,z:7.2,bg:'#1f6a4a',fg:'#fff',sp:3});sign(g,'KOHVIK',{w:6,h:1.4,x:-3,y:3.4,z:7.2,bg:'#5a2f20',fg:'#f4e2c0',sp:3});
 roofKit(g,a,{seed:'r12',n:0,parapet:false});trees(g,[[-24,12],[2,13],[26,10],[26,-20]],32);
 site(g,56,54,{trees:2,pave:'#8c8678'})});

/* R13 */
defM('r13','res','Torre Redonda de 18 andares','Torre cilíndrica com sacadas em anel',18,'Torres circulares do Pirita e do Kadriorg',
 'Torre cilíndrica de 18 andares com sacadas circulares ao redor, núcleo central, embasamento comercial anelar e cobertura com anel técnico e jardim suspenso.',g=>{
 const bs=prism(g,{sty:style('shop',{wall:'#6a6258',tint:'dark',sign:'#2c241c',sign2:'#d9c487'}),r:19,n:32,fl:1,bays:32}),
  pd=prism(g,{sty:style('ribbon',{wall:'#d8d4c6',band:'#a98a5a',tint:'sky'}),r:19,n:32,fl:1,y0:bs.y1,bays:28});
 cyl(g,19.4,19.4,.6,mat('#5a8a3e',1),0,pd.y1,0,32);
 const t=prism(g,{sty:style('balcony',{wall:'#e1ddcf',bal:'#7b8f9c',btint:'sky'}),r:12.4,n:32,fl:17,y0:pd.y1,bays:32});
 const rs=ibox(mat('#c0bba9',.8));for(let f=1;f<17;f++){const y=t.y0+f*3;cyl(g,13.6,13.6,.18,mat('#c0bba9',.8),0,y,0,32);cyl(g,13.55,13.55,.9,mat('#46515a',.4,.3,{transparent:true,opacity:.55}),0,y+.18,0,32)}
 cyl(g,14,14,.5,mat('#4a4f55',.6,.3),0,t.y1,0,32);cyl(g,9,9,3.6,mat('#7b7a72',.9),0,t.y1,0,20);
 roofKit(g,{x:0,z:0,w:20,d:20,y1:t.y1+3.6,h:0},{seed:'r13',n:2,mast:10,parapet:false});
 trees(g,[[24,0],[-24,0],[0,24],[0,-24],[17,17],[-17,-17]],34);lamps(g,[[22,16],[-22,16],[0,-26]]);
 site(g,50,50,{trees:3,pave:'#8c8a80'})});

/* R14 */
defM('r14','res','Bloco de Tijolo com Escada de Vidro','Tijolo aparente de 5 andares, escadas envidraçadas',5,'Blocos de tijolo de Nõmme e Pelgulinn dos anos 50-70',
 'Bloco de 5 andares em tijolo vermelho aparente, caixas de escada envidraçadas salientes, varandas francesas, cornija branca e telhado de quatro águas em chapa.',g=>{
 const a=wall(g,{sty:style('brickres',{brick:'#a45a44'}),w:57,d:12,fl:5,x:0,z:0,roof:mat('#6a6a66')});
 for(let i=0;i<3;i++)wall(g,{sty:style('stair',{tint:'sky',wall:'#a45a44',frame:'#e6e0cf'}),w:6,d:3,fl:5,x:-18+i*18,z:7.5,roof:mat('#55585c')});
 hip(g,{w:57,d:12,h:4,y:a.y1,x:0,z:0,m:mat('#5d6a5a',.6,.3),ov:.7});
 const cn=Inst(new THREE.BoxGeometry(1,2.8,1),mat('#a07058',.9));for(let i=0;i<5;i++)cn.add(-20+i*10,a.y1+3,(i%2)*2-1);cn.build(g);
 const bl=ibox(mat('#2c2e31',.6,.3));for(let f=1;f<5;f++)for(let i=0;i<9;i++)bl.add(-24+i*6,f*2.9+.1,-6.2,1.7,.9,.14);bl.build(g);
 lamps(g,[[-24,12],[0,12],[24,12]]);trees(g,[[-20,12],[-6,13],[10,12],[26,13],[-14,-11],[14,-12]],36);
 site(g,66,34,{trees:2,pave:'#8d8b80'})});

/* R15 */
defM('r15','res','Complexo de 3 Torres sobre Pódio','Condomínio vertical com jardim e piscina',18,'Condomínios novos de Ülemiste e Rocca al Mare',
 'Três torres (18, 14 e 10 andares) sobre um pódio de garagem e comércio com jardim comum, piscina, quadra e caminhos; cada torre em tom distinto de fachada.',g=>{
 const pg=wall(g,{sty:style('garage',{}),w:84,d:50,fl:2,x:0,z:0,roof:mat('#5a8a4e')});
 const pa=wall(g,{sty:style('shop',{wall:'#6f6a60',tint:'dark',sign:'#2b2822',sign2:'#d9c487'}),w:84,d:6,fl:1,x:0,z:28,roof:mat('#6a6a66')});
 const y=pg.y1;
 wall(g,{sty:style('balcony',{wall:'#dcd6c4',bal:'#6f9bb5',btint:'sky'}),w:20.4,d:20.4,fl:18,y0:y,x:-28,z:-6,roof:mat('#6a6a66')});
 wall(g,{sty:style('curtain',{tint:'green',spand:'#e2dfd2',fin:'#d8d2c0'}),w:20.4,d:20.4,fl:11,y0:y,x:0,z:-6,roof:mat('#6a6a66')});
 wall(g,{sty:style('balcony',{wall:'#c8bfae',bal:'#a9784a',btint:'green'}),w:20.4,d:20.4,fl:10,y0:y,x:28,z:-6,roof:mat('#6a6a66')});
 const pool=new THREE.Mesh(new THREE.BoxGeometry(14,.12,6),new THREE.MeshStandardMaterial({color:col(ST.wear?'#4a6a62':'#3fb0d0'),roughness:.15,metalness:.2}));pool.position.set(-8,y+.1,16);g.add(pool);
 box(g,14.4,.3,6.4,mat('#e6e2d4',.8),-8,y,16);
 const pt=Inst(new THREE.IcosahedronGeometry(1,1),mat('#3f7a3a',1));for(let i=0;i<10;i++)pt.add(-36+i*8,y+1.2,16+(i%2)*4-2,1.4,1.2,1.4);pt.build(g);
 box(g,8,.12,14,mat('#b0553b',.9),20,y,16);for(let i=0;i<3;i++)box(g,8,.13,.1,mat('#eee',.9),20,y+.01,12+i*4);
 lamps(g,[[-34,26],[0,28],[34,26]]);trees(g,[[-40,20],[38,20],[0,30]],38);
 site(g,96,62,{trees:3,pave:'#8a8880'})});

/* R16 */
defM('r16','res','Casa de Madeira de 4 andares','Casarão de madeira restaurado, com sótão',4,'Bairros de madeira de Kalamaja, Karlova e Kopli',
 'Sobrado de madeira típico dos bairros históricos: 3 andares mais sótão, tábuas horizontais, molduras brancas, volume lateral menor, telhado de duas águas com lucarnas e varanda de entrada.',g=>{
 const st=style('wood',{wall:'#c9a24a',trim:'#f5efdc'}),st2=style('wood',{wall:'#7c8f78',trim:'#f5efdc'});
 const a=wall(g,{sty:st,w:19.6,d:11.2,fl:3,x:0,z:0,roof:mat('#5a4a3a')}),b=wall(g,{sty:st2,w:11.2,d:8.4,fl:2,x:15.4,z:-1.4,roof:mat('#5a4a3a')});
 gable(g,{w:11.2,d:19.6,h:4.6,y:a.y1,x:0,z:0,ry:Math.PI/2,m:mat('#6d4a3a',.85),ov:.5});gable(g,{w:8.4,d:11.2,h:3,y:b.y1,x:15.4,z:-1.4,ry:Math.PI/2,m:mat('#6d4a3a',.85),ov:.4});
 for(const x of [-4,4]){box(g,2.4,2.6,2,mat('#c9a24a',.9),x,a.y1+1,5.6);gable(g,{w:2.6,d:2,h:1.6,y:a.y1+3.6,x,z:5.6,ry:Math.PI/2,m:mat('#6d4a3a',.85),ov:.1})}
 box(g,5,.2,2.2,mat('#e8e2d0',.8),0,.5,6.7);box(g,5,.15,2.4,mat('#6d4a3a',.8),0,3.1,6.7);for(const x of [-2.2,2.2])box(g,.18,3.1,.18,mat('#e8e2d0',.8),x,0,7.6);
 for(let i=0;i<4;i++)box(g,5,.2,.5,mat('#bdb5a2',.9),0,i*.18,7.2+i*.4);
 const fn=Inst(new THREE.BoxGeometry(.08,1.4,.08),mat('#e8e2d0',.8));for(let i=0;i<22;i++)fn.add(-12+i*1.2,.7,9.5);fn.build(g);box(g,26,.1,.1,mat('#e8e2d0',.8),0,1.3,9.5);box(g,1,1.5,1.2,mat('#6a6a66',.9),-3,a.y1+4,0);
 trees(g,[[-12,9],[12,9],[-10,-8],[8,-9],[18,6]],40);
 site(g,36,26,{trees:2,pave:'#7e8a6a',mx:20,mz:20})});

/* R17 */
defM('r17','res','Torres com Ponte Superior','Duas torres de 12 andares ligadas por passarela',12,'Conjuntos de Lasnamäe e o plano de Kopli',
 'Duas torres de 12 andares de painéis ligadas no topo por uma passarela fechada de 2 andares com mirante, escadas separadas, empena com faixa vermelha e telhados técnicos.',g=>{
 const st=style('panel',{wall:'#c7c0aa',joint:'#a39c86',loggia:true,band:'#c0463a'});
 const a=wall(g,{sty:st,w:21,d:15,fl:12,x:-14,z:0,roof:mat('#6a6a66')}),b=wall(g,{sty:st,w:21,d:15,fl:12,x:14,z:0,roof:mat('#6a6a66')});
 const br=wall(g,{sty:style('curtain',{tint:'sky',spand:'#a39c86'}),w:7.2,d:9.6,fl:2,y0:a.y1-2*2.8*1.0-0,x:0,z:0,roof:mat('#55585c')});
 for(const w of [a,b]){roofKit(g,w,{seed:'r17'+w.x,n:3,mast:7,pcol:'#9a9890'});entr(g,w,1,1);entr(g,w,1,-1)}
 lamps(g,[[-22,10],[22,10]]);trees(g,[[-26,10],[0,12],[26,10],[-8,-12],[10,-12]],42);playground(g,-4,-18);
 site(g,56,40,{trees:2,pave:'#8a8a82'})});
