/* mesa-nitido.js (30/12/2026) — mapa enorme com pedaços nítidos (pátio da Base: 204 x 104 quadrados).
   A cena guarda em cenas.andar.nit a lista [x,y,largura,altura] dos pedaços nítidos. Embaixo fica o mapa inteiro em tamanho
   menor (escala 4). De longe só ele aparece; de perto entram os pedaços que estão na tela, e só eles são baixados.
   Assim o celular não precisa guardar 190 milhões de pontos de uma vez.
   No miolo (parte p15_andares.py): mrect usa de(), o desenho usa mostra() e pronto(). mesa-ladrilhos.js usa frio(). */
(function(){
'use strict';
if(typeof VIEW!='undefined'&&VIEW)return;
const MAX=matchMedia('(pointer:coarse)').matches?6:16,quente=new Map;let az=null,M=null,frK='',FR=null;
/* pedaço nítido? devolve [x,y,l,a]. Se o mestre mover ou mudar o tamanho, vira um mapa comum */
function de(m){if(m.s!==1)return null;const s=scene(S.cur),a=s&&s.az;if(!a||!Array.isArray(a.nit))return null;
  if(a!==az){az=a;M=new Map(a.nit.filter(p=>Array.isArray(p)&&p.length==4&&p.every(Number.isFinite)).map(p=>[p[0]+','+p[1],p]))}return M.get(m.x+','+m.y)||null}
/* solta a memória dos pedaços que ficaram para trás */
function solta(){if(quente.size<=MAX)return;const agora=performance.now();for(const[i,t]of[...quente].sort((a,b)=>a[1]-b[1])){if(quente.size<=MAX||agora-t<1500)break;quente.delete(i);const r=LIB.get(i);if(r&&r._lc){try{MIPC.delete(r._lc)}catch(e){}r._lc.width=r._lc.height=1;r._lc=r._lok=r._lvai=null}else if(r){try{MIPC.delete(r.img)}catch(e){}}}}
const NITIDO=window.NITIDO={de,
  /* z = pontos da tela por ponto do mapa; o mapa de baixo tem 1 ponto a cada 4 */
  mostra(m,z){if(z<.27)return false;const novo=!quente.has(m.i);quente.set(m.i,performance.now());if(novo){solta();if(!GER&&window.LAD)setTimeout(LAD.puxar,0)}return true},
  pronto:im=>!!(im&&im.complete&&im.width),
  /* o jogador só monta o pedaço que já foi pedido pela tela */
  frio(id){const k=S.scenes.length+'|'+WV+'|'+S.cur;if(k!==frK){frK=k;FR=new Set;S.scenes.forEach(s=>s.az&&Array.isArray(s.az.nit)&&s.maps.forEach(m=>m.s===1&&s.az.nit.some(p=>p[0]===m.x&&p[1]===m.y)&&FR.add(m.i)))}return FR.has(id)&&!quente.has(id)},
  quente};
})();
