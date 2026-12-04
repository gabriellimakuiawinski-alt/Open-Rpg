/* Núcleo do tabletop: ganchos para módulos (Fase 2, 04/12/2026).
   Carregado no <head> do mesa.html, antes do script principal, então sempre existe.
   Um módulo novo (mesa-*.js) se liga aqui em vez de pedir um rep() novo no build.py:

   NUCLEO.ferramenta(id, {soMestre, opts(), down(p,dbl), move(p), up(drag,pontoSolto)})
     Ferramenta da barra (botão data-t="<id>"). Enquanto o dedo arrasta, drag.k = id.
   NUCLEO.camada(ponto, fn)     desenho extra num ponto fixo do quadro:
     'mapas'  (x,v,Q,VX0,VY0,VX1,VY1)  logo depois dos mapas, antes da grade e dos tokens
     'marcas' (x,v)                    marcas do mestre, antes das paredes e da régua
     'luz'    (x,v,Q,lg)               por cima da escuridão (brilho colorido)
   NUCLEO.fonteLuz(fn)          fn() devolve luzes extras no formato de lightsData():
     {cx,cy,R,la(graus, 360 = todas as direções),ld(radianos),p:vis(cx,cy,R,S.walls),c:'#cor',a:0..1}
     luz sem cx/cy/R/p válidos é ignorada

   NUCLEO.recebe(tipo, fn)      mensagem do canal da mesa (evento 'mod'); fn(dados). Quem envia: NUCLEO.envia(tipo, dados).
     ATENÇÃO: qualquer membro da mesa pode enviar no canal. Use só como aviso ("algo mudou");
     o que vale (quem pode o quê) tem que vir do banco. Nunca ponha HTML recebido no innerHTML.
   NUCLEO.aoConectar(fn)        o canal da mesa entrou (também depois de reconectar)
   NUCLEO.aoMudarMesa(fn)       a linha da mesa mudou no banco (tempo real); fn(linhaNova)

   NUCLEO.botao(id, {titulo, svg, soMestre})  cria o botão da ferramenta na barra (depois de Luzes fixas)
   NUCLEO.defineCamada(nome, {visivel, travada})  camadas: 'mapas', 'interiores', 'grade', 'tokens', 'nevoa'
     visivel=false esconde só neste aparelho; travada=true impede tocar/selecionar (mapas e tokens).
     A névoa só some para o mestre/admin (para o jogador ela sempre aparece).
   NUCLEO.aoMoverToken(fn)      fn(token, dx, dy) enquanto um token é arrastado (ex.: grupos)

   Um erro dentro de um gancho vai para o console e não derruba o desenho da mesa. */
