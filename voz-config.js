/* voz-config.js — configurações de voz e vídeo do aparelho (etapa B das chamadas, 11/12/2026).
   Tudo fica só neste aparelho (localStorage "openrpg_voz"). Também abre o microfone já com o
   processamento que a chamada vai usar: volume do microfone, detecção de voz (ou apertar para falar)
   e medidor de nível.

   VozConfig.get()                      configurações atuais (cópia)
   VozConfig.set({chave: valor})        grava e avisa quem ouve VozConfig.aoMudar(fn)
   VozConfig.dispositivos()             {entrada:[], saida:[], camera:[]} (nomes só depois da permissão)
   VozConfig.podeEscolherSaida          o navegador deixa escolher o alto-falante?
   VozConfig.abrirMicrofone()           {saida: MediaStream processado, nivel(), falando(), mutar(b), fechar()}
   VozConfig.abrirCamera()              MediaStream de vídeo com a câmera escolhida
   VozConfig.atalho(e, nome)            o evento de tecla bate com o atalho 'mutar' | 'ensurdecer' | 'falar'?
   VozConfig.som(nome)                  toca o som curto de entrar/sair/mutar/desmutar (se ligado) */
(function () {
  const CHAVE = 'openrpg_voz';
  const PADRAO = {
    entrada: '', saida: '', camera: '',
    volEntrada: 100,          // 0 a 200 (%)
    volSaida: 100,            // 0 a 200 (%), volume geral da chamada
    modo: 'voz',              // 'voz' (detecção de voz) | 'apertar' (apertar para falar)
    sensibilidade: 'auto',    // 'auto' ou número de 0 a 100 (quanto maior, mais baixo precisa falar para abrir)
    teclaFalar: 'KeyV',
    ruido: true, eco: true, ganho: true,
    sons: true,
    atalhos: true,            // Ctrl+Shift+M mutar, Ctrl+Shift+D ensurdecer
    qualidadeVideo: 'auto'    // 'auto' | 'baixa' | 'media' | 'alta'
  };
  const ouvintes = [];
  function ler() {
    let c = {};
    try { c = JSON.parse(localStorage.getItem(CHAVE) || '{}') || {}; } catch (e) { c = {}; }
    return limpa(Object.assign({}, PADRAO, c));
  }
  function limpa(c) {
    const o = {};
    for (const k of Object.keys(PADRAO)) o[k] = c[k];
    const num = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : d; };
    o.volEntrada = num(o.volEntrada, 0, 200, 100);
    o.volSaida = num(o.volSaida, 0, 200, 100);
    o.modo = o.modo === 'apertar' ? 'apertar' : 'voz';
    o.sensibilidade = o.sensibilidade === 'auto' ? 'auto' : num(o.sensibilidade, 0, 100, 50);
    o.teclaFalar = /^[A-Za-z0-9]{1,20}$/.test(String(o.teclaFalar || '')) ? String(o.teclaFalar) : 'KeyV';
    for (const k of ['entrada', 'saida', 'camera']) o[k] = typeof o[k] === 'string' ? o[k].slice(0, 200) : '';
    for (const k of ['ruido', 'eco', 'ganho', 'sons', 'atalhos']) o[k] = o[k] !== false;
    o.qualidadeVideo = ['auto', 'baixa', 'media', 'alta'].includes(o.qualidadeVideo) ? o.qualidadeVideo : 'auto';
    return o;
  }
  let C = ler();
  addEventListener('storage', (e) => { if (e.key === CHAVE) { C = ler(); ouvintes.forEach((f) => { try { f(get()); } catch (x) {} }); } });
  const get = () => Object.assign({}, C);
  function set(m) {
    C = limpa(Object.assign({}, C, m || {}));
    try { localStorage.setItem(CHAVE, JSON.stringify(C)); } catch (e) {}
    ouvintes.forEach((f) => { try { f(get()); } catch (x) {} });
    return get();
  }

  async function dispositivos() {
    const r = { entrada: [], saida: [], camera: [] };
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return r;
    const L = await navigator.mediaDevices.enumerateDevices();
    const nomes = { audioinput: ['entrada', 'Microfone'], audiooutput: ['saida', 'Alto-falante'], videoinput: ['camera', 'Câmera'] };
    for (const d of L) {
      const n = nomes[d.kind]; if (!n || !d.deviceId || d.deviceId === 'default' || d.deviceId === 'communications') continue;
      r[n[0]].push({ id: d.deviceId, nome: d.label || (n[1] + ' ' + (r[n[0]].length + 1)) });
    }
    return r;
  }
  const podeEscolherSaida = typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;

  function restricoesAudio() {
    const a = { echoCancellation: C.eco, noiseSuppression: C.ruido, autoGainControl: C.ganho, channelCount: 1 };
    if (C.entrada) a.deviceId = { exact: C.entrada };
    return a;
  }
  async function pedeMic() {
    try { return await navigator.mediaDevices.getUserMedia({ audio: restricoesAudio() }); }
    catch (e) {
      // o microfone escolhido sumiu (fone desconectado): volta para o padrão
      if (C.entrada && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
        set({ entrada: '' });
        return navigator.mediaDevices.getUserMedia({ audio: restricoesAudio() });
      }
      throw e;
    }
  }
  let AC = null;
  function contexto() {
    if (!AC || AC.state === 'closed') AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    return AC;
  }

  /* microfone com o processamento da chamada */
  async function abrirMicrofone() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Este navegador não deixa usar o microfone.');
    const bruto = await pedeMic();
    const ac = contexto();
    const src = ac.createMediaStreamSource(bruto);
    const vol = ac.createGain();
    const ana = ac.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = 0.2;
    const porta = ac.createGain(); porta.gain.value = 0;
    const dst = ac.createMediaStreamDestination();
    src.connect(vol); vol.connect(ana); vol.connect(porta); porta.connect(dst);
    const buf = new Float32Array(ana.fftSize);
    let nivel = 0, aberto = false, ultimaVoz = 0, apertando = false, mudo = false, ruidoBase = 0.01, fechado = false;
    const aplicaVol = () => { vol.gain.value = C.volEntrada / 100; };
    aplicaVol();
    const tira = (f) => { const i = ouvintes.indexOf(f); if (i >= 0) ouvintes.splice(i, 1); };
    const aoMudar = () => aplicaVol(); ouvintes.push(aoMudar);
    function limiar() {
      if (C.sensibilidade === 'auto') return Math.max(0.02, ruidoBase * 2.5);
      // 0 = abre com qualquer som, 100 = só fala alta
      return 0.004 + Math.pow(C.sensibilidade / 100, 2) * 0.6;
    }
    function passo() {
      if (fechado) return;
      ana.getFloatTimeDomainData(buf);
      let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      const rms = Math.sqrt(s / buf.length);
      nivel = Math.min(1, rms * 4);
      // aprende o barulho de fundo devagar, só quando está baixo
      if (rms < ruidoBase * 3) ruidoBase = ruidoBase * 0.98 + rms * 0.02;
      const agora = performance.now();
      let abre;
      if (C.modo === 'apertar') abre = apertando;
      else { if (rms >= limiar()) ultimaVoz = agora; abre = agora - ultimaVoz < 350; }
      abre = abre && !mudo;
      if (abre !== aberto) { aberto = abre; porta.gain.setTargetAtTime(abre ? 1 : 0, ac.currentTime, abre ? 0.005 : 0.05); }
      setTimeout(passo, 30);
    }
    passo();
    function tecla(e) {
      if (C.modo !== 'apertar' || e.repeat) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.code === C.teclaFalar) apertando = e.type === 'keydown';
    }
    addEventListener('keydown', tecla); addEventListener('keyup', tecla);
    const solta = () => { apertando = false; }; addEventListener('blur', solta);
    return {
      saida: dst.stream, bruto,
      nivel: () => nivel,
      limiar: () => Math.min(1, limiar() * 4),
      falando: () => aberto,
      apertar: (b) => { apertando = !!b; },
      mutar: (b) => { mudo = !!b; },
      fechar() {
        fechado = true; tira(aoMudar);
        removeEventListener('keydown', tecla); removeEventListener('keyup', tecla); removeEventListener('blur', solta);
        bruto.getTracks().forEach((t) => t.stop());
        try { src.disconnect(); vol.disconnect(); porta.disconnect(); } catch (e) {}
      }
    };
  }

  const QUAL = { baixa: [320, 240, 15], media: [640, 480, 24], alta: [1280, 720, 30], auto: [640, 480, 24] };
  async function abrirCamera() {
    const [w, h, fps] = QUAL[C.qualidadeVideo] || QUAL.auto;
    const v = { width: { ideal: w }, height: { ideal: h }, frameRate: { ideal: fps } };
    if (C.camera) v.deviceId = { exact: C.camera };
    try { return await navigator.mediaDevices.getUserMedia({ video: v }); }
    catch (e) {
      if (C.camera && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) { set({ camera: '' }); delete v.deviceId; return navigator.mediaDevices.getUserMedia({ video: v }); }
      throw e;
    }
  }

  function atalho(e, nome) {
    if (nome === 'falar') return C.modo === 'apertar' && e.code === C.teclaFalar;
    if (!C.atalhos || !e.ctrlKey || !e.shiftKey || e.altKey) return false;
    return (nome === 'mutar' && e.code === 'KeyM') || (nome === 'ensurdecer' && e.code === 'KeyD');
  }

  /* sons curtos gerados na hora (sem arquivo) */
  const SONS = { entrar: [[523, 0], [784, 0.09]], sair: [[784, 0], [523, 0.09]], mutar: [[440, 0]], desmutar: [[660, 0]], ensurdecer: [[330, 0], [262, 0.08]] };
  function som(nome) {
    if (!C.sons || !SONS[nome]) return;
    try {
      const ac = contexto(), t = ac.currentTime;
      for (const [f, d] of SONS[nome]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.12, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.16);
        o.connect(g); g.connect(ac.destination); o.start(t + d); o.stop(t + d + 0.18);
      }
    } catch (e) {}
  }

  function nomeTecla(code) {
    code = String(code || '');
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit\d$/.test(code)) return code.slice(5);
    return ({ Space: 'Espaço', Backquote: '`', CapsLock: 'Caps Lock', Tab: 'Tab' })[code] || code;
  }

  window.VozConfig = { get, set, padrao: () => Object.assign({}, PADRAO), aoMudar: (f) => ouvintes.push(f), dispositivos, podeEscolherSaida, abrirMicrofone, abrirCamera, atalho, som, nomeTecla, contexto };
})();
