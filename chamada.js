/* chamada.js — chamada de voz da campanha (etapa D, 11/12/2026). Roda na casca (campanha.html), por isso
   continua ao trocar de página. Áudio pelo SFU da Cloudflare, sempre pela função "voz" do Supabase
   (a chave fica lá). Quem está em cada canal vem da presença do canal privado voz:<campanha>.

   Window.Chamada: entrar(canal), sair(), mutar(), ensurdecer(), desenha(), sync()
   Tudo que vem da presença é texto (esc) e só é usado se tiver o formato esperado. */
(function () {
  const C = window.CASCA; if (!C) return;
  const { db, ME } = C;
  const SUPA = 'https://riltokltdqpccckpqmal.supabase.co';
  const MAX = 10;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s) => document.querySelector(s);
  const SESSAO = /^[A-Za-z0-9_-]{8,100}$/, NOME = /^[A-Za-z0-9_-]{1,80}$/, UUID = /^[0-9a-f-]{36}$/i;

  // estado
  let canal = null, sessao = null, pc = null, mic = null, faixaMic = null, mudo = false, surdo = false, mudoAntes = false;
  let fila = Promise.resolve(), pingT = 0, falaT = 0, reconT = 0, saindo = false, estado = '', tentativas = 0;
  const remotos = new Map(); // uid -> {sessao, nome, mid, track, el, src, gain, ana, fala}
  let master = null, presenca = {};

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
      const er = new Error(msg); er.op = op; throw er;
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
    for (const [u, r] of remotos) if (r.gain) { const p = pessoa(u); r.gain.gain.value = p.m ? 0 : p.v / 100; }
  }
  VozConfig.aoMudar(() => { aplicaVolumes(); if (master) saida(); });
  function ligaAudio(u, track) {
    const ac = saida(), ms = new MediaStream([track]);
    const el = new Audio(); el.muted = true; el.srcObject = ms; el.play().catch(() => {}); // Chrome só entrega o som ao Web Audio com um <audio> ligado
    const src = ac.createMediaStreamSource(ms), gain = ac.createGain(), ana = ac.createAnalyser(); ana.fftSize = 512;
    src.connect(ana); src.connect(gain); gain.connect(master);
    return { el, src, gain, ana };
  }
  function desligaAudio(r) { try { r.src && r.src.disconnect(); r.gain && r.gain.disconnect(); } catch (e) {} if (r.el) { r.el.pause(); r.el.srcObject = null; } }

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
  async function publicaMic() {
    if (!mic || !pc) return;
    const t = mic.saida.getAudioTracks()[0]; if (!t) return;
    const tr = pc.addTransceiver(t, { direction: 'sendonly' });
    const of = await pc.createOffer(); await pc.setLocalDescription(of);
    const nome = ME.id.slice(0, 8) + '-a-' + Math.random().toString(36).slice(2, 10);
    const r = await api('enviar', { sessao, sdp: pc.localDescription.sdp, faixas: [{ mid: tr.mid, nome }] });
    if (!r.sessionDescription) throw new Error('O servidor de voz não respondeu.');
    await pc.setRemoteDescription(r.sessionDescription);
    faixaMic = nome;
  }
  async function puxa(lista) { // lista: [{u, sessao, nome}]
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
      const ant = remotos.get(x.u); if (ant) desligaAudio(ant);
      remotos.set(x.u, Object.assign({ sessao: x.sessao, nome: x.nome, mid: t.mid, track: tr.receiver.track, fala: false }, ligaAudio(x.u, tr.receiver.track)));
    });
    aplicaVolumes();
  }
  async function fecha(us) {
    const mids = [];
    for (const u of us) { const r = remotos.get(u); if (!r) continue; desligaAudio(r); remotos.delete(u); if (r.mid) mids.push(r.mid); }
    if (!mids.length || !pc) return;
    pc.getTransceivers().forEach((t) => { if (mids.includes(t.mid)) try { t.stop(); } catch (e) {} });
    const of = await pc.createOffer(); await pc.setLocalDescription(of);
    const r = await api('fechar', { sessao, mids, sdp: pc.localDescription.sdp });
    if (r.sessionDescription) await pc.setRemoteDescription(r.sessionDescription);
  }

  /* ---- presença ---- */
  function lePresenca() {
    let st = {}; try { st = (C.canalRt() && C.canalRt().presenceState()) || {}; } catch (e) {}
    const out = {};
    for (const k of Object.keys(st).slice(0, 200)) {
      const p = (st[k] || [])[0]; if (!p || typeof p !== 'object') continue;
      const u = String(p.u || k); if (!UUID.test(u) || !UUID.test(String(p.canal || ''))) continue;
      out[u] = { u, canal: String(p.canal), sessao: SESSAO.test(String(p.sessao || '')) ? String(p.sessao) : null,
        a: NOME.test(String(p.a || '')) ? String(p.a) : null, mudo: !!p.mudo, surdo: !!p.surdo };
    }
    return out;
  }
  function anuncia() {
    const ch = C.canalRt(); if (!ch) return;
    if (!canal) { try { ch.untrack(); } catch (e) {} return; }
    ch.track({ u: ME.id, canal, sessao, a: faixaMic, mudo, surdo }).catch(() => {});
  }
  function sync() {
    presenca = lePresenca();
    if (canal && sessao && pc) {
      const aqui = Object.values(presenca).filter((p) => p.canal === canal && p.u !== ME.id && p.sessao && p.a);
      const novos = aqui.filter((p) => { const r = remotos.get(p.u); return !r || r.sessao !== p.sessao || r.nome !== p.a; });
      const sairam = [...remotos.keys()].filter((u) => { const p = presenca[u]; return !p || p.canal !== canal || !p.sessao || !p.a || (remotos.get(u).sessao !== p.sessao || remotos.get(u).nome !== p.a); });
      if (sairam.length) emFila(() => fecha(sairam)).catch(() => {});
      if (novos.length) emFila(() => puxa(novos.map((p) => ({ u: p.u, sessao: p.sessao, nome: p.a }))).catch((e) => C.toast('Não consegui ouvir alguém: ' + e.message)));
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
    if (mic) mic.mutar(mudo || surdo);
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
    try {
      const u = await api('ping', { sessao, aud: remotos.size, vid: 0, tela: 0 });
      if (u && Number(u.gb) >= Number(u.limite || 800)) { C.toast('O limite grátis de chamadas deste mês acabou.'); sair(); }
    } catch (e) { if (/encerrada/i.test(e.message)) reconectar(); }
  }
  function limpaConexao() {
    for (const r of remotos.values()) desligaAudio(r); remotos.clear();
    if (pc) { try { pc.close(); } catch (e) {} pc = null; }
    faixaMic = null; fila = Promise.resolve();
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
    if (!trocando) { if (mic) { mic.fechar(); mic = null; } VozConfig.som('sair'); }
    anuncia(); desenha();
    if (s) await api('sair', { sessao: s }).catch(() => {});
  }
  addEventListener('online', () => { if (canal && (!pc || pc.connectionState !== 'connected')) reconectar(); });
  addEventListener('pagehide', () => {
    if (!sessao) return;
    // a página está fechando: avisa sem esperar resposta
    try {
      const tk = (db.auth && db.auth._ultimoToken) || '';
      fetch(SUPA + '/functions/v1/voz', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: JSON.stringify({ op: 'sair', sessao }) }).catch(() => {});
    } catch (e) {}
  });
  db.auth.getSession().then(({ data }) => { db.auth._ultimoToken = data && data.session && data.session.access_token; }).catch(() => {});
  db.auth.onAuthStateChange((_e, s) => { db.auth._ultimoToken = s && s.access_token; });

  /* ---- mutar e ensurdecer ---- */
  function mutar(forca) {
    if (!canal) return;
    if (surdo) { surdo = false; mudo = false; }
    else mudo = typeof forca === 'boolean' ? forca : !mudo;
    if (mic) mic.mutar(mudo || surdo);
    aplicaVolumes(); anuncia(); desenha(); VozConfig.som(mudo ? 'mutar' : 'desmutar');
  }
  function ensurdecer() {
    if (!canal) return;
    if (!surdo) { mudoAntes = mudo; surdo = true; mudo = true; } else { surdo = false; mudo = mudoAntes; }
    if (mic) mic.mutar(mudo || surdo);
    aplicaVolumes(); anuncia(); desenha(); VozConfig.som(surdo ? 'ensurdecer' : 'desmutar');
  }

  /* ---- quem está falando ---- */
  const buf = new Uint8Array(512);
  function falando() {
    let mudou = false;
    for (const r of remotos.values()) {
      if (!r.ana) continue; r.ana.getByteTimeDomainData(buf);
      let m = 0; for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128));
      const f = m > 6; if (f !== r.fala) { r.fala = f; mudou = true; }
    }
    const eu = !!(mic && canal && mic.falando());
    if (eu !== falando.eu) { falando.eu = eu; mudou = true; }
    if (mudou) marcaFala();
  }
  falaT = setInterval(falando, 120);
  function marcaFala() {
    document.querySelectorAll('.pessoa[data-u]').forEach((el) => {
      const u = el.dataset.u; const f = u === ME.id ? falando.eu : !!(remotos.get(u) && remotos.get(u).fala);
      el.classList.toggle('fala', f);
    });
    try { const fr = $('#pag').contentWindow; if (fr && fr.dispatchEvent) fr.dispatchEvent(new fr.CustomEvent('voz-fala', { detail: falantes() })); } catch (e) {}
  }
  const falantes = () => [...remotos.entries()].filter(([, r]) => r.fala).map(([u]) => u).concat(falando.eu ? [ME.id] : []);

  /* ---- tela ---- */
  function status(t) { estado = t; const s = $('#vz-st'); if (s) s.textContent = t || (canal ? 'Conectado' : ''); }
  function desenha() {
    css();
    // pessoas embaixo de cada canal
    const P = Object.values(presenca);
    if (canal && !P.some((p) => p.u === ME.id)) P.push({ u: ME.id, canal, mudo, surdo });
    document.querySelectorAll('#canais [data-quem]').forEach((box) => {
      const id = box.dataset.quem;
      const L = P.filter((p) => p.canal === id).map((p) => p.u === ME.id ? Object.assign({}, p, { mudo, surdo, canal }) : p)
        .filter((p) => p.u !== ME.id || canal === id);
      box.innerHTML = L.map((p) => {
        const nm = C.nomeDe(p.u), f = C.PERF[p.u] && C.PERF[p.u].foto, eu = p.u === ME.id, pp = pessoa(p.u);
        const tags = [p.surdo ? 'surdo' : p.mudo ? 'mudo' : '', !eu && pp.m ? 'mutado por você' : '', !eu && !pp.m && pp.v !== 100 ? pp.v + '%' : ''].filter(Boolean);
        return `<button class="pessoa" data-u="${esc(p.u)}" ${eu ? 'disabled' : ''} title="${eu ? 'Você' : 'Volume de ' + esc(nm)}">${Mesa.avatar(nm, f, 'pav')}<span class="pn">${esc(nm)}</span>${tags.map((t) => `<small>${esc(t)}</small>`).join('')}</button>`;
      }).join('');
      const cl = box.previousElementSibling; if (cl) cl.classList.toggle('ativo', canal === id);
    });
    marcaFala();
    // painel da chamada
    const pn = $('#chamada'); if (!pn) return;
    if (!canal) { pn.innerHTML = ''; mini(); return; }
    const c = C.canais().find((k) => k.id === canal);
    const ptt = VozConfig.get().modo === 'apertar';
    pn.innerHTML = `<div class="vz-top"><div class="vz-t"><b>${esc(c ? c.nome : 'Canal')}</b><span id="vz-st">${esc(estado || 'Conectado')}</span></div><button class="vz-b sair" data-vz="sair">Desligar</button></div>
      <div class="vz-bts"><button class="vz-b${mudo ? ' on' : ''}" data-vz="mutar" aria-pressed="${mudo}">${mudo ? 'Desmutar' : 'Mutar'}</button><button class="vz-b${surdo ? ' on' : ''}" data-vz="surdo" aria-pressed="${surdo}">${surdo ? 'Ouvir de novo' : 'Ensurdecer'}</button></div>
      ${ptt ? '<button class="vz-b ptt" data-vz="ptt">Segure para falar</button>' : ''}${mic ? '' : '<p class="vz-d">Só ouvindo (sem microfone).</p>'}`;
    mini();
  }
  function mini() {
    const t = $('#topo'); if (!t) return;
    let m = $('#vz-mini');
    if (!canal) { if (m) m.remove(); return; }
    if (!m) { m = document.createElement('span'); m.id = 'vz-mini'; t.append(m); }
    m.innerHTML = `<button data-vz="mutar" class="${mudo ? 'on' : ''}">${mudo ? 'Desmutar' : 'Mutar'}</button><button data-vz="sair" class="sair">Desligar</button>`;
  }
  function popover(u, alvo) {
    const ant = $('#vz-pop'); if (ant) ant.remove();
    const p = pessoa(u), nm = C.nomeDe(u);
    const d = document.createElement('div'); d.id = 'vz-pop'; d.setAttribute('role', 'dialog');
    d.innerHTML = `<b>${esc(nm)}</b><label>Volume só para você: <span id="vz-pv">${p.v}%</span><input type="range" min="0" max="200" step="5" value="${p.v}" id="vz-vr"></label>
      <label class="chk"><input type="checkbox" id="vz-pm" ${p.m ? 'checked' : ''}>Mutar só para mim</label><div class="bt"><button data-vz="pv100">Volume normal</button><button data-vz="pfecha">Fechar</button></div>`;
    document.body.append(d);
    const r = alvo.getBoundingClientRect(); d.style.left = Math.max(8, Math.min(innerWidth - 268, r.right + 8)) + 'px'; d.style.top = Math.max(8, Math.min(innerHeight - 190, r.top - 20)) + 'px';
    d.querySelector('#vz-vr').oninput = (e) => { salvaPessoa(u, { v: +e.target.value }); d.querySelector('#vz-pv').textContent = e.target.value + '%'; };
    d.querySelector('#vz-vr').onchange = () => desenha();
    d.querySelector('#vz-pm').onchange = (e) => { salvaPessoa(u, { m: e.target.checked }); desenha(); };
    d.addEventListener('click', (e) => { const a = e.target.dataset && e.target.dataset.vz; if (a === 'pfecha') d.remove(); if (a === 'pv100') { salvaPessoa(u, { v: 100 }); d.querySelector('#vz-vr').value = 100; d.querySelector('#vz-pv').textContent = '100%'; desenha(); } });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vz]'); if (b) {
      const a = b.dataset.vz;
      if (a === 'sair') sair(); else if (a === 'mutar') mutar(); else if (a === 'surdo') ensurdecer();
      return;
    }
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
.pessoa{display:flex;align-items:center;gap:7px;background:none;border:0;color:var(--giz2);padding:3px 6px;border-radius:5px;cursor:pointer;text-align:left;font:400 14px var(--corpo);min-height:30px}
.pessoa:hover:not([disabled]){background:#ffffff0f}.pessoa[disabled]{cursor:default;opacity:1}
.pessoa .pav{width:24px;height:24px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:var(--pasta);color:var(--tinta);font:400 12px var(--maq);flex:none;box-shadow:0 0 0 2px transparent;transition:box-shadow .12s}
.pessoa.fala .pav{box-shadow:0 0 0 2px #3f9a4a}
.pessoa .pn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pessoa small{font:400 10px var(--maq);color:#ffffffa0;background:#ffffff14;border-radius:4px;padding:1px 5px;flex:none}
.vz-top{display:flex;align-items:center;gap:8px}.vz-t{flex:1;min-width:0;display:flex;flex-direction:column}.vz-t b{color:#7fd38a;font:500 14px var(--corpo);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vz-t span{font:400 11px var(--maq);opacity:.7}
.vz-bts{display:flex;gap:6px;margin-top:6px}.vz-bts .vz-b{flex:1}
.vz-b{background:#ffffff14;border:0;color:var(--giz2);font:400 13px var(--maq);padding:8px 10px;border-radius:6px;cursor:pointer;min-height:38px}
.vz-b.on{background:#b3412e;color:#fff}.vz-b.sair{background:#7a2a20;color:#fff}.vz-b.ptt{width:100%;margin-top:6px;user-select:none;-webkit-user-select:none;touch-action:none}.vz-b.ptt.on{background:#3f9a4a}
.vz-d{margin:6px 0 0;font-size:12px;opacity:.7}
#vz-mini{display:flex;gap:6px}#vz-mini button.on{background:#b3412e;color:#fff}#vz-mini button.sair{background:#7a2a20;color:#fff}
#vz-pop{position:fixed;z-index:45;width:260px;background:var(--papel2);color:var(--tinta);border-radius:6px;padding:14px;box-shadow:0 14px 30px #000a;display:flex;flex-direction:column;gap:10px}
#vz-pop label{display:flex;flex-direction:column;gap:4px;font:400 13px var(--maq);color:var(--tinta2)}#vz-pop .chk{flex-direction:row;align-items:center;gap:8px;color:var(--tinta)}
#vz-pop input[type=range]{accent-color:var(--carimbo)}#vz-pop .bt{display:flex;gap:6px;justify-content:flex-end}
#vz-pop button{background:var(--papel3);color:var(--tinta);border:0;border-radius:4px;padding:8px 10px;font:400 13px var(--maq);cursor:pointer}`;
    document.head.append(s);
  }

  window.Chamada = { entrar, sair: () => sair(), mutar, ensurdecer, desenha, sync, estado: () => ({ canal, sessao, mudo, surdo, remotos: [...remotos.keys()], conexao: pc && pc.connectionState, faixaMic }) };
  desenha();
})();
