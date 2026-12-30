/* andares-pacote.js (30/12/2026, etapa 47) — lê e importa um pacote de andares (.zip) para a mesa. Usado pela mesa e pelo mapa da cidade.
   O zip tem andares.json {formato:'openrpg-andares',v:1,id,nome,grade,grade_m,W,H,predios:[nome],andares:[{id,p,n,nome,paredes,luzes,lig,imagens:[{arq,x,y}]}]}
   Opcionais: no andar, grade (se for outra), rot (nome curto no lugar de "Térreo"); na imagem, s (escala), w e h (pedaço nítido: mesa-nitido.js); em lig, r (rótulo).
   Importar um pacote mais novo do mesmo lugar acrescenta o que falta e atualiza as ligações; paredes e luzes já editadas ficam como estão.
   e as imagens. Cada andar vira uma cena (cenas.andar) e cada imagem um mapa na biblioteca privada da mesa.
   Pode parar no meio: importar de novo continua de onde parou, sem duplicar. As imagens NUNCA vão para este repositório (ele é público). */
(function(){
'use strict';
const txt=(v,n)=>typeof v=='string'?v.trim().slice(0,n):'',num=(v,a,b)=>typeof v=='number'&&isFinite(v)&&v>=a&&v<=b,erro=m=>{throw new Error(m)};
const TIPO={webp:'image/webp',png:'image/png',jpg:'image/jpeg'};
/* zip: lê só o índice; cada arquivo sai do disco na hora (o pacote inteiro não vai para a memória) */
async function abreZip(f){
  const n=f.size,fim=new DataView(await f.slice(Math.max(0,n-66000)).arrayBuffer());let e=-1;
  for(let i=fim.byteLength-22;i>=0;i--)if(fim.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)erro('Este arquivo não é um pacote de andares.');
  const q=fim.getUint16(e+10,true),tam=fim.getUint32(e+12,true),ini=fim.getUint32(e+16,true),b=await f.slice(ini,ini+tam).arrayBuffer(),d=new DataView(b),M=new Map();
  for(let k=0,p=0;k<q&&p+46<=b.byteLength;k++){if(d.getUint32(p,true)!==0x02014b50)break;
    const L=d.getUint16(p+28,true),nome=new TextDecoder().decode(new Uint8Array(b,p+46,L));
    M.set(nome.split('/').pop(),{m:d.getUint16(p+10,true),c:d.getUint32(p+20,true),o:d.getUint32(p+42,true)});
    p+=46+L+d.getUint16(p+30,true)+d.getUint16(p+32,true)}
  return async(nome,tipo)=>{const x=M.get(nome);if(!x)erro('Falta '+nome+' no pacote.');
    const h=new DataView(await f.slice(x.o,x.o+30).arrayBuffer()),a=x.o+30+h.getUint16(26,true)+h.getUint16(28,true),r=f.slice(a,a+x.c);
    if(x.m===0)return new Blob([r],{type:tipo});
    if(x.m===8)return new Blob([await new Response(r.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()],{type:tipo});
    erro('Pacote em formato desconhecido.')}}
async function le(f){
  const pega=await abreZip(f);let J=null;try{J=JSON.parse(await(await pega('andares.json','application/json')).text())}catch(e){}
  if(!J||J.formato!=='openrpg-andares'||!/^[a-z0-9-]{1,40}$/.test(J.id||'')||!Array.isArray(J.andares)||!J.andares.length||J.andares.length>80||!num(J.grade,8,1000))erro('Este arquivo não é um pacote de andares.');
  const ids=new Set(J.andares.map(a=>a.id)),lim=2*Math.max(J.W,J.H)||40000;
  const A=J.andares.map(a=>({o:txt(a.id,40)||erro('Andar sem nome.'),p:a.p|0,pn:txt((J.predios||[])[a.p|0],40)||'Prédio '+((a.p|0)+1),n:a.n|0,t:txt(a.nome,80),grade:num(a.grade,8,1000)?a.grade:J.grade,rot:txt(a.rot,30),
    paredes:(a.paredes||[]).slice(0,1200).filter(w=>['x1','y1','x2','y2'].every(k=>num(w[k],-lim,lim))).map(w=>({x1:w.x1,y1:w.y1,x2:w.x2,y2:w.y2,d:w.d?1:0,o:0})),
    luzes:(a.luzes||[]).slice(0,120).filter(l=>num(l.x,-lim,lim)&&num(l.y,-lim,lim)&&num(l.R,.5,60)&&/^#[0-9a-f]{6}$/i.test(l.c)).map(l=>({id:crypto.randomUUID(),x:l.x,y:l.y,R:l.R,c:l.c,a:num(l.a,.05,1)?l.a:.9,t:'l',la:60,d:0})),
    lig:(a.lig||[]).slice(0,40).filter(l=>ids.has(l.para)&&['x','y','w','h','px','py'].every(k=>num(l[k],-lim,lim))).map(l=>({t:['sobe','desce','ponte','entra','sai'].includes(l.t)?l.t:'ponte',r:txt(l.r,40),para:l.para,x:l.x,y:l.y,w:l.w,h:l.h,px:l.px,py:l.py})),
    imagens:(a.imagens||[]).slice(0,40).filter(i=>/^[\w-]{1,60}\.(webp|png|jpg)$/.test(i.arq)&&num(i.x,-lim,lim)&&num(i.y,-lim,lim)).map(i=>({arq:i.arq,x:i.x,y:i.y,s:num(i.s,.1,16)?i.s:1,nit:num(i.w,1,lim)&&num(i.h,1,lim)?[i.x,i.y,i.w,i.h]:null}))}));
  return{id:J.id,nome:txt(J.nome,60)||'Andares',grade:J.grade,grade_m:num(J.grade_m,.1,100)?J.grade_m:1.5,andares:A,pega}}
const rotulo=a=>a.rot||(a.n===0?'Térreo':a.n<0?`${-a.n}º subsolo`:a.n+'º andar');
async function importa(P,{db,mesa,uid,aviso=()=>{}}){
  const ok=r=>{if(r.error)throw r.error;return r.data};
  const ja=ok(await db.from('cenas').select('id,ordem,andar').eq('mesa_id',mesa)),id=new Map(ja.filter(c=>c.andar&&c.andar.g===P.id).map(c=>[c.andar.o,c.id]));
  let ord=ja.reduce((m,c)=>Math.max(m,c.ordem),-1);const novas=P.andares.filter(a=>!id.has(a.o));novas.forEach(a=>id.set(a.o,crypto.randomUUID()));
  const por=new Map(P.andares.map(a=>[a.o,a]));
  const dados=a=>{const nit=a.imagens.filter(i=>i.nit).map(i=>i.nit),d={g:P.id,gn:P.nome,o:a.o,p:a.p,pn:a.pn,n:a.n,t:a.t,lig:a.lig.map(l=>{const q=por.get(l.para);return{...l,para:id.get(l.para),r:l.r||(q.p===a.p||q.rot===q.pn?rotulo(q):`${q.pn}, ${rotulo(q)}`)}})};if(a.rot)d.rot=a.rot;if(nit.length)d.nit=nit;return d};
  /* já estava na mesa: só as ligações e os dados do andar mudam */
  const igual=(x,y)=>x===y||(x&&y&&typeof x=='object'&&typeof y=='object'&&Object.keys(x).length===Object.keys(y).length&&Object.keys(x).every(k=>igual(x[k],y[k])));
  for(const c of ja){const a=c.andar&&c.andar.g===P.id&&por.get(c.andar.o);if(!a)continue;const d=dados(a);if(!igual(d,c.andar))ok(await db.from('cenas').update({andar:d}).eq('id',c.id))}
  if(novas.length){aviso('Criando os andares…');ok(await db.from('cenas').insert(novas.map(a=>({id:id.get(a.o),mesa_id:mesa,nome:`${a.pn} · ${a.t||rotulo(a)}`.slice(0,120),ordem:++ord,escuro:false,escuridao:.88,grade_px:a.grade,grade_m:P.grade_m,grade_visivel:true,nevoa:[],nevoa_cor:'#000000',nevoa_opacidade:.6,paredes:a.paredes,interiores:[],luzes:a.luzes,
    andar:dados(a)}))))}
  let pasta=(ok(await db.from('pastas').select('id,nome,tipo').eq('mesa_id',mesa))).find(p=>p.tipo==='mapa'&&p.nome===P.nome);
  if(!pasta){pasta={id:crypto.randomUUID()};ok(await db.from('pastas').insert({id:pasta.id,mesa_id:mesa,tipo:'mapa',nome:P.nome}))}
  const arqs=new Map(ok(await db.from('arquivos').select('id,nome,path').eq('pasta_id',pasta.id)).map(a=>[a.nome,a]));
  const postos=new Set(ok(await db.from('mapas_cena').select('cena_id,arquivo_id').in('cena_id',[...id.values()])).map(m=>m.cena_id+'|'+m.arquivo_id));
  const fila=[];for(const a of P.andares)a.imagens.forEach((im,k)=>{const nome=`${a.rot===a.pn?a.pn:a.pn+' · '+rotulo(a)}${a.imagens.length>1?` (${k+1} de ${a.imagens.length})`:''}`,x=arqs.get(nome),cena=id.get(a.o);if(!x||!postos.has(cena+'|'+x.id))fila.push({im,k,nome,cena,x})});
  const total=fila.length;let feitos=0,ruim=null;aviso(total?`Enviando 0 de ${total} imagens…`:'Já estava tudo aqui.');
  const um=async q=>{const ext=q.im.arq.split('.').pop(),b=await P.pega(q.im.arq,TIPO[ext]),aid=q.x?q.x.id:crypto.randomUUID(),path=q.x?q.x.path:`${mesa}/${aid}.${ext}`;
    if(!q.x)ok(await db.from('arquivos').insert({id:aid,mesa_id:mesa,tipo:'mapa',nome:q.nome,pasta_id:pasta.id,path,mime:b.type,tamanho:b.size,criado_por:uid}));
    for(let n=0;;n++){let u;try{u=await db.storage.from('mesa-arquivos').upload(path,b,{contentType:b.type,upsert:false,cacheControl:'31536000'})}catch(e){u={error:e}}
      if(!u.error||/exist|duplicate/i.test(u.error.message||''))break;if(n>=3)throw u.error;await new Promise(r=>setTimeout(r,1500*(n+1)))}
    ok(await db.from('mapas_cena').insert({id:crypto.randomUUID(),cena_id:q.cena,arquivo_id:aid,x:q.im.x,y:q.im.y,escala:q.im.s,travado:true,ordem:q.k}));
    aviso(`Enviando ${++feitos} de ${total} imagens…`)};
  await Promise.all([0,1,2].map(async()=>{while(fila.length&&!ruim){try{await um(fila.shift())}catch(e){ruim=ruim||e}}}));
  if(ruim)throw new Error(`Parou em ${feitos} de ${total} (${ruim.message||ruim}). Importe o mesmo arquivo de novo para continuar.`);
  return{g:P.id,cenas:P.andares.length,imagens:total,id}}
window.PacoteAndares={le,importa,rotulo};
})();
