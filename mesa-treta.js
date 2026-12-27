/* mesa-treta.js — Cai pra Treta! dentro do tabletop: token ligado a uma ficha rola perícia, ataque, dano e mexe no PV pelo menu do token.
   Usa as mesmas regras da ficha (treta.js, SIS.treta). Só dono da ficha, mestre e admin veem o painel. */
(function () {
  if (typeof sb === 'undefined' || !window.SIS || !SIS.treta) return;
  const S = window.SIS, T = S.treta, n0 = S.n0, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const treta = () => typeof SISM !== 'undefined' && SISM === 'treta';
  const pOf = t => { try { return t && t.pj && PERS.get(t.pj) } catch (e) { return null } };
  const pode = p => !!p && !!p.dados && (GER || p.user_id === ME.id);
  const fDe = p => { const f = JSON.parse(JSON.stringify(p.dados)); T.aplicar(f); return f };
  function painel(t) {
    const p = pOf(t); if (!treta() || !pode(p)) return '';
    const f = fDe(p), D = T.derivar(f), pv = f.stats.find(s => s.id == 'pv'), pe = f.stats.find(s => s.id == 'pe'), m = f.treta.morr, B = (k, tx, x = '') => `<button data-mt="${k}" ${x} style="width:auto">${tx}</button>`;
    return `<h5>Ficha de ${esc(p.nome || 'personagem')}</h5><div class="m">PV ${n0(pv.cur)}/${n0(pv.max)} | PE ${n0(pe.cur)}/${n0(pe.max)} | CA ${D.ca} | Estágio ${D.n}</div>
${m ? `<div class="m"><b>${m.r > 0 ? 'Morrendo: ' + m.r + ' rodada(s)' : 'Morreu'}</b></div><div class="q">${m.r > 0 ? B('rod', 'Passou uma rodada') : ''}${B('lev', 'Levantaram')}</div>` : ''}
<div class="q" style="align-items:center"><input type="number" data-mt-q value="1" min="1" style="width:58px">${B('dn', 'Dano')}${B('cu', 'Cura')}${B('ini', 'Iniciativa')}</div>
<div class="q"><select data-mt-sel style="flex:1;min-width:0">${T.PERICIAS.map(x => `<option>${esc(x[0])}</option>`).join('')}</select>${B('per', 'Rolar')}<a class="m" href="ficha.html?id=${p.id}" target="_blank" rel="noopener" style="align-self:center">Abrir ficha</a></div>
${f.inv.items.map((it, i) => it.tipo != 'arma' || !T.qtd(it) ? '' : (it.arma && it.arma.alt ? [0, 1] : [0]).map(k => { const a = T.modo(it, k), x = `data-i="${i}" data-m="${k}"`, tem = a.dano && a.dano != '0'; return `<div class="q" style="align-items:center"><span class="m" style="flex:1">${esc(it.n)} (${esc(a.dano || 'sem dano')})</span>${B('atk', 'Atacar', x)}${tem ? B('dano', 'Dano', x) : ''}${tem && T.crit(a.crit) ? B('dano', 'Crít.', x + ' data-c="1"') : ''}</div>` }).join('')).join('')}`;
  }
  async function grava(p, mut) {
    const r = await sb.from('personagens').select('dados').eq('id', p.id).maybeSingle(); if (r.error || !r.data) { toast('Não consegui ler a ficha.'); return null }
    const f = r.data.dados; T.aplicar(f); const msg = mut(f) || []; T.aplicar(f);
    const u = await sb.from('personagens').update({ dados: f }).eq('id', p.id).select('id'); if (u.error || !(u.data || []).length) { toast('Não consegui salvar a ficha.'); return null }
    p.dados = f; p.inv = f.inv; ui(); return [].concat(msg).filter(Boolean);
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-mt]'); if (!b || typeof sel === 'undefined' || !sel || !treta()) return;
    const p = pOf(sel); if (!pode(p)) return; const f = fDe(p), D = T.derivar(f), k = b.dataset.mt, nome = esc(p.nome || sel.n || 'Personagem'), it = f.inv.items[+b.dataset.i], m = +b.dataset.m;
    const caixa = b.closest('.q'), log = async (tx, mut) => { const r = await grava(p, mut); if (r) logm([nome + (tx ? ' ' + tx : '')].concat(r.map(esc)).join(' · ')) };
    if (k == 'per') { const n = b.parentNode.querySelector('[data-mt-sel]').value, r = T.testar(f, D, n); logm(`${nome} · ${esc(n)}: ${T.txtTeste(r, D.bonus(n))} = <b>${r.total}</b>`) }
    else if (k == 'ini') { const v = iniciativa(sel); sel.rol = v; save(); logm(`${nome} · Iniciativa: <b>${v}</b>`) }
    else if (k == 'atk') { const r = T.atacar(f, D, it, m); logm(`${nome} · ${esc(it.n)} (${esc(r.a.per)}): ${T.txtTeste(r, D.bonus(r.a.per))} = <b>${r.total}</b>${r.crit ? ' · <b>CRÍTICO</b>' : ''}`) }
    else if (k == 'dano') { const r = T.dano(it, m, !!b.dataset.c); if (r) logm(`${nome} · ${esc(it.n)} dano${b.dataset.c ? ' crítico' : ''} ${esc(r.e)}: ${r.txt} = <b>${r.total}</b>`); else toast('Não entendi o dano dessa arma.') }
    else if (k == 'dn' || k == 'cu') { const q = Math.max(0, Math.round(n0(caixa.querySelector('[data-mt-q]').value))); if (q) await log(k == 'dn' ? `tomou ${q} de dano` : `curou ${q} PV`, g => T.mexe(g, 'pv', k == 'dn' ? -q : q)) }
    else if (k == 'rod') await log('', g => T.rodada(g));
    else if (k == 'lev') await log('foi levantado com 1 PV', g => { T.mexe(g, 'pv', 1) });
  });
  /* iniciativa: teste de Agilidade sem somar nada; token sem ficha usa o AGI do próprio token */
  function iniciativa(t) { const p = pOf(t); let v = n0(t.ini); if (p && p.dados) v = T.av(fDe(p), 'agi'); return S.teste(v, 0).total }
  window.MesaTreta = { painel, iniciativa };
})();
