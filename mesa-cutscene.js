/* mesa-cutscene.js — cutscenes (21/12/2026, etapa 42)
   O mestre envia um MP4 e, quando quiser, exibe para a mesa: 1) "preparar": cada aparelho baixa o vídeo
   inteiro e a pessoa toca em "Estou pronto" (o toque libera o som no navegador); 2) "dar play": a tela de todos
   fica só com o vídeo, começando no mesmo instante do relógio do servidor. Depois cada aparelho confere a
   posição 4 vezes por segundo e corrige (velocidade ±5% ou salto).
   Estado em mesas.cutscene (só o mestre grava). O canal só avisa para reler o banco.
   O vídeo vai em pedaços de 5 MB (bucket mesa-videos): o plano grátis aceita no máximo 50 MB por arquivo.
   Os pedaços descem 4 de cada vez. Vídeos marcados "Baixar antes" (mesas.cutscene_antes, etapa 43) são baixados
   em segundo plano por quem abre a mesa e ficam guardados no aparelho. */
(function(){
'use strict';
if(typeof NUCLEO!='object'||typeof sb=='undefined')return;
const BK='mesa-videos',PEDACO=5*1024*1024,MAX=200*1024*1024;
const uuidOk=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v||'');
const num=(v,a,b,d)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):d};
const uid=()=>crypto.randomUUID();
const mb=b=>Math.max(1,Math.round(b/1048576))+' MB';
const tempo=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const espectador=()=>typeof VIEW!=='undefined'&&!!VIEW;
const el=(t,cls,texto)=>{const e=document.createElement(t);if(cls)e.className=cls;if(texto!=null)e.textContent=texto;return e};
const bt=(texto,fn,cls)=>{const b=el('button',cls,texto);b.type='button';b.onclick=fn;return b};

function limpa(c){
  if(!c||typeof c!='object'||!uuidOk(c.id)||!uuidOk(c.v))return null;
  if(!['preparando','tocando','pausado'].includes(c.estado))return null;
  return{id:c.id,v:c.v,n:String(c.n||'Vídeo').slice(0,80),partes:Math.round(num(c.partes,1,40,1)),tam:num(c.tam,0,MAX,0),
    dur:num(c.dur,0,36000,0),estado:c.estado,inicio:num(c.inicio,0,1e14,0),pos:num(c.pos,0,36000,0),seq:num(c.seq,0,1e14,0)}}

/* ---------- relógio do servidor ---------- */
let desvio=0,melhorIda=1e9,sincronizando=null;
const agora=()=>Date.now()+desvio;
function acertaRelogio(){
  return sincronizando||(sincronizando=(async()=>{melhorIda=1e9;
    for(let i=0;i<6;i++){const a=Date.now(),r=await sb.rpc('agora_ms'),b=Date.now(),s=+(r&&r.data);
      if(s>0&&b-a<melhorIda){melhorIda=b-a;desvio=s-(a+b)/2}}
  })().finally(()=>{sincronizando=null}))}

/* ---------- baixar (memória > cache do aparelho > servidor) ---------- */
const BLOBS=new Map; // id do vídeo -> object URL do que está aberto
const MEM=new Map,VOANDO=new Map; // pedaços quando o navegador não deixa usar o cache; downloads em andamento
const chaveCache=p=>'https://cutscene.local/'+p;
const abreCache=async()=>{try{return await caches.open('orpg-videos')}catch(e){return null}};
async function busca(path){
  if(MEM.has(path))return MEM.get(path);
  const cache=await abreCache();
  if(cache){try{const r=await cache.match(chaveCache(path));if(r)return await r.blob()}catch(e){}}
  let erro;
  for(let t=0;t<4;t++){
    const r=await sb.storage.from(BK).download(path);
    if(r.data){try{if(!cache)throw 0;await cache.put(chaveCache(path),new Response(r.data))}catch(e){MEM.set(path,r.data)}return r.data}
    erro=r.error;await new Promise(ok=>setTimeout(ok,700*(t+1)))}
  throw erro||new Error('falha ao baixar')}
function pedaco(path){ // quem pedir o mesmo pedaço ao mesmo tempo espera o mesmo download
  let p=VOANDO.get(path);if(!p){p=busca(path).finally(()=>VOANDO.delete(path));VOANDO.set(path,p)}return p}
