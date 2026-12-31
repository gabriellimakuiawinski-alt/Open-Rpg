/* Névoa no servidor (etapa 30): mapa em pedaços.
   Mestre/admin: cada mapa (tipo "mapa") posto numa cena é cortado em pedaços de 512px e enviado ao Storage
   em <mesa>/<arquivo>/<n>; depois o arquivo ganha ladrilho/largura/altura. A cada salvamento, o aparelho do
   mestre calcula, para cada mapa da cena, quais pedaços a névoa deixa ver (mapas_cena.abertos: bits em base64;
   nulo = cena sem névoa). O banco só entrega ao jogador os pedaços abertos; o mapa inteiro fica com o mestre.
   Jogador: monta o mapa numa tela (canvas) com os pedaços que consegue baixar; o resto fica vazio (sob a névoa).
   Nitidez por zoom (30/12/2026): essa tela é uma versão reduzida; de perto, os pedaços inteiros entram por cima, só os que
   estão na tela (LAD.nitido), e saem da memória quando ficam para trás.
   Limite: a escuridão (cena escura) não entra na conta; só a névoa pintada pelo mestre. */
(function(){
const FRACO=matchMedia('(pointer:coarse)').matches,T=512,K=8,AREA=FRACO?3e6:6e6,LADO=16384,MAXN=FRACO?64:180;
const LAD=window.LAD={T,off:false,fila:[],ocupado:false,avisou:false};
const okTipo=r=>r&&r.k=='map'&&r.path&&!r._pend&&!/gif/i.test(r.mime||'')&&!/\.gif$/i.test(r.path||'');
const caminho=(r,i)=>MESA.id+'/'+r.id+'/'+i;
const grade=r=>{const C=Math.ceil(r.lw/r.lad),R=Math.ceil(r.lh/r.lad);return{C,R,N:C*R}};

/* campos do arquivo vindos do banco */
LAD.rec=function(r,a){if(!r||!a)return;r.lad=a.ladrilho||0;r.lw=a.largura||0;r.lh=a.altura||0};

/* ---------- mestre: quais pedaços a névoa deixa ver ---------- */
const b64=u=>{let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
const deB64=t=>{try{const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}catch(e){return null}};
LAD.calcula=function(fg,m,r){
 if(!fg||!fg.length)return null;
 const{C,R,N}=grade(r),c=document.createElement('canvas');c.width=C*K;c.height=R*K;
 const g=c.getContext('2d'),q=K/(r.lad*(+m.s||1));g.setTransform(q,0,0,q,-m.x*q,-m.y*q);
 fg.forEach(s=>{try{g.globalCompositeOperation=s.c?'destination-out':'source-over';g.fillStyle=g.strokeStyle='#000';const P=path(s);if(s.t=='b'){g.lineWidth=s.w;g.lineCap=g.lineJoin='round';g.stroke(P)}else g.fill(P)}catch(e){}});
 const d=g.getImageData(0,0,C*K,R*K).data,u=new Uint8Array(Math.ceil(N/8));
 for(let cy=0;cy<R;cy++)for(let cx=0;cx<C;cx++){
  const w=Math.max(1,Math.ceil(Math.min(r.lad,r.lw-cx*r.lad)/r.lad*K)),h=Math.max(1,Math.ceil(Math.min(r.lad,r.lh-cy*r.lad)/r.lad*K));
  let ab=false;
  for(let y=cy*K;y<cy*K+h&&!ab;y++)for(let x=cx*K;x<cx*K+w;x++)if(d[(y*C*K+x)*4+3]<250){ab=true;break}
  if(ab){const i=cy*C+cx;u[i>>3]|=1<<(i&7)}}
 return b64(u)};
const hash=t=>{let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
/* andares (30/12/2026): um lugar pode ter dezenas de cenas; só corta o andar aberto, o ativo e os que têm personagem de jogador */
const vale=s=>!s.az||s.id==S.cur||s.id==MESA.cena_ativa||s.tok.some(t=>t.pj);
/* chamado em diffs() para cada mapa de cena (só mestre/admin); k = assinatura da cena (já inclui a névoa) */
LAD.marca=function(s,m,k){
 const r=LIB.get(m.i);if(!r)return;
 if(!r.lad){if(okTipo(r)&&vale(s))LAD.cortarQ(r);return}
 const key=[hash(k),k.length,m.x,m.y,m.s,r.lad,r.lw,r.lh].join('|');if(m._abk===key)return;
 try{m.ab=LAD.calcula(s.fg,m,r);m._abk=key}catch(e){console.warn('névoa no servidor',e)}};

/* ---------- mestre: cortar o mapa e enviar ---------- */
LAD.cortarQ=function(r){if(LAD.off||!GER||!okTipo(r)||r.lad||LAD.fila.includes(r)||r._lfal)return;LAD.fila.push(r);setTimeout(LAD.roda,50)};
LAD.roda=async function(){if(LAD.ocupado)return;LAD.ocupado=true;try{while(LAD.fila.length&&!LAD.off){const r=LAD.fila.shift();if(!r.lad&&LIB.get(r.id)===r)await cortar(r)}}finally{LAD.ocupado=false}};
const blobDe=c=>new Promise(ok=>c.toBlob(b=>{if(b&&b.type=='image/webp')return ok(b);c.toBlob(p=>ok(p),'image/png')},'image/webp',.86));
/* corta fora da linha principal (30/12/2026): antes a mesa do mestre engasgava enquanto um mapa grande era cortado */
const CORTA=`onmessage=async e=>{try{const{b,T}=e.data;if(b){self.bm=await createImageBitmap(b);postMessage({ok:1});return}const{x,y,w,h}=e.data,c=new OffscreenCanvas(w,h);c.getContext('2d').drawImage(bm,x,y,w,h,0,0,w,h);let o=await c.convertToBlob({type:'image/webp',quality:.86});postMessage({o})}catch(x){postMessage({erro:String(x)})}}`;
async function cortador(blob){if(!blob||typeof OffscreenCanvas=='undefined')return null;let w=null,u=null;try{u=URL.createObjectURL(new Blob([CORTA],{type:'text/javascript'}));w=new Worker(u);
  const pede=m=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('demorou')),60000);w.onmessage=e=>{clearTimeout(t);e.data.erro?no(new Error(e.data.erro)):ok(e.data)};w.onerror=e=>{clearTimeout(t);no(new Error('worker'))};w.postMessage(m)});
  await pede({b:blob});return{pede:async(x,y,w1,h1)=>(await pede({x,y,w:w1,h:h1})).o,fim:()=>w.terminate()}}catch(e){if(w)w.terminate();return null}finally{if(u)URL.revokeObjectURL(u)}}
