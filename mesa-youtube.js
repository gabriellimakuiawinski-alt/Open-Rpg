/* mesa-youtube.js — música do YouTube na mesa (27/12/2026, sem SQL)
   O mestre cola um link no painel de música e toca para todos; cada aparelho abre o player oficial do YouTube numa
   janelinha e acompanha o mesmo ponto pelo relógio do servidor (agora_ms, etapa 42).
   O que vale fica em mesas.ambiente.yt (só o mestre grava, pelo AMBIENTE.poeYt); o canal só avisa para reler o banco.
     {v: id do vídeo, n: título, estado: 'tocando'|'pausado', inicio: ms do servidor em que o vídeo estaria no zero,
      pos: segundos (quando pausado), loop, dur}
   Nenhum script de fora: a conversa com o player é por postMessage (enablejsapi=1), o mesmo canal que o script
   oficial usa. A CSP libera só frame-src https://www.youtube-nocookie.com. O player precisa ficar visível e com
   200x200 no mínimo (regra do YouTube): por isso a janela não minimiza. */
(function(){
'use strict';
if(typeof NUCLEO!='object'||typeof sb=='undefined')return;
const HOST='https://www.youtube-nocookie.com';
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const el=(t,cls,texto)=>{const e=document.createElement(t);if(cls)e.className=cls;if(texto!=null)e.textContent=texto;return e};
const bt=(texto,fn,cls)=>{const b=el('button',cls,texto);b.type='button';b.onclick=fn;return b};
const tempo=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
const espectador=()=>typeof VIEW!=='undefined'&&!!VIEW;
const ehN=v=>typeof v=='number'&&isFinite(v);

/* ---------- link -> {v, t} ---------- */
function seg(t){t=String(t||'');if(/^\d+s?$/.test(t))return parseInt(t,10);const m=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);return m?(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0):0}
function leLink(s){
  s=String(s||'').trim();const ok=v=>/^[\w-]{11}$/.test(v||'');
  if(ok(s))return{v:s,t:0};
  let u;try{u=new URL(/^https?:\/\//i.test(s)?s:'https://'+s)}catch(e){return null}
  const h=u.hostname.toLowerCase().replace(/^(www|m|music)\./,'');let v='';
  if(h=='youtu.be')v=u.pathname.split('/')[1];
  else if(h=='youtube.com'||h=='youtube-nocookie.com'){const p=u.pathname.split('/');v=p[1]=='watch'?u.searchParams.get('v'):['embed','shorts','live','v'].includes(p[1])?p[2]:''}
  return ok(v)?{v,t:Math.min(86400,seg(u.searchParams.get('t')||u.searchParams.get('start')))}:null}

function limpa(y){
  if(!y||typeof y!='object'||!/^[\w-]{11}$/.test(y.v||'')||!['tocando','pausado'].includes(y.estado))return null;
  const n=(v,b)=>ehN(v)?Math.max(0,Math.min(b,v)):0;
  return{v:y.v,n:String(y.n||'').slice(0,120),estado:y.estado,inicio:n(y.inicio,1e14),pos:n(y.pos,86400),loop:y.loop===true,dur:n(y.dur,86400)}}

/* ---------- relógio do servidor ---------- */
let desvio=0,certo=false,acertando=null;
const agora=()=>Date.now()+desvio;
function acerta(){return acertando||(acertando=(async()=>{let melhor=1e9;
  for(let i=0;i<5;i++){try{const a=Date.now(),r=await sb.rpc('agora_ms'),b=Date.now(),s=+(r&&r.data);if(s>0&&b-a<melhor){melhor=b-a;desvio=s-(a+b)/2;certo=true}}catch(e){}}
})().finally(()=>{acertando=null}))}

/* ---------- player (iframe oficial, conversa por postMessage) ---------- */
let Y=null,cx=null,fr=null,pronto=false,st=-1,cur=null,curEm=0,dur=0,noPlayer='',tit='',erro=0,ouve=0;
let vol=+(ls.get('mesa_vol_yt')??.6);if(!(vol>=0&&vol<=1))vol=.6;
let mudo=ls.get('mesa_mudo_yt')==='1',calado=false;
const fala=o=>{try{fr&&fr.contentWindow&&fr.contentWindow.postMessage(JSON.stringify(Object.assign({id:'mx-ytf',channel:'widget'},o)),HOST)}catch(e){}};
const cmd=(func,...args)=>fala({event:'command',func,args});
function som(){if(!pronto)return;if(mudo||calado||vol==0)cmd('mute');else{cmd('unMute');cmd('setVolume',Math.round(vol*100))}}
function zera(){st=-1;cur=null;dur=0;tit='';erro=0;tent=0;bloq=false;estavel=0;ultSeek=-1e9;espera=4000}
function abre(v,t){
  if(fr&&pronto){ // reaproveita o mesmo player: no celular, o toque que liberou o som continua valendo
    zera();noPlayer='';pedido=v;trocou=performance.now();Y.estado=='tocando'?cmd('loadVideoById',v,Math.floor(t)):cmd('cueVideoById',v,Math.floor(t));return}
  zera();pedido=v;pronto=false;noPlayer='';if(fr)fr.remove();
  fr=document.createElement('iframe');fr.id='mx-ytf';fr.title='Player do YouTube';fr.allow='autoplay; encrypted-media';fr.referrerPolicy='strict-origin-when-cross-origin';
  const p=new URLSearchParams({enablejsapi:1,controls:0,disablekb:1,fs:0,rel:0,playsinline:1,iv_load_policy:3,hl:'pt-BR',start:Math.floor(t),autoplay:Y.estado=='tocando'?1:0});
  if(/^https?:/.test(location.origin))p.set('origin',location.origin);
  fr.src=HOST+'/embed/'+v+'?'+p;
  cx.querySelector('.yt-tela').append(fr);
  clearInterval(ouve);let n=0;ouve=setInterval(()=>{if(pronto||++n>80){clearInterval(ouve);if(!pronto){erro=-1;desenha()}return}fala({event:'listening'})},400)}
let pedido='',trocou=-1e9;
addEventListener('message',e=>{
  if(!fr||e.source!==fr.contentWindow||e.origin!==HOST)return;
  let m;try{m=typeof e.data=='string'?JSON.parse(e.data):e.data}catch(_){return}
  if(!m||typeof m!='object')return;
  if(!pronto&&(m.event=='onReady'||m.event=='initialDelivery'||m.event=='infoDelivery')){pronto=true;if(erro<0)erro=0;
    cmd('addEventListener','onError');som();if(Y&&Y.v!==pedido)abre(Y.v,alvo())}
  if(m.event=='onError'){erro=+m.info||1;desenha();return}
  if(m.event=='onStateChange')return; // o estado também vem no infoDelivery, junto com o vídeo a que se refere
  const i=m.info;if(!i||typeof i!='object')return;
  if(i.videoData&&typeof i.videoData=='object'){if(i.videoData.video_id)noPlayer=String(i.videoData.video_id);if(noPlayer===pedido&&i.videoData.title)tit=String(i.videoData.title).slice(0,120)}
  if(noPlayer?noPlayer!==pedido:performance.now()-trocou<4000)return; // ainda fala do vídeo anterior
  if(ehN(i.duration)&&i.duration>0)dur=i.duration;
  if(ehN(i.currentTime)){cur=i.currentTime;curEm=performance.now()}
  if(ehN(i.playerState))estado(i.playerState)});
function estado(s){if(s===st)return;st=s;if(s==1){estavel=performance.now();tent=0;bloq=false;erro=0}passo();desenha()}

/* ---------- sincronia ---------- */
let tent=0,ultPlay=0,bloq=false,estavel=0,ultSeek=-1e9,espera=4000,comp=0,ancora=false,gravouInfo='';
const total=()=>dur||(Y&&Y.dur)||0;
function alvo(){if(!Y)return 0;let t=Y.estado=='tocando'?Math.max(0,(agora()-Y.inicio)/1000):Y.pos;const d=total();if(Y.loop&&d>1)t=t%d;return t}
const onde=()=>cur==null?null:cur+(st==1?(performance.now()-curEm)/1000:0);
function passo(){
  if(!Y||!pronto||!fr||erro)return;const p=performance.now();
  if(Y.estado=='pausado'){
    if(st==1||st==3)cmd('pauseVideo');
    else if(st==2&&cur!=null&&Math.abs(cur-Y.pos)>.7&&p-ultSeek>2000){ultSeek=p;cmd('seekTo',Y.pos,true)}
    return}
  const d=total(),t=alvo();
  if(!Y.loop&&d>1&&t>=d-.3){if(st==1)return; /* quem está um pouco atrás ouve até o fim */if(DONO&&t>d+1)encerra();return}
  if(st!=1&&st!=3){
    if(p-ultPlay>1800){ultPlay=p;if(st==0)cmd('seekTo',t,true);cmd('playVideo');if(++tent>2&&!bloq){bloq=true;desenha()}}
    return}
  if(st!=1||p-estavel<700||cur==null||p-curEm>2500)return;
  let dif=onde()-t;if(Y.loop&&d>1)dif=((dif+d/2)%d+d)%d-d/2;
  if(DONO&&ancora){ // o mestre acabou de dar play: vale o instante em que o player dele começou de verdade (carregamento, anúncio)
    if(!(cur>.2&&dur>0))return;ancora=false;
    if(Math.abs(dif)>.5){Y.inicio=agora()-onde()*1000;if(noPlayer===Y.v){gravouInfo=Y.v;Y.n=tit;Y.dur=dur}publica();desenha();return}}
  if(DONO&&noPlayer!==''&&noPlayer===Y.v&&dur>0&&gravouInfo!==Y.v&&(Y.n!==tit||Math.abs(Y.dur-dur)>1)){gravouInfo=Y.v;Y.n=tit||Y.n;Y.dur=dur;publica()}
  if(Math.abs(dif)<=.6){if(p-ultSeek>8000)espera=4000;return}
  if(p-ultSeek<espera)return;
  // aprende quanto o player demora para voltar a tocar depois de um salto e espaça as tentativas (não fica picotando)
  if(p-ultSeek<20000){comp=Math.max(0,Math.min(3,comp-dif));espera=Math.min(30000,espera*2)}
  ultSeek=p;estavel=p;cmd('seekTo',Math.max(0,t+comp),true)}
setInterval(()=>{passo();barra()},500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Y){acerta();tent=0;ultSeek=-1e9}});

/* ---------- mestre ---------- */
function publica(){if(!DONO||!window.AMBIENTE||!AMBIENTE.poeYt)return;AMBIENTE.poeYt(Y?{...Y}:null)}
async function toca(link){
  if(!DONO)return false;const l=leLink(link);
  if(!l){toast('Cole um link de vídeo do YouTube.');return false}
  try{if(typeof AU!=='undefined'&&!AU.paused)AU.pause()}catch(e){}
  // abre o player ainda dentro do toque: depois de esperar a rede o navegador poderia barrar o som
  ancora=true;gravouInfo='';aplica({v:l.v,n:'',estado:'tocando',inicio:agora()-l.t*1000,pos:0,loop:!!(Y&&Y.loop),dur:0},true);
  if(!certo){const a=desvio;await acerta();if(Y&&Y.v===l.v)Y.inicio+=desvio-a}
  publica();return true}
function pausa(){if(!DONO||!Y||Y.estado!='tocando')return;const o=onde(),p=o!=null&&st==1?o:alvo();ancora=false;aplica({...Y,estado:'pausado',pos:Math.max(0,p)});publica()}
function continua(){if(!DONO||!Y||Y.estado!='pausado')return;ancora=true;aplica({...Y,estado:'tocando',inicio:agora()-Y.pos*1000});publica()}
function vai(s){if(!DONO||!Y)return;s=Math.max(0,s);ancora=false;aplica(Y.estado=='pausado'?{...Y,pos:s}:{...Y,inicio:agora()-s*1000});ultSeek=performance.now();espera=4000;cmd('seekTo',s,true);publica()}
function repete(b){if(!DONO||!Y)return;const t=alvo();aplica({...Y,loop:!!b,inicio:Y.estado=='tocando'?agora()-t*1000:Y.inicio});publica()}
function encerra(){if(!DONO||!Y)return;aplica(null);publica()}

/* ---------- aplicar o que veio do banco ---------- */
function aplica(novo,forca){
  if(espectador())return;
  const a=Y;Y=limpa(novo);
  if(!Y){if(a){if(fr&&pronto){cmd('stopVideo')}else if(fr){fr.remove();fr=null;clearInterval(ouve)}pedido='';if(cx)cx.classList.add('hid')}return}
  if(!certo&&!acertando)acerta();
  janela();cx.classList.remove('hid');
  if(forca||!a||a.v!==Y.v||pedido!==Y.v)abre(Y.v,alvo());
  else if(a.estado!==Y.estado||Math.abs(a.inicio-Y.inicio)>300||Math.abs(a.pos-Y.pos)>.3){tent=0;ultPlay=0;ultSeek=-1e9;espera=4000}
  passo();desenha()}

/* ---------- janela ---------- */
function janela(){
  if(cx)return;
  cx=el('section','fl hid');cx.id='mx-yt';cx.setAttribute('aria-label','Música do YouTube');
  const topo=el('div','yt-topo');topo.append(el('span','nm'));
  const tela=el('div','yt-tela'),aviso=el('p','yt-av hid');aviso.setAttribute('role','status');
  const s=el('div','yt-som'),m=bt('',()=>{mudo=!mudo;ls.set('mesa_mudo_yt',mudo?'1':'0');som();desenha()},'mm'),r=el('input');
  r.type='range';r.min=0;r.max=1;r.step=.05;r.value=vol;r.setAttribute('aria-label','Volume do YouTube neste aparelho');
  r.oninput=()=>{vol=+r.value;mudo=vol==0;ls.set('mesa_vol_yt',vol);ls.set('mesa_mudo_yt',mudo?'1':'0');som();desenha()};
  s.append(m,r);cx.append(topo,tela,aviso,s);
  if(DONO){
    const b=el('div','yt-bar'),pr=el('input'),tm=el('span');pr.type='range';pr.min=0;pr.max=1000;pr.value=0;pr.className='yt-pos';pr.setAttribute('aria-label','Posição da música');
    pr.oninput=()=>{pr._m=1};pr.onchange=()=>{pr._m=0;const d=total();if(d)vai(d*pr.value/1000)};tm.className='yt-t';b.append(pr,tm);
    const c=el('div','yt-ctl'),lp=el('label','mrow'),ck=el('input');ck.type='checkbox';ck.className='yt-loop';ck.onchange=()=>repete(ck.checked);lp.append(ck,' Repetir');
    c.append(bt('Pausar',()=>Y&&Y.estado=='tocando'?pausa():continua(),'yt-pp'),bt('Encerrar',()=>encerra(),'yt-fim'),lp);cx.append(b,c)}
  document.body.append(cx);
  // arrastar pelo título (posição guardada no aparelho)
  let g=null;const poe=(x,y)=>{const w=cx.offsetWidth||260,h=cx.offsetHeight||300;cx.style.left=Math.max(4,Math.min(innerWidth-w-4,x))+'px';cx.style.top=Math.max(4,Math.min(innerHeight-h-4,y))+'px'};
  topo.addEventListener('pointerdown',e=>{const q=cx.getBoundingClientRect();g={x:e.clientX-q.left,y:e.clientY-q.top};topo.setPointerCapture(e.pointerId);cx.classList.add('arr')});
  topo.addEventListener('pointermove',e=>{if(g)poe(e.clientX-g.x,e.clientY-g.y)});
  const solta=()=>{if(!g)return;g=null;cx.classList.remove('arr');ls.set('mesa_yt_pos',JSON.stringify([parseInt(cx.style.left),parseInt(cx.style.top)]))};
  topo.addEventListener('pointerup',solta);topo.addEventListener('pointercancel',solta);
  const volta=()=>{try{const p=JSON.parse(ls.get('mesa_yt_pos')||'null');if(p&&ehN(p[0])&&ehN(p[1]))poe(p[0],p[1])}catch(e){}};
  setTimeout(volta,0);addEventListener('resize',volta)}
const ERROS={2:'Link inválido.',5:'Este aparelho não conseguiu tocar o vídeo.',100:'O vídeo não existe ou é privado.',101:'O dono do vídeo não deixa tocar fora do YouTube.',150:'O dono do vídeo não deixa tocar fora do YouTube.'};
function desenha(){
  if(!cx||!Y)return;const $q=s=>cx.querySelector(s);
  $q('.nm').textContent=Y.n||tit||'Música do YouTube';
  const av=erro<0?'O player do YouTube não abriu. Confira a internet ou um bloqueador de anúncios.':erro?(ERROS[erro]||'O YouTube não tocou este vídeo (erro '+erro+').')+(DONO?' Tente outro link.':''):bloq&&Y.estado=='tocando'?'Toque no vídeo para ouvir.':'';
  $q('.yt-av').textContent=av;$q('.yt-av').classList.toggle('hid',!av);
  $q('.mm').textContent=mudo||vol==0?'Ligar som':'Silenciar';
  if(DONO){$q('.yt-pp').textContent=Y.estado=='tocando'?'Pausar':'Continuar';$q('.yt-loop').checked=Y.loop}barra()}
function barra(){if(!cx||!Y||!DONO)return;const p=cx.querySelector('.yt-pos'),d=total(),t=Math.min(alvo(),d||1e9);if(!p)return;if(!p._m)p.value=d?Math.round(t/d*1000):0;p.disabled=!d;cx.querySelector('.yt-t').textContent=tempo(t)+(d?' / '+tempo(d):'')}

/* ---------- campo do link, no painel de música do mestre ---------- */
function painel(){
  if(!DONO||document.getElementById('mx-ytp'))return;const mp=document.getElementById('mp');if(!mp)return;
  const f=el('form','yt-form');f.id='mx-ytp';const l=el('label',null,'Link do YouTube'),i=el('input'),b=el('button',null,'Tocar para todos');l.htmlFor=i.id='mx-ytl';
  i.type='text';i.inputMode='url';i.autocomplete='off';i.placeholder='Cole o link do vídeo';b.type='submit';
  const li=el('div','yt-lin');li.append(i,b);f.append(l,li);
  f.onsubmit=e=>{e.preventDefault();toca(i.value).then(ok=>{if(ok)i.value=''})};
  const t=document.getElementById('mptabs');t?t.before(f):mp.append(f)}
let ligado=false;
NUCLEO.aoConectar(()=>{if(espectador())return;acerta();painel();
  if(DONO&&!ligado){ligado=true;try{AU.addEventListener('play',()=>encerra())}catch(e){}setInterval(painel,1500)}}); // tocar um arquivo encerra o YouTube (e vice-versa)

const css=document.createElement('style');css.textContent=`
#mx-yt{position:fixed;left:12px;top:calc(112px + env(safe-area-inset-top));z-index:9;width:260px;padding:8px;display:flex;flex-direction:column;gap:6px;font-size:13px}
#mx-yt.hid,#mx-yt .hid{display:none}.yt-topo{cursor:move;touch-action:none;user-select:none;padding:4px 2px}.yt-topo .nm{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.yt-tela{width:100%;height:200px;background:#000}.yt-tela iframe{display:block;width:100%;height:100%;border:0}#mx-yt.arr iframe{pointer-events:none}
.yt-av{margin:0;color:var(--fita)}.yt-som,.yt-bar,.yt-ctl{display:flex;align-items:center;gap:8px}.yt-som input,.yt-bar input{flex:1;min-width:0;padding:0;background:none;border:0}
#mx-yt button{padding:6px 8px;font-size:13px;white-space:nowrap}#mx-yt .mrow{display:flex;align-items:center;gap:4px;margin:0 0 0 auto;white-space:nowrap}.yt-t{font-variant-numeric:tabular-nums;color:var(--m)}
.yt-form{margin:8px 0;display:flex;flex-direction:column;gap:4px;font-size:13px}.yt-lin{display:flex;gap:6px}.yt-lin input{flex:1;min-width:0}.yt-lin button{white-space:nowrap}`;
document.head.append(css);

window.YOUTUBE={leLink,limpa,aplica,toca,pausa,continua,vai,repete,encerra,alvo,silencia:s=>{calado=!!s;som()},
  estado:()=>Y?{...Y}:null,player:()=>({pronto,st,pos:onde(),dur,bloq,erro,v:noPlayer})};
})();