async function pedacos(c,progresso,juntos,esperar){
  const L=new Array(c.partes);let prox=0,feitos=0,parou=false;progresso(0);
  await Promise.all(Array.from({length:Math.min(juntos,c.partes)},async()=>{
    while(!parou&&prox<c.partes){while(esperar&&esperar())await new Promise(ok=>setTimeout(ok,500));const i=prox++;if(i>=c.partes)break;try{L[i]=await pedaco(MESA.id+'/'+c.v+'/'+i)}catch(e){parou=true;throw e}progresso(++feitos/c.partes)}}));
  return L}
async function baixa(c,progresso){
  if(BLOBS.has(c.v))return BLOBS.get(c.v);
  const L=await pedacos(c,progresso,4);
  const url=URL.createObjectURL(new Blob(L,{type:'video/mp4'}));
  for(const [k,u] of BLOBS){URL.revokeObjectURL(u);BLOBS.delete(k)} // um vídeo por vez na memória
  BLOBS.set(c.v,url);return url}

/* ---------- baixar antes (vídeos marcados pelo mestre) ---------- */
let ANTES=[],faxinado=false,baixandoAntes=false,pctAntes=0,pilula=null;
const TENHO=new Set; // vídeos marcados que este aparelho já tem
const BAIXARAM=new Map; // mestre: conta -> {n,ids,pct}
const limpaAntes=L=>(Array.isArray(L)?L:[]).filter(a=>a&&uuidOk(a.v)).slice(0,5).map(a=>({v:a.v,partes:Math.round(num(a.partes,1,40,1)),tam:num(a.tam,0,MAX,0)}));
async function faxina(){ // apaga do aparelho o que não está mais marcado nem sendo exibido
  const fica=new Set(ANTES.map(a=>a.v));if(C)fica.add(C.v);
  const de=p=>p.split('/').slice(-2)[0];
  for(const k of [...MEM.keys()])if(k.startsWith(MESA.id+'/')&&!fica.has(de(k)))MEM.delete(k);
  const cache=await abreCache();if(!cache)return;
  try{for(const r of await cache.keys())if(r.url.includes('/'+MESA.id+'/')&&!fica.has(de(r.url)))await cache.delete(r)}catch(e){}}
function mostraPilula(t){
  if(!pilula){pilula=el('div','hid');pilula.id='mx-cutb';pilula.setAttribute('role','status');document.body.append(pilula)}
  pilula.textContent=t||'';pilula.classList.toggle('hid',!t)}
async function baixaAntes(){
  if(baixandoAntes||espectador())return;baixandoAntes=true;let falhou=false;
  try{
    for(let k=0;k<ANTES.length;k++){const a=ANTES[k];if(TENHO.has(a.v))continue;
      try{await pedacos(a,p=>{pctAntes=p;mostraPilula('Baixando vídeos da sessão: '+Math.round((k+p)/ANTES.length*100)+'%')},3,()=>C&&C.v!==a.v); // espera a cutscene de outro vídeo acabar
        if(ANTES.some(x=>x.v===a.v)){TENHO.add(a.v);conta()}else faxina()}
      catch(e){if(ANTES.some(x=>x.v===a.v)){falhou=true;console.warn('cutscene: baixar antes',e)}else k--}}}
  finally{baixandoAntes=false;pctAntes=0;mostraPilula('')}
  if(!falhou&&ANTES.some(a=>!TENHO.has(a.v)))baixaAntes()} // marcou outro enquanto baixava
function antes(lista){
  const L=limpaAntes(lista),igual=JSON.stringify(L)===JSON.stringify(ANTES);ANTES=L;
  for(const v of [...TENHO])if(!L.some(a=>a.v===v))TENHO.delete(v);
  if(!igual||!faxinado){faxinado=true;faxina()}
  baixaAntes()}
let meuNome='';
async function nome(){if(meuNome)return meuNome;try{const r=await sb.from('profiles').select('nome').eq('id',ME.id).maybeSingle();meuNome=r&&r.data&&r.data.nome||''}catch(e){}return meuNome||'Jogador'}
async function conta(){if(DONO||espectador())return;NUCLEO.envia('cuttem',{u:ME.id,n:await nome(),ids:[...TENHO],pct:pctAntes})}

