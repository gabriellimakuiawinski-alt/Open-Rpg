/* mesa-nitido.js (30/12/2026) — mapa enorme com pedaços nítidos (pátio da Base: 204 x 104 quadrados).
   A cena guarda em cenas.andar.nit a lista [x,y,largura,altura] dos pedaços nítidos. Embaixo fica o mapa inteiro em tamanho
   menor (escala 4). De longe só ele aparece; de perto entram os pedaços que estão na tela, e só eles são baixados.
   Assim o celular não precisa guardar 190 milhões de pontos de uma vez.
   Imagem de mapa sem travar (30/12/2026, noite): abrir uma imagem grande na hora de desenhar parava a tela por até meio
   segundo. imagem() abre fora da linha principal (createImageBitmap a partir do arquivo guardado), já no tamanho que a tela
   precisa, e enquanto isso desenha a melhor versão pronta. TETO = pontos guardados ao mesmo tempo.
   No miolo (parte p15_andares.py): mrect usa de(), o desenho usa mostra() e pronto(). mesa-ladrilhos.js usa frio(). */
(function(){
'use strict';
if(typeof VIEW!='undefined'&&VIEW)return;
const FRACO=matchMedia('(pointer:coarse)').matches,MAX=FRACO?4:16,TETO=FRACO?36e6:130e6,quente=new Map;let az=null,M=null,frK='',FR=null;
/* pedaço nítido? devolve [x,y,l,a]. Se o mestre mover ou mudar o tamanho, vira um mapa comum */
function de(m){if(m.s!==1)return null;const s=scene(S.cur),a=s&&s.az;if(!a||!Array.isArray(a.nit))return null;
  if(a!==az){az=a;M=new Map(a.nit.filter(p=>Array.isArray(p)&&p.length==4&&p.every(Number.isFinite)).map(p=>[p[0]+','+p[1],p]))}return M.get(m.x+','+m.y)||null}
/* solta a memória dos pedaços que ficaram para trás */
function solta(){if(quente.size<=MAX)return;const agora=performance.now();for(const[i,t]of[...quente].sort((a,b)=>a[1]-b[1])){if(quente.size<=MAX||agora-t<1500)break;quente.delete(i);const r=LIB.get(i);if(r&&r._lc){try{MIPC.delete(r._lc)}catch(e){}r._lc.width=r._lc.height=1;r._lc=r._lok=r._lvai=null}else if(r){try{MIPC.delete(r.img)}catch(e){}}}}
/* ---------- imagens de mapa abertas fora da linha principal ---------- */
const BM=new Map,FILA=new Map;let abrindo=0,ultimo=0;/* BM: id -> {L:[imagem por nível: 0 inteira, 1 metade...],t} */
const blobDe=r=>r._b||r.b||null,temBM=typeof createImageBitmap=='function';
function poda(){let n=0;BM.forEach(e=>e.L.forEach(b=>{if(b)n+=b.width*b.height}));if(n<=TETO)return;const agora=performance.now();
  for(const[i,e]of[...BM].sort((a,b)=>a[1].t-b[1].t)){for(let k=0;k<e.L.length&&n>TETO;k++){const b=e.L[k];if(!b||(agora-e.t<900&&k===e.n))continue;n-=b.width*b.height;try{b.close()}catch(x){}e.L[k]=null}if(n<=TETO)return}}
async function abreFila(){if(abrindo>=(FRACO?1:2)||!FILA.size)return;const[k,q]=[...FILA].pop();FILA.delete(k);if(q.t<ultimo-60){const v=BM.get(q.r.id);if(v)v.vai.delete(q.n);return abreFila()}/* já saiu da tela */
  abrindo++;const e=BM.get(q.r.id);try{const s=1<<q.n,b=await createImageBitmap(blobDe(q.r),q.n?{resizeWidth:Math.max(1,q.W/s|0),resizeHeight:Math.max(1,q.H/s|0),resizeQuality:'medium'}:{});if(BM.get(q.r.id)===e){e.L[q.n]=b;poda();draw()}else b.close()}
  catch(x){q.r._bmf=1;draw()}finally{abrindo--;if(e)e.vai.delete(q.n);abreFila()}}
/* devolve o que desenhar agora: imagem, ou null (ainda abrindo) */
function imagem(r,im,w){const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height;
  if(!temBM||r._bmf||!(im instanceof HTMLImageElement)||!blobDe(r)||W*H<15e5)return mip(im,w);
  let e=BM.get(r.id);if(!e||e.im!==im){e={L:[],vai:new Set,t:0,n:0,im};BM.set(r.id,e)}
  let n=0;while(n<4&&(W>>(n+1))>=w*.98)n++;ultimo=e.t=performance.now();e.n=n;if(e.L[n])return e.L[n];
  if(e.vai.has(n)){const q=FILA.get(r.id+n);if(q)q.t=e.t}else{e.vai.add(n);FILA.set(r.id+n,{r,n,W,H,t:e.t});setTimeout(abreFila,0)}
  for(let k=n-1;k>=0;k--)if(e.L[k])return e.L[k];for(let k=n+1;k<5;k++)if(e.L[k])return e.L[k];return null}
/* miniatura da biblioteca sem abrir a imagem inteira na tela */
function mini(r){if(r._mv)return;r._mv=1;const im=r.img,k=Math.min(1,160/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k));
  createImageBitmap(blobDe(r),{resizeWidth:w,resizeHeight:h,resizeQuality:'medium'}).then(b=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(b,0,0);b.close();const u=c.toDataURL('image/webp',.75);if(u.length>30){r.th=u;dockQ()}}).catch(()=>{})}
const NITIDO=window.NITIDO={de,imagem,BM,mini:r=>temBM&&r.k=='map'&&blobDe(r)&&r.img instanceof HTMLImageElement?(mini(r),true):false,
  /* z = pontos da tela por ponto do mapa; o mapa de baixo tem 1 ponto a cada 4 */
  mostra(m,z){if(z<.27)return false;const novo=!quente.has(m.i);quente.set(m.i,performance.now());if(novo){solta();if(!GER&&window.LAD)setTimeout(LAD.puxar,0)}return true},
  /* o jogador só monta o pedaço que já foi pedido pela tela */
  frio(id){const k=S.scenes.length+'|'+WV+'|'+S.cur;if(k!==frK){frK=k;FR=new Set;S.scenes.forEach(s=>s.az&&Array.isArray(s.az.nit)&&s.maps.forEach(m=>m.s===1&&s.az.nit.some(p=>p[0]===m.x&&p[1]===m.y)&&FR.add(m.i)))}return FR.has(id)&&!quente.has(id)},
  AREA:FRACO?1.5e6:4e6,quente};
})();
