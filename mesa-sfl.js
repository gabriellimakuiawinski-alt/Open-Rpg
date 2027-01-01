/* mesa-sfl.js — Search For Light na mesa (livro do Jogador V1.2, 08/12/2026).
   Regras: sfl-motor.js (as mesmas da ficha). Banco: etapa 31 (sfl_acoes e funções sfl_*).
   - Painel do token (menu do token): recursos, alvo, atacar, poderes, perícia, recarregar.
   - Botão "SFL" (canto de cima): ações para responder (reação do alvo, Infecção 10, pedido de teste),
     as minhas ações esperando e, para o mestre, cena, rodada, Alerta, dia e hora, base, reputação,
     pedir teste, teste em grupo e criar infectado.
   O canal da mesa só avisa ("algo mudou"); o que vale vem do banco (sfl_acoes e personagens). */
(function () {
  'use strict';
  if (typeof sb === 'undefined' || !window.SIS || !SIS.sfl || !SIS.sflm) return;
  const R = SIS.sfl, M = SIS.sflm, BS = SIS.sflb, n0 = SIS.n0;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sinal = v => (v >= 0 ? '+' : '') + v;
  const ativo = () => typeof SISM !== 'undefined' && SISM === 'sfl' && typeof MESA !== 'undefined' && MESA && MESA.campanha_id;
  let CAMP = null, ACOES = [], ALVO = {}, OPC = {}, ABERTO = false, VISTO = new Set(), DTS = {};
  const FORM = { tp: 'Atletismo', tdt: 15, toc: false, tf: new Set(), it: 'comum', in: '', ii: '' };   /* o painel redesenha: guarda o que o mestre escolheu */
  document.addEventListener('input', e => { const el = e.target; if (!el.closest || !el.closest('#sflpn')) return; const ds = el.dataset;
    if ('sflTp' in ds) FORM.tp = el.value; if ('sflTdt' in ds) FORM.tdt = n0(el.value); if ('sflToc' in ds) FORM.toc = el.checked; if ('sflIt' in ds) FORM.it = el.value; if ('sflIn' in ds) FORM.in = el.value; if ('sflIi' in ds) FORM.ii = el.value;
    if ('sflTf' in ds) { el.checked ? FORM.tf.add(ds.sflTf) : FORM.tf.delete(ds.sflTf) } }, true);
  document.addEventListener('change', e => { const el = e.target; if (el.closest && el.closest('#sflpn') && el.type == 'checkbox') el.dispatchEvent(new Event('input', { bubbles: true })) }, true);
  const T = () => M.relogio(CAMP);
  const zonaUV = t => { const z=((CAMP&&CAMP.config||{}).sfl||{}).zonaUV; return !!(z&&z.cena===S.cur&&t&&Math.hypot(Number(t.x)-z.x,Number(t.y)-z.y)<=z.r) };
  const uvFicha = id => T().uv || S.tok.some(t=>t.pj===id&&zonaUV(t));
  const ehMestre = () => !!CAMP && CAMP.mestre_id === ME.id;
  const meu = p => !!p && p.user_id === ME.id;
  const ficha = (id, dados) => { const p = PERS.get(id); const d = dados || (p && p.dados); if (!d) return null; const f = structuredClone(d); f.id = id; f.nome = (p && p.nome) || f.nome || ''; R.aplicar(f); return f };
  const podeFicha = id => { const p = PERS.get(id); return !!p && (GER || meu(p)) };
  const nomeTok = id => { const t = S.tok.find(x => x.id == id); return t ? t.n : '' };
  const nomeFicha = id => { const p = PERS.get(id); return p ? p.nome || 'Personagem' : '' };
  async function fresca(id) { const r = await sb.from('personagens').select('id,user_id,nome,npc,privada,dados').eq('id', id).maybeSingle();
    if (r.data) { const o = PERS.get(id); if (o) { o.dados = r.data.dados; o.inv = (r.data.dados || {}).inv } else PERS.set(id, Object.assign({}, r.data, { inv: (r.data.dados || {}).inv })) } return r.data }
  /* o aviso da mesa mostra texto puro: tira as marcas e desfaz o escape */
  const aviso = m => toast(String(m ?? '').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  const publica = html => { try { logm(html) } catch (e) {} };
  const avisa = () => { try { NUCLEO.envia('sfl', { a: 1 }) } catch (e) {} };

  /* ---------- campanha (relógio, Alerta, base, reputação) ---------- */
  async function carregaCamp() { if (!ativo()) return; const r = await sb.from('campanhas').select('id,mestre_id,config').eq('id', MESA.campanha_id).maybeSingle(); if (r.data) CAMP = r.data }
  async function mudaCamp(fn, txt) {
    if (!ehMestre()) { aviso('Só o mestre da campanha muda isso.'); return }
    const r = await sb.from('campanhas').select('config').eq('id', CAMP.id).maybeSingle(); if (r.error || !r.data) { aviso('Não consegui ler a campanha.'); return }
    const c = r.data.config && typeof r.data.config == 'object' ? r.data.config : {}; c.sfl = c.sfl && typeof c.sfl == 'object' ? c.sfl : {}; fn(c.sfl);
    const u = await sb.from('campanhas').update({ config: c }).eq('id', CAMP.id); if (u.error) { aviso('Não consegui salvar: ' + esc(u.error.message)); return }
    CAMP.config = c; if (txt) publica(txt); avisa(); painel(); try { ui() } catch (e) {}
  }

  /* ---------- ações pendentes ---------- */
  async function carregaAcoes() {
    if (!ativo()) return;
    const r = await sb.from('sfl_acoes').select('*').eq('campanha_id', MESA.campanha_id).eq('estado', 'pendente').order('criado');
    if (r.error) { ACOES = []; return } ACOES = r.data || [];
    if (ehMestre()) { const ids = ACOES.filter(a => a.tipo == 'teste').map(a => a.id); if (ids.length) { const q = await sb.from('sfl_acoes_dt').select('acao_id,dt').in('acao_id', ids); (q.data || []).forEach(x => DTS[x.acao_id] = x.dt) } }
    const minhas = ACOES.filter(paraMim); const novas = minhas.filter(a => !VISTO.has(a.id)); minhas.forEach(a => VISTO.add(a.id));
    if (novas.length && !ABERTO) { ABERTO = true; aviso('Search For Light: ' + novas.length + ' ação(ões) para você responder.') }
    botao(); painel();
  }
  /* devo responder esta ação? (alvo é minha ficha, ou sou o mestre e o alvo é NPC, token sem ficha ou o jogador não está) */
  function paraMim(a) {
    if (a.tipo == 'cura') return false;
    if (a.tipo == 'transformacao') return true;
    const p = a.alvo ? PERS.get(a.alvo) : null;
    if (p && meu(p)) return true;
    return ehMestre() && (!a.alvo || !p || p.npc || p.user_id == ME.id);
  }
  /* o mestre pode decidir pelo jogador ausente (aparece na lista, sem contar no aviso) */
  const mestrePode = a => (a.tipo == 'ataque' || a.tipo == 'poder') && ehMestre();

  /* ---------- painel do token (menu do token) ---------- */
  function painelToken(t) {
    if (!ativo() || !t) return '';
    const p = t.pj && PERS.get(t.pj); const f = p && p.dados ? ficha(t.pj) : null;
    if (!f) return GER ? `<section data-sfl-token><h5>Search For Light</h5><p class="m">Token sem ficha: ataques contra ele ficam com o mestre (comum: acerta com 10 ou mais). Vida ${n0(t.hp)}/${n0(t.pv)}.</p></section>` : '';
    if (!podeFicha(t.pj)) return '';
    const D = R.derivar(f), s = f.sfl, Tt = T(), st = id => f.stats.find(x => x.id == id) || { cur: 0, max: 0 };
    const alvos = S.tok.filter(x => x.id != t.id && (GER || !x.hid));
    const alvo = ALVO[t.id] && alvos.some(x => x.id == ALVO[t.id]) ? ALVO[t.id] : '';
    const armas = [R.PUNHOS(f)].concat(f.inv.items.filter(it => it.tipo == 'arma' && !it.quebrada && R.qtdDe(it) > 0 && (it.pronto || it.virtual)));
    const pod = M.poderesDe(f, D).filter(x => x.teste == 'ataque' || x.cura || x.levanta || x.teste == 'mente' || x.teste == 'livre');
    const op = (k, l) => `<button class="${OPC[k] ? 'on' : ''}" data-sfl-opc="${k}" style="width:auto">${l}</button>`;
    const cond = (s.cond || []).map(M.condTxt).join(', ');
    const inf = n0(st('inf').cur);
    return `<section data-sfl-token><h5>Search For Light · ${esc(p.nome || t.n)}</h5>
<div class="m">Vida ${n0(st('pv').cur)}/${n0(st('pv').max)} · Fôlego ${n0(st('pe').cur)}/${n0(st('pe').max)} · Medo ${n0(st('medo').cur)} · Infecção ${inf} (${esc(D.faixa[1])}) · Armadura ${D.armadura} · ${D.mov} m${cond ? ' · ' + esc(cond) : ''}</div>
<div class="q"><label class="m" style="flex:1">Alvo <select data-sfl-alvo style="width:100%"><option value="">— escolha —</option>${alvos.map(x => `<option value="${x.id}" ${x.id == alvo ? 'selected' : ''}>${esc(x.n)}${x.hid ? ' (escondido)' : ''}</option>`).join('')}</select></label></div>
<div class="q" style="flex-wrap:wrap">${op('mira', 'Mirando')}${op('furtivo', 'Furtivo')}${op('correu', 'Correu')}${op('rajada', 'Rajada')}${R.tem(f, 'Pancada pesada') ? op('pancada', 'Pancada') : ''}</div>
${armas.map(it => { const g = M.golpe(f, it, Object.assign({}, OPC), Tt), m = M.municaoDe(it);
  const mt = !m ? '' : m.tipo == 'proprio' ? ' · ' + R.qtdDe(it) : m.cap && !m.arco ? ' · ' + n0(it.carga) + '/' + m.cap : ' · reserva ' + M.reserva(f, m.nome);
  return `<div class="q" style="align-items:center"><span class="m" style="flex:1">${esc(it.n)} (${g.dados}d20 ${sinal(g.bonus)} · ${esc(it.arma ? it.arma.dano : '')}${mt})</span><button data-sfl-atk="${it.virtual ? 'punhos' : esc(it.id || '')}" style="width:auto">Atacar</button>${m && m.cap && !m.arco ? `<button data-sfl-rec="${esc(it.id || '')}" style="width:auto">Recarregar</button>` : ''}</div>` }).join('')}
${pod.length ? '<h5>Poderes</h5>' + pod.map(x => `<div class="q" style="align-items:center"><span class="m" style="flex:1">${esc(x.n)} (Infecção +${x.custo})</span><button data-sfl-pod="${esc(x.n)}" style="width:auto">Usar</button></div>`).join('') : ''}
${M.hpAprovada(f) ? `<div class="q" style="align-items:center"><span class="m" style="flex:1">${esc(s.hp.nome)} (própria, +${M.hpCusto(s.hp)})</span><button data-sfl-hp="1" style="width:auto">Usar</button></div>` : ''}
<div class="q"><select data-sfl-per style="flex:1;min-width:0">${f.skills.map(k => `<option>${esc(k.n)}</option>`).join('')}</select><input type="number" data-sfl-dt placeholder="DT" min="0" max="40" style="width:60px"><button data-sfl-acao="pericia" style="width:auto">Rolar</button></div>
<div class="q">${GER ? `<button data-sfl-acao="descontrole" style="width:auto">Descontrole</button><button data-sfl-acao="dano" style="width:auto">Dano/cura</button>` : ''}<a class="m" href="ficha.html?id=${encodeURIComponent(t.pj)}" target="_blank" rel="noopener" style="align-self:center">Abrir ficha completa</a></div></section>`;
  }

  /* ---------- ataque e poder com alvo ---------- */
  const efUso = (k, Tt) => ({ uso: k, v: { c: Tt.cena, s: Tt.sessao, d: Tt.dia, r:Tt.rodada } });
  function municao(f, it, g) {
    const m = g.mun, ef = [], n = g.ataques > 1 && m && m.rajada ? 2 : 1, Tt = T();
    if (!m || it.virtual) return { ok: true, ef };
    if (m.tipo == 'proprio') { if (R.qtdDe(it) < 1) return { ok: false, txt: 'Acabou.' }; ef.push({ item: it.id, qtd: -1 }); return { ok: true, ef, txt: m.recupera ? ' (recuperável depois da luta)' : '' } }
    const pilhas = f.inv.items.filter(x => x.tipo == 'municao' && R.norm(x.n).startsWith(R.norm(m.nome).slice(0, 12)) && R.qtdDe(x) > 0 && x.id);
    const tira = q => { for (const x of pilhas) { if (q <= 0) break; const u = Math.min(q, R.qtdDe(x)); ef.push({ item: x.id, qtd: -u }); q -= u } };
    if (m.combustivel) { if (M.usado(f, 'comb:' + it.id, 'cena', Tt)) return { ok: true, ef }; if (M.reserva(f, m.nome) < 1) return { ok: false, txt: 'Sem combustível.' }; tira(1); ef.push(efUso('comb:' + it.id, Tt)); return { ok: true, ef } }
    if (m.arco || !m.cap) { if (M.reserva(f, m.nome) < n) return { ok: false, txt: 'Sem ' + (m.arco ? 'flechas' : 'munição') + '.' }; tira(n); return { ok: true, ef } }
    if (n0(it.carga) < n) return { ok: false, txt: 'Pente vazio: recarregue.' };
    ef.push({ item: it.id, carga: n0(it.carga) - n }); return { ok: true, ef };
  }
  async function agir(t, itId, poderN, hp) {
    const alvoId = ALVO[t.id], at = S.tok.find(x => x.id == alvoId);
    await Promise.all([carregaCamp(), fresca(t.pj)]); const f = ficha(t.pj); if (!f) return;
    const Tt = {...T(),uv:uvFicha(t.pj)}, antes = JSON.stringify(f.stats), usosAntes = JSON.parse(JSON.stringify(f.sfl.usos || {})), ef = [];
    let poder = null, u = null, nome = esc(nomeFicha(t.pj) || t.n);
    if(!poderN && !hp){const trava=M.impedimento(f,Tt,"acao");if(trava){aviso(trava);return}}
    if (poderN || hp) {
      u = hp ? M.usarHP(f, Tt) : M.usarPoder(f, poderN, Tt); if (!u.ok) { aviso(esc(u.msg.join(' '))); return }
      poder = hp ? u.poder : u.poder; ef.push({ uso: 'poderCena', v: { c: Tt.cena, s: Tt.sessao, d: Tt.dia } });
      ['pv', 'pe', 'medo', 'inf'].forEach(id => { const a = (JSON.parse(antes).find(x => x.id == id) || {}).cur, b = (f.stats.find(x => x.id == id) || {}).cur; if (n0(b) != n0(a)) ef.push({ st: id, d: n0(b) - n0(a) }) });
      Object.entries(f.sfl.usos || {}).forEach(([k, v]) => { if (JSON.stringify(usosAntes[k]) != JSON.stringify(v)) ef.push({ uso: k, v }) });
      if (u.alerta) avisaAlerta(u.alerta, nome);
    }
    if (u && u.perdeRodada) {
      const q=await sb.rpc('sfl_ajustar',{p_ficha:t.pj,p_efeitos:ef}); if(q.error){aviso(esc(q.error.message));return}
      publica(nome+': '+esc(u.msg.join(' · '))); await fresca(t.pj); avisa(); ui(); return;
    }
    const msgPoder = u ? `${nome} usa <b>${esc(poder.n)}</b>: Infecção ${u.antes} → ${u.depois}${u.msg.length ? ' · ' + esc(u.msg.join(' · ')) : ''}` : '';
    if (poder && poder.teste != 'ataque') {   /* sem alvo atacado: mente, cura, livre */
      if (ef.length) { const r = await sb.rpc('sfl_ajustar', { p_ficha: t.pj, p_efeitos: ef }); if (r.error) { aviso('Não consegui pagar o poder: ' + esc(r.error.message)); return } }
      let x = msgPoder;
      if (poder.teste == 'mente') { const r = R.teste(R.atr(f, 'pre'), 0, R.treinoDe(f, 'Vontade') + u.bonus); x += ` · Presença + Vontade: [${r.r}] → ${r.d} ${sinal(R.treinoDe(f, 'Vontade') + u.bonus)} = <b>${r.total}</b>${at ? ' contra ' + esc(at.n) : ''} (DT ${poder.dt || 15})` }
      else { const e = M.efeitoPoder(poder, f);
        if (e.cura && poder.alvo == 'aliado' && at && at.pj) { await curar(t.pj, at.pj, e.cura, poder.n, poder.infAlvo ? [{ f: 'b', st: 'inf', d: poder.infAlvo }] : []); x += ' · ' + esc(e.txt) + ' em ' + esc(at.n) }
        else if (poder.armadura) { const c=M.condJunta(f.sfl.cond,{k:'armadura',v:n0(poder.armadura),cena:Tt.cena}); const q=await sb.rpc('sfl_ajustar',{p_ficha:t.pj,p_efeitos:[{cond:c}]}); if(q.error){aviso(esc(q.error.message));return} x+=' · armadura +'+n0(poder.armadura)+' nesta cena' }
        else if (e.cura) { await sb.rpc('sfl_ajustar', { p_ficha: t.pj, p_efeitos: [{ st: 'pv', d: e.cura }] }); x += ' · ' + esc(e.txt) }
        else if (poder.medoAlvo && at && at.pj) { await curar(t.pj, at.pj, 0, poder.n, [{ f: 'b', st: 'medo', d: poder.medoAlvo }]); x += ' · Medo −1 em ' + esc(at.n) }
        else if (poder.infAlvo && at && at.pj && poder.infAlvo < 0) { await curar(t.pj, at.pj, 0, poder.n, [{ f: 'b', st: 'inf', d: poder.infAlvo }]); x += ' · Infecção ' + poder.infAlvo + ' em ' + esc(at.n) }
        else if (e.txt) x += ' · ' + esc(e.txt); else if(poder.d || poder.nota) x += ' · efeito a aplicar: '+esc(poder.d || poder.nota) }
      publica(x); await fresca(t.pj); ui();
      if (u.transformacao) abreTransformacao(t.pj);
      return;
    }
    if (!at) { aviso('Escolha o alvo no menu do token.'); return }
    if (at.pj && at.pj == t.pj) { aviso('O alvo é o próprio token.'); return }
    let it = itId == 'punhos' ? R.PUNHOS(f) : f.inv.items.find(x => x.id == itId);
    if (poder && poder.arma) it = f.inv.items.find(x => x.tipo == 'arma' && x.pronto && !x.quebrada) || R.PUNHOS(f);
    if (poder && !poder.arma) it = R.PUNHOS(f);
    if (!it) { aviso('Arma não encontrada (abra a ficha e salve de novo).'); return }
    const o = Object.assign({}, OPC, poder ? { poder, bonusPoder: u.bonus } : {});
    if (o.pancada) { if (n0((f.stats.find(x => x.id == 'pe') || {}).cur) < 1) { aviso('Sem Fôlego para a Pancada pesada.'); return } ef.push({ st: 'pe', d: -1 }) }
    const g = M.golpe(f, it, o, Tt), mu = poder && !poder.arma ? { ok: true, ef: [] } : municao(f, it, g); if (!mu.ok) { aviso(esc(mu.txt)); return }
    ef.push(...mu.ef); if(!poder && Tt.rodada)ef.push(efUso("turno-acao",Tt)); g.usos.forEach(k => ef.push(efUso({ _facaCostas: 'faca-costas', _maoFirme: 'mao-firme', _golpeRapido: 'golpe-rapido' }[k], Tt)));
    if (ef.length) { const r = await sb.rpc('sfl_ajustar', { p_ficha: t.pj, p_efeitos: ef }); if (r.error) { aviso('Não consegui gastar munição/custo: ' + esc(r.error.message)); return } }
    /* quem ataca rola o ataque e o dano (normal e crítico); o alvo só escolhe a reação */
    const atks = Array.from({ length: g.ataques }, (_, k) => Object.assign(M.rolaGolpe(g, k && /Rajada/.test(g.nome) ? -1 : 0), { danoN: M.rolaDano(g, false), danoC: M.rolaDano(g, true) }));
    const gs = Object.assign({}, g); delete gs.mods; gs.mun = g.mun ? { tipo: g.mun.tipo || '' } : null;
    const q = await sb.from('sfl_acoes').insert({ campanha_id: MESA.campanha_id, mesa_id: MESA.id, tipo: poder ? 'poder' : 'ataque', atacante: t.pj, alvo: at.pj || null, alvo_token: at.pj ? null : at.id,
      dados: { golpe: gs, ataques: atks, nome: nomeFicha(t.pj) || t.n, alvoNome: at.n, tok: t.id, tokAlvo: at.id, poder: poder ? poder.n : '' } }).select('id');
    if (q.error) { aviso('Não consegui atacar: ' + esc(q.error.message) + ' (o mestre precisa rodar a etapa 31)'); return }
    if (g.alerta) avisaAlerta(g.alerta, nome);
    publica(`${msgPoder ? msgPoder + ' · ' : ''}${nome} ataca <b>${esc(at.n)}</b> com ${esc(g.nome)}: ${atks.map(a => '[' + a.r.join(', ') + '] → <b>' + a.total + '</b>' + (a.critico ? ' (crítico se acertar)' : '')).join(' · ')}${g.nota.length ? ' · ' + esc(g.nota.join('; ')) : ''}${mu.txt || ''}`);
    OPC = {}; await fresca(t.pj); avisa(); await carregaAcoes(); ui();
    if (u && u.transformacao) abreTransformacao(t.pj);
  }
  function avisaAlerta(n, quem) { if (CAMP && T().fechado) { publica(`${quem}: barulho (Alerta +${n}); lugar fechado: o mestre decide quem ouve.`); return } if (ehMestre()) mudaCamp(c => c.alerta = Math.min(5, n0(c.alerta) + n), `Alerta +${n} (${quem}).`); else { publica(`${quem}: barulho, <b>Alerta +${n}</b>.`); try { NUCLEO.envia('sfl', { alerta: n }) } catch (e) {} } }
  async function curar(de, para, cura, oque, extra) {
    const q = await sb.from('sfl_acoes').insert({ campanha_id: MESA.campanha_id, mesa_id: MESA.id, tipo: 'cura', atacante: de, alvo: para, dados: { oque, cura } }).select('id');
    if (q.error) { aviso('Não consegui: ' + esc(q.error.message)); return false }
    const ef = (cura ? [{ f: 'b', st: 'pv', d: cura }] : []).concat(extra || []);
    const r = await sb.rpc('sfl_responder', { p_acao: q.data[0].id, p_resposta: { cura, oque }, p_efeitos: ef }); if (r.error) { aviso('Não consegui: ' + esc(r.error.message)); return false }
    await fresca(para); return true;
  }
  async function recarregar(t, itId) {
    await Promise.all([carregaCamp(), fresca(t.pj)]); const f = ficha(t.pj), it = f && f.inv.items.find(x => x.id == itId), m = it && M.municaoDe(it); if (!m || !m.cap) return;
    const falta = m.cap - n0(it.carga), pil = f.inv.items.filter(x => x.tipo == 'municao' && R.norm(x.n).startsWith(R.norm(m.nome).slice(0, 12)) && R.qtdDe(x) > 0 && x.id);
    let q = Math.min(falta, pil.reduce((a, x) => a + R.qtdDe(x), 0)); if (falta <= 0) { aviso('Já está cheia.'); return } if (q <= 0) { aviso('Sem munição na reserva.'); return }
    const Tt=T(), rapida=R.tem(f,'Recarga rápida'), tipo=rapida?'movimento':'acao', trava=M.impedimento(f,Tt,tipo);if(trava){aviso(trava);return}
    const ef = [{ item: it.id, carga: n0(it.carga) + q }];if(Tt.rodada)ef.push(efUso('turno-'+tipo,Tt));if(Tt.rodada&&m.lenta&&!rapida&&!(it.mods||[]).includes('carregador-rapido')){const v=M.impedimento(f,Tt,'movimento');if(v){aviso(v);return}ef.push(efUso('turno-movimento',Tt))} let r_ = q; for (const x of pil) { if (r_ <= 0) break; const u = Math.min(r_, R.qtdDe(x)); ef.push({ item: x.id, qtd: -u }); r_ -= u }
    const r = await sb.rpc('sfl_ajustar', { p_ficha: t.pj, p_efeitos: ef }); if (r.error) { aviso(esc(r.error.message)); return }
    publica(`${esc(nomeFicha(t.pj))} recarrega ${esc(it.n)} (${n0(it.carga) + q}/${m.cap})${m.lenta && !R.tem(f, 'Recarga rápida') && !(it.mods || []).includes('carregador-rapido') ? ': ação e movimento' : R.tem(f, 'Recarga rápida') ? ': ação de movimento' : ''}.`);
    await fresca(t.pj); ui();
  }

  /* ---------- responder um ataque (quem é atacado ou o mestre) ---------- */
  async function responder(a, k, qual, contraId) {
    const g = (a.dados || {}).golpe, atks = (a.dados || {}).ataques || []; if (!g) return;
    let fa = null; await Promise.all([carregaCamp(), a.alvo ? fresca(a.alvo) : Promise.resolve()]); if (a.alvo) fa = ficha(a.alvo);
    const Tt = {...T(),uv:uvFicha(a.alvo)};
    if (!fa) {   /* token sem ficha: o mestre resolve (comum acerta com 10, senão contra 10) */
      const tk = S.tok.find(x => x.id == a.alvo_token), fixo = k == 'comum' ? { k: 'nenhuma', total: M.ADJ.comumAcerta, comum: true } : { k: 'nenhuma', total: M.ADJ.reacaoFixa, fixo: true };
      const fake = { stats: [], inv: { items: [] }, sfl: { infectado: 'comum' }, attrs: [] }; R.preparar(fake);
      const res = atks.map(x => M.resolve(g, x, fixo, fake, Tt)), dano = res.reduce((s, x) => s + x.dano, 0);
      const r = await sb.rpc('sfl_responder', { p_acao: a.id, p_resposta: { reacao: k, dano, txt: res.map(x => x.txt.join('; ')) }, p_efeitos: res.some(x => x.quebraArma) && g.arma ? [{ f: 'a', item: g.arma, quebrada: true }] : [] });
      if (r.error) { aviso(esc(r.error.message)); return }
      if (tk && dano) { tk.hp = Math.max(0, n0(tk.hp) - dano); if (tk.hp == 0) tk.dn = 1; save(); draw() }
      publica(`<b>${esc((a.dados || {}).alvoNome || 'Alvo')}</b>: ${esc(res.map(x => x.txt.join('; ')).join(' · '))}${tk ? ' · Vida ' + n0(tk.hp) + '/' + n0(tk.pv) : ''}`);
      avisa(); await carregaAcoes(); ui(); return;
    }
    const L = M.reacoes(fa, g, Tt), r0 = L.find(x => x.k == k && (k != 'contra' || x.item == contraId)) || L.find(x => x.k == 'nenhuma');
    if (r0.ok === false) { aviso('Reação indisponível: ' + esc(r0.motivo || '')); return }
    const peA = n0((fa.stats.find(x => x.id == 'pe') || {}).cur), usosA = JSON.stringify(fa.sfl.usos || {});
    const rea = M.rolaReacao(fa, r0, Tt);
    const res = atks.map((x, i) => M.resolve(g, x, i == qual || atks.length == 1 ? rea : (r0.comum ? rea : { k: 'nenhuma', total: M.ADJ.reacaoFixa, fixo: true }), fa, Tt));
    const dano = res.reduce((s, x) => s + x.dano, 0), ef = [];
    let cond = fa.sfl.cond || []; res.forEach(x => x.cond.forEach(c => { cond = M.condJunta(cond, c) })); fa.sfl.cond = cond;
    const pvA = n0((fa.stats.find(x => x.id == 'pv') || {}).cur); const ca = M.aplicaDano(fa, dano, Tt);
    if (dano) { ef.push({ f: 'b', st: 'pv', d: -dano }, { f: 'b', tratado: false }) }
    const peB = n0((fa.stats.find(x => x.id == 'pe') || {}).cur); if (peB != peA) ef.push({ f: 'b', st: 'pe', d: peB - peA });
    if (JSON.stringify(fa.sfl.cond || []) != JSON.stringify((ficha(a.alvo).sfl.cond) || [])) ef.push({ f: 'b', cond: fa.sfl.cond || [] });
    if (JSON.stringify(fa.sfl.usos || {}) != usosA) {const antigos=JSON.parse(usosA);Object.entries(fa.sfl.usos||{}).forEach(([kk,v])=>{if(JSON.stringify(antigos[kk])!==JSON.stringify(v))ef.push({f:'b',uso:kk,v})})}
    if (res.some(x => x.quebraArma) && g.arma) ef.push({ f: 'a', item: g.arma, quebrada: true });
    if (res.some(x => x.quebraBloqueio) && rea.item) ef.push({ f: 'b', item: rea.item, quebrada: true });
    let contraTxt = '';
    if (res.some(x => x.contra) && contraId) { const itc = fa.inv.items.find(x => x.id == contraId); if (itc) { const gc = M.golpe(fa, itc, {}, Tt), dc = M.rolaDano(gc, false);
      let arm = 0; if (a.atacante && PERS.get(a.atacante)) arm = M.armaduraContra(ficha(a.atacante), gc, Tt); const v = Math.max(0, dc.soma - arm + (R.tem(fa, 'Contra-ataque brutal') ? M.rolar('1d6').soma : 0));
      if (v && a.atacante) ef.push({ f: 'a', st: 'pv', d: -v }); contraTxt = ` · contra-ataque: ${esc(dc.txt)}${arm ? ' − armadura ' + arm : ''} = <b>${v}</b> em ${esc((a.dados || {}).nome || '')}` } }
    const rr = await sb.rpc('sfl_responder', { p_acao: a.id, p_resposta: { reacao: r0.k, total: rea.total, dados: rea.r, dano, caiu: ca.caiu, txt: res.map(x => x.txt.join('; ')) }, p_efeitos: ef });
    if (rr.error) { aviso(esc(rr.error.message)); await carregaAcoes(); return }
    publica(`<b>${esc((a.dados || {}).alvoNome || nomeFicha(a.alvo))}</b> ${esc(r0.n.toLowerCase())}${rea.r && rea.r.length ? ' [' + rea.r.join(', ') + '] = <b>' + rea.total + '</b>' : ''}: ${esc(res.map(x => x.txt.join('; ')).join(' · '))}${contraTxt}${ca.caiu ? ' · <b>caiu em 0 PV</b> (3 rodadas para morrer sem socorro)' : ''}${(fa.sfl.cond || []).length ? ' · ' + esc((fa.sfl.cond || []).map(M.condTxt).join(', ')) : ''}`);
    await fresca(a.alvo); if (a.atacante) await fresca(a.atacante); avisa(); await carregaAcoes(); ui();
  }

  /* ---------- Infecção 10: janela de intervenção ---------- */
  async function abreTransformacao(fid) {
    const q = await sb.from('sfl_acoes').insert({ campanha_id: MESA.campanha_id, mesa_id: MESA.id, tipo: 'transformacao', alvo: fid, dados: { nome: nomeFicha(fid) } }).select('id');
    if (q.error) { aviso('Janela da transformação: ' + esc(q.error.message)); return }
    publica(`<b>${esc(nomeFicha(fid))} chegou a Infecção 10.</b> A transformação começa: aliados podem intervir até a rolagem de Vontade.`);
    ABERTO = true; avisa(); await carregaAcoes();
  }
  const INTERV = [['Segurar a mão', 2], ['Segurar o dom', 1], ['Carregar juntos', 3], ['Cura para tudo', 2], ['Vacina', 1], ['Laço humano marcante', 1], ['Estabilizador', 2]];
  async function intervir(a, i) { const [o, n] = INTERV[i]; const r = await sb.rpc('sfl_intervir', { p_acao: a.id, p_reduz: n, p_origem: o }); if (r.error) { aviso(esc(r.error.message)); await carregaAcoes(); return }
    const nova = r.data || {}; publica(`Intervenção: <b>${esc(o)}</b> baixa ${n} de Infecção de ${esc(nomeFicha(a.alvo))}${nova.estado == 'resolvida' ? '. <b>A transformação foi evitada.</b>' : '.'}`); await fresca(a.alvo); avisa(); await carregaAcoes(); ui() }
  async function persuasao(a) {
    const mine = [...PERS.values()].filter(p => meu(p) && p.dados && p.dados.sfl && p.id != a.alvo), p = mine[0]; if (!p) { aviso('Você precisa de uma ficha na campanha para rolar Persuasão.'); return }
    const f = ficha(p.id), r = R.teste(R.atr(f, 'pre'), 0, R.treinoDe(f, 'Persuasão')), q = await sb.rpc('sfl_grupo', { p_acao: a.id, p_total: r.total });
    if (q.error) { aviso(esc(q.error.message)); return } publica(`${esc(p.nome)} tenta trazer ${esc(nomeFicha(a.alvo))} de volta: Persuasão [${r.r}] → <b>${r.total}</b> (DT 15).`); avisa(); await carregaAcoes() }
  async function vontade(a) {
    await fresca(a.alvo); const f = ficha(a.alvo), r = R.teste(R.atr(f, 'pre'), 0, R.treinoDe(f, 'Vontade')), G = ((a.dados || {}).grupo || []);
    const gok = G.length ? M.grupo(G.map(x => x.total >= 15)) : true, passou = r.total >= 15 && gok, volta = M.ADJ.voltaDaTransformacao;
    const q = await sb.rpc('sfl_responder', { p_acao: a.id, p_resposta: { vontade: r.total, dados: r.r, grupo: G.map(x => x.total), passou }, p_efeitos: passou ? [{ f: 'b', st: 'inf', d: volta - 10 }] : [] });
    if (q.error) { aviso(esc(q.error.message)); await carregaAcoes(); return }
    publica(`${esc(nomeFicha(a.alvo))} · Vontade [${r.r}] → <b>${r.total}</b> (DT 15)${G.length ? ' · Persuasão do grupo ' + G.map(x => x.total).join(', ') + (gok ? ' (passou)' : ' (falhou)') : ''}: ${passou ? '<b>volta</b>, Infecção ' + volta + '.' : '<b>não voltou</b>. O mestre decide: morre ou fica infectado para sempre.'}`);
    await fresca(a.alvo); avisa(); await carregaAcoes(); ui();
  }
  async function desfecho(fid, oque) { if (!ehMestre()) return; await fresca(fid); const p = PERS.get(fid); const d = structuredClone(p.dados); d.sfl = d.sfl || {}; d.sfl.perdido = oque;
    const u = await sb.from('personagens').update({ dados: d }).eq('id', fid); if (u.error) { aviso(esc(u.error.message)); return } publica(`<b>${esc(p.nome)}</b> ${oque == 'morto' ? 'morreu na transformação' : 'ficou infectado para sempre'}.`); await fresca(fid); painel() }

  /* ---------- pedido de teste do mestre ---------- */
  async function pedirTeste(fids, per, dt, oculta) {
    let n = 0; for (const fid of fids) {
      const q = await sb.from('sfl_acoes').insert({ campanha_id: MESA.campanha_id, mesa_id: MESA.id, tipo: 'teste', alvo: fid, dados: { pericia: per, dt: oculta ? null : dt, grupo: fids.length > 1 ? fids.length : 0 } }).select('id');
      if (q.error) { aviso(esc(q.error.message)); return } if (oculta && dt) await sb.from('sfl_acoes_dt').insert({ acao_id: q.data[0].id, dt }); n++ }
    publica(`O mestre pede <b>${esc(per)}</b>${oculta ? '' : ' (DT ' + dt + ')'} para ${fids.map(nomeFicha).map(esc).join(', ')}${fids.length > 1 ? ' (teste em grupo: passa se metade ou mais passar)' : ''}.`); avisa(); await carregaAcoes() }
  async function rolarTeste(a) {
    await fresca(a.alvo); const f = ficha(a.alvo), k = f.skills.find(x => x.n == (a.dados || {}).pericia); if (!k) return;
    const L = R.desvAuto(f, R.derivar(f), k.n), r = R.teste(R.atr(f, k.a), (L.length || (uvFicha(f.id) && M.fracoUV(f))) ? -1 : 0, R.treinoDe(f, k.n)), dt = (a.dados || {}).dt;
    const c = dt ? M.comDT(r, dt) : null;
    const q = await sb.rpc('sfl_responder', { p_acao: a.id, p_resposta: { total: r.total, d: r.d, r: r.r }, p_efeitos: [] }); if (q.error) { aviso(esc(q.error.message)); return }
    publica(`${esc(nomeFicha(a.alvo))} · ${esc(k.n)} [${r.r}] → ${r.d} ${sinal(R.treinoDe(f, k.n))} = <b>${r.total}</b>${c ? ' (DT ' + dt + ': ' + esc(c.txt) + ')' : ''}`); avisa(); await carregaAcoes(); if (ehMestre()) resultadosTeste() }
  async function resultadosTeste() {   /* mestre: resultado dos testes (com a DT escondida) e do teste em grupo */
    const r = await sb.from('sfl_acoes').select('*').eq('campanha_id', MESA.campanha_id).eq('tipo', 'teste').eq('estado', 'resolvida').order('resolvido', { ascending: false }).limit(12);
    const L = r.data || []; if (!L.length) return; const ids = L.map(a => a.id), q = await sb.from('sfl_acoes_dt').select('acao_id,dt').in('acao_id', ids); (q.data || []).forEach(x => DTS[x.acao_id] = x.dt);
    RES = L.map(a => { const dt = (a.dados || {}).dt || DTS[a.id], tot = n0((a.resposta || {}).total); return { n: nomeFicha(a.alvo), per: (a.dados || {}).pericia, tot, dt, ok: dt ? tot >= dt : null } }); painel() }
  let RES = [];

  /* ---------- mestre: próxima rodada (sangramento, queimando, caído) ---------- */
  async function proximaRodada() {
    await mudaCamp(c => c.rodada = n0(c.rodada) + 1);
    const fids = [...new Set(S.tok.filter(t => t.pj).map(t => t.pj))], msg = [];
    for (const fid of fids) { await fresca(fid); const f = ficha(fid); if (!f || !f.sfl) continue; const antes = JSON.stringify(f.sfl.cond || []);
      f.sfl.cond=(f.sfl.cond||[]).filter(c=>c.cena===undefined||c.cena===T().cena);
      const r = M.tickRodada(f); const ef = [{ cond: f.sfl.cond }];
      const U=T(), medo=n0((f.stats.find(x=>x.id==='medo')||{}).cur), pan=(f.sfl.usos||{}).panico||{};
      if(medo>=5 && !pan.ativo){ef.push(efUso('perde-rodada',U),{uso:'panico',v:{ativo:true}});r.txt.push('Medo 5: congela ou foge nesta rodada')}
      if(medo<5 && pan.ativo)ef.push({uso:'panico',v:{ativo:false}});
      if(uvFicha(fid) && f.sfl.infectado==='volatil'){const d=M.rolar('1d6').soma;r.dano+=d;r.txt.push('luz UV: −'+d+' PV; não avança')}
      if(uvFicha(fid)&&f.sfl.linha==='sombra'){const d=M.rolar('1d4').soma;r.dano+=d;r.txt.push('Sombra sob UV: −'+d+' PV')}
      if(uvFicha(fid)&&M.hpAprovada(f)&&(f.sfl.hp.fraq||[]).includes('uv')){const d=M.rolar(f.sfl.hp.reforco||n0(f.sfl.hp.grau)>1?'1d6':'1d4').soma;r.dano+=d;r.txt.push('fraqueza UV: −'+d+' PV')}
       if (r.dano) ef.push({ st: 'pv', d: -r.dano }); const pv0 = n0((f.stats.find(x => x.id == 'pv') || {}).cur);
      if (r.dano && pv0 > 0 && pv0 - r.dano <= 0) ef.push({ cond: M.condJunta(f.sfl.cond, { k: 'caido', r: 3 }) });
      if (JSON.stringify(f.sfl.cond) == antes && !r.dano && ef.length===1) continue;
      const q = await sb.rpc('sfl_ajustar', { p_ficha: fid, p_efeitos: ef }); if (q.error) { msg.push(esc(nomeFicha(fid)) + ': ' + esc(q.error.message)); continue }
      if (r.txt.length) msg.push(esc(nomeFicha(fid)) + ': ' + esc(r.txt.join(', ')) + (r.dano ? ' (−' + r.dano + ' PV)' : '') + (r.morreu ? ' — <b>morreu sem socorro</b> (o mestre confirma)' : '')); await fresca(fid) }
    publica(`<b>Rodada ${T().rodada}.</b> ${msg.join(' · ') || 'Sem efeitos contínuos.'}`); ui(); painel();
  }

  /* o dia fecha pelas regras do cap. 15 (sfl-base.js), as mesmas da página da base */
  async function depoisDoDia(fichas){
    for(const p of PERS.values())if(!p.npc&&p.dados&&p.dados.sfl)await fresca(p.id);
    publica('<b>Suprimentos do dia '+T().dia+'</b>: '+(fichas.map(esc).join(' · ')||'Já processados.')); avisa(); painel(); ui();
  }
  async function consumoDia(){
    if(!ehMestre())return; await carregaCamp();
    const c=CAMP.config&&CAMP.config.sfl?CAMP.config:{sfl:{}}; await depoisDoDia(await BS.consumo(sb,CAMP.id,c,!!c.sfl.faltouComida));
  }
  async function avancaDia(hora){
    if(!ehMestre())return;
    const r=await BS.avancaDia(sb,CAMP.id,hora); CAMP.config=r.config;
    publica('<b>Dia '+r.dia+'.</b> Base: '+esc(r.base.txt.join('; '))+'.'); await depoisDoDia(r.fichas);
  }
  /* ---------- mestre: criar infectado (perfil sugerido, editável) ---------- */
  async function criaInfectado(tipo, nome, img) {
    const P = (M.TIPOS.find(x => x[0] == tipo) || M.TIPOS[0]), v = P[3];
    const f = { attrs: [], skills: [], stats: [], inv: { items: [] }, sfl: { infectado: tipo, arm: v.arm, marco: 0 } }; R.preparar(f);
    f.attrs.forEach(a => a.v = { cor: v.cor, ref: v.ref, men: 1, pre: 1 }[a.id]); f.skills.forEach(k => { if (['Contundente', 'Parkour', 'Atletismo', 'Percepção'].includes(k.n)) k.t = v.treino });
    f.sfl.bonus = { pv: v.pv - (10 + v.cor * 2) }; f.inv.items.push({ id: SIS.uid(), n: 'Ataque de ' + P[1].toLowerCase(), tipo: 'arma', qtd: 1, pronto: true, arma: { dano: v.dano, crit: '20 ×2', cat: 'contundente', traco: 'n/a', efeito: v.derruba ? 'Derruba' : 'n/a' }, mods: [] });
    R.aplicar(f); f.nome = nome;
    const id = (typeof uid == 'function' ? uid() : crypto.randomUUID()), ins = await sb.from('personagens').insert({ id, user_id: ME.id, campanha_id: MESA.campanha_id, nome, npc: true, dados: f });
    if (ins.error) { aviso('Não consegui criar a ficha: ' + esc(ins.error.message)); return }
    PERS.set(id, { id, user_id: ME.id, nome, npc: true, privada: false, dados: f, inv: f.inv });
    if (img) { addTok(img); if (sel) { sel.pj = id; sel.n = nome; sel.hp = v.pv; sel.pv = v.pv; save(); ui(); draw() } }
    publica(`Mestre criou <b>${esc(nome)}</b> (${esc(P[1])}).`);
  }

  /* ---------- botão e painel ---------- */
  function botao() {
    let b = document.getElementById('sflb'); if (!ativo()) { if (b) b.remove(); return }
    if (!b) { b = document.createElement('button'); b.id = 'sflb'; b.className = 'fl'; b.title = 'Search For Light: ações, rodada e Alerta'; b.onclick = () => { ABERTO = !ABERTO; if (ABERTO) { carregaAcoes(); if (ehMestre()) resultadosTeste() } painel() }; document.body.append(b) }
    const n = ACOES.filter(paraMim).length; b.innerHTML = 'SFL' + (n ? `<i>${n}</i>` : ''); b.classList.toggle('on', ABERTO);
  }
  function painel() {
    let el = document.getElementById('sflpn'); if (!ativo() || !ABERTO) { if (el) el.remove(); return }
    if (!el) { el = document.createElement('section'); el.id = 'sflpn'; el.className = 'fl'; document.body.append(el) }
    const Tt = T(), A = ACOES, h = [];
    h.push(`<div class="q"><b style="flex:1">Search For Light</b><button data-sfl-p="fechar" style="width:auto">Fechar</button></div><div class="m">Cena ${Tt.cena} · rodada ${Tt.rodada} · dia ${Tt.dia}, ${String(Tt.hora).padStart(2, '0')}h${M.noite(Tt) ? ' (noite)' : ''} · <b>Alerta ${Tt.alerta}</b>${Tt.alerta >= 5 ? ' (horda)' : Tt.alerta >= 3 ? ' (chegam mais)' : ''}${Tt.fechado ? ' · lugar fechado' : ''}${Tt.escuro ? ' · escuro' : ''}${Tt.uv ? ' · luz UV' : ''}</div>`);
    const resp = A.filter(a => (a.tipo == 'ataque' || a.tipo == 'poder') && (paraMim(a) || mestrePode(a)));
    if (resp.length) h.push('<h5>Para responder</h5>' + resp.map(a => { const d = a.dados || {}, g = d.golpe || {}, atk = d.ataques || [];
      const fa = a.alvo ? ficha(a.alvo) : null, L = fa ? M.reacoes(fa, g, Tt) : [{ k: 'comum', n: 'Comum: acerta com 10 ou mais' }, { k: 'fixa', n: 'Contra reação fixa 10' }];
      const tot = atk.map((x, i) => `${i + 1}º: <b>${x.total}</b>${x.critico ? ' (crítico)' : ''}`).join(' · ');
      return `<div class="sfl-ac"><div class="m"><b>${esc(d.nome)}</b> ataca <b>${esc(d.alvoNome)}</b> com ${esc(g.nome || '')} · ${tot}${!paraMim(a) ? ' <i>(o jogador responde; decida só se ele não estiver)</i>' : ''}</div>${atk.length > 1 ? `<div class="q m">Reagir ao <select data-sfl-qual="${a.id}">${atk.map((_, i) => `<option value="${i}">${i + 1}º ataque</option>`).join('')}</select> (os outros contra 10)</div>` : ''}
<div class="q" style="flex-wrap:wrap">${L.map(r => `<button  data-sfl-r="${r.k}" data-ac="${a.id}" ${r.item ? `data-c="${esc(r.item)}"` : ''} ${r.ok === false ? 'disabled' : ''} style="width:auto">${esc(r.n)}${r.dados ? ' (' + r.dados + 'd20 ' + sinal(r.bonus || 0) + ')' : ''}${r.custo ? ' −' + r.custo + ' Fôlego' : ''}</button>`).join('')}</div></div>` }).join(''));
    const tr = A.filter(a => a.tipo == 'transformacao');
    if (tr.length) h.push('<h5>Infecção 10</h5>' + tr.map(a => { const d = a.dados || {}, p = PERS.get(a.alvo), dono = meu(p), I = d.intervencoes || [], G = d.grupo || [];
      return `<div class="sfl-ac"><div class="m"><b>${esc(d.nome || nomeFicha(a.alvo))}</b> está se transformando.${I.length ? ' Intervenções: ' + I.map(x => esc(x.n + ' (' + x.origem + ' −' + x.reduz + ')')).join(', ') + '.' : ''}${G.length ? ' Persuasão: ' + G.map(x => esc(x.n) + ' ' + x.total).join(', ') + '.' : ''}</div>
<div class="q" style="flex-wrap:wrap">${dono || ehMestre() ? `<button data-sfl-vont="${a.id}" style="width:auto">Rolar Vontade (DT 15)</button>` : ''}${!dono ? `<select data-sfl-int-sel="${a.id}" style="flex:1;min-width:0">${INTERV.map((x, i) => `<option value="${i}">${esc(x[0])} (−${x[1]})</option>`).join('')}</select><button data-sfl-int="${a.id}" style="width:auto">Intervir</button><button data-sfl-pers="${a.id}" style="width:auto">Persuasão do grupo</button>` : ''}</div></div>` }).join(''));
    const te = A.filter(a => a.tipo == 'teste' && (meu(PERS.get(a.alvo)) || ehMestre()));
    if (te.length) h.push('<h5>Testes pedidos</h5>' + te.map(a => `<div class="q" style="align-items:center"><span class="m" style="flex:1">${esc(nomeFicha(a.alvo))}: ${esc((a.dados || {}).pericia)}${(a.dados || {}).dt ? ' (DT ' + a.dados.dt + ')' : DTS[a.id] && ehMestre() ? ' (DT escondida ' + DTS[a.id] + ')' : ''}</span>${meu(PERS.get(a.alvo)) || ehMestre() ? `<button data-sfl-te="${a.id}" style="width:auto">Rolar</button>` : ''}</div>`).join(''));
    const minhas = A.filter(a => a.autor == ME.id && (a.tipo == 'ataque' || a.tipo == 'poder'));
    if (minhas.length) h.push('<h5>Esperando reação</h5>' + minhas.map(a => `<div class="q" style="align-items:center"><span class="m" style="flex:1">${esc((a.dados || {}).nome)} → ${esc((a.dados || {}).alvoNome)}</span><button data-sfl-cancel="${a.id}" style="width:auto">Cancelar</button></div>`).join(''));
    h.push(`<div class="q" style="align-items:center"><span class="m" style="flex:1">${ehMestre() ? 'Estoque, obras e veículos do grupo' : 'Como está a base do grupo'}</span><a href="base.html?camp=${encodeURIComponent(MESA.campanha_id)}" target="_blank" rel="noopener" style="color:inherit">Abrir a base</a></div>`);
    if (ehMestre()) {
      const BC = BS.normaliza(((CAMP.config || {}).sfl || {}).base), B = BC, rep = Object.entries(Tt.rep), toks = S.tok.filter(t => t.pj && PERS.get(t.pj)), imgs = [...LIB.values()].filter(x => x.k == 'chr');
      const perd = [...PERS.values()].filter(p => p.dados && p.dados.sfl && n0(((p.dados.stats || []).find(x => x.id == 'inf') || {}).cur) >= 10 && !p.dados.sfl.perdido);
      h.push(`<h5>Mestre</h5><div class="q" style="flex-wrap:wrap"><button data-sfl-m="cena" style="width:auto">Nova cena</button><button data-sfl-m="sessao" style="width:auto">Nova sessão</button><button data-sfl-m="rodada" style="width:auto">Próxima rodada</button></div>
<div class="q" style="align-items:center"><span class="m" style="flex:1">Alerta ${Tt.alerta}</span><button data-sfl-m="al-" style="width:auto">−</button><button data-sfl-m="al+" style="width:auto">＋</button><button data-sfl-m="al0" style="width:auto">Zerar</button></div>
<div class="q" style="align-items:center"><span class="m" style="flex:1">Dia ${Tt.dia}, ${String(Tt.hora).padStart(2, '0')}h</span><button data-sfl-m="h+" style="width:auto">+1 hora</button><button data-sfl-m="d+" style="width:auto">+1 dia</button><button data-sfl-m="consumo" style="width:auto">Conferir suprimentos do dia</button></div>
<div class="q" style="flex-wrap:wrap"><button data-sfl-m="fechado" class="${Tt.fechado ? 'on' : ''}" style="width:auto">Lugar fechado</button><button data-sfl-m="escuro" class="${Tt.escuro ? 'on' : ''}" style="width:auto">Escuro</button><button data-sfl-m="uv" class="${Tt.uv ? 'on' : ''}" style="width:auto">Luz UV geral</button><button data-sfl-m="zonauv" style="width:auto">Zona UV no token selecionado</button><button data-sfl-m="limpauv" style="width:auto">Remover zona UV</button></div>
<div class="m">Base: ${['energia', 'comida', 'uv', 'moral'].map(k => `${{ energia: 'Energia', comida: 'Comida', uv: 'Luz UV', moral: 'Moral' }[k]} ${(k == 'energia' && BS.energiaAuto(B)) || (k == 'uv' && BS.uvAuto(B)) ? `<b>${B[k]}</b>` : `<button data-sfl-b="${k}" data-d="-1" style="width:auto;padding:0 6px">−</button><b>${B[k]}</b><button data-sfl-b="${k}" data-d="1" style="width:auto;padding:0 6px">＋</button>`}`).join(' ')}${B.energia == 0 ? ' · Energia 0: a UV da base apaga' : ''}${B.comida == 0 ? ' · Comida 0: a Moral cai' : ''}<br>Materiais ${B.mat} · Combustível ${B.comb} · € ${B.tes}</div>
<div class="m">Reputação: ${rep.map(([k, v]) => `${esc(k)} <button data-sfl-rep="${esc(k)}" data-d="-1" style="width:auto;padding:0 6px">−</button><b>${sinal(n0(v))}</b><button data-sfl-rep="${esc(k)}" data-d="1" style="width:auto;padding:0 6px">＋</button>`).join(' · ') || 'nenhuma'} <button data-sfl-m="rep+" style="width:auto">＋ Facção</button></div>
<h5>Pedir teste</h5><div class="q" style="flex-wrap:wrap"><select data-sfl-tp style="flex:1;min-width:0">${R.PERICIAS.map(x => `<option ${x[0] == FORM.tp ? 'selected' : ''}>${esc(x[0])}</option>`).join('')}</select><input type="number" data-sfl-tdt value="${FORM.tdt}" min="0" max="40" style="width:60px"><label class="m"><input type="checkbox" data-sfl-toc ${FORM.toc ? 'checked' : ''}> DT escondida</label></div>
<div class="m">${[...new Map(toks.map(t => [t.pj, t])).values()].map(t => `<label><input type="checkbox" data-sfl-tf="${t.pj}" ${FORM.tf.has(t.pj) ? 'checked' : ''}> ${esc(t.n)}</label>`).join(' ') || 'Ligue tokens a fichas para pedir testes.'}</div><button data-sfl-m="teste" style="width:auto">Pedir (2 ou mais = teste em grupo)</button>
${RES.length ? '<div class="m">' + RES.slice(0, 6).map(x => `${esc(x.n)} ${esc(x.per)} <b>${x.tot}</b>${x.dt ? (x.ok ? ' passou' : ' falhou') + ' (DT ' + x.dt + ')' : ''}`).join(' · ') + '</div>' : ''}
<h5>Criar infectado</h5><div class="q" style="flex-wrap:wrap"><select data-sfl-it style="flex:1;min-width:0">${M.TIPOS.map(x => `<option value="${x[0]}" ${x[0] == FORM.it ? 'selected' : ''}>${esc(x[1])} (Vida ${x[3].pv})</option>`).join('')}</select><input data-sfl-in placeholder="Nome" value="${esc(FORM.in)}" style="width:110px"><select data-sfl-ii style="flex:1;min-width:0">${imgs.map(x => `<option value="${x.id}" ${x.id == FORM.ii ? 'selected' : ''}>${esc(x.n)}</option>`).join('') || '<option value="">sem imagem</option>'}</select><button data-sfl-m="infec" style="width:auto">Criar</button></div>
<p class="m" style="font-size:12px">Os números dos infectados são sugestão (o livro do jogador não dá a ficha deles): ajuste na ficha do NPC.</p>
${perd.map(p => `<div class="q" style="align-items:center"><span class="m" style="flex:1">${esc(p.nome)} em Infecção 10 sem voltar</span><button data-sfl-fim="morto" data-f="${p.id}" style="width:auto">Morreu</button><button data-sfl-fim="infectado" data-f="${p.id}" style="width:auto">Infectado</button></div>`).join('')}`);
    }
    if (!resp.length && !tr.length && !te.length && !minhas.length && !ehMestre()) h.push('<p class="m">Nada para responder agora.</p>');
    el.innerHTML = h.join('');
  }

  /* ---------- cliques ---------- */
  document.addEventListener('change', e => { const s_ = e.target.closest && e.target.closest('[data-sfl-alvo]'); if (s_ && typeof sel !== 'undefined' && sel) { ALVO[sel.id] = s_.value } });
  document.addEventListener('click', async e => {
    if (!ativo()) return;
    const b = e.target.closest('[data-sfl-opc],[data-sfl-atk],[data-sfl-rec],[data-sfl-pod],[data-sfl-hp],[data-sfl-acao],[data-sfl-p],[data-sfl-r],[data-sfl-vont],[data-sfl-int],[data-sfl-pers],[data-sfl-te],[data-sfl-cancel],[data-sfl-m],[data-sfl-b],[data-sfl-rep],[data-sfl-fim]'); if (!b) return;
    const d = b.dataset, t = typeof sel !== 'undefined' ? sel : null;
    try {
      if (d.sflOpc) { OPC[d.sflOpc] = !OPC[d.sflOpc]; ui(); return }
      if (d.sflAtk !== undefined && t) { b.disabled = true; await agir(t, d.sflAtk); return }
      if (d.sflRec !== undefined && t) { await recarregar(t, d.sflRec); return }
      if (d.sflPod && t) { b.disabled = true; await agir(t, null, d.sflPod); return }
      if (d.sflHp && t) { b.disabled = true; await agir(t, null, null, true); return }
      if (d.sflAcao && t) {
        const f = ficha(t.pj); if (!f) return;
        if (d.sflAcao == 'pericia') { const sec = b.closest('section'), k = f.skills.find(x => x.n == sec.querySelector('[data-sfl-per]').value), dt = n0(sec.querySelector('[data-sfl-dt]').value); if (!k) return;
          const L = R.desvAuto(f, R.derivar(f), k.n), r = R.teste(R.atr(f, k.a), (L.length || (uvFicha(f.id) && M.fracoUV(f))) ? -1 : 0, R.treinoDe(f, k.n)), c = dt ? M.comDT(r, dt) : null;
          publica(`${esc(nomeFicha(t.pj) || t.n)} · ${esc(k.n)} [${r.r}] → ${r.d} ${sinal(R.treinoDe(f, k.n))} = <b>${r.total}</b>${L.length ? ' (desvantagem: ' + esc(L.join(', ')) + ')' : ''}${c ? ' · DT ' + dt + ': ' + esc(c.txt) : ''}`); return }
        if (d.sflAcao == 'descontrole' && GER) { const inf = n0((f.stats.find(x => x.id == 'inf') || {}).cur), fc = M.faces(inf); if (!fc) { aviso(inf >= 10 ? 'Infecção 10: transformação.' : 'Sem descontrole nessa faixa.'); return } const v = 1 + Math.floor(Math.random() * fc);
          publica(`${esc(nomeFicha(t.pj))} · descontrole d${fc} = <b>${v}</b>${v == fc ? ' · <b>perde a rodada</b>' : ' · mantém o controle'}`); return }
        if (d.sflAcao == 'dano' && GER) { const v = prompt('Dano (número) ou cura (número com +):', ''); if (v === null || !String(v).trim()) return; const cura = /^\s*\+/.test(v), n = Math.abs(parseInt(v, 10) || 0); if (!n) return;
          const ef = [{ st: 'pv', d: cura ? n : -n }]; if (!cura) ef.push({ tratado: false }); const pv0 = n0((f.stats.find(x => x.id == 'pv') || {}).cur);
          if (!cura && pv0 > 0 && pv0 - n <= 0) ef.push({ cond: M.condJunta(f.sfl.cond, { k: 'caido', r: 3 }) });
          const r = await sb.rpc('sfl_ajustar', { p_ficha: t.pj, p_efeitos: ef }); if (r.error) { aviso(esc(r.error.message)); return } publica(`${esc(nomeFicha(t.pj))}: ${cura ? '+' : '−'}${n} PV (mestre).`); await fresca(t.pj); ui(); return }
        return }
      if (d.sflP == 'fechar') { ABERTO = false; painel(); botao(); return }
      if (d.sflR) { const a = ACOES.find(x => x.id == d.ac); if (!a) return; const qs = document.querySelector(`[data-sfl-qual="${a.id}"]`); b.disabled = true; await responder(a, d.sflR, qs ? +qs.value : 0, d.c); return }
      if (d.sflVont) { const a = ACOES.find(x => x.id == d.sflVont); if (a) await vontade(a); return }
      if (d.sflInt) { const a = ACOES.find(x => x.id == d.sflInt), s_ = document.querySelector(`[data-sfl-int-sel="${d.sflInt}"]`); if (a) await intervir(a, +(s_ ? s_.value : 0)); return }
      if (d.sflPers) { const a = ACOES.find(x => x.id == d.sflPers); if (a) await persuasao(a); return }
      if (d.sflTe) { const a = ACOES.find(x => x.id == d.sflTe); if (a) await rolarTeste(a); return }
      if (d.sflCancel) { const r = await sb.rpc('sfl_cancelar', { p_acao: d.sflCancel }); if (r.error) aviso(esc(r.error.message)); avisa(); await carregaAcoes(); return }
      if (d.sflFim) { await desfecho(d.f, d.sflFim); return }
      if (d.sflB) { const k = d.sflB, v = +d.d; await mudaCamp(c => { c.base = BS.normaliza(c.base); c.base[k] = Math.max(0, Math.min(5, c.base[k] + v)); BS.energiaUv(c.base) }, null); return }
      if (d.sflRep) { const k = d.sflRep, v = +d.d; await mudaCamp(c => { c.rep = c.rep || {}; c.rep[k] = Math.max(-3, Math.min(3, n0(c.rep[k]) + v)) }, `Reputação com ${esc(k)}: ${sinal(Math.max(-3, Math.min(3, n0(T().rep[k]) + v)))}.`); return }
      if (d.sflM) { const k = d.sflM;
        if (k == 'cena') return mudaCamp(c => { c.cena = n0(c.cena) + 1; c.rodada = 0; c.alerta = 0 }, '<b>Nova cena.</b> Usos de "uma vez por cena" voltam; Alerta 0.');
        if (k == 'sessao') return mudaCamp(c => { c.sessao = n0(c.sessao) + 1; c.cena = n0(c.cena) + 1; c.rodada = 0 }, '<b>Nova sessão.</b> Usos de "uma vez por sessão" voltam.');
        if (k == 'rodada') return proximaRodada();
        if (k == 'al+' || k == 'al-' || k == 'al0') return mudaCamp(c => { c.alerta = k == 'al0' ? 0 : Math.max(0, Math.min(5, n0(c.alerta) + (k == 'al+' ? 1 : -1))) }, null);
        if (k == 'h+') { if (T().hora >= 23) return avancaDia(0); return mudaCamp(c => { c.hora = Math.min(23, (c.hora === undefined ? 8 : n0(c.hora)) + 1) }, null) }
        if (k == 'd+') return avancaDia(); if(k==='consumo')return consumoDia();
        if(k==='zonauv'){if(!t){aviso('Selecione o token no centro da zona.');return}const raio=Number(prompt('Raio em quadrados:', '4'));if(!Number.isFinite(raio)||raio<=0||raio>100)return;return mudaCamp(c=>c.zonaUV={cena:S.cur,x:Number(t.x),y:Number(t.y),r:raio*S.gs},'Zona UV definida no mapa.')}
        if(k==='limpauv')return mudaCamp(c=>delete c.zonaUV,'Zona UV removida.');
        if (k == 'fechado' || k == 'escuro' || k == 'uv') return mudaCamp(c => { c[k] = !c[k] }, null);
        if (k == 'rep+') { const n = prompt('Nome da facção:'); if (n && n.trim()) await mudaCamp(c => { c.rep = c.rep || {}; c.rep[n.trim().slice(0, 30)] = n0(c.rep[n.trim().slice(0, 30)]) }, null); return }
        if (k == 'teste') { const fids = [...FORM.tf]; if (!fids.length) { aviso('Marque quem faz o teste.'); return } const r = await pedirTeste(fids, FORM.tp, FORM.tdt, FORM.toc); FORM.tf.clear(); painel(); return r }
        if (k == 'infec') { const el = document.getElementById('sflpn'), tp = FORM.it, nome = FORM.in.trim() || (M.TIPOS.find(x => x[0] == tp) || [])[1], img = FORM.ii || ((el.querySelector('[data-sfl-ii]') || {}).value || ''); FORM.in = ''; return criaInfectado(tp, nome, img) }
      }
    } catch (err) { aviso('Erro: ' + esc(err.message || err)); console.error(err) }
  });

  /* ---------- tempo real (só aviso) e começo ---------- */
  let polling = 0;
  try { NUCLEO.recebe('sfl', p => { if (!ativo()) return; if (p && p.alerta && ehMestre()) mudaCamp(c => c.alerta = Math.min(5, n0(c.alerta) + Math.max(1, Math.min(2, n0(p.alerta)))), null); carregaCamp().then(() => carregaAcoes()).then(() => { try { ui() } catch (e) {} }) }) } catch (e) {}
  try { NUCLEO.aoConectar(() => { if (ativo()) carregaCamp().then(carregaAcoes) }) } catch (e) {}
  const t0 = setInterval(() => { if (typeof MESA === 'undefined' || !MESA || typeof SISM === 'undefined' || SISM === undefined) return; clearInterval(t0); if (!ativo()) return;
    carregaCamp().then(carregaAcoes).then(() => { botao(); try { ui() } catch (e) {} });
    polling = setInterval(() => { if (!document.hidden) carregaAcoes() }, 8000) }, 300);
  const st = document.createElement('style');
  st.textContent = `#sflb{right:132px;top:12px;height:52px;min-width:52px;padding:0 10px;justify-content:center;border-radius:26px;font-weight:700;z-index:5}#sflb.on{outline:2px solid var(--a,#ffd23f)}
#sflb i{font-style:normal;background:#b3412e;color:#fff;border-radius:10px;padding:0 6px;margin-left:6px;font-size:12px}
#sflpn{right:12px;top:72px;width:min(380px,calc(100vw - 24px));max-height:calc(100vh - 160px);overflow:auto;padding:12px;z-index:6;font-size:14px}
#sflpn h5{margin:10px 0 4px}#sflpn .q{display:flex;gap:6px;margin:4px 0}#sflpn .sfl-ac{background:#0003;border-radius:12px;padding:8px;margin:6px 0}#sflpn button.on{outline:2px solid var(--a,#ffd23f)}
[data-sfl-token] .q{display:flex;gap:6px;margin:4px 0}[data-sfl-token] button.on{outline:2px solid var(--a,#ffd23f)}
@media(max-width:700px){#sflb{top:calc(8px + env(safe-area-inset-top));height:44px;min-width:44px;right:112px}#sflpn{left:8px;right:8px;top:auto;width:auto;bottom:calc(var(--dkh,60px) + 20px + env(safe-area-inset-bottom));max-height:48vh}}`;
  document.head.append(st);
  window.MesaSFL = { painel: painelToken, iniciativa: t => { const f = t && t.pj && PERS.get(t.pj) && (GER || meu(PERS.get(t.pj))) ? ficha(t.pj) : null; return f ? M.iniciativa(f).total : R.teste(Number(t.ini) || 0, 0, 0).total },
    carregar: () => carregaCamp().then(carregaAcoes), estado: () => ({ CAMP, ACOES, ALVO }), _resolve: responder };
})();