/* ---------- tela ---------- */
let C=null,palco=null,video=null,cartao=null,carregado=false,pct=0,falha='',pronto=false,preparandoSom=false,fim=null,relogio=0,giro=0,some=0,trava=null,cheia=false,ultimoSeq=0;
const PRONTOS=new Map; // conta -> {n,pct,pronto}
function monta(){
  if(palco)return;
  palco=el('div','hid');palco.id='mx-cut';
  video=el('video');video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.preload='auto';video.controls=false;video.disablePictureInPicture=true;
  const aviso=el('div','ct-aviso'),som=bt('Toque para ligar o som',()=>{video.muted=false;som.classList.add('hid');video.play().catch(()=>{})},'ct-som hid'),ctl=el('div','ct-ctl hid');
  palco.append(video,aviso,som,ctl);
  cartao=el('div','hid');cartao.id='mx-cutc';cartao.setAttribute('role','dialog');cartao.setAttribute('aria-label','Cutscene');
  document.body.append(palco,cartao);
  video.addEventListener('ended',()=>acabou());
  const mostra=()=>{if(!DONO||!C)return;ctl.classList.remove('hid');clearTimeout(some);if(C.estado=='tocando')some=setTimeout(()=>ctl.classList.add('hid'),3000)};
  palco.addEventListener('pointerdown',mostra);palco.addEventListener('pointermove',mostra)}
/* nada do tabletop recebe teclas enquanto o vídeo está na tela */
addEventListener('keydown',e=>{if(palco&&!palco.classList.contains('hid')){e.stopImmediatePropagation();if(!e.target.closest||!e.target.closest('#mx-cut'))e.preventDefault()}},true);

function silencia(s){try{if(typeof AU!=='undefined')AU.muted=s}catch(e){}try{window.MusicaSync&&MusicaSync.silencia&&MusicaSync.silencia(s)}catch(e){}try{window.AMBIENTE&&AMBIENTE.silencia&&AMBIENTE.silencia(s)}catch(e){}try{window.YOUTUBE&&YOUTUBE.silencia(s)}catch(e){}}
function telaCheia(s){
  try{window.parent!==window&&window.parent.postMessage({tipo:'openrpg-cutscene',on:s},location.origin)}catch(e){}
  try{if(!s&&cheia&&document.fullscreenElement){cheia=false;document.exitFullscreen().catch(()=>{})}}catch(e){}}
function pedeCheia(){try{const d=document.documentElement;if(!document.fullscreenElement&&d.requestFullscreen){cheia=true;d.requestFullscreen().catch(()=>{cheia=false})}}catch(e){}}
let noPalco=false;
function mostraPalco(s){
  if(s===noPalco)return;noPalco=s;
  palco.classList.toggle('hid',!s);document.documentElement.classList.toggle('mx-cutando',s);
  silencia(s);telaCheia(s);
  if(s){try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>{if(noPalco)trava=w;else w.release()}).catch(()=>{})}catch(e){}}
  else{try{trava&&trava.release()}catch(e){}trava=null}}

/* toque de "Estou pronto" / "Dar play": libera tocar com som depois, sem toque. O vídeo toca de verdade por um
   instante (é quando o celular abre o arquivo), volta ao ponto e só então conta como pronto. */
function libera(){
  if(!carregado||C&&C.estado=='tocando')return Promise.resolve(false);
  const id=C&&C.id,mesmo=()=>C&&C.id===id&&C.estado!='tocando';
  video.muted=false;pedeCheia();
  let p;try{p=video.play()}catch(e){return Promise.resolve(false)}
  return Promise.resolve(p).then(async()=>{
    if(!mesmo())return true;
    await evento('timeupdate',1500);if(!mesmo())return true;
    video.pause();video.currentTime=C.pos;await evento('seeked',3000);return true}).catch(()=>false)}
const evento=(nome,limite)=>new Promise(ok=>{const fim=()=>{clearTimeout(t);video.removeEventListener(nome,fim);ok()},t=setTimeout(fim,limite);video.addEventListener(nome,fim)});
async function estouPronto(){
  if(preparandoSom||pronto)return;preparandoSom=true;const id=C&&C.id,p=libera();desenhaCartao();
  const deu=await p;preparandoSom=false;if(!C||C.id!==id)return;
  pronto=deu;avisa();desenhaCartao()}