(function(){
  'use strict';
  const F=Object.create(null),C={mapas:[],marcas:[],luz:[]},LZ=[],RX=Object.create(null),CON=[],MES=[],CAMS=Object.create(null),MOV=[];
  const vistos=new Set;/* o mesmo erro a cada quadro encheria o console: mostra uma vez */
  const erro=(onde,e)=>{try{const k=onde+'|'+(e&&e.message);if(vistos.has(k)||vistos.size>200)return;vistos.add(k);console.error('[NUCLEO] '+onde+': '+(e&&e.message),e)}catch(_){}};
  /* formato de lightsData(): centro, raio, abertura, direção e polígono de visão (vis()) */
  const num=n=>typeof n=='number'&&isFinite(n),luzOk=L=>!!L&&num(L.cx)&&num(L.cy)&&num(L.R)&&L.R>0&&Array.isArray(L.p);
  const N=window.NUCLEO={
    F,
    ferramenta(id,def){
      if(!/^[a-z][a-z0-9_]{0,15}$/.test(id)||!def||typeof def.down!='function')throw new Error('NUCLEO.ferramenta: definição inválida para '+id);
      if(['sel','fog','rul','wall'].includes(id))throw new Error('NUCLEO.ferramenta: '+id+' é do tabletop');
      F[id]=def;return def},
    camada(ponto,fn){if(!C[ponto])throw new Error('NUCLEO.camada: ponto desconhecido '+ponto);if(typeof fn=='function'&&!C[ponto].includes(fn))C[ponto].push(fn)},
    fonteLuz(fn){if(typeof fn=='function'&&!LZ.includes(fn))LZ.push(fn)},
    recebe(tipo,fn){if(!/^[a-z][a-z0-9_]{0,23}$/.test(tipo)||typeof fn!='function')throw new Error('NUCLEO.recebe: tipo inválido '+tipo);(RX[tipo]=RX[tipo]||[]).push(fn)},
    envia(tipo,dados){try{if(!window.CHM)return false;window.CHM.send({type:'broadcast',event:'mod',payload:{t:tipo,d:dados}});return true}catch(e){erro('envia '+tipo,e);return false}},
    aoConectar(fn){if(typeof fn=='function')CON.push(fn)},
    aoMudarMesa(fn){if(typeof fn=='function')MES.push(fn)},
    botao(id,o){if(!F[id])throw new Error('NUCLEO.botao: registre a ferramenta '+id+' antes');o=o||{};
      const pôr=()=>{const tb=document.getElementById('tb');if(!tb){setTimeout(pôr,200);return}if(tb.querySelector(`[data-t="${id}"]`))return;
        const b=document.createElement('button');b.dataset.t=id;b.title=String(o.titulo||id);b.setAttribute('aria-label',b.title);
        if(o.svg)b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+o.svg+'</svg>';
        b.onclick=()=>{try{setTool(id)}catch(e){erro('botao '+id,e)}};
        const ref=tb.querySelector('[data-t="lz"]')||tb.querySelector('hr');ref&&ref.after?ref.after(b):tb.append(b);
        if(o.soMestre){const st=document.createElement('style');st.textContent=`body.jog [data-t="${id}"]{display:none!important}`;document.head.append(st)}};
      document.readyState=='loading'?addEventListener('DOMContentLoaded',pôr):pôr()},
    defineCamada(nome,o){CAMS[nome]={visivel:o&&o.visivel!==false,travada:!!(o&&o.travada)};try{WV++;draw()}catch(e){}},
    visivel:nome=>!CAMS[nome]||CAMS[nome].visivel,
    travada:nome=>!!(CAMS[nome]&&CAMS[nome].travada),
    aoMoverToken(fn){if(typeof fn=='function')MOV.push(fn)},
    moveu(t,dx,dy){if(!dx&&!dy)return;for(const f of MOV){try{f(t,dx,dy)}catch(e){erro('aoMoverToken',e)}}},
    // ---- chamados pelo tabletop (mesa.html) ----
    rx(p){if(!p||typeof p!='object'||typeof p.t!='string'||!RX[p.t])return;for(const f of RX[p.t]){try{f(p.d)}catch(e){erro('recebe '+p.t,e)}}},
    conectou(){for(const f of CON){try{f()}catch(e){erro('aoConectar',e)}}},
    mesa(n){for(const f of MES){try{f(n)}catch(e){erro('aoMudarMesa',e)}}},
    soMestre:t=>!!(F[t]&&F[t].soMestre),
    opts(t){try{return F[t].opts?F[t].opts():''}catch(e){erro('opts '+t,e);return''}},
    down(t,p,dbl){try{F[t].down(p,dbl)}catch(e){erro('down '+t,e)}},
    move(t,p){try{F[t].move&&F[t].move(p)}catch(e){erro('move '+t,e)}},
    up(d,p){try{F[d.k].up&&F[d.k].up(d,p)}catch(e){erro('up '+d.k,e)}},
    desenha(ponto,...a){const L=C[ponto];for(let i=0;i<L.length;i++){const x=a[0];x.save();try{L[i](...a)}catch(e){erro('camada '+ponto,e)}x.restore()}},
    luzes(){let r=[];for(const f of LZ){try{const v=f();if(Array.isArray(v))r=r.concat(v.filter(luzOk))}catch(e){erro('luz',e)}}return r}
  };
})();
