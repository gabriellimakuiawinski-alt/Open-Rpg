/* Tokens leves (etapa 44, 22/12/2026). Token pesado (mais de 250 KB, por exemplo os PNGs que entram pelo conector) ganha uma
   cópia de até 768 px em webp no Storage (<mesa>/<arquivo>-leve). O original NÃO é apagado nem trocado.
   Roda só no aparelho do mestre, sozinho, um arquivo por vez, depois que a mesa abriu. Também grava a miniatura que falta
   (é ela que os outros veem na hora em que o token entra). Mapas ficam de fora: continuam em qualidade cheia. */
(function(){
const LADO=768,PESO=256000,ok=r=>r&&['chr','prop','mnt'].includes(r.k)&&r.path&&!r._pend;
const LEVE=window.LEVES={off:false,feitos:0,rodando:false};
const pausa=ms=>new Promise(r=>setTimeout(r,ms));
/* se não compensou, este aparelho lembra e não tenta a cada visita */
let NAO=new Set;try{NAO=new Set(JSON.parse(localStorage.mesa_leve_nao||'[]'))}catch(e){}
const naoVale=r=>{NAO.add(r.id);try{localStorage.mesa_leve_nao=JSON.stringify([...NAO].slice(-500))}catch(e){}};
async function reduz(b,lado,q){const bm=await createImageBitmap(b),k=Math.min(1,lado/Math.max(bm.width,bm.height)),c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(bm.width*k));c.height=Math.max(1,Math.round(bm.height*k));const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();
 return{c,b:await new Promise(r=>c.toBlob(r,'image/webp',q))}}
async function original(r){const g=await leImg(r.path);if(g)return g;const{data,error}=await sb.storage.from(BUCKET).createSignedUrl(r.path,600);if(error||!data)throw error||new Error('sem link');return baixaImg(r.path,data.signedUrl)}
const precisa=r=>r.lv===false&&r.tam>PESO&&!/gif/i.test(r.mime||'')&&!NAO.has(r.id);
async function um(r){const b=await original(r),up={};
 if(!r._mb){if(!r.th){const m=await reduz(b,160,.75);r.th=m.c.toDataURL('image/webp',.75)}if(r.th.length<200000)up.miniatura=r.th}
 if(precisa(r)){const m=await reduz(b,LADO,.9);
  if(m.b&&m.b.type=='image/webp'&&m.b.size<b.size*.7){const u=await sobe(leveP(r),m.b,'image/webp');
   if(u.error&&!/exist|duplicate/i.test(u.error.message||''))throw u.error;up.leve=true;guardaImg(leveP(r),m.b)}else naoVale(r)}
 if(!Object.keys(up).length)return;
 const{error}=await sb.from('arquivos').update(up).eq('id',r.id);if(error)throw error;
 r._mb=true;if(up.leve)r.lv=true;LEVE.feitos++}
LEVE.roda=async function(){if(LEVE.rodando||LEVE.off||!DONO||VIEW||!CLOUD)return;LEVE.rodando=true;
 try{for(const r of[...LIB.values()]){if(!ok(r)||r._lvf||!(precisa(r)||!r._mb))continue;
   while(document.hidden||drag||UPN)await pausa(1500);
   try{await um(r)}catch(e){r._lvf=1;if(/row-level|policy|leve|column|unauthori/i.test((e&&e.message)||'')){LEVE.off=true;console.warn('Tokens leves desligados: rode schema_etapa44_mesa_rapida.sql',e);break}}
   await pausa(250)}}finally{LEVE.rodando=false}};
const comeca=()=>{if(!DONO)return;setTimeout(LEVE.roda,6000);setInterval(LEVE.roda,120000)};
NUCLEO.aoConectar((()=>{let ja=0;return()=>{if(!ja){ja=1;comeca()}}})());
})();