function desenhaCartao(){
  if(!C||C.estado!='preparando'){cartao.classList.add('hid');return}
  cartao.classList.remove('hid');cartao.textContent='';
  cartao.append(el('b',null,DONO?'Cutscene: '+C.n:'O mestre vai mostrar um vídeo'));
  cartao.append(el('p',null,falha||(carregado?(pronto?'Pronto. Aguardando o play.':preparandoSom?'Abrindo o vídeo…':DONO?'Vídeo carregado neste aparelho.':'Vídeo carregado. Toque no botão para liberar o som.'):pct<1?'Baixando o vídeo: '+Math.round(pct*100)+'%':'Abrindo o vídeo…')));
  if(falha)cartao.append(bt('Tentar de novo',()=>carrega()));
  if(!DONO){const b=bt('Estou pronto',()=>estouPronto(),'on');b.disabled=!carregado||pronto||preparandoSom;cartao.append(b);return}
  const ul=el('ul');
  for(const [,p] of PRONTOS)ul.append(el('li',null,p.n+': '+(p.pronto?'pronto':p.aberto?'falta tocar em "Estou pronto"':p.pct>=1?'abrindo o vídeo':'baixando '+Math.round(p.pct*100)+'%')));
  if(!PRONTOS.size)ul.append(el('li',null,'Esperando os jogadores abrirem a mesa.'));
  cartao.append(ul);
  const linha=el('div','ct-linha'),play=bt('Dar play',()=>playInicial(),'on');play.disabled=!carregado;
  linha.append(play,bt('Cancelar',()=>encerra()));cartao.append(linha)}
async function playInicial(){
  libera();const id=C&&C.id,faltam=[...PRONTOS.values()].filter(p=>!p.pronto).map(p=>p.n);
  if(faltam.length&&!await pergunta({titulo:'Cutscene',texto:'Ainda não estão prontos: '+faltam.join(', ')+'. Dar play mesmo assim?',sim:'Dar play'}))return;
  if(C&&C.id===id)darPlay(0,3000)}
function desenhaControles(){
  const c=palco.querySelector('.ct-ctl');c.textContent='';
  if(!DONO||!C||C.estado=='preparando'){c.classList.add('hid');return}
  if(C.estado=='tocando')c.append(bt('Pausar',()=>pausa()));
  else c.append(bt('Continuar',()=>{darPlay(C.pos,1500)}));
  c.append(bt('Do começo',()=>darPlay(0,2000)),bt('Encerrar',()=>encerra()));
  if(C.estado=='pausado')c.classList.remove('hid')}

async function avisa(){
  if(DONO||!C||espectador())return;
  const n=await nome();
  if(C)NUCLEO.envia('cutpronto',{s:C.id,u:ME.id,n,pct,pronto,aberto:carregado})}

async function carrega(){
  const c=C;if(!c)return;falha='';carregado=false;pct=0;desenhaCartao();
  try{const url=await baixa(c,p=>{if(C&&C.id===c.id){pct=p;desenhaCartao();texto()}});
    if(!C||C.id!==c.id)return;
    await new Promise((ok,no)=>{video.onloadeddata=()=>ok();video.onerror=()=>no(new Error('este aparelho não conseguiu abrir o vídeo'));video.src=url;video.load()});
    if(!C||C.id!==c.id)return;
    if(c.pos>0){video.currentTime=c.pos;await evento('seeked',3000)}
    if(!C||C.id!==c.id)return;
    carregado=true;desenhaCartao();avisa();ajusta()}
  catch(e){if(!C||C.id!==c.id)return;falha='Não consegui carregar o vídeo. '+(e&&e.message||'');console.warn('cutscene',e);desenhaCartao();texto()}}

function texto(){
  const a=palco.querySelector('.ct-aviso');
  a.textContent=C&&C.estado!='preparando'&&!carregado?(falha||'Carregando o vídeo: '+Math.round(pct*100)+'%'):''}

