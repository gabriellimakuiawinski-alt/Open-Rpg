/* ===== estilos de fachada (cada um desenha 1 célula = 1 vão × 1 andar) ===== */
const STYDEF={
 /* painel soviético de concreto, janela dupla e loggia */
 panel:{bw:3,fh:2.8,cell(P,o){const w=3,h=2.8;P.bg(o.wall||'#b8b6ab');
   if(o.mural){const q=P.q();P.A(.55);P.R(0,0,w,h,['#c3735a','#6a8fa8','#d9b25a','#7da17d'][(q*4|0)%4]);P.A(1)}P.R(0,0,.06,h,o.joint||'#8d8b82');P.R(0,h-.1,w,.1,o.joint||'#8d8b82');P.R(w-.04,0,.04,h,'#9b998f');
   if(o.band){P.R(0,h-.5,w,.4,o.band)}
   if(o.loggia){P.R(1.55,.35,1.25,1.95,o.lg||'#6d6a62');P.R(1.55,1.35,1.25,.08,'#8f8d83');P.R(1.6,1.4,1.15,.9,o.rail||'#7c8a92');P.R(1.6,.4,1.15,.95,'#2c3238')}
   else P.win(1.75,.5,.95,1.45,{tint:o.tint||'sky',sx:1,sy:2,sill:'#a8a69c'});
   P.win(.3,.5,1.15,1.45,{tint:o.tint||'sky',sx:2,sy:2,sill:'#a8a69c'});
   },
   rough:.9},
 /* parede-cortina de vidro com divisórias e spandrel */
 curtain:{bw:2.4,fh:3.9,rough:.25,metal:.2,cell(P,o){const w=2.4,h=3.9;P.bg(o.spand||'#26323a');
   const tn=o.tint||'sky';P.win(.04,.08,w-.08,h-1.05,{tint:tn,frame:o.frame||'#3a4650',sx:o.sx||1,sy:o.sy||1,lit:.22,mull:o.mull||'#2b343b',ins:.06,curt:0});
   P.R(0,h-.95,w,.95,o.spand||'#26323a');P.R(0,h-.95,w,.05,'#8b98a2');
   if(o.fin){P.R(0,0,.14,h,o.fin);P.R(w-.14,0,.14,h,o.fin)}
   if(o.lines){P.R(0,h-1.0,w,.04,'#aab6be')}}},
 /* janela em fita contínua */
 ribbon:{bw:4,fh:3.6,cell(P,o){const w=4,h=3.6;P.bg(o.wall||'#e4e1d6');
   P.R(0,0,w,.16,o.edge||'#c5c2b6');P.R(0,h-.12,w,.12,'#aaa89d');
   P.win(.1,.75,w-.2,1.55,{tint:o.tint||'sky',sx:3,sy:1,frame:o.frame||'#faf8f0',lit:.25});
   if(o.band)P.R(0,2.45,w,.35,o.band)}},
 /* alvenaria com janelas rasgadas, moldura e cornija */
 punched:{bw:3.6,fh:3.8,cell(P,o){const w=3.6,h=3.8;P.bg(o.wall||'#d9c48a');
   P.R(0,0,.32,h,o.trim||'#efe6cf');P.R(w-.32,0,.32,h,o.trim||'#efe6cf');
   P.R(0,h-.26,w,.26,o.trim||'#efe6cf');P.R(0,h-.46,w,.08,'#bda96f');
   P.win(.95,.7,1.7,2.2,{tint:o.tint||'sky',sx:2,sy:3,sill:'#f2ead2',lintel:o.trim||'#efe6cf',frame:'#fff',lit:.3});
   if(o.pedim){P.R(.8,.5,2,.18,'#e6dcc0');P.R(1.0,.38,1.6,.14,'#e6dcc0')}
   if(o.shutters){P.R(.55,.8,.38,2,o.shutters);P.R(2.67,.8,.38,2,o.shutters)}}},
 /* tijolo industrial restaurado com janelões em arco */
 brick:{bw:3.8,fh:4.3,rough:.95,cell(P,o){const w=3.8,h=4.3,x=P.ctx;if(P.mode==='col'){P.bg(o.brick||'#8c4f3b');
   const bh=.1,bl=.24;for(let r=0;r<h/bh;r++){for(let c=-1;c<w/bl+1;c++){const j=(r%2)*bl/2;const s=P.q();x.fillStyle=`rgba(${s<.5?0:255},${s<.5?0:200},${s<.5?0:170},${.05+s*.09})`;x.fillRect(P.m(c*bl+j),P.m(r*bh),P.m(bl-.02),P.m(bh-.02))}}
   P.L(0,0,w,0,'#5d3226',1)}
   P.R(0,h-.3,w,.3,o.base||'#6c3d30');
   P.win(.55,.8,2.7,2.9,{tint:o.tint||'sky',sx:3,sy:4,frame:o.frame||'#2b2f33',mull:'#2b2f33',lintel:'#d6c9a8',sill:'#d6c9a8',lit:.3,curt:0});
   P.R(.5,.62,2.8,.2,'#d6c9a8')}},
 /* térreo comercial */
 shop:{bw:4,fh:4.6,cell(P,o){const w=4,h=4.6,q=P.q();P.bg(o.wall||'#6f6d66');
   P.R(0,0,w,1.0,o.sign||'#2b2d30');P.R(.2,.22,w-.4,.55,o.sign2||'#d8c27a');
   P.win(.15,1.25,w-.3,2.55,{tint:o.tint||'dark',sx:2,sy:2,frame:'#2a2c2f',lit:.45,curt:0,mull:'#242628'});
   if(q<.3){P.R(1.5,1.7,1,2.1,'#191b1d');P.R(1.55,1.75,.9,2.0,'#3d5a68')}
   P.R(0,3.95,w,.65,'#4d4b45');
   if(o.awn)P.R(.1,.95,w-.2,.4,o.awn)}},
 /* varanda envidraçada colorida (prédios reformados) */
 balcony:{bw:3.4,fh:3,cell(P,o){const w=3.4,h=3;P.bg(o.wall||'#c9c4b2');
   P.R(0,h-.12,w,.12,'#9b998d');
   P.win(.2,.45,1.2,1.7,{tint:o.tint||'sky',sx:2,sy:2,frame:'#f2f0ea',lit:.3,sill:'#f6f2e6'});
   P.R(1.65,.2,1.6,2.55,o.bal||'#d6a56a');P.R(1.72,.35,1.46,2.3,'#202a30');P.win(1.72,.35,1.46,2.3,{tint:o.btint||'grey',frame:o.balf||'#f0e9d8',sx:3,sy:2,lit:.2,curt:0,ins:.04});}},
 /* granito polido + janelas bronze (anos 80-90) */
 granite:{bw:3.2,fh:3.6,rough:.35,metal:.1,cell(P,o){const w=3.2,h=3.6;P.bg(o.wall||'#9a5a5a');
   P.L(0,0,w,0,'#4a2b2b',2);P.L(0,h*.5,w,h*.5,'#6e3f3f',1);P.L(w/2,0,w/2,h,'#6e3f3f',1);
   P.A(.18);P.R(0,0,w,h*.5,'#fff');P.A(1);
   P.win(.5,.8,2.2,1.9,{tint:o.tint||'bronze',frame:'#3a2f22',sx:2,sy:2,lit:.3,curt:0,mull:'#3a2f22'});}},
 /* escada envidraçada */
 stair:{bw:3,fh:2.8,rough:.3,cell(P,o){const w=3,h=2.8;P.bg(o.wall||'#a9a79c');P.win(.2,.15,w-.4,h-.3,{tint:o.tint||'sky',sx:2,sy:1,frame:o.frame||'#7b8288',lit:.35,curt:0});P.R(.1,h*.62,w-.2,.12,'#5d636a')}},
 /* murais geométricos */
 mural:{bw:6,fh:3,cell(P,o){const w=6,h=3;P.bg('#d8d3c4');const q=P.q(),c=['#d6694b','#3e7da4','#e0b447','#4e9770','#2d3a4a'];
   for(let i=0;i<5;i++){const a=P.q();P.A(.9);P.R(a*w*.7,P.q()*h*.5,.8+P.q()*2.5,.6+P.q()*1.6,c[(P.q()*5)|0]);P.A(1)}
   if(P.mode==='col'){const x=P.ctx;x.fillStyle=c[(q*5)|0];x.beginPath();x.arc(P.m(w*(.3+q*.4)),P.m(h/2),P.m(.9),0,7);x.fill()}
   P.win(2.5,.7,1,1.5,{tint:'sky',sx:1,sy:2,lit:.2})}},
 /* casa de madeira com tábuas */
 wood:{bw:2.8,fh:3.2,rough:.95,cell(P,o){const w=2.8,h=3.2;P.bg(o.wall||'#8a6a4a');
   if(P.mode==='col'){for(let i=0;i<h/.16;i++){P.L(0,i*.16,w,i*.16,'rgba(40,24,12,.35)',1)}}
   P.R(0,0,.14,h,o.trim||'#e8e2d2');P.R(w-.14,0,.14,h,o.trim||'#e8e2d2');
   P.win(.65,.6,1.5,1.7,{tint:'sky',sx:2,sy:3,frame:o.trim||'#f3eddc',sill:o.trim||'#f3eddc',lit:.3})}},
 /* garagem aberta */
 garage:{bw:5,fh:3,rough:.95,cell(P,o){const w=5,h=3;P.bg('#1c1d1f');
   P.R(0,0,w,.5,'#a8a69c');P.R(0,.5,w,.14,'#c7c5ba');P.R(0,h-.15,w,.15,'#6e6c65');
   const q=P.q(),q2=P.q();P.R(.15,.64,.3,h-.8,'#8b8981');P.R(w-.35,.64,.3,h-.8,'#8b8981');
   if(q<.7){P.R(1+q*1.2,h-1.1,1.9,.7,['#8a2b2b','#2d4a6e','#caccc4','#35383b','#c8a23a'][(q2*5|0)]);P.R(1.4+q*1.2,h-1.55,1.1,.5,'#1b2630')}
   P.R(0,.64,w,.12,'#2a2b2d');for(let i=0;i<8;i++)P.R(i*.65,1.1,.5,.06,'#d49b2f')}},
 /* ripas verticais metálicas (high-tech) */
 fins:{bw:2,fh:3.8,rough:.3,metal:.4,cell(P,o){const w=2,h=3.8;P.bg(o.spand||'#2d3a44');P.win(0,.1,w,h-1.1,{tint:o.tint||'dark',frame:o.frame||'#9aa8b2',sx:1,sy:1,lit:.3,ins:.03,curt:0});P.R(0,h-1,w,1,o.spand||'#2d3a44');
   for(let i=0;i<4;i++)P.R(i*.5+.17,0,.12,h,o.fin||'#c3ccd2')}},
 /* cobertura (telha/chapa) como "fachada" de mansarda */
 mansard:{bw:3.2,fh:3.4,rough:.8,cell(P,o){const w=3.2,h=3.4;P.bg(o.roof||'#4a525a');if(P.mode==='col'){for(let i=0;i<w/.22;i++)P.L(i*.22,0,i*.22,h,'rgba(0,0,0,.28)',1)}
   P.R(.9,.9,1.4,1.9,'#d8d2c0');P.win(1,1,1.2,1.7,{tint:'sky',sx:2,sy:2,frame:'#f2ecda',lit:.3});P.R(.8,.7,1.6,.25,'#c7c0a8')}},
 /* tijolo aparente residencial */
 brickres:{bw:3,fh:2.9,rough:.95,cell(P,o){const w=3,h=2.9,x=P.ctx;if(P.mode==='col'){P.bg(o.brick||'#a45a44');const bh=.1,bl=.24;for(let r=0;r<h/bh;r++)for(let c=-1;c<w/bl+1;c++){const j=(r%2)*bl/2,s=P.q();x.fillStyle=`rgba(${s<.5?0:255},${s<.5?0:190},${s<.5?0:160},${.05+s*.1})`;x.fillRect(P.m(c*bl+j),P.m(r*bh),P.m(bl-.02),P.m(bh-.02))}}
   P.R(0,h-.12,w,.12,'#d8cdb4');P.win(.35,.5,1.0,1.55,{tint:'sky',sx:2,sy:2,frame:'#efe7d2',lit:.3,sill:'#e6dcc2'});P.win(1.7,.5,1.0,1.55,{tint:'sky',sx:2,sy:2,frame:'#efe7d2',lit:.3,sill:'#e6dcc2'})}}
};