async function cortar(r){
 await imgReady(r);const im=r.img,W=im&&(im.naturalWidth||im.width),H=im&&(im.naturalHeight||im.height);
 if(!W||!H||W>40000||H>40000){r._lfal=1;return}
 const C=Math.ceil(W/T),R=Math.ceil(H/T),N=C*R,c=document.createElement('canvas'),g=c.getContext('2d');
 const nome=r.n||'mapa',calado=S.scenes.some(s=>s.az&&s.maps.some(m=>m.i==r.id));let feitos=0;/* andar: corta sem avisar, senão cada troca enche a tela */
 const K=await cortador(r._b||r.b);
 try{
  /* 4 envios ao mesmo tempo (antes um por vez: mapa grande levava minutos) */
  const vai=new Set;let erro=null;
  for(let cy=0;cy<R&&!erro;cy++)for(let cx=0;cx<C&&!erro;cx++){
   const w=Math.min(T,W-cx*T),h=Math.min(T,H-cy*T);let b=null;if(K)try{b=await K.pede(cx*T,cy*T,w,h)}catch(e){}
   if(!b){c.width=w;c.height=h;g.clearRect(0,0,w,h);g.drawImage(im,cx*T,cy*T,w,h,0,0,w,h);b=await blobDe(c)}if(!b)throw new Error('sem imagem');
   const P=(async()=>{const u=await sobe(caminho(r,cy*C+cx),b,b.type);if(u.error&&!/exist|duplicate/i.test(u.error.message||''))throw u.error;
    feitos++;if(N>4&&!calado&&feitos%8==0)toast('Protegendo "'+nome+'" da espiada: '+feitos+'/'+N)})().catch(e=>{erro=erro||e}).then(()=>vai.delete(P));
   vai.add(P);if(vai.size>=4)await Promise.race(vai)}
  await Promise.all(vai);if(erro)throw erro;
 }catch(e){
  r._lfal=1;
  if(/row-level|security|policy|not allowed|unauthori/i.test((e&&e.message)||'')){LAD.off=true;if(!LAD.avisou){LAD.avisou=true;console.warn('Névoa no servidor desligada: rode schema_etapa30_nevoa_servidor.sql',e)}}
  else if(e&&e.name=='SecurityError')console.warn('Não deu para cortar o mapa (imagem bloqueada pelo navegador)',e);
  else toast('Não consegui proteger "'+nome+'": '+((e&&e.message)||e));
  return}finally{if(K)K.fim()}
 /* 1) mapas da cena já com a lista de abertos; 2) só então o arquivo passa a ser "cortado" */
 r.lad=T;r.lw=W;r.lh=H;await cloudFlush();
 const{error}=await sb.from('arquivos').update({ladrilho:T,largura:W,altura:H,miniatura:null}).eq('id',r.id);
 if(error){r.lad=0;r._lfal=1;if(/ladrilho|column/i.test(error.message||''))LAD.off=true;else toast('Não consegui proteger "'+nome+'": '+error.message);return}
 if(N>4&&!calado)toast('"'+nome+'" protegido: o jogador só baixa o que a névoa mostra.')}