/* posição em que o vídeo deveria estar agora (negativa = ainda não começou) */
const alvo=()=>C.estado=='tocando'?C.pos+(agora()-C.inicio)/1000:C.pos;
function ajusta(){
  clearTimeout(giro);if(!C||C.estado=='preparando')return;
  texto();if(!carregado)return;
  const t=alvo(),dur=video.duration||C.dur||0;
  if(C.estado=='pausado'){if(!video.paused)video.pause();video.playbackRate=1;if(Math.abs(video.currentTime-C.pos)>0.05)video.currentTime=C.pos;return}
  const espera=(C.inicio-agora())/1000;
  if(espera>0){if(!video.paused)video.pause();if(Math.abs(video.currentTime-C.pos)>0.05)video.currentTime=C.pos;giro=setTimeout(ajusta,Math.max(0,espera*1000));return}
  if(dur&&t>=dur){acabou();return}
  if(video.paused){video.currentTime=t;toca();return}
  if(video.seeking||Date.now()<descansa)return;
  const d=video.currentTime-t;
  if(Math.abs(d)>0.3)salta(t)
  else if(Math.abs(d)>0.04)video.playbackRate=1-Math.max(-0.05,Math.min(0.05,d*0.5));
  else video.playbackRate=1}
/* aparelho lento demora para saltar: mira adiante esse tempo e espera antes de conferir de novo */
let atrasoSalto=0.05,descansa=0;
function salta(t){
  const t0=Date.now();descansa=t0+4000;video.playbackRate=1;
  video.addEventListener('seeked',()=>{atrasoSalto=Math.max(0.05,Math.min(2,(Date.now()-t0)/1000));descansa=Date.now()+600},{once:true});
  video.currentTime=t+atrasoSalto}
function toca(){
  const p=video.play();
  if(p&&p.catch)p.catch(e=>{if(!e||e.name!='NotAllowedError')return;video.muted=true;palco.querySelector('.ct-som').classList.remove('hid');video.play().catch(()=>{})})}

function fecha(){
  C=null;clearTimeout(giro);clearInterval(relogio);relogio=0;PRONTOS.clear();pronto=false;preparandoSom=false;carregado=false;falha='';descansa=0;
  if(!palco)return;
  try{video.pause();video.removeAttribute('src');video.load()}catch(e){}
  video.muted=false;video.playbackRate=1;palco.querySelector('.ct-som').classList.add('hid');palco.querySelector('.ct-aviso').textContent='';
  cartao.classList.add('hid');mostraPalco(false);telaCheia(false);desenhaControles()}
function acabou(){
  if(!C||C.estado!='tocando'||alvo()<1)return;
  fim=C.id+':'+C.inicio;
  if(DONO)encerra();else fecha()}

/* aplica o que veio do banco */
function aplica(bruto){
  const c=limpa(bruto);
  if(!c){const s=+(bruto&&bruto.seq)||0;if(s&&s<ultimoSeq)return;ultimoSeq=Math.max(ultimoSeq,s);if(C)fecha();return}
  if(c.seq<ultimoSeq)return;ultimoSeq=c.seq;
  if(c.estado=='tocando'&&fim===c.id+':'+c.inicio)return;
  monta();
  const nova=!C||C.id!==c.id,mudou=nova||C.seq!==c.seq;
  if(nova){if(C)fecha();monta()}
  C=c;
  if(nova){acertaRelogio().then(ajusta);carrega();let n=0;
    relogio=setInterval(()=>{n++;ajusta();if(n%8==0){if(C&&C.estado=='preparando')avisa()}if(n%16==0)rele()},250)}
  if(mudou){mostraPalco(c.estado!='preparando');desenhaCartao();desenhaControles();if(!nova&&c.estado=='tocando')acertaRelogio().then(ajusta);ajusta()}}
async function rele(){
  if(!MESA)return;const r=await sb.from('mesas').select('cutscene').eq('id',MESA.id).maybeSingle();
  if(r&&r.data){MESA.cutscene=r.data.cutscene;aplica(r.data.cutscene)}}
async function releAntes(){
  if(!MESA)return;const r=await sb.from('mesas').select('cutscene_antes').eq('id',MESA.id).maybeSingle();
  if(r&&r.data){MESA.cutscene_antes=r.data.cutscene_antes;antes(r.data.cutscene_antes)}}

/* ---------- mestre ---------- */
async function grava(obj){
  obj.seq=Math.max(Math.round(agora()),ultimoSeq+1);
  const{error}=await sb.from('mesas').update({cutscene:obj}).eq('id',MESA.id).select('id');
  if(error){toast(/cutscene/.test(error.message||'')?'As cutscenes precisam do SQL da etapa 42.':'Não consegui: '+String(error.message).slice(0,120));return false}
  MESA.cutscene=obj;aplica(obj);NUCLEO.envia('cutscene',{});return true}
