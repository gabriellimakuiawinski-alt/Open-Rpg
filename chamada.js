/* chamada.js — chamada de voz e vídeo da campanha (etapas D, E e F, 11/12/2026). Roda na casca
   (campanha.html), por isso continua ao trocar de página. Áudio e vídeo pelo SFU da Cloudflare, sempre pela
   função "voz" do Supabase (a chave fica lá). Quem está em cada canal vem da presença do canal privado
   voz:<campanha>: {u, canal, sessao, a (microfone), v (câmera), t (tela), ta (som da tela), mudo, surdo}.

   Faixas recebidas (chave "conta|tipo"): a = voz (sempre), v = câmera (só com os vídeos abertos; até 4 no
   celular, 9 no PC, mais a que estiver em destaque), t/ta = tela e som da tela (só de quem você escolheu assistir).
   Mestre/admin: silenciar para todos (voz_mudos), tirar da chamada e mover de canal (voz_comandos), etapa 38.

   window.Chamada: entrar(canal), sair(), mutar(), ensurdecer(), camera(), tela(), videos(), desenha(), sync()
   Tudo que vem da presença é texto (esc) e só é usado se tiver o formato esperado. */
(function () {
  const C = window.CASCA; if (!C) return;
  const { db, ME } = C;
  const SUPA = 'https://riltokltdqpccckpqmal.supabase.co';
  const MAX = 10;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s) => document.querySelector(s);
  const SESSAO = /^[A-Za-z0-9_-]{8,100}$/, NOME = /^[A-Za-z0-9_-]{1,80}$/, UUID = /^[0-9a-f-]{36}$/i;
  const celular = () => matchMedia('(max-width:760px)').matches || ('ontouchstart' in window && !matchMedia('(pointer:fine)').matches);
  const podeTela = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !celular();
  const gere = () => C.PAPEL === 'mestre' || C.PAPEL === 'admin';

  let canal = null, sessao = null, pc = null, mic = null, faixaMic = null, mudo = false, surdo = false, mudoAntes = false;
  let cam = null, tel = null; // {stream, tr, nome} / {stream, trV, trA, nomeV, nomeA}
  let fila = Promise.resolve(), pingT = 0, reconT = 0, saindo = false, estado = '', tentativas = 0;
  let videoAberto = false, foco = null; const assistir = new Set();
  const remotos = new Map(); // "u|k" -> {u, k, sessao, nome, mid, track, el, src, gain, ana, fala}
  let master = null, presenca = {}, mudos = new Set();
  const silenciado = () => mudos.has(ME.id);

  /* volume de cada pessoa só para mim (guardado no aparelho) */
  const PK = 'openrpg_voz_pessoas';
  let pessoas = {}; try { pessoas = JSON.parse(localStorage.getItem(PK) || '{}') || {}; } catch (e) { pessoas = {}; }
  const pessoa = (u) => { const p = pessoas[u] || {}; return { v: Number.isFinite(+p.v) ? Math.max(0, Math.min(200, +p.v)) : 100, m: !!p.m }; };
  function salvaPessoa(u, m) { pessoas[u] = Object.assign(pessoa(u), m); try { localStorage.setItem(PK, JSON.stringify(pessoas)); } catch (e) {} aplicaVolumes(); }

  /* ---- função voz ---- */
  async function api(op, corpo) {
    const { data, error } = await db.functions.invoke('voz', { body: Object.assign({ op }, corpo || {}) });
    if (error) {
      let msg = error.message || 'erro';
      try { const j = error.context && typeof error.context.json === 'function' ? await error.context.json() : null; if (j && j.erro) msg = j.erro; } catch (e) {}
      throw new Error(msg);
    }
    if (data && data.erro) throw new Error(data.erro);
    return data || {};
  }
  function emFila(fn) { const p = fila.then(fn, fn); fila = p.catch((e) => console.warn('[voz]', e)); return p; }

  /* ---- áudio de saída ---- */
  function saida() {
    const ac = VozConfig.contexto();
    if (!master || master.context !== ac) { master = ac.createGain(); master.connect(ac.destination); }
    const s = VozConfig.get().saida;
    if (s && ac.setSinkId && ac.sinkId !== s) ac.setSinkId(s).catch(() => {});
    return ac;
  }
  function aplicaVolumes() {
    if (master) master.gain.value = surdo ? 0 : VozConfig.get().volSaida / 100;
    for (const r of remotos.values()) if (r.gain) { const p = pessoa(r.u); r.gain.gain.value = p.m || (r.k === 'a' && mudos.has(r.u)) ? 0 : p.v / 100; }
  }
  VozConfig.aoMudar(() => { aplicaVolumes(); if (master) saida(); });
  function ligaAudio(track) {
    const ac = saida(), ms = new MediaStream([track]);
    const el = new Audio(); el.muted = true; el.srcObject = ms; el.play().catch(() => {}); // Chrome só entrega o som ao Web Audio com um <audio> ligado
    const src = ac.createMediaStreamSource(ms), gain = ac.createGain(), ana = ac.createAnalyser(); ana.fftSize = 512;
    src.connect(ana); src.connect(gain); gain.connect(master);
    return { el, src, gain, ana };
  }
  function desliga(r) { try { r.src && r.src.disconnect(); r.gain && r.gain.disconnect(); } catch (e) {} if (r.el) { try { r.el.pause(); } catch (e) {} r.el.srcObject = null; } }

  /* ---- conexão ---- */
  function novaPc(ice) {
    const p = new RTCPeerConnection({ iceServers: Array.isArray(ice) && ice.length ? ice : [{ urls: 'stun:stun.cloudflare.com:3478' }], bundlePolicy: 'max-bundle' });
    p.onconnectionstatechange = () => {
      if (p !== pc) return;
      const s = p.connectionState;
      if (s === 'connected') { tentativas = 0; status(''); clearTimeout(reconT); }
      else if (s === 'failed') reconectar();
      else if (s === 'disconnected') { status('Conexão instável…'); clearTimeout(reconT); reconT = setTimeout(() => { if (pc === p && p.connectionState !== 'connected') reconectar(); }, 6000); }
    };
    return p;
  }
  // publica uma faixa do aparelho; devolve {tr, nome}
  async function publica(track, k, bitrate) {
    const tr = pc.addTransceiver(track, { direction: 'sendonly' });
    const of = await pc.createOffer(); await pc.setLocalDescription(of);
    const nome = ME.id.slice(0, 8) + '-' + k + '-' + Math.random().toString(36).slice(2, 10);
    const r = await api('enviar', { sessao, sdp: pc.localDescription.sdp, faixas: [{ mid: tr.mid, nome }] });
    if (!r.sessionDescription) throw new Error('O servidor de voz não respondeu.');
    await pc.setRemoteDescription(r.sessionDescription);
    if (bitrate) try { const pr = tr.sender.getParameters(); pr.encodings = pr.encodings && pr.encodings.length ? pr.encodings : [{}]; pr.encodings[0].maxBitrate = bitrate; await tr.sender.setParameters(pr); } catch (e) {}
    return { tr, nome };
  }
  async function despublica(trs) {
    const mids = trs.filter(Boolean).map((t) => t.mid).filter(Boolean);
    trs.forEach((t) => { if (t) try { t.stop(); } catch (e) {} });
    if (!mids.length || !pc) return;
    const of = await pc.createOffer(); await pc.setLocalDescription(of);
    const r = await api('fechar', { sessao, mids, sdp: pc.localDescription.sdp });
    if (r.sessionDescription) await pc.setRemoteDescription(r.sessionDescription);
  }
  async function publicaMic() {
    if (!mic || !pc) return;
    const t = mic.saida.getAudioTracks()[0]; if (!t) return;
    faixaMic = (await publica(t, 'a')).nome;
  }
  async function puxa(lista) { // lista: [{u, k, sessao, nome}]
    if (!lista.length || !pc) return;
    const r = await api('puxar', { sessao, faixas: lista.map((x) => ({ sessao: x.sessao, nome: x.nome })) });
    if (r.requiresImmediateRenegotiation && r.sessionDescription) {
      await pc.setRemoteDescription(r.sessionDescription);
      const an = await pc.createAnswer(); await pc.setLocalDescription(an);
      await api('renegociar', { sessao, sdp: pc.localDescription.sdp });
    }
    const T = Array.isArray(r.tracks) ? r.tracks : [];
    lista.forEach((x, i) => {
      const t = T.find((k) => k.trackName === x.nome) || T[i] || {};
      if (t.errorCode) return;
      const tr = pc.getTransceivers().find((k) => k.mid === t.mid);
      if (!tr || !tr.receiver.track) return;
      const ch = x.u + '|' + x.k, ant = remotos.get(ch); if (ant) desliga(ant);
      const r2 = { u: x.u, k: x.k, sessao: x.sessao, nome: x.nome, mid: t.mid, track: tr.receiver.track, fala: false };
      if (x.k === 'a' || x.k === 'ta') Object.assign(r2, ligaAudio(tr.receiver.track));
      remotos.set(ch, r2);
    });
    aplicaVolumes(); desenhaVideos();
  }
  async function fecha(chaves) {
    const mids = [];
    for (const ch of chaves) { const r = remotos.get(ch); if (!r) continue; desliga(r); remotos.delete(ch); if (r.mid) mids.push(r.mid); }
    desenhaVideos();
    if (!mids.length || !pc) return;
    pc.getTransceivers().forEach((t) => { if (mids.includes(t.mid)) try { t.stop(); } catch (e) {} });
    const of = await pc.createOffer(); await pc.setLocalDescription(of);
    const r = await api('fechar', { sessao, mids, sdp: pc.localDescription.sdp });
    if (r.sessionDescription) await pc.setRemoteDescription(r.sessionDescription);
  }

  /* ---- presença ---- */
  function lePresenca() {
    let st = {}; try { st = (C.canalRt() && C.canalRt().presenceState()) || {}; } catch (e) {}
    const out = {}, n = (v) => NOME.test(String(v || '')) ? String(v) : null;
    for (const k of Object.keys(st).slice(0, 200)) {
      const p = (st[k] || [])[0]; if (!p || typeof p !== 'object') continue;
      const u = String(p.u || k); if (!UUID.test(u) || !UUID.test(String(p.canal || ''))) continue;
      out[u] = { u, canal: String(p.canal), sessao: SESSAO.test(String(p.sessao || '')) ? String(p.sessao) : null,
        a: n(p.a), v: n(p.v), t: n(p.t), ta: n(p.ta), mudo: !!p.mudo, surdo: !!p.surdo };
    }
    return out;
  }
  function anuncia() {
    const ch = C.canalRt(); if (!ch) return;
    if (!canal) { try { ch.untrack(); } catch (e) {} return; }
    ch.track({ u: ME.id, canal, sessao, a: faixaMic, v: cam && cam.nome || null, t: tel && tel.nomeV || null, ta: tel && tel.nomeA || null, mudo: mudo || silenciado(), surdo }).catch(() => {});
  }
  function limiteVideo() { return celular() ? 4 : 9; }
  function desejado() {
    const D = new Map(); if (!canal) return D;
    const aqui = Object.values(presenca).filter((p) => p.canal === canal && p.u !== ME.id && p.sessao);
    let nv = 0;
    for (const p of aqui) {
      if (p.a && !mudos.has(p.u)) D.set(p.u + '|a', { u: p.u, k: 'a', sessao: p.sessao, nome: p.a });
      if (p.v && videoAberto && (foco === p.u + '|v' || nv < limiteVideo())) { D.set(p.u + '|v', { u: p.u, k: 'v', sessao: p.sessao, nome: p.v }); nv++; }
      if (p.t && assistir.has(p.u)) {
        D.set(p.u + '|t', { u: p.u, k: 't', sessao: p.sessao, nome: p.t });
        if (p.ta) D.set(p.u + '|ta', { u: p.u, k: 'ta', sessao: p.sessao, nome: p.ta });
      }
    }
    return D;
  }
  function sync() {
    presenca = lePresenca();
    for (const u of [...assistir]) { const p = presenca[u]; if (!p || p.canal !== canal || !p.t) assistir.delete(u); }
    if (canal && sessao && pc) {
      const D = desejado();
      const fora = [...remotos.keys()].filter((ch) => { const d = D.get(ch), r = remotos.get(ch); return !d || d.sessao !== r.sessao || d.nome !== r.nome; });
      const novos = [...D.entries()].filter(([ch, d]) => { const r = remotos.get(ch); return !r || r.sessao !== d.sessao || r.nome !== d.nome; }).map(([, d]) => d);
      if (fora.length) emFila(() => fecha(fora)).catch(() => {});
      if (novos.length) emFila(() => puxa(novos)).catch((e) => C.toast('Não consegui receber de alguém: ' + e.message));
    }
    desenha();
  }

  /* ---- entrar e sair ---- */
  async function entrar(id) {
    if (!UUID.test(String(id))) return;
    if (canal === id) return;
    const c = C.canais().find((k) => k.id === id); if (!c) return;
    const lotado = Object.values(lePresenca()).filter((p) => p.canal === id && p.u !== ME.id).length >= MAX;
    if (lotado) { C.toast('Canal cheio (até ' + MAX + ' pessoas).'); return; }
    if (canal) await sair(true);
    saindo = false; canal = id; status('Conectando…'); desenha();
    try { VozConfig.contexto(); saida(); } catch (e) {}
    if (!mic) {
      try { mic = await VozConfig.abrirMicrofone(); }
      catch (e) { mic = null; C.toast(e && e.name === 'NotAllowedError' ? 'Microfone bloqueado: você entra só ouvindo. Libere nas permissões do site.' : 'Sem microfone: você entra só ouvindo.'); }
    }
    aplicaMic();
    await conecta();
    if (canal) VozConfig.som('entrar');
  }
  async function conecta() {
    const meu = canal;
    try {
      const r = await api('nova', { canal: meu });
      if (canal !== meu) { api('sair', { sessao: r.sessao }).catch(() => {}); return; }
      sessao = r.sessao; pc = novaPc(r.ice);
      await emFila(publicaMic).catch((e) => C.toast('Os outros não vão te ouvir: ' + e.message));
      // câmera e tela que estavam ligadas voltam depois de reconectar ou trocar de canal
      if (cam) await emFila(async () => { const x = await publica(cam.stream.getVideoTracks()[0], 'v', 500000); if (cam) { cam.tr = x.tr; cam.nome = x.nome; } }).catch(() => pararCameraLocal());
      if (tel) await emFila(async () => { const x = await publica(tel.stream.getVideoTracks()[0], 't', 1500000); if (!tel) return; tel.trV = x.tr; tel.nomeV = x.nome;
        const a = tel.stream.getAudioTracks()[0]; if (a) { const y = await publica(a, 'ta'); if (tel) { tel.trA = y.tr; tel.nomeA = y.nome; } } }).catch(() => pararTelaLocal());
      anuncia(); status(pc.connectionState === 'connected' ? '' : 'Conectando…');
      clearInterval(pingT); pingT = setInterval(ping, 60000);
      sync();
    } catch (e) {
      if (canal !== meu) return;
      C.toast('Não entrei na chamada: ' + e.message);
      await sair(true);
    }
  }
  async function ping() {
    if (!sessao) return;
    let aud = 0, vid = 0, telas = 0;
    for (const r of remotos.values()) { if (r.k === 'a' || r.k === 'ta') aud++; else if (r.k === 'v') vid++; else if (r.k === 't') telas++; }
    try {
      const u = await api('ping', { sessao, aud, vid, tela: telas });
      if (u && Number(u.gb) >= Number(u.limite || 800)) { C.toast('O limite grátis de chamadas deste mês acabou.'); sair(); }
    } catch (e) { if (/encerrada/i.test(e.message)) reconectar(); }
  }
  function limpaConexao() {
    for (const r of remotos.values()) desliga(r); remotos.clear();
    if (pc) { try { pc.close(); } catch (e) {} pc = null; }
    faixaMic = null; fila = Promise.resolve();
    if (cam) { cam.tr = null; cam.nome = null; } if (tel) { tel.trV = tel.trA = null; tel.nomeV = tel.nomeA = null; }
  }
  async function reconectar() {
    if (!canal || saindo) return;
    clearTimeout(reconT); tentativas++;
    if (tentativas > 6) { C.toast('A chamada caiu. Tente entrar de novo.'); sair(); return; }
    status('Reconectando…');
    const velha = sessao; limpaConexao(); sessao = null;
    if (velha) api('sair', { sessao: velha }).catch(() => {});
    await new Promise((r) => setTimeout(r, Math.min(8000, 800 * tentativas)));
    if (canal && !saindo) conecta();
  }
  async function sair(trocando) {
    saindo = true; clearInterval(pingT); clearTimeout(reconT);
    const s = sessao; limpaConexao(); sessao = null; canal = null; status('');
    if (!trocando) { if (mic) { mic.fechar(); mic = null; } pararCameraLocal(); pararTelaLocal(); videoAberto = false; foco = null; assistir.clear(); VozConfig.som('sair'); }
    anuncia(); desenha();
    if (s) await api('sair', { sessao: s }).catch(() => {});
  }
  addEventListener('online', () => { if (canal && (!pc || pc.connectionState !== 'connected')) reconectar(); });
  addEventListener('pagehide', () => {
    if (!sessao) return;
    try {
      const tk = (db.auth && db.auth._ultimoToken) || '';
      fetch(SUPA + '/functions/v1/voz', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: JSON.stringify({ op: 'sair', sessao }) }).catch(() => {});
    } catch (e) {}
  });
  db.auth.getSession().then(({ data }) => { db.auth._ultimoToken = data && data.session && data.session.access_token; }).catch(() => {});
  try { db.auth.onAuthStateChange((_e, s) => { db.auth._ultimoToken = s && s.access_token; }); } catch (e) {}

  /* ---- mutar e ensurdecer ---- */
  function aplicaMic() { if (mic) mic.mutar(mudo || surdo || silenciado()); }
  function mutar(forca) {
    if (!canal) return;
    if (silenciado()) { C.toast('O mestre silenciou você nesta campanha.'); return; }
    if (surdo) { surdo = false; mudo = false; }
    else mudo = typeof forca === 'boolean' ? forca : !mudo;
    aplicaMic(); aplicaVolumes(); anuncia(); desenha(); VozConfig.som(mudo ? 'mutar' : 'desmutar');
  }
  function ensurdecer() {
    if (!canal) return;
    if (!surdo) { mudoAntes = mudo; surdo = true; mudo = true; } else { surdo = false; mudo = mudoAntes; }
    aplicaMic(); aplicaVolumes(); anuncia(); desenha(); VozConfig.som(surdo ? 'ensurdecer' : 'desmutar');
  }

  /* ---- câmera e tela (etapa E) ---- */
  async function camera() {
    if (!canal || !pc) return;
    if (cam) { await pararCamera(); return; }
    let s; try { s = await VozConfig.abrirCamera(); }
    catch (e) { C.toast(e && e.name === 'NotAllowedError' ? 'O navegador bloqueou a câmera. Libere nas permissões do site.' : 'Não consegui abrir a câmera.'); return; }
    cam = { stream: s, tr: null, nome: null };
    try { await emFila(async () => { const x = await publica(s.getVideoTracks()[0], 'v', 500000); if (cam) { cam.tr = x.tr; cam.nome = x.nome; } }); }
    catch (e) { C.toast('Não consegui mandar a câmera: ' + e.message); pararCameraLocal(); }
    videoAberto = true; anuncia(); sync();
  }
  function pararCameraLocal() { if (cam) { cam.stream.getTracks().forEach((t) => t.stop()); cam = null; } }
  async function pararCamera() { const c = cam; pararCameraLocal(); anuncia(); desenha(); if (c && c.tr && pc) await emFila(() => despublica([c.tr])).catch(() => {}); }
  async function tela() {
    if (!canal || !pc) return;
    if (tel) { await pararTela(); return; }
    if (!podeTela()) { C.toast('Compartilhar a tela só funciona no computador.'); return; }
    let s; try { s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15, max: 30 } }, audio: true }); }
    catch (e) { if (e && e.name !== 'NotAllowedError') C.toast('Não consegui compartilhar a tela.'); return; }
    tel = { stream: s, trV: null, trA: null, nomeV: null, nomeA: null };
    s.getVideoTracks()[0].addEventListener('ended', () => { if (tel && tel.stream === s) pararTela(); });
    try {
      await emFila(async () => {
        const x = await publica(s.getVideoTracks()[0], 't', 1500000); if (!tel) return; tel.trV = x.tr; tel.nomeV = x.nome;
        const a = s.getAudioTracks()[0]; if (a) { const y = await publica(a, 'ta'); if (tel) { tel.trA = y.tr; tel.nomeA = y.nome; } }
      });
    } catch (e) { C.toast('Não consegui mandar a tela: ' + e.message); pararTelaLocal(); }
    videoAberto = true; anuncia(); sync(); VozConfig.som('entrar');
  }
  function pararTelaLocal() { if (tel) { tel.stream.getTracks().forEach((t) => t.stop()); tel = null; } }
  async function pararTela() { const t = tel; pararTelaLocal(); anuncia(); desenha(); if (t && pc) await emFila(() => despublica([t.trV, t.trA])).catch(() => {}); }
  function videos(abrir) {
    videoAberto = typeof abrir === 'boolean' ? abrir : !videoAberto;
    if (!videoAberto) { foco = null; assistir.clear(); }
    sync();
  }

  /* ---- poderes do mestre (etapa F) ---- */
  async function carregaMudos() {
    const r = await db.from('voz_mudos').select('user_id').eq('campanha_id', C.CID);
    if (r.error) return;
    const antes = silenciado();
    mudos = new Set((r.data || []).map((x) => x.user_id));
    if (canal && silenciado() !== antes) C.toast(silenciado() ? 'O mestre silenciou você.' : 'O mestre liberou sua voz.');
    aplicaMic(); aplicaVolumes(); anuncia(); sync();
  }
  function comando(c) {
    if (!c || c.alvo !== ME.id || c.campanha_id !== C.CID) return;
    if (c.criado_em && Date.now() - Date.parse(c.criado_em) > 60000) return;
    if (c.acao === 'tirar' && canal) { C.toast('O mestre tirou você da chamada.'); sair(); }
    else if (c.acao === 'mover' && canal && UUID.test(String(c.canal_id)) && c.canal_id !== canal) {
      const k = C.canais().find((x) => x.id === c.canal_id); C.toast('O mestre levou você para ' + (k ? k.nome : 'outro canal') + '.'); entrar(c.canal_id);
    }
  }
  async function mestre(acao, u, canalId) {
    let r;
    if (acao === 'silenciar') r = await db.from('voz_mudos').insert({ campanha_id: C.CID, user_id: u });
    else if (acao === 'liberar') r = await db.from('voz_mudos').delete().eq('campanha_id', C.CID).eq('user_id', u);
    else r = await db.from('voz_comandos').insert({ campanha_id: C.CID, alvo: u, acao, canal_id: canalId || null });
    if (r.error) { C.toast('Não consegui: ' + r.error.message); return; }
    if (acao === 'silenciar' || acao === 'liberar') await carregaMudos();
    C.toast({ silenciar: 'Silenciado para todos.', liberar: 'Voz liberada.', tirar: 'Tirado da chamada.', mover: 'Movido de canal.' }[acao]);
  }
  carregaMudos();

  /* ---- quem está falando ---- */
  const buf = new Uint8Array(512);
  function falando() {
    let mudou = false;
    for (const r of remotos.values()) {
      if (r.k !== 'a' || !r.ana) continue; r.ana.getByteTimeDomainData(buf);
      let m = 0; for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128));
      const f = m > 6 && !mudos.has(r.u); if (f !== r.fala) { r.fala = f; mudou = true; }
    }
    const eu = !!(mic && canal && !silenciado() && mic.falando());
    if (eu !== falando.eu) { falando.eu = eu; mudou = true; }
    if (mudou) marcaFala();
  }
  setInterval(falando, 120);
  const falaDe = (u) => u === ME.id ? !!falando.eu : !!(remotos.get(u + '|a') && remotos.get(u + '|a').fala);
  const falantes = () => [...remotos.values()].filter((r) => r.k === 'a' && r.fala).map((r) => r.u).concat(falando.eu ? [ME.id] : []);
  function marcaFala() {
    document.querySelectorAll('.pessoa[data-u],.vz-tile[data-u]').forEach((el) => el.classList.toggle('fala', falaDe(el.dataset.u)));
    try { const fr = $('#pag').contentWindow; if (fr && fr.dispatchEvent) fr.dispatchEvent(new fr.CustomEvent('voz-fala', { detail: falantes() })); } catch (e) {}
  }
  if ($('#pag')) $('#pag').addEventListener('load', () => setTimeout(marcaFala, 300));

  /* ---- tela ---- */
  function status(t) { estado = t; const s = $('#vz-st'); if (s) s.textContent = t || (canal ? 'Conectado' : ''); }
  function desenha() {
    css();
    const P = Object.values(presenca);
    if (canal && !P.some((p) => p.u === ME.id)) P.push({ u: ME.id, canal });
    document.querySelectorAll('#canais [data-quem]').forEach((box) => {
      const id = box.dataset.quem;
      const L = P.map((p) => p.u === ME.id ? Object.assign({}, p, { canal, mudo: mudo || silenciado(), surdo, v: cam ? 1 : null, t: tel ? 1 : null }) : p)
        .filter((p) => p.canal === id && (p.u !== ME.id || canal === id));
      box.innerHTML = L.map((p) => {
        const nm = C.nomeDe(p.u), f = C.PERF[p.u] && C.PERF[p.u].foto, eu = p.u === ME.id, pp = pessoa(p.u);
        const tags = [mudos.has(p.u) ? 'silenciado' : p.surdo ? 'surdo' : p.mudo ? 'mudo' : '', p.v ? 'câmera' : '', p.t ? 'tela' : '',
          !eu && pp.m ? 'mutado por você' : '', !eu && !pp.m && pp.v !== 100 ? pp.v + '%' : ''].filter(Boolean);
        return `<button class="pessoa" data-u="${esc(p.u)}" ${eu ? 'disabled' : ''} title="${eu ? 'Você' : 'Opções de ' + esc(nm)}">${Mesa.avatar(nm, f, 'pav')}<span class="pn">${esc(nm)}</span>${tags.map((t) => `<small>${esc(t)}</small>`).join('')}</button>`;
      }).join('');
      const cl = box.previousElementSibling; if (cl) cl.classList.toggle('ativo', canal === id);
    });
    const pn = $('#chamada');
    if (pn) {
      if (!canal) pn.innerHTML = '';
      else {
        const c = C.canais().find((k) => k.id === canal);
        const ptt = VozConfig.get().modo === 'apertar', sil = silenciado();
        const nv = Object.values(presenca).filter((p) => p.canal === canal && p.u !== ME.id && (p.v || p.t)).length + (cam ? 1 : 0) + (tel ? 1 : 0);
        pn.innerHTML = `<div class="vz-top"><div class="vz-t"><b>${esc(c ? c.nome : 'Canal')}</b><span id="vz-st">${esc(estado || 'Conectado')}</span></div><button class="vz-b sair" data-vz="sair">Desligar</button></div>
      <div class="vz-bts"><button class="vz-b${mudo || sil ? ' on' : ''}" data-vz="mutar" aria-pressed="${mudo || sil}" ${sil ? 'disabled' : ''}>${sil ? 'Silenciado' : mudo ? 'Desmutar' : 'Mutar'}</button><button class="vz-b${surdo ? ' on' : ''}" data-vz="surdo" aria-pressed="${surdo}">${surdo ? 'Ouvir de novo' : 'Ensurdecer'}</button></div>
      <div class="vz-bts"><button class="vz-b${cam ? ' liga' : ''}" data-vz="camera">${cam ? 'Desligar câmera' : 'Câmera'}</button>${podeTela() ? `<button class="vz-b${tel ? ' liga' : ''}" data-vz="tela">${tel ? 'Parar tela' : 'Tela'}</button>` : ''}</div>
      <button class="vz-b largo${videoAberto ? ' liga' : ''}" data-vz="videos">${videoAberto ? 'Esconder vídeos' : 'Ver vídeos' + (nv ? ' (' + nv + ')' : '')}</button>
      ${ptt && !sil ? '<button class="vz-b ptt" data-vz="ptt">Segure para falar</button>' : ''}${sil ? '<p class="vz-d">O mestre silenciou você.</p>' : mic ? '' : '<p class="vz-d">Só ouvindo (sem microfone).</p>'}`;
      }
    }
    mini(); desenhaVideos(); marcaFala();
  }
  function mini() {
    const t = $('#topo'); if (!t) return;
    let m = $('#vz-mini');
    if (!canal) { if (m) m.remove(); return; }
    if (!m) { m = document.createElement('span'); m.id = 'vz-mini'; t.append(m); }
    m.innerHTML = `<button data-vz="mutar" class="${mudo || silenciado() ? 'on' : ''}">${mudo || silenciado() ? 'Desmutar' : 'Mutar'}</button><button data-vz="videos">Vídeos</button><button data-vz="sair" class="sair">Desligar</button>`;
  }
  /* painel de vídeos por cima da página */
  function desenhaVideos() {
    let box = $('#vz-vid');
    if (!canal || !videoAberto) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'vz-vid'; box.setAttribute('aria-label', 'Vídeos da chamada'); ($('#principal') || document.body).append(box); }
    const tiles = [];
    if (cam) tiles.push({ ch: ME.id + '|v', u: ME.id, nome: 'Você', stream: cam.stream, eu: 1 });
    if (tel) tiles.push({ ch: ME.id + '|t', u: ME.id, nome: 'Sua tela', stream: tel.stream, eu: 1, tela: 1 });
    for (const p of Object.values(presenca)) {
      if (p.canal !== canal || p.u === ME.id) continue;
      const nm = C.nomeDe(p.u);
      if (p.v) { const r = remotos.get(p.u + '|v'); tiles.push({ ch: p.u + '|v', u: p.u, nome: nm, track: r && r.track, espera: !r }); }
      if (p.t) { const r = remotos.get(p.u + '|t'); const vendo = assistir.has(p.u); tiles.push({ ch: p.u + '|t', u: p.u, nome: 'Tela de ' + nm, track: r && r.track, tela: 1, assistir: !vendo, espera: vendo && !r }); }
    }
    if (foco && !tiles.some((t) => t.ch === foco)) foco = null;
    const sig = tiles.map((t) => t.ch + ':' + (t.track ? t.track.id : '') + (t.assistir ? 'A' : '') + (t.espera ? 'E' : '')).join(',') + '|' + foco;
    if (box.dataset.sig === sig) return; box.dataset.sig = sig;
    box.className = foco ? 'foco' : '';
    box.innerHTML = `<div class="vz-vc"><b>Vídeos</b><button data-vz="vfecha">Fechar</button></div><div class="vz-grade">${tiles.length ? tiles.map((t) => {
      let corpo;
      if (t.assistir) corpo = `<button class="vz-assistir" data-assistir="${esc(t.u)}">Assistir a tela</button>`;
      else if (t.espera) corpo = `<span class="vz-esp">${t.tela ? 'Abrindo a tela…' : 'Câmera ligada'}</span>${t.tela ? '' : `<button class="vz-g" data-foco="${esc(t.ch)}">Ver</button>`}`;
      else corpo = `<video playsinline autoplay muted${t.eu && !t.tela ? ' class="espelho"' : ''}></video><button class="vz-g" data-foco="${esc(t.ch)}">${t.ch === foco ? 'Diminuir' : 'Destaque'}</button>`;
      return `<div class="vz-tile${t.ch === foco ? ' grande' : ''}${t.tela ? ' tela' : ''}" data-u="${esc(t.u)}" data-ch="${esc(t.ch)}">${corpo}<span class="vz-nm">${esc(t.nome)}</span>${t.tela && !t.assistir && !t.eu ? `<button class="vz-g esq" data-parar="${esc(t.u)}">Parar de assistir</button>` : ''}</div>`;
    }).join('') : '<p class="vz-vazio">Ninguém com câmera ou tela ligada. Use os botões Câmera ou Tela.</p>'}</div>`;
    box.querySelectorAll('.vz-tile').forEach((el) => {
      const t = tiles.find((x) => x.ch === el.dataset.ch); const v = el.querySelector('video'); if (!t || !v) return;
      v.srcObject = t.stream || (t.track ? new MediaStream([t.track]) : null); v.play().catch(() => {});
    });
  }
  function popover(u, alvo) {
    const ant = $('#vz-pop'); if (ant) ant.remove();
    const p = pessoa(u), nm = C.nomeDe(u);
    const ehMestre = C.CAMP && C.CAMP.mestre_id === u;
    const ondeEsta = presenca[u] && presenca[u].canal;
    const outros = C.canais().filter((k) => k.id !== ondeEsta && (!k.fechado || (k.permitidos || []).includes(u)));
    const pode = gere() && !ehMestre;
    const d = document.createElement('div'); d.id = 'vz-pop'; d.setAttribute('role', 'dialog');
    d.innerHTML = `<b>${esc(nm)}</b><label>Volume só para você: <span id="vz-pv">${p.v}%</span><input type="range" min="0" max="200" step="5" value="${p.v}" id="vz-vr"></label>
      <label class="chk"><input type="checkbox" id="vz-pm" ${p.m ? 'checked' : ''}>Mutar só para mim</label><div class="bt"><button data-vz="pv100">Volume normal</button><button data-vz="pfecha">Fechar</button></div>
      ${pode ? `<div class="vz-m"><small>Mestre</small><button data-mestre="${mudos.has(u) ? 'liberar' : 'silenciar'}">${mudos.has(u) ? 'Liberar a voz' : 'Silenciar para todos'}</button>
        ${ondeEsta ? `<button data-mestre="tirar">Tirar da chamada</button>${outros.length ? `<div class="vz-mv"><select id="vz-mc" aria-label="Mover para o canal">${outros.map((k) => `<option value="${esc(k.id)}">${esc(k.nome)}</option>`).join('')}</select><button data-mestre="mover">Mover</button></div>` : ''}` : ''}</div>` : ''}`;
    document.body.append(d);
    const r = alvo.getBoundingClientRect(); d.style.left = Math.max(8, Math.min(innerWidth - 268, r.right + 8)) + 'px'; d.style.top = Math.max(8, Math.min(innerHeight - d.offsetHeight - 8, r.top - 20)) + 'px';
    d.querySelector('#vz-vr').oninput = (e) => { salvaPessoa(u, { v: +e.target.value }); d.querySelector('#vz-pv').textContent = e.target.value + '%'; };
    d.querySelector('#vz-vr').onchange = () => desenha();
    d.querySelector('#vz-pm').onchange = (e) => { salvaPessoa(u, { m: e.target.checked }); desenha(); };
    d.addEventListener('click', async (e) => {
      const a = e.target.dataset && e.target.dataset.vz;
      if (a === 'pfecha') d.remove();
      if (a === 'pv100') { salvaPessoa(u, { v: 100 }); d.querySelector('#vz-vr').value = 100; d.querySelector('#vz-pv').textContent = '100%'; desenha(); }
      const m = e.target.dataset && e.target.dataset.mestre;
      if (m) {
        if (m === 'tirar' && window.pergunta && !(await pergunta({ titulo: 'Tirar da chamada?', texto: nm + ' sai do canal (pode entrar de novo).', sim: 'Tirar da chamada' }))) return;
        await mestre(m, u, m === 'mover' ? d.querySelector('#vz-mc').value : null); d.remove();
      }
    });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vz]'); if (b) {
      const a = b.dataset.vz;
      if (a === 'sair') sair(); else if (a === 'mutar') mutar(); else if (a === 'surdo') ensurdecer();
      else if (a === 'camera') camera(); else if (a === 'tela') tela(); else if (a === 'videos') videos(); else if (a === 'vfecha') videos(false);
      return;
    }
    const fo = e.target.closest('[data-foco]'); if (fo) { foco = foco === fo.dataset.foco ? null : fo.dataset.foco; sync(); return; }
    const as = e.target.closest('[data-assistir]'); if (as) { assistir.add(as.dataset.assistir); foco = as.dataset.assistir + '|t'; sync(); return; }
    const pa = e.target.closest('[data-parar]'); if (pa) { assistir.delete(pa.dataset.parar); if (foco === pa.dataset.parar + '|t') foco = null; sync(); return; }
    const pe = e.target.closest('.pessoa[data-u]'); if (pe && pe.dataset.u !== ME.id) { popover(pe.dataset.u, pe); return; }
    const pop = $('#vz-pop'); if (pop && !pop.contains(e.target)) pop.remove();
  });
  // apertar para falar no celular
  const ptt = (v) => (e) => { const b = e.target.closest && e.target.closest('[data-vz=ptt]'); if (!b || !mic) return; e.preventDefault(); mic.apertar(v); b.classList.toggle('on', v); };
  document.addEventListener('pointerdown', ptt(true)); document.addEventListener('pointerup', ptt(false)); document.addEventListener('pointercancel', ptt(false));

  /* atalhos: na casca e dentro da página aberta (o teclado vai para o iframe) */
  function tecla(e) {
    if (!canal) return;
    if (VozConfig.atalho(e, 'mutar') && e.type === 'keydown') { e.preventDefault(); mutar(); }
    else if (VozConfig.atalho(e, 'ensurdecer') && e.type === 'keydown') { e.preventDefault(); ensurdecer(); }
    else if (VozConfig.atalho(e, 'falar') && mic && !e.repeat) {
      const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || (t && t.isContentEditable)) return;
      mic.apertar(e.type === 'keydown');
    }
  }
  addEventListener('keydown', tecla); addEventListener('keyup', tecla);
  const pag = $('#pag');
  function ligaFrame() { try { const w = pag.contentWindow; if (w && !w.__vozTecla) { w.__vozTecla = 1; w.addEventListener('keydown', tecla); w.addEventListener('keyup', tecla); w.addEventListener('blur', () => mic && mic.apertar(false)); } } catch (e) {} }
  if (pag) { pag.addEventListener('load', ligaFrame); ligaFrame(); }

  let cssOk = 0;
  function css() {
    if (cssOk) return; cssOk = 1;
    const s = document.createElement('style');
    s.textContent = `
.canal.ativo .nm{color:#fff}.canal.ativo .nm::before{background:#3f9a4a;border-color:#3f9a4a}
.na{display:flex;flex-direction:column;padding-left:22px}
.pessoa{display:flex;align-items:center;gap:7px;background:none;border:0;color:var(--giz2);padding:3px 6px;border-radius:5px;cursor:pointer;text-align:left;font:400 14px var(--corpo);min-height:30px;flex-wrap:wrap}
.pessoa:hover:not([disabled]){background:#ffffff0f}.pessoa[disabled]{cursor:default;opacity:1}
.pessoa .pav{width:24px;height:24px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:var(--pasta);color:var(--tinta);font:400 12px var(--maq);flex:none;box-shadow:0 0 0 2px transparent;transition:box-shadow .12s}
.pessoa.fala .pav{box-shadow:0 0 0 2px #3f9a4a}
.pessoa .pn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pessoa small{font:400 10px var(--maq);color:#ffffffa0;background:#ffffff14;border-radius:4px;padding:1px 5px;flex:none}
.vz-top{display:flex;align-items:center;gap:8px}.vz-t{flex:1;min-width:0;display:flex;flex-direction:column}.vz-t b{color:#7fd38a;font:500 14px var(--corpo);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vz-t span{font:400 11px var(--maq);opacity:.7}
.vz-bts{display:flex;gap:6px;margin-top:6px}.vz-bts .vz-b{flex:1}
.vz-b{background:#ffffff14;border:0;color:var(--giz2);font:400 13px var(--maq);padding:8px 10px;border-radius:6px;cursor:pointer;min-height:38px}
.vz-b.on{background:#b3412e;color:#fff}.vz-b.liga{background:#2f6aa3;color:#fff}.vz-b.sair{background:#7a2a20;color:#fff}.vz-b.largo{width:100%;margin-top:6px}.vz-b[disabled]{opacity:.8;cursor:default}
.vz-b.ptt{width:100%;margin-top:6px;user-select:none;-webkit-user-select:none;touch-action:none}.vz-b.ptt.on{background:#3f9a4a}
.vz-d{margin:6px 0 0;font-size:12px;opacity:.7}
#vz-mini{display:flex;gap:6px}#vz-mini button.on{background:#b3412e;color:#fff}#vz-mini button.sair{background:#7a2a20;color:#fff}
#vz-pop{position:fixed;z-index:45;width:260px;background:var(--papel2);color:var(--tinta);border-radius:6px;padding:14px;box-shadow:0 14px 30px #000a;display:flex;flex-direction:column;gap:10px}
#vz-pop label{display:flex;flex-direction:column;gap:4px;font:400 13px var(--maq);color:var(--tinta2)}#vz-pop .chk{flex-direction:row;align-items:center;gap:8px;color:var(--tinta)}
#vz-pop input[type=range]{accent-color:var(--carimbo)}#vz-pop .bt{display:flex;gap:6px;justify-content:flex-end}
#vz-pop button{background:var(--papel3);color:var(--tinta);border:0;border-radius:4px;padding:8px 10px;font:400 13px var(--maq);cursor:pointer}
#vz-pop .vz-m{display:flex;flex-direction:column;gap:6px;border-top:1px solid #7a705d44;padding-top:8px}#vz-pop .vz-m small{font:400 11px var(--maq);letter-spacing:.12em;text-transform:uppercase;color:var(--tinta2)}
#vz-pop .vz-mv{display:flex;gap:6px}#vz-pop select{flex:1;min-width:0;background:transparent;border:0;border-bottom:2px solid #7a705d59;font:500 14px var(--corpo);color:var(--caneta)}
#vz-vid{position:absolute;right:10px;top:10px;bottom:10px;width:min(420px,46%);z-index:15;background:#0d1110ee;border:1px solid #ffffff1f;border-radius:10px;display:flex;flex-direction:column;box-shadow:0 18px 40px #000a;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
#vz-vid.foco{width:min(980px,calc(100% - 20px))}
.vz-vc{display:flex;align-items:center;gap:8px;padding:8px 10px}.vz-vc b{flex:1;font:400 14px var(--maq);letter-spacing:.08em}
.vz-vc button,.vz-g,.vz-assistir{background:#ffffff1a;border:0;color:#fff;font:400 12px var(--maq);padding:6px 10px;border-radius:5px;cursor:pointer}
.vz-grade{flex:1;overflow:auto;padding:0 10px 10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;align-content:start}
.vz-tile{position:relative;aspect-ratio:4/3;background:#000;border-radius:8px;overflow:hidden;box-shadow:0 0 0 2px transparent;transition:box-shadow .12s;display:grid;place-items:center}
.vz-tile.tela{aspect-ratio:16/9}.vz-tile.fala{box-shadow:0 0 0 3px #3f9a4a}
.vz-tile.grande{grid-column:1/-1;aspect-ratio:16/9}
.vz-tile video{width:100%;height:100%;object-fit:contain;background:#000}.vz-tile video.espelho{transform:scaleX(-1)}
.vz-nm{position:absolute;left:6px;bottom:6px;background:#000a;color:#fff;font:400 12px var(--corpo);padding:2px 7px;border-radius:4px;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vz-g{position:absolute;right:6px;bottom:6px}.vz-g.esq{right:auto;left:6px;top:6px;bottom:auto}
.vz-esp{color:#ffffffaa;font:400 12px var(--maq);padding:10px;text-align:center}
.vz-vazio{grid-column:1/-1;opacity:.7;font-size:14px}
@media (max-width:760px){#vz-vid,#vz-vid.foco{left:6px;right:6px;top:6px;bottom:6px;width:auto}.vz-grade{grid-template-columns:repeat(2,1fr)}}`;
    document.head.append(s);
  }

  window.Chamada = { entrar, sair: () => sair(), mutar, ensurdecer, camera, tela, videos, desenha, sync, mudos: carregaMudos, comando,
    estado: () => ({ canal, sessao, mudo, surdo, silenciado: silenciado(), remotos: [...remotos.keys()], conexao: pc && pc.connectionState, faixaMic, cam: cam && cam.nome, tela: tel && tel.nomeV, videoAberto, foco }) };
  desenha();
})();