/* depois de carregar a biblioteca: mestre corta o que falta e confere a lista de abertos; jogador baixa os pedaços */
LAD.depoisLib=function(){if(!MESA)return;if(!GER)return LAD.puxar();if(LAD.off)return;let corta=0;
 S.scenes.forEach(s=>s.maps.forEach(m=>{const r=LIB.get(m.i);if(!r)return;if(r.lad)corta=1;else if(vale(s))LAD.cortarQ(r)}));
 if(corta)cloudQ()};
/* apagar um arquivo: tira os pedaços também */
LAD.apagar=async function(r){if(!r||!r.lad||!r.lw)return;const{N}=grade(r),ps=[];for(let i=0;i<N;i++)ps.push(caminho(r,i));
 for(let i=0;i<ps.length;i+=100){try{await sb.storage.from(BUCKET).remove(ps.slice(i,i+100))}catch(e){}}esqueceImg(ps)};

/* ---------- jogador: montar o mapa com os pedaços abertos ---------- */
LAD.tela=function(r){
 if(r._lc)return r._lc;if(!r.lad||!r.lw||!r.lh)return null;
 const lim=window.NITIDO&&NITIDO.quente.has(r.id)?NITIDO.AREA:AREA,k=Math.min(1,Math.sqrt(lim/(r.lw*r.lh)),LADO/Math.max(r.lw,r.lh)),c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(r.lw*k));c.height=Math.max(1,Math.round(r.lh*k));c.lw=r.lw;c.lh=r.lh;c.k=k;c.complete=true;
 r._lc=c;r._lok=new Set;r._lvai=new Set;setTimeout(LAD.puxar,0);return c};
const quer=r=>{const{N}=grade(r),q=new Set;
 S.scenes.forEach(s=>s.maps.forEach(m=>{if(m.i!==r.id)return;
  if(m.ab==null){for(let i=0;i<N;i++)q.add(i);return}
  const u=deB64(m.ab);if(!u)return;for(let i=0;i<N&&(i>>3)<u.length;i++)if(u[i>>3]>>(i&7)&1)q.add(i)}));
 return q};
/* abre um pedaço sem parar a tela */
async function abrePed(b){try{return await createImageBitmap(b)}catch(e){const u=URL.createObjectURL(b),im=new Image;try{await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});return im}finally{URL.revokeObjectURL(u)}}}
/* ---------- jogador: pedaços inteiros só do que está na tela ---------- */
const NIT=new Map,PED=new Map;let abrindo=0,ultimo=0;/* NIT: caminho -> {b imagem,t usado em}; PED: caminho -> {r,i,t} */
async function vaiPed(){if(abrindo>=(FRACO?3:6)||!PED.size)return;const[k,q]=[...PED].pop();
  if(q.t<ultimo-60){/* não estava no último quadro: já saiu da tela */PED.delete(k);return vaiPed()}
  PED.delete(k);NIT.set(k,{b:null,t:q.t});abrindo++;let bom=null;
  try{let b=await leImg(k);if(!b){const{data}=await sb.storage.from(BUCKET).createSignedUrls([k],3600);if(data&&data[0]&&data[0].signedUrl)b=await baixaImg(k,data[0].signedUrl)}if(b)bom=await abrePed(b)}catch(e){}
  finally{abrindo--;const e=NIT.get(k);if(e&&bom){e.b=bom;draw()}else if(e){e.ruim=performance.now()}
    if(NIT.size>MAXN){const ag=performance.now();for(const[c,e]of[...NIT].sort((a,b)=>a[1].t-b[1].t)){if(NIT.size<=MAXN||ag-e.t<700)break;if(!e.b&&!e.ruim)continue;if(e.b&&e.b.close)e.b.close();NIT.delete(c)}}
    vaiPed()}}