const base=()=>({id:C.id,v:C.v,n:C.n,partes:C.partes,tam:C.tam,dur:C.dur});
async function preparar(v){
  if(!DONO)return;await acertaRelogio();fim=null;
  return grava({id:uid(),v:v.id,n:String(v.nome).slice(0,80),partes:v.partes,tam:v.tamanho,dur:v.duracao,estado:'preparando',pos:0,inicio:0})}
async function darPlay(pos,folga){if(!DONO||!C)return;await acertaRelogio();fim=null;if(C)await grava({...base(),estado:'tocando',pos,inicio:Math.round(agora()+folga)})}
async function pausa(){if(!DONO||!C)return;await grava({...base(),estado:'pausado',pos:Math.max(0,Math.min(C.dur||36000,alvo())),inicio:0})}
async function encerra(){if(!DONO)return;fecha();await grava({})}

/* ---------- lista e envio (mestre) ---------- */
let painel=null,enviando=false,aviso='';
/* MP4 gravado em H.265/AV1 não abre em todo aparelho: confere a marca do codec no começo e no fim do arquivo */
async function codecRuim(f){
  const t=4*1024*1024,partes=[f.slice(0,t),f.slice(Math.max(0,f.size-t))];
  for(const p of partes){const s=new TextDecoder('latin1').decode(await p.arrayBuffer());if(/stsd[\s\S]{8,16}(hvc1|hev1|av01)/.test(s))return true}
  return false}
function mede(f){return new Promise(ok=>{const v=document.createElement('video'),u=URL.createObjectURL(f),sai=r=>{clearTimeout(t);v.removeAttribute('src');URL.revokeObjectURL(u);ok(r)},t=setTimeout(()=>sai(null),15000);
  v.preload='metadata';v.onloadedmetadata=()=>sai(v.videoWidth&&isFinite(v.duration)?v.duration:null);v.onerror=()=>sai(null);v.src=u})}
async function envia(f){
  if(enviando||!f)return;
  const diz=t=>{aviso=t;const a=painel&&painel.querySelector('.ct-st');if(a)a.textContent=t};
  if(f.type!='video/mp4'&&!/\.mp4$/i.test(f.name))return diz('Use um vídeo MP4.');
  if(f.size>MAX)return diz('O vídeo tem '+mb(f.size)+'. O limite é '+mb(MAX)+': exporte em 1080p ou 720p com menos qualidade.');
  if(await codecRuim(f))return diz('Este MP4 está em H.265 ou AV1 e pode não abrir para todos. Exporte em H.264.');
  const dur=await mede(f);if(dur==null)return diz('Não consegui abrir este vídeo. Exporte em MP4 (H.264 com áudio AAC).');
  enviando=true;diz('Enviando: 0%');
  const partes=Math.ceil(f.size/PEDACO);let linha=null;const feitos=[];
  try{
    const r=await sb.from('mesa_videos').insert({mesa_id:MESA.id,nome:f.name.replace(/\.mp4$/i,'').slice(0,80)||'Vídeo',partes,tamanho:f.size,duracao:dur}).select('*');
    if(r.error)throw r.error;linha=r.data[0];
    for(let i=0;i<partes;i++){const path=MESA.id+'/'+linha.id+'/'+i;let erro=null;
      for(let t=0;t<3;t++){const u=await sb.storage.from(BK).upload(path,f.slice(i*PEDACO,(i+1)*PEDACO,'video/mp4'),{contentType:'video/mp4',upsert:false});
        erro=u.error;if(!erro||/exists|duplicate/i.test(erro.message||'')){erro=null;break}await new Promise(ok=>setTimeout(ok,1000*(t+1)))}
      if(erro)throw erro;feitos.push(path);diz('Enviando: '+Math.round((i+1)/partes*100)+'%')}
    const u=await sb.from('mesa_videos').update({pronto:true}).eq('id',linha.id).select('id');if(u.error)throw u.error;
    diz('Vídeo enviado.')}
  catch(e){diz(/mesa_videos|bucket/i.test(e.message||'')?'As cutscenes precisam do SQL da etapa 42.':'Não consegui enviar: '+String(e.message||e).slice(0,120));
    if(linha){if(feitos.length)await sb.storage.from(BK).remove(feitos);await sb.from('mesa_videos').delete().eq('id',linha.id)}}
  enviando=false;lista()}
async function apaga(v){
  if(!await pergunta({titulo:'Cutscenes',texto:'Apagar o vídeo "'+v.nome+'"?',sim:'Apagar'}))return;
  if(C&&C.v===v.id)await encerra();
  if(ANTES.some(a=>a.v===v.id)&&!await marca(v,false))return;
  const r=await sb.storage.from(BK).remove(Array.from({length:v.partes},(_,i)=>MESA.id+'/'+v.id+'/'+i));
  if(r.error)return toast('Não consegui apagar o vídeo.');
  await sb.from('mesa_videos').delete().eq('id',v.id);lista()}
async function marca(v,sim){
  const L=ANTES.filter(a=>a.v!==v.id);if(sim)L.push({v:v.id,partes:v.partes,tam:v.tamanho});
  if(L.length>5){toast('No máximo 5 vídeos para baixar antes.');return false}
  const{error}=await sb.from('mesas').update({cutscene_antes:L}).eq('id',MESA.id).select('id');
  if(error){toast(/cutscene_antes/.test(error.message||'')?'Baixar antes precisa do SQL da etapa 43.':'Não consegui: '+String(error.message).slice(0,120));return false}
  MESA.cutscene_antes=L;antes(L);NUCLEO.envia('cutantes',{});return true}
const quemTem=v=>[...BAIXARAM.values()].filter(j=>j.ids.includes(v)).map(j=>j.n);
function desenhaQuem(){if(painel)for(const s of painel.querySelectorAll('[data-quem]')){const q=quemTem(s.dataset.quem);s.textContent=q.length?'Já baixaram: '+q.join(', '):'Nenhum jogador com a mesa aberta baixou ainda.'}}
async function lista(){
  if(!painel||!painel.isConnected)return;
  const r=await sb.from('mesa_videos').select('*').eq('mesa_id',MESA.id).order('criado_em');
  const caixa=el('div','ct-box'),topo=el('div','ct-linha');
  topo.append(el('b',null,'Cutscenes'),el('span','sp'),bt('Fechar',()=>painel.remove()));caixa.append(topo);
  if(r.error)caixa.append(el('p',null,'Falta rodar o SQL da etapa 42 no Supabase.'));
  for(const v of r.data||[]){const li=el('div','ct-item'),i=el('div');
    i.append(el('b',null,v.nome),el('small',null,tempo(v.duracao)+' · '+mb(v.tamanho)+(v.pronto?'':' · envio incompleto')));
    const ex=bt('Exibir',async()=>{painel.remove();await preparar(v)},'on');ex.disabled=!v.pronto;
    const marcado=ANTES.some(a=>a.v===v.id),an=bt(marcado?'Não baixar antes':'Baixar antes',async()=>{an.disabled=true;await marca(v,!marcado);lista()});an.disabled=!v.pronto;
    if(marcado){const q=el('small');q.dataset.quem=v.id;i.append(q)}
    li.append(i,el('span','sp'),ex,an,bt('Apagar',()=>apaga(v)));caixa.append(li)}
  const lab=el('label',null,'Enviar vídeo (MP4, até '+mb(MAX)+')'),inp=el('input');inp.type='file';inp.accept='video/mp4';inp.disabled=enviando;inp.onchange=()=>envia(inp.files[0]);lab.append(inp);
  caixa.append(lab,el('p','ct-st',aviso),el('p','m','O plano grátis do Supabase dá 1 GB de espaço e cerca de 5 GB de downloads por mês. Cada aparelho baixa o vídeo uma vez. "Baixar antes" faz o download assim que o jogador abre a mesa (o arquivo fica no aparelho dele antes da exibição).'));
  painel.textContent='';painel.append(caixa);desenhaQuem()}
function abre(){if(!painel){painel=el('div');painel.id='mx-cutp'}document.body.append(painel);aviso=enviando?aviso:'';NUCLEO.envia('cutpede',{});lista()}