/* chamado no desenho, logo depois do mapa reduzido. R = retângulo do mapa; V = [x0,y0,x1,y1] da tela; z = pontos da tela por ponto da mesa */
LAD.nitido=function(x,r,im,R,V,z){if(!im.lw||!r.lad||im!==r._lc||!r._lok)return;const e=R.w/r.lw;if(z*e<=im.k*1.1)return;
  const{C,R:L}=grade(r),p=r.lad*e,ag=performance.now(),a=Math.max(0,Math.floor((V[0]-R.x)/p)),b=Math.min(C-1,Math.floor((V[2]-R.x)/p)),c=Math.max(0,Math.floor((V[1]-R.y)/p)),d=Math.min(L-1,Math.floor((V[3]-R.y)/p));
  ultimo=ag;if((b-a+1)*(d-c+1)>MAXN)return;let falta=0;
  for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const n=j*C+i;if(!r._lok.has(n))continue;const k=caminho(r,n),q=NIT.get(k);
    if(q){q.t=ag;if(q.b)x.drawImage(q.b,R.x+i*p,R.y+j*p,q.b.width*e,q.b.height*e);else if(q.ruim&&ag-q.ruim>5000)NIT.delete(k)}
    else{PED.set(k,{r,i:n,t:ag});falta=1}}
  if(falta)setTimeout(()=>{for(let n=0;n<6;n++)vaiPed()},0)};
LAD.NIT=NIT;
let puxando=null,dePuxar=0;
LAD.puxar=function(){if(GER||!MESA)return;if(puxando){dePuxar=1;return puxando}
 puxando=(async()=>{await null;/* sem isso o finally roda antes de puxando ser atribuído */try{do{dePuxar=0;
  for(const r of LIB.values()){if(!r.lad||r.url||!r._ass||r.k=='aud'||(window.NITIDO&&NITIDO.frio(r.id)))continue;const c=LAD.tela(r);if(!c)continue;
   const{C}=grade(r),falta=[...quer(r)].filter(i=>!r._lok.has(i)&&!r._lvai.has(i));if(!falta.length)continue;
   const tem=r._lok,vem=r._lvai;/* a tela pode ser solta no meio (mesa-nitido.js) */
   const poe=async(i,b)=>{let im=null;
    try{im=await abrePed(b);
     const cx=i%C,cy=Math.floor(i/C),k=c.k,g=c.getContext('2d'),w=Math.min(r.lad,r.lw-cx*r.lad),h=Math.min(r.lad,r.lh-cy*r.lad);g.drawImage(im,Math.floor(cx*r.lad*k),Math.floor(cy*r.lad*k),Math.ceil(w*k),Math.ceil(h*k));
     tem.add(i);
     /* atualiza só o quadradinho nas cópias reduzidas; refazer todas a cada pedaço travava o jogador */
     const L=MIPC.get(c);if(L)for(let n=1;n<L.length;n++){const p=L[n],ax=p.width/r.lw,ay=p.height/r.lh,q=p.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(im,cx*r.lad*ax,cy*r.lad*ay,w*ax,h*ay)}draw()}finally{if(im&&im.close)im.close();vem.delete(i)}};
   /* falhou (rede): tenta de novo daqui a pouco, no máximo 6 vezes */
   const depois=()=>{if(r._lt||(r._ln=(r._ln||0)+1)>6)return;r._lt=setTimeout(()=>{r._lt=0;LAD.puxar()},1500*r._ln)};
   for(let j=0;j<falta.length;j+=150){let ch=falta.slice(j,j+150);ch.forEach(i=>vem.add(i));
    /* o que este aparelho já guardou não precisa nem de link */
    const g=await Promise.all(ch.map(i=>leImg(caminho(r,i))));
    g.forEach((b,n)=>{if(b)poe(ch[n],b).catch(()=>{esqueceImg([caminho(r,ch[n])]);depois()})});ch=ch.filter((i,n)=>!g[n]);if(!ch.length)continue;
    let data=null;try{const q=await sb.storage.from(BUCKET).createSignedUrls(ch.map(i=>caminho(r,i)),86400);data=q&&q.data}catch(e){}
    if(!data)depois();
    const mp=new Map((data||[]).filter(d=>d&&d.signedUrl&&!d.error).map(d=>[d.path,d.signedUrl]));
    ch.forEach(i=>{const u=mp.get(caminho(r,i));if(!u){vem.delete(i);return}
     baixaImg(caminho(r,i),u).then(b=>poe(i,b)).catch(()=>{vem.delete(i);depois()})})}}
 }while(dePuxar)}finally{puxando=null}})();return puxando};

setTimeout(()=>{try{if(MESA&&LIBOK)LAD.depoisLib()}catch(e){}},0);
})();