/* ---------- ligações ---------- */
NUCLEO.aoMudarMesa(m=>{if(!m||espectador())return;if('cutscene' in m)aplica(m.cutscene);if('cutscene_antes' in m)antes(m.cutscene_antes)});
NUCLEO.recebe('cutscene',()=>{if(!espectador())rele()});
NUCLEO.recebe('cutantes',()=>{if(!espectador())releAntes()});
NUCLEO.recebe('cutpede',()=>{if(!DONO&&ANTES.length)conta()});
NUCLEO.recebe('cuttem',d=>{if(!DONO||!d||!uuidOk(d.u)||!Array.isArray(d.ids))return;if(BAIXARAM.size>20)BAIXARAM.clear();BAIXARAM.set(d.u,{n:String(d.n||'Jogador').slice(0,40),ids:d.ids.filter(uuidOk).slice(0,5)});desenhaQuem()});
NUCLEO.recebe('cutpronto',d=>{if(!DONO||!C||!d||d.s!==C.id||!uuidOk(d.u))return;PRONTOS.set(d.u,{n:String(d.n||'Jogador').slice(0,40),pct:num(d.pct,0,1,0),pronto:d.pronto===true,aberto:d.aberto===true});if(PRONTOS.size>20)PRONTOS.clear();if(C.estado=='preparando')desenhaCartao()});
NUCLEO.aoConectar(()=>{if(!espectador()){rele();releAntes()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&C){rele();acertaRelogio().then(ajusta)}});
const t0=setInterval(()=>{
  if(typeof MESA==='undefined'||!MESA||typeof DONO==='undefined')return;
  clearInterval(t0);if(!DONO||espectador())return;
  const mm=document.getElementById('mm');if(!mm||mm.querySelector('[data-mx-cut]'))return;
  const b=el('button',null,'Cutscenes');b.setAttribute('data-mx-cut','1');b.onclick=()=>{mm.classList.add('hid');abre()};
  const ref=mm.querySelector('[data-mx-cine]')||mm.querySelector('[data-a=m_vw]');ref?ref.before(b):mm.append(b)},350);
const st=document.createElement('style');st.textContent=`
#mx-cutb{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom));z-index:55;background:#000c;color:#fff;border-radius:12px;padding:5px 12px;font-size:12px;pointer-events:none;white-space:nowrap}#mx-cutb.hid{display:none}
#mx-cut{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;touch-action:none}#mx-cut.hid,#mx-cut .hid,#mx-cutc.hid{display:none!important}
#mx-cut video{width:100%;height:100%;object-fit:contain;background:#000;pointer-events:none}
html.mx-cutando,html.mx-cutando body{overflow:hidden}html.mx-cutando body>*:not(#mx-cut){visibility:hidden!important}
#mx-cut .ct-aviso{position:absolute;left:0;right:0;top:50%;text-align:center;font:400 16px var(--corpo,sans-serif)}
#mx-cut .ct-som{position:absolute;left:50%;bottom:12%;transform:translateX(-50%);padding:14px 20px;border-radius:24px;border:1px solid #fff8;background:#000c;color:#fff}
#mx-cut .ct-ctl{position:absolute;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center}
#mx-cut .ct-ctl button{background:#000c;color:#fff;border:1px solid #fff6;border-radius:18px;padding:11px 18px}
#mx-cutc{position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top));z-index:95;width:min(340px,92vw);max-height:70vh;overflow:auto;background:#2a2e44;color:#fff;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px;box-shadow:0 14px 34px #000a}
#mx-cutc p{margin:0;font-size:14px}#mx-cutc ul{margin:0;padding-left:18px;font-size:13px}#mx-cutc .ct-linha{display:flex;gap:8px}
#mx-cutp{position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center;padding:12px}
#mx-cutp .ct-box{background:#2a2e44;color:#fff;border-radius:18px;padding:16px;width:min(520px,100%);max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:10px}
#mx-cutp .ct-linha,#mx-cutp .ct-item{display:flex;gap:8px;align-items:center}#mx-cutp .sp{flex:1}
#mx-cutp .ct-item{flex-wrap:wrap;background:#343954;border-radius:12px;padding:10px}#mx-cutp .ct-item div{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere}
#mx-cutp label{display:flex;flex-direction:column;gap:6px;font-size:13px}#mx-cutp p{margin:0;font-size:13px}#mx-cutp .m{color:#9aa0bd}
#mx-cutc button.on,#mx-cutp button.on{background:#ffd23f;color:#23263a}#mx-cutc button:disabled,#mx-cutp button:disabled{opacity:.45}`;
document.head.append(st);
window.CUTSCENE={tenho:()=>[...TENHO],abre,preparar,darPlay,pausa,encerra,envia,limpa,estado:()=>C&&{...C},video:()=>video,alvo:()=>C?alvo():null,carregado:()=>carregado,desvio:()=>desvio};
})();
