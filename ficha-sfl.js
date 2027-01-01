/* ficha-sfl.js — ficha do Search For Light (automática). Usa as funções da ficha.html
   (inp, num, esc, toast, touch, render, curF, CAMPS, meuPapel...) e as regras de sfl-regras.js (SIS.sfl). */
(function () {
  'use strict';
  const S = window.SIS, R = S.sfl, M = S.sflm, n0 = S.n0;
  const campDe = f => CAMPS.find(c => c.id == f._camp) || null;
  const mestre = f => !!f._camp && meuPapel(f._camp) == 'mestre';
  const podeMec = f => f._camp ? mestre(f) : f._dono == ME.id;     // marco, ajustes e regras de item
  const moeda = f => S.moedaDe(campDe(f));
  const sinal = v => (v > 0 ? '+' : '') + v;
  const idxAt = (f, id) => f.attrs.findIndex(a => a.id == id);
  let ULT = null;
  const TABS = [['g', 'Ficha'], ['c', 'Combate'], ['p', 'Perícias'], ['i', 'Inventário'], ['h', 'Habilidades'], ['n', 'Notas']];
  const sel = (p, opts, v, ex = '') => `<select data-p="${p}" ${ex}>${opts.map(([k, l]) => `<option value="${esc(k)}" ${String(k) == String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  let VD = 0;   // vantagem (+1 dado) ou desvantagem (-1) para as próximas rolagens
  const BS = SIS.sflb;
  const T_ = f => M.relogio(campDe(f));                    // cena, sessão, dia e rodada da campanha
  let OPC = {}, LAST = null, DTP = '';                       // opções do próximo ataque, último golpe (para o dano), DT das perícias
  const PRIV = new Map();                                    // segredo e última lembrança (tabela sfl_privado: só dono e mestre)
  const vePriv = f => f._dono == ME.id || mestre(f) || (!f._camp && f._dono == ME.id);
  async function lePriv(f) {
    if (PRIV.has(f.id) || !vePriv(f)) return; PRIV.set(f.id, { carregando: 1 });
    try { const r = await db.from('sfl_privado').select('segredo,lembranca').eq('personagem_id', f.id).maybeSingle();
      PRIV.set(f.id, r.error ? { erro: r.error.message } : { segredo: (r.data || {}).segredo || '', lembranca: (r.data || {}).lembranca || '' }) }
    catch (e) { PRIV.set(f.id, { erro: String(e.message || e) }) }
    render();
  }
  document.addEventListener('input', e => { if (e.target && e.target.id == 'sfldt') DTP = e.target.value });
  let privT = null;
  document.addEventListener('input', e => { const el = e.target; if (!el.dataset || !el.dataset.priv) return; const f = curF(); if (!f) return;
    const P = PRIV.get(f.id); if (!P || P.carregando || P.erro) return; P[el.dataset.priv] = el.value.slice(0, 4000);
    clearTimeout(privT); status('salvando…');
    privT = setTimeout(async () => { const r = await db.from('sfl_privado').upsert({ personagem_id: f.id, segredo: P.segredo || '', lembranca: P.lembranca || '' }, { onConflict: 'personagem_id' });
      if (r.error) toast('Não consegui salvar o segredo: ' + esc(r.error.message)); else status('salvo ✓') }, 800) });
  function calc(f) { const r = R.aplicar(f); ULT = r.D; return r }

  /* ---------- janela de escolha ---------- */
  function janela(titulo, topo, lista, aoEscolher) {
    const o = document.createElement('div'); o.id = 'md';
    o.innerHTML = `<div class="mb"><h3>${esc(titulo)}</h3>${topo || ''}<div class="catl">${lista}</div><button data-x style="align-self:flex-end">Fechar</button></div>`;
    document.body.append(o);
    o.onclick = e => { if (e.target === o || e.target.closest('[data-x]')) { o.remove(); return } const b = e.target.closest('.cat-i'); if (b) aoEscolher(b, () => o.remove()) };
    return o;
  }
  const botao = (k, t, d, off) => `<button class="cat-i" data-k="${esc(k)}" ${off ? 'disabled' : ''}><b>${esc(t)}</b><small style="white-space:normal">${esc(d || '')}</small></button>`;

  /* ---------- pedaços ---------- */
  function barra(f, id) {
    const i = f.stats.findIndex(s => s.id == id), s = f.stats[i]; if (i < 0) return '';
    const extra = id == 'inf' ? `<span class="m" data-d="faixa"> · ${esc(ULT.faixa[1])}</span>` : '';
    return `<div class="st op-st st-${id}"><div class="sth"><b class="k">${esc(s.n)}</b>${extra}<span class="sp"></span><span class="m" data-d="max-${id}">máx. ${n0(s.max)}</span></div>
<div class="bar"><i id="sb${i}"></i></div>
<div class="ctl"><button data-act=sd data-i=${i} data-d=-1>−</button>${num(`stats.${i}.cur`, s.cur, 'min=0')}<span class=m>/ <span data-d="mx-${id}">${n0(s.max)}</span></span><button data-act=sd data-i=${i} data-d=1>＋</button></div></div>`;
  }
  function vdBar() {
    return `<div class="itr vd"><span class="m">Próximas rolagens:</span>${[[-1, 'Desvantagem'], [0, 'Normal'], [1, 'Vantagem']].map(([v, l]) => `<button class="mini ${VD == v ? 'on' : ''}" data-act="sfl-vd" data-v="${v}" type="button">${l}</button>`).join('')}</div>`;
  }

  function avisos(f, D) {
    const s = f.sfl, L = [];
    if (!s.classe) L.push('Escolha a <b>classe</b> (Combatente, Batedor, Técnico ou Voz).');
    if (!s.origem) L.push('Escolha a <b>origem</b> (o que o personagem fazia antes).');
    if (s.classe && s.marco >= 1 && !s.trilha) L.push('O marco 1 chegou: escolha a <b>trilha</b>.');
    if (D.escPend > 0) L.push(`Você tem <b>${D.escPend}</b> escolha${D.escPend > 1 ? 's' : ''} de marco (habilidade da classe ou benefício geral). <button class="mini" data-act="sfl-esc" type="button">Escolher</button>`);
    if (s.classe && D.livrePend) L.push(`Você tem <b>${D.livrePend}</b> perícia${D.livrePend > 1 ? 's livres' : ' livre'} da criação para treinar. <button class="mini" data-act="sfl-livre" type="button">Escolher</button>`);
    D.perPend.forEach(m => L.push(`Marco ${m}: suba uma <b>perícia</b> em um nível ou treine uma do zero. <button class="mini" data-act="sfl-per" data-m="${m}" type="button">Escolher</button>`));
    if (D.C && D.teto < 9) f.skills.filter(k => n0(k.t) >= 9).forEach(k => L.push(`${esc(k.n)} está em expert, que agora só vem no marco 7. A ficha não muda sozinha: combine com o mestre.`));
    if (s.classe && s.origem) M.criacao(f, vePriv(f) ? PRIV.get(f.id) && !PRIV.get(f.id).carregando && !PRIV.get(f.id).erro ? PRIV.get(f.id) : undefined : undefined)
      .filter(x => !/perícias? livres?\.$/.test(x)).filter(x => s.marco == 0 || !/somam|passa de 4|segredo|lembrança/.test(x)).forEach(x => L.push(esc(x)));
    else if (!s.linha) L.push('Escolha sua <b>classe de infectado</b> na aba Habilidades.');
    if (D.pontos > D.pontosMax && s.marco > 0) L.push(`Atributos: ${D.pontos} pontos usados, o limite é ${D.pontosMax}.`);
    const conds = (s.cond || []); if (conds.some(c => c.k == 'caido')) L.push('<b>Caído em 0 PV</b>: morre em ' + (conds.find(c => c.k == 'caido').r || 0) + ' rodada(s) sem socorro (Medicina DT 15 estabiliza).');
    const medoV = n0((f.stats.find(x => x.id == 'medo') || {}).cur); if (medoV >= 5) L.push('<b>Medo 5</b>: congela ou foge por uma rodada.');
    if (s.enx && s.enx.c === T_(f).cena && s.enx.n >= 3) L.push('Enxaqueca 3: desvantagem em Mente e Percepção até um descanso curto.');
    if (s.perdido) L.push('<b>' + (s.perdido == 'morto' ? 'Personagem morto na transformação.' : 'Personagem infectado para sempre.') + '</b>');
    if (D.excesso) L.push(`Carga: <b>${n0(D.usado)}</b> de ${D.slots} espaços. Passou mais de 3 do limite: <b>não dá para carregar</b>. Largue ou guarde itens.`);
    else if (D.sobre) L.push(`Sobrecarregado (${n0(D.usado)} de ${D.slots} espaços): −3 m de movimento, desvantagem em Parkour e Furtividade e sem Impulso.`);
    if (D.prontos > D.prontosMax) L.push(`Itens prontos: ${D.prontos} de ${D.prontosMax}. Tire algum da mão ou do cinto (aba Inventário).`);
    return L.length ? `<section class="card avisos"><h2>Pendências da ficha</h2>${L.map(x => `<p class="m aviso-l">${x}</p>`).join('')}</section>` : '';
  }

  function vFicha(f) {
    const D = ULT, s = f.sfl, meu = f._dono == ME.id, pp = meuPapel(f._camp), M = podeMec(f);
    const C = D.C, O = D.O;
    return `${meu ? '' : `<p class=m style="margin:0 0 10px">Ficha de <b>${esc(f._donoNome || 'outro jogador')}</b>. ${podeEditar(f) ? 'Você a edita como ' + (pp == 'mestre' ? 'mestre' : 'admin') + ' da campanha.' : 'Somente leitura.'}</p>`}${avisos(f, D)}
<section class="card dossie"><div class="carimbo-op">Search For Light</div>${f._camp ? `<p><a href="livro-sfl.html?camp=${f._camp}" target="_blank" rel="noopener">Livro de regras SFL ↗</a></p>` : ''}
<label class=fld>Nome do personagem${inp('nome', f.nome)}</label>
<div class="g2b"><label class=fld>Classe${sel('sfl.classe', [['', '— escolha —']].concat(R.dados.classes.map(c => [c.id, c.n])), s.classe, 'data-rr data-cls')}</label>
<label class=fld>Origem${sel('sfl.origem', [['', '— escolha —']].concat(R.dados.origens.map(o => [o.id, o.n])), s.origem, 'data-rr')}</label></div>
<div class="g2b"><label class=fld>Trilha${sel('sfl.trilha', [['', s.marco >= 1 ? '— escolha —' : 'no marco 1']].concat(C ? C.trilhas.map(t => [t.id, t.n + ' (' + t.t + ')']) : []), s.trilha, 'data-rr' + (s.marco >= 1 ? '' : ' disabled'))}</label>
<label class=fld>Marco (evolução)${M ? `<span class="ctl"><button data-act="sfl-marco" data-d="-1" type="button">−</button><b class="big" style="min-width:34px;text-align:center">${s.marco}</b><button data-act="sfl-marco" data-d="1" type="button">＋</button><span class="m">de 8</span></span>` : `<b class="big">${s.marco} de 8</b>`}</label></div>
${O ? `<p class="m" style="margin:4px 0"><b>${esc(O.n)}</b>: ${esc(O.traco)} <i>Peso: ${esc(O.peso)}</i></p>` : ''}
<div class="selos"><div class="selo"><b>${D.pvMax}</b><small>Vida</small></div><div class="selo"><b>${D.folMax}</b><small>Fôlego</small></div><div class="selo"><b data-d="arm">${D.armadura}</b><small>Armadura</small></div><div class="selo"><b>${D.slots}</b><small>Espaços</small></div><div class="selo"><b>${D.mov}</b><small>Movimento (m)</small></div></div>
<details class="mais"><summary>Mais dados do personagem</summary>
${f._camp ? `<p class="m mini-l">Campanha: <b>${esc((campDe(f) || {}).nome || '')}</b> · Sistema <b>Search For Light</b></p>` : ''}
${meu ? `<label class=fld>Campanha<select data-camp><option value="">— nenhuma (só você vê) —</option>${CAMPS.filter(c => c.id == f._camp || meuPapel(c.id)).map(c => `<option value="${c.id}" ${c.id == f._camp ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>` : ''}
${!f._camp && meu ? `<label class=fld>Sistema da ficha<select data-sis>${Object.entries(S.SISTEMAS).filter(([, x]) => !x.soCampanha).map(([k, x]) => `<option value="${k}" ${k == 'sfl' ? 'selected' : ''}>${x.n}</option>`).join('')}</select></label>` : ''}
${meu || pp == 'mestre' ? `<label class=sm style="font-size:14px;margin:0 0 6px"><input type=checkbox data-flag=_priv ${f._priv ? 'checked' : ''}> Ficha privada (só o dono e o mestre veem)</label>` : ''}
${pp == 'mestre' ? `<label class=sm style="font-size:14px;margin:0 0 6px"><input type=checkbox data-flag=_npc ${f._npc ? 'checked' : ''}> NPC (só o mestre vê)</label>` : ''}
</details></section>
${vQuem(f)}
<section class="card"><h2>Condição</h2>${['pv', 'pe', 'medo', 'inf'].map(id => barra(f, id)).join('')}
<p class="m" style="font-size:13px;margin:6px 0 0" data-d="faixa-t">Infecção: <b>${esc(D.faixa[1])}</b> — ${esc(D.faixa[2])}. Medo 3 ou mais: desvantagem em Vontade e em ataques à distância. Medo 5: congela ou foge por uma rodada.</p>
<details class="ajuste"><summary>Ajustes manuais nos máximos</summary><p class="m" style="font-size:13px;margin:6px 0">Para efeitos que o sistema ainda não conhece.</p>
<div class="g3">${[['pv', 'Vida'], ['fol', 'Fôlego'], ['slots', 'Espaços']].map(([k, l]) => `<label class=sm>${l} ${num('sfl.bonus.' + k, (s.bonus || {})[k] || 0, 'data-rr')}</label>`).join('')}</div></details></section>
<section class="card"><h2>Atributos</h2><div class="ats">${R.ATR.map(([id, nome]) => { const i = idxAt(f, id); return `<div class=at><span class="k">${esc(nome)}</span>${num(`attrs.${i}.v`, f.attrs[i].v, 'min=0 max=5 class=big data-rr')}</div>` }).join('')}</div>
<p class="m" style="font-size:12px;margin:6px 0 0">O atributo é o número de dados d20 do teste (fica o maior). Ele não soma ao resultado. Pontos: <b data-d="pts">${D.pontos}</b> de ${D.pontosMax} (máximo 4 na criação, 5 com marco).</p></section>`;
  }

  /* bloco A da criação (cap. 11): quem você era. Segredo e última lembrança ficam numa tabela que só o dono e o mestre leem. */
  function vQuem(f) {
    const s = f.sfl, ve = vePriv(f), P = PRIV.get(f.id);
    if (ve && !P) lePriv(f);
    const priv = !ve ? '' : !P || P.carregando ? '<p class="m">Carregando o segredo…</p>' : P.erro ? `<p class="m">Segredo indisponível (${esc(P.erro)}). O mestre precisa rodar a etapa 31.</p>`
      : `<label class=fld>Segredo da vida normal <small class="m">(só você e o mestre)</small><textarea data-priv="segredo" rows="2" ${podeEditar(f) ? '' : 'disabled'}>${esc(P.segredo)}</textarea></label>
<label class=fld>Última lembrança antes da captura <small class="m">(só você e o mestre)</small><textarea data-priv="lembranca" rows="2" ${podeEditar(f) ? '' : 'disabled'}>${esc(P.lembranca)}</textarea></label>`;
    return `<section class="card"><h2>Quem você era</h2><p class="m" style="font-size:13px;margin:0 0 6px">Você acorda da criogenia na Estônia. A última lembrança é da captura, por volta dos 25 anos.</p>
<label class=fld>Resumo em uma frase${inp('sfl.resumo', s.resumo || '', 'placeholder="Ex.: cresceu numa fazenda na Polônia e se mudou para Tallinn aos 22"')}</label>${priv}</section>`;
  }

  const fxH = L => L.length ? `<span class="fx">${L.map(([k, v]) => `<span><i>${esc(k)}</i>${esc(v)}</span>`).join('')}</span>` : '';
  const itemDe = (f, i) => +i < 0 ? R.PUNHOS(f) : f.inv.items[+i];
  /* munição de uma arma: no pente (carga) e na reserva do inventário */
  function munTxt(f, it) {
    const m = M.municaoDe(it); if (!m) return '';
    if (m.tipo == 'proprio') return 'arremesso: gasta a própria arma' + (m.recupera ? ' (recuperável)' : '') + ' · tem ' + R.qtdDe(it);
    const res = M.reserva(f, m.nome);
    if (m.combustivel) return 'combustível: ' + res;
    if (m.arco) return 'flechas: ' + res;
    if (!m.cap) return 'munição: ' + res;
    return 'pente ' + n0(it.carga) + '/' + m.cap + ' · reserva ' + res;
  }
  function linhaArma(f, it, i) {
    const a = it.arma || {}, g = M.golpe(f, it, Object.assign({}, OPC), T_(f)), m = M.municaoDe(it);
    const L = [['Dano', (a.dano || '') + (g.melee ? ' + Corpo' : '')], ['Crítico', (g.crit.m < 20 ? g.crit.m + '–20' : '20') + ' ×' + g.crit.x]];
    if (a.traco && a.traco != 'n/a') L.push(['Traço', a.traco]);
    if (g.fx.length) L.push(['No crítico', g.fx.join('; ')]);
    if (g.mods && g.mods.length) L.push(['Modificações', g.mods.map(x => x.n).join(', ')]);
    const mt = munTxt(f, it); if (mt) L.push(['Munição', mt]);
    const onde = it.virtual ? '' : it.pronto ? ' · pronta' : ' · na mochila (sacar gasta o movimento)';
    const precisaCarga = m && m.cap && !m.arco && !m.combustivel && m.tipo != 'proprio';
    return `<div class="arma"><div class="ar-n"><b>${esc(it.n || 'Arma')}${it.quebrada ? ' <span class="m">(quebrada)</span>' : ''}</b><small>${g.dados}d20 ${sinal(g.bonus)}${g.vd ? (g.vd < 0 ? ' · desvantagem' : ' · vantagem') : ''}${onde}${g.treinada ? '' : ' · SEM TREINO (−1 dado)'}${g.alerta ? ' · Alerta +' + g.alerta : ''}</small>${fxH(L)}</div>
${it.quebrada ? `<button class="mini" data-act="sfl-conserta" data-i="${i}" type="button">Consertar</button>` : `<button class="roll" data-act="sfl-atk" data-i="${i}" title="Atacar">Atacar</button>${precisaCarga ? `<button class="mini" data-act="sfl-recarga" data-i="${i}" type="button">Recarregar</button>` : ''}<button class="mini" data-act="sfl-dano" data-i="${i}">Dano</button><button class="mini" data-act="sfl-dano" data-i="${i}" data-c="1">Dano crít.</button>`}</div>`;
  }
  function vCond(f) {
    const s = f.sfl, L = Array.isArray(s.cond) ? s.cond : [];
    return `<section class="card"><h2>Condições</h2>${L.length ? `<div class="tags">${L.map((c, i) => `<span>${esc(M.condTxt(c))} <button class="mini" data-act="sfl-cond-x" data-i="${i}" type="button">Tirar</button></span>`).join('')}</div>` : '<p class="m">Nenhuma.</p>'}
<div class="itr"><select id="sflcond">${Object.entries(M.CONDS).filter(([k]) => !['caido', 'estavel'].includes(k)).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select><button class="mini" data-act="sfl-cond+" type="button">Pôr</button>
<button class="mini" data-act="sfl-rodada" type="button">Início da minha rodada</button>${L.some(c => c.k == 'caido') ? '<button class="mini" data-act="sfl-estab" type="button">Estabilizado</button>' : ''}</div>
<p class="m" style="font-size:12px;margin:6px 0 0">Início da rodada: o sangramento tira 1 por rodada (vale o maior), queimando tira 1d4 por 3 rodadas, e as durações descem. Em 0 PV você cai e morre em 3 rodadas sem socorro (Medicina DT 15 estabiliza). Ninguém volta de 0 PV mais de uma vez por cena.</p></section>`;
  }
  function vCombate(f) {
    const D = ULT, s = f.sfl, its = f.inv.items, armas = its.map((it, i) => [it, i]).filter(([it]) => it.tipo == 'arma' && n0(it.qtd === undefined ? 1 : it.qtd) > 0).sort((x, y) => (y[0].pronto ? 1 : 0) - (x[0].pronto ? 1 : 0));
    const T = T_(f), ini = M.iniciativa(f), gM = { melee: true, fx: [] }, RE = M.reacoes(f, gM, T), esq = RE.find(r => r.k == 'esquiva'), blq = RE.find(r => r.k == 'bloqueio');
    const imp = R.IMPULSO[D.impulso], est = s.pers, op = (k, l, on) => `<button class="mini ${OPC[k] ? 'on' : ''}" data-act="sfl-opc" data-k="${k}" type="button" ${on === false ? 'disabled' : ''}>${l}</button>`;
    const temRec = Array.isArray(s.recuperar) && s.recuperar.length;
    return `<section class="card"><h2>Rolagens</h2>${vdBar()}
<div class="res"><button class="btn-res" data-act="sfl-ini" type="button"><b>Iniciativa</b><small>${ini.dados}d20${ini.bonus ? ' ' + sinal(ini.bonus) : ''}</small></button>
<button class="btn-res" data-act="sfl-esq" type="button"><b>Esquiva</b><small>${esq.dados}d20 ${sinal(esq.bonus)} · ${esq.custo ? '−' + esq.custo + ' Fôlego' : 'sem Fôlego'}</small></button>
<button class="btn-res" data-act="sfl-blq" type="button"><b>Bloqueio</b><small>${blq.dados}d20 ${sinal(blq.bonus)} · ${esc(M.bloqueio(f).rot)}</small></button>
<button class="btn-res" data-act="sfl-ctr" type="button"><b>Contra-ataque</b><small>${RE.some(r => r.k == 'contra') ? 'com a arma pronta' : 'precisa de arma corpo a corpo pronta'}</small></button></div>
<p class="m" style="font-size:12px;margin:8px 0 0">Não existe Defesa fixa: quem é atacado rola a reação (uma por rodada). Bloqueio e contra-ataque só contra corpo a corpo. Armadura vestida reduz <b>${D.armadura}</b> de dano${D.armaduraNome ? ' (' + esc(D.armaduraNome) + (D.armaduraTiro ? ', ' + D.armaduraTiro + ' contra tiro' : '') + ')' : ''}. Na mesa, o ataque vai direto para o alvo e ele escolhe a reação.</p></section>
<section class="card"><h2>Ataques</h2><div class="itr" style="flex-wrap:wrap"><span class="m">Próximo ataque:</span>${op('mira', 'Mirando')}${op('furtivo', 'Furtivo')}${op('correu', 'Depois de correr')}${op('rajada', 'Rajada')}${R.tem(f, 'Pancada pesada') ? op('pancada', 'Pancada pesada') : ''}</div>
${linhaArma(f, R.PUNHOS(f), -1)}${armas.map(([it, i]) => linhaArma(f, it, i)).join('')}
${temRec ? `<button class="add" data-act="sfl-recup" type="button">Recuperar depois da luta (${s.recuperar.map(x => x.q + ' ' + esc(x.n)).join(', ')})</button>` : ''}
<p class="m" style="font-size:12px;margin:8px 0 0">Crítico é tirar um número alto no dado que ficou; o ataque ainda precisa vencer a reação. No crítico que acerta, os dados de dano multiplicam e o efeito acontece. Arma corpo a corpo quebra com <b>1 em qualquer dado</b> num ataque que falhou. Cada tiro gasta 1 bala; rajada gasta 2. Recarregar: ação (lenta: ação e movimento; arco: livre; besta: a ação).</p></section>
${vCond(f)}
<section class="card"><h2>Movimento e parkour</h2>
<div class="selos"><div class="selo"><b>${D.mov} m</b><small>Movimento</small></div><div class="selo"><b>${n0(D.fol)}</b><small>Fôlego</small></div><div class="selo"><b>${D.impulso}</b><small>Impulso</small></div>${est ? `<div class="selo larga"><b>${est} · ${esc(R.ESTAGIOS[est])}</b><small>Perseguição</small></div>` : ''}</div>
<div class="itr"><span class="m">Impulso:</span><button class="mini" data-act="sfl-imp" data-d="-1" type="button">−</button><b>${D.impulso}</b><button class="mini" data-act="sfl-imp" data-d="1" type="button" ${D.sobre ? 'disabled' : ''}>＋</button><button class="mini" data-act="sfl-imp" data-d="parado" type="button">Ficou parado</button><span class="m">${esc(imp[2])}${D.sobre ? ' · sobrecarregado: não ganha Impulso' : ''}${s.impVant && D.impulso == 3 ? ' · vantagem pronta' : ''}</span></div>
<div class="itr">${est ? `<span class="m">Perseguição:</span><button class="mini" data-act="sfl-pers" data-d="-1" type="button">−</button><b>${est}</b><button class="mini" data-act="sfl-pers" data-d="1" type="button">＋</button>${est == 6 ? '<button class="mini" data-act="sfl-pers" data-d="contato" type="button">Rompeu o contato</button>' : ''}<button class="mini" data-act="sfl-pers" data-d="0" type="button">Terminar</button>` : `<button class="mini" data-act="sfl-pers" data-d="ini" type="button">Começar perseguição</button>`}</div>
<button class="add" data-act="sfl-pk" type="button">Teste de Parkour</button>
<p class="m" style="font-size:12px;margin:8px 0 0">Parkour livre (sem perigo) não pede teste nem Fôlego. No parkour de risco a ficha rola Reflexo + Parkour e gasta o Fôlego do movimento. Em perseguição, superar um obstáculo que atrapalhe o perseguidor dá +1 estágio; qualquer obstáculo relevante superado dá +1 de Impulso (no máximo 1 por rodada). Falha importante ou queda zera o Impulso e tira 1 estágio. No estágio 6 você só escapa quando rompe o contato.</p></section>
${vVolante(f)}
<section class="card"><h2>Descanso e cena</h2><div class="g2b"><button class="add" data-act="sfl-desc" data-t="curto" type="button">Descanso curto (10 min)</button><button class="add" data-act="sfl-desc" data-t="longo" type="button">Descanso longo (noite)</button></div>
<button class="add" data-act="sfl-fimcena" type="button">Fim de cena (fraquezas da classe de infectado)</button>
<p class="m" style="font-size:12px;margin:6px 0 0">Curto: recupera todo o Fôlego e passa a enxaqueca. Longo em lugar seguro: 1d6 + Corpo de Vida, Medo −2 e Infecção −1${n0(s.adren) ? ', e tira o −' + s.adren + ' de Fôlego da adrenalina' : ''}.${s.origem == 'morador-de-rua' ? ' Morador de rua: lugar improvisado conta como seguro para o Medo (não para a Infecção).' : ''}</p></section>`;
  }
  function vPericias(f) {
    return `<section class="card per-sec"><h2>Perícias</h2>${vdBar()}<div class="itr"><label class="sm">DT do teste (opcional) <input type="number" id="sfldt" value="${esc(DTP)}" min="0" max="40" style="width:70px"></label><span class="m">com DT, a ficha diz se passou, se foi sucesso excepcional (20 no dado) ou complicação (1 em qualquer dado numa falha).</span></div><p class="m" style="margin:0 0 8px;font-size:13px">Role o número do atributo em d20 e fique com o maior. O atributo não soma: só o treino. Perícias de origem, classe e livre nascem treinadas.${ULT.teto < 9 ? ' Expert só a partir do marco 7.' : ''}</p>
${f.skills.map((k, i) => `<div class="sk"><button class="roll" data-act="roll" data-i="${i}" title="Rolar">Rolar</button><span class="sn">${esc(k.n)}${(f.sfl.livres || []).some(x => x.n == k.n) ? ' <small class="m">(livre)</small>' : ULT.fonte.has(k.n) ? ' <small class="m">(origem/classe)</small>' : ''}${R.desvAuto(f, ULT, k.n).length ? ` <small class="m">(desvantagem: ${esc(R.desvAuto(f, ULT, k.n).join(', '))})</small>` : ''}</span><select data-p="skills.${i}.t" data-n title="Treino">${R.TREINO.map(([v, l]) => `<option value=${v} ${k.t == v ? 'selected' : ''} ${v > ULT.teto && k.t != v ? 'disabled' : ''}>${l}</option>`).join('')}</select><select data-p="skills.${i}.a" title="Atributo">${attrOpts(f, k.a)}</select><b id="sk${i}"></b></div>`).join('')}
</section>`;
  }

  function itemCard(f, it, i) {
    const M = podeMec(f), tipo = it.tipo || 'geral', a = it.arma || {}, arm = tipo == 'armadura' && it.sub != 'escudo';
    const lim = tipo == 'arma' || it.sub == 'escudo' ? R.limiteMods(it) : 0, mods = R.modsDe(it);
    const tag = R.etiquetas(it), ocupa = R.espItem(it);
    const bt = [];
    if (arm) bt.push(`<button class="eqb ${it.eq ? 'on' : ''}" data-act="sfl-eq" data-i="${i}">${it.eq ? 'Vestida' : 'Vestir'}</button>`);
    else if (tipo == 'mochila') bt.push(`<button class="eqb ${it.eq ? 'on' : ''}" data-act="sfl-eq" data-i="${i}">${it.eq ? 'Nas costas' : 'Usar'}</button>`);
    else bt.push(`<button class="eqb ${it.pronto ? 'on' : ''}" data-act="sfl-pronto" data-i="${i}" title="Na mão, no cinto ou no coldre">${it.pronto ? 'Pronto' : 'Deixar pronto'}</button>`);
    if (it.uso) bt.push(`<button class="mini" data-act="sfl-usar" data-i="${i}" type="button">Usar</button>`);
    if (lim > 0 && !it.quebrada) bt.push(`<button class="mini" data-act="sfl-mod" data-i="${i}" type="button">Modificar</button>`);
    if (it.quebrada) bt.push(`<button class="mini" data-act="sfl-conserta" data-i="${i}" type="button">Consertar</button>`);
    return `<div class="it op-it ${it.eq || it.pronto ? 'eq' : ''}"><div class="itr">${inp(`inv.items.${i}.n`, it.n, 'placeholder="Nome do item" class=in')}${bt.join('')}<button class=x data-act=del data-l=items data-i=${i}>Remover</button></div>
<div class="itr"><label class=sm>Quantidade${num(`inv.items.${i}.qtd`, it.qtd === undefined ? 1 : it.qtd, 'min=0 data-rr')}</label><span class="m it-res">ocupa <b>${ocupa}</b> esp.${it.usos !== undefined ? ' · usos ' + n0(it.usos) : ''}${it.quebrada ? ' · <b>quebrada</b>' : ''}</span></div>
<div class="tags">${tag.map(x => `<span>${esc(x)}</span>`).join('')}${tipo == 'armadura' && it.sub != 'escudo' ? `<span>reduz ${n0(it.red)}${it.redTiro ? ' (' + it.redTiro + ' contra tiro)' : ''}</span>` : ''}</div>
${tipo == 'arma' ? fxH([['Dano', a.dano || ''], ['Crítico', a.crit || '']].concat(a.traco && a.traco != 'n/a' ? [['Traço', a.traco]] : []).concat(a.efeito && a.efeito != 'n/a' ? [['No crítico', a.efeito]] : [])) : ''}
${lim > 0 ? `<div class="mods">${mods.map(m => `<span class="modt">${esc(m.n)} <small>${esc(m.d)}</small> <button class="mini" data-act="sfl-modx" data-i="${i}" data-m="${esc(m.id)}">Remover</button></span>`).join('')}<small class="m">Modificações: ${mods.length} de ${lim}</small></div>` : ''}
${inp(`inv.items.${i}.desc`, it.desc || '', 'placeholder="Descrição e notas"')}
<details class="mec"><summary>Mais detalhes do item</summary><div class="itr"><label class=sm>Espaços${num(`inv.items.${i}.esp`, it.esp, 'min=0 step=.5 data-rr' + (M ? '' : ' disabled'))}</label><label class=sm>Pilha${num(`inv.items.${i}.pilha`, it.pilha || 0, 'min=0 data-rr' + (M ? '' : ' disabled'))}</label>
<label class=sm>Tipo ${sel(`inv.items.${i}.tipo`, [['geral', 'Geral'], ['arma', 'Arma'], ['armadura', 'Armadura'], ['mochila', 'Mochila'], ['municao', 'Munição'], ['consumivel', 'Consumível'], ['material', 'Material']], tipo, 'data-rr' + (M ? '' : ' disabled'))}</label></div>
${M && tipo == 'arma' ? `<div class="itr"><label class=sm>Dano ${inp(`inv.items.${i}.arma.dano`, a.dano || '', 'style="width:80px" placeholder=1d8')}</label><label class=sm>Crítico ${inp(`inv.items.${i}.arma.crit`, a.crit || '', 'style="width:90px" placeholder="20 ×2"')}</label><label class=sm>Categoria ${sel(`inv.items.${i}.arma.cat`, [['contundente', 'Contundente'], ['cortante', 'Cortante'], ['arremesso', 'Arremesso'], ['tiro', 'Tiro'], ['especial', 'Especial']], a.cat || 'contundente', 'data-rr')}</label></div>
<div class="itr"><label class=sm>Treino da arma especial ${inp(`inv.items.${i}.arma.fam`, a.fam || '', 'style="width:110px" placeholder="Arco"')}</label></div>` : ''}
${M && tipo == 'armadura' ? `<label class=sm>Reduz dano ${num(`inv.items.${i}.red`, it.red || 0, 'min=0 data-rr')}</label>` : ''}
${M && tipo == 'mochila' ? `<label class=sm>Espaços a mais ${num(`inv.items.${i}.mochila`, it.mochila || 0, 'min=0 data-rr')}</label>` : ''}</details></div>`;
  }

  function vInv(f) {
    const D = ULT, din = f._din, eM = mestre(f), lim = D.slots + 3, pct = lim > 0 ? Math.min(100, D.usado / lim * 100) : 100;
    const estado = D.excesso ? ' — passou do limite: não dá para carregar' : D.sobre ? ' — sobrecarregado (−3 m, desvantagem em Parkour e Furtividade, sem Impulso)' : '';
    return `<section class="card"><h2>Carga e dinheiro</h2><div class="bar"><i style="width:${pct}%;background:${D.excesso ? '#e44' : D.sobre ? '#e8b53a' : 'var(--a)'}"></i></div>
<div class="${D.sobre ? 'over' : 'm'}" id="ct">${n0(D.usado)} / ${D.slots} espaços${estado}</div>
<p class="m" style="font-size:13px;margin:4px 0">Espaços: 5 + 3 por ponto de Corpo a partir do 2${D.C && D.C.id == 'tecnico' ? ', +2 do Técnico' : ''}${D.mochila ? ', +' + n0(D.mochila.mochila) + ' da ' + esc(D.mochila.n) : ''}. Bolso: <b>${D.bolso}</b> itens de tamanho 0 (5 não ocupam espaço${D.espBolso ? '; os outros ocupam ' + D.espBolso : ''}). Itens prontos: <b>${D.prontos}</b> de ${D.prontosMax}. Armadura vestida não ocupa espaço.</p>
<div class="carteira">${din === undefined ? '<span class="m">Dinheiro: peça ao mestre para rodar o SQL da etapa 5.</span>' : eM ? `<label class=sm>Dinheiro (${esc(moeda(f))}) <input type=number data-din value="${n0(din)}" min=0 step="0.01" style="width:110px"></label>` : `<b>${esc(moeda(f))} ${n0(din).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}</b>`}
${f._camp ? `<a class="tl loja-l" href="loja.html?camp=${f._camp}&ficha=${f.id}">Loja</a>` : ''}</div></section>
<section class="card"><h2>Itens</h2>${f.inv.items.map((it, i) => itemCard(f, it, i)).join('') || '<p class=m>Inventário vazio.</p>'}
<div class="g2b"><button class=add data-act=add data-l=items>＋ Item próprio</button><button class=add data-act="sfl-cat" type="button">＋ Do catálogo</button></div></section>
<section class="card"><h2>Fabricar</h2><p class="m" style="font-size:13px;margin:0 0 6px">Gasta 1 hora, os materiais do inventário e um teste (DT da receita). Falhar perde metade dos materiais. Fora da base, receitas químicas pedem kit de química.</p><button class="add" data-act="sfl-fab" type="button">Fabricar um item</button></section>`;
  }

  function vHab(f) {
    const D = ULT, s = f.sfl, C = D.C, O = D.O, L = R.linha(s.linha);
    const hab = (n, d, tag, extra) => `<div class="po"><div class="itr"><b class="in">${esc(n)}</b>${tag ? `<span class="m">${esc(tag)}</span>` : ''}${extra || ''}</div><p class="m" style="margin:2px 0 0">${esc(d)}</p></div>`;
    const escolhidas = s.esc.map((e, i) => {
      const x = `<button class="x" data-act="sfl-esc-x" data-i="${i}" type="button">Remover</button>`;
      if (e.k == 'grau') return hab('Grau ' + e.n + ' da habilidade própria', 'Ocupa a escolha deste marco.', 'habilidade própria', x);
      return e.k == 'hab' ? hab(e.n, (C && C.habs.find(h => h.n == e.n) || {}).d || '', 'habilidade da classe', x)
        : hab(R.BENEFICIOS.find(b => b[0] == e.k)[1], e.n || '', 'benefício geral', x) });
    const linhaPer = (n, tag, act, d) => `<div class="itr"><b class="in">${esc(n)}</b><span class="m">${esc(tag)}</span><button class="x" data-act="${act}" ${d} type="button">Remover</button></div>`;
    const livresH = `<p class="m" style="margin:6px 0 2px"><b>Perícia${D.livresMax > 1 ? 's livres' : ' livre'}</b> (${s.livres.length}/${D.livresMax}): qualquer perícia ainda não treinada</p>${s.livres.map((x, i) => linhaPer(x.n, 'livre', 'sfl-livre-x', `data-i="${i}"`)).join('')}${D.livrePend ? '<button class="add" data-act="sfl-livre" type="button">＋ Escolher perícia livre</button>' : ''}`;
    const perH = R.MARCOS_PER.map(m => s.perMarco[m] ? linhaPer(s.perMarco[m].n, 'perícia do marco ' + m, 'sfl-per-x', `data-m="${m}"`) : D.perPend.includes(m) ? `<button class="add" data-act="sfl-per" data-m="${m}" type="button">＋ Perícia do marco ${m}: subir um nível ou treinar do zero</button>` : '').join('');
    return `<section class="card"><h2>Origem e classe</h2>${O ? hab(O.n, O.traco, 'traço da origem') + `<p class="m" style="margin:2px 0 8px"><i>Peso: ${esc(O.peso)}</i></p>` : '<p class="m">Escolha a origem na aba Ficha.</p>'}
${C ? `<p class="m" style="margin:6px 0 2px"><b>Perícias da classe</b> (escolha 2 entre: ${esc(C.pericias.join(', '))}) · bônus: ${esc(C.bonus)}</p><div class="itr">${[0, 1].map(k => sel(`sfl.perClasse.${k}`, [['', '—']].concat(C.pericias.map(p => [p, p])), s.perClasse[k] || '', 'data-rr')).join('')}</div>${livresH}${hab(C.ini.n, C.ini.d, 'habilidade inicial')}` : ''}</section>
<section class="card"><h2>Trilha${D.trilha ? ': ' + esc(D.trilha.n) : ''}</h2>${D.trilha ? D.trilha.habs.map((h, i) => i < D.nTrilha ? hab(h.n, h.d, 'marco ' + (i * 2 + 1)) : `<div class="po bloq"><p class="m" style="margin:0">🔒 Marco ${i * 2 + 1}: ainda não liberada.</p></div>`).join('') : '<p class="m">A trilha é escolhida no marco 1 (aba Ficha).</p>'}</section>
<section class="card"><h2>Escolhas de marco</h2>${escolhidas.join('') || '<p class="m">Nenhuma escolha ainda. Nos marcos 2, 4, 6 e 8 você escolhe uma habilidade da classe ou um benefício geral.</p>'}
${D.escPend > 0 ? `<button class="add" data-act="sfl-esc" type="button">＋ Fazer uma escolha (${D.escPend} pendente${D.escPend > 1 ? 's' : ''})</button>` : ''}${perH}</section>
<section class="card"><h2>Armas especiais treinadas (${s.armas.length}/${D.armasMax} iniciais)</h2><p class="m" style="font-size:13px;margin:0 0 6px">Cada arma especial tem treino próprio; variações (arco curto e composto, besta leve e pesada) dividem o mesmo treino. Sem treino: −1 dado e sem bônus. Treinos extras vêm dos marcos ou da história.</p>
${s.armas.map((a, i) => `<div class="itr"><b class="in">${esc(a.f)}</b>${sel(`sfl.armas.${i}.t`, R.TREINO.filter(x => x[0] > 0), a.t, 'data-n data-rr')}<button class="x" data-act="sfl-arma-x" data-i="${i}" type="button">Remover</button></div>`).join('')}
<button class="add" data-act="sfl-arma" type="button">＋ Treinar arma especial</button></section>
${vPoder(f)}${vHP(f)}`;
  }
  /* classe de infectado (cap. 7): 1 de 3 opções por nível, trilha de infectado pelos marcos de infectado */
  function vPoder(f) {
    const D = ULT, s = f.sfl, L = R.linha(s.linha), MI = n0(s.marcosInf), ehM = podeMec(f);
    const hab = (n, d, tag, extra) => `<div class="po"><div class="itr"><b class="in">${esc(n)}</b>${tag ? `<span class="m">${esc(tag)}</span>` : ''}${extra || ''}</div><p class="m" style="margin:2px 0 0">${esc(d)}</p></div>`;
    const TESTE = { ataque: 'ataque: atributo da arma + Vontade, o alvo reage', mente: 'Presença + Vontade contra a DT (humanos rolam Vontade)', livre: 'sem teste' };
    let h = `<section class="card"><h2>Classe de infectado${L ? ': ' + esc(L.n) : ''}</h2>
<label class=fld>Classe ${sel('sfl.linha', [['', '— escolha —']].concat(R.dados.poderes.map(p => [p.id, p.n])), s.linha, 'data-rr')}</label>`;
    if (!L) return h + '<p class="m">O dom que o vírus deixou no seu corpo. Escolha pelo jeito de jogar e pegue 1 das 3 opções do Nível 1.</p></section>';
    const [jeito, fraq] = [L.t.split(' FRAQUEZA')[0], L.fraqueza || ''];
    h += `<p class="m" style="margin:2px 0 4px">${esc(jeito)}</p>${fraq ? `<p class="m" style="margin:0 0 8px"><b>Fraqueza:</b> ${esc(fraq)}</p>` : ''}`;
    h += [1, 2, 3].map(nv => {
      if (nv > D.nivelPoder) return hab('Nível ' + nv, 'Libera no marco ' + (nv === 2 ? 4 : 8) + '.', '');
      const opcoes = L.niveis.filter(n => n.nv === nv), escolha = ((s.opcoes || {})[L.id] || {})[nv] || '', n = opcoes.find(o => o.n === escolha);
      return '<label class="fld">Nível ' + nv + sel('sfl.opcoes.' + L.id + '.' + nv, [['', 'Escolha um poder']].concat(opcoes.map(o => [o.n, o.n + ' (' + o.custo + ')'])), escolha, 'data-rr') + '</label>' +
        (n ? hab(n.n, n.d, 'Infecção +' + n.custo + ' · ' + TESTE[n.teste || 'livre'], `<button class="roll" data-act="sfl-poder" data-nv="${nv}" type="button">Usar</button>`) : '');
    }).join('');
    const TI = (L.trilhas.find(t => t[0] === (s.trilhasInf || {})[L.id]) || null);
    h += `<h3 style="margin:12px 0 4px">Trilha de infectado</h3><label class="fld">Marcos de infectado ${ehM ? sel('sfl.marcosInf', [0, 1, 2, 3, 4].map(i => [i, i]), MI, 'data-n data-rr') : '<b>' + MI + '</b>'}</label>
<p class="m" style="font-size:12px;margin:0 0 6px">O mestre declara um marco de infectado quando a história dá motivo (em média 1 a cada 2 marcos). O primeiro escolhe a trilha; os seguintes liberam as habilidades 2, 3 e 4.</p>`;
    if (MI > 0) h += '<label class="fld">Trilha ' + sel('sfl.trilhasInf.' + L.id, [['', 'Escolha a trilha']].concat(L.trilhas.map(t => [t[0], t[0]])), (s.trilhasInf || {})[L.id] || '', 'data-rr') + '</label>';
    if (TI) h += TI.slice(1).map((x, i) => { const [n, ...d] = x.split(':'); return i < MI ? hab(n, d.join(':').trim(), 'marco de infectado ' + (i + 1)) : `<div class="po bloq"><p class="m" style="margin:0">Habilidade ${i + 1}: no próximo marco de infectado.</p></div>` }).join('');
    const inf = n0((f.stats.find(x => x.id == 'inf') || {}).cur), fx = M.faces(inf);
    h += `<p class="m" style="font-size:12px;margin:8px 0 0">Infecção <b>${inf}</b>: 3 a 5 dá +2 no teste do poder; 6, 7, 8 e 9 rolam o dado de descontrole (d12, d10, d8 e d6; no valor máximo perde a rodada)${fx ? ' · agora: d' + fx : ''}; em 10 começa a transformação, e os aliados podem intervir até a rolagem de Vontade (DT 15).</p></section>`;
    return h;
  }
  /* habilidade própria (cap. 8): molde, mutações e fraqueza, aprovada pelo mestre */
  function vHP(f) {
    const s = f.sfl, h = M.hpDe(f), ehM = mestre(f) || (!f._camp && f._dono == ME.id), ok = M.hpAprovada(f);
    if (!h) return `<section class="card"><h2>Habilidade própria</h2><p class="m">Um poder só seu: você descreve como ele parece; a mecânica vem de um molde, uma mutação e uma fraqueza obrigatória. O mestre aprova antes de entrar na ficha.</p>${podeEditar(f) ? '<button class="add" data-act="sfl-hp-novo" type="button">Montar habilidade própria</button>' : ''}</section>`;
    const g = M.GRAUS[n0(h.grau) || 1], prob = M.hpProblemas(h, s.marco), ed = podeEditar(f);
    const chip = (k, lista, sel_, max) => lista.map(([id, n, d]) => `<button class="mini ${(sel_ || []).includes(id) ? 'on' : ''}" data-act="sfl-hp-${k}" data-k="${id}" type="button" title="${esc(d)}" ${ed ? '' : 'disabled'}>${esc(n)}</button>`).join('');
    const est = ok ? '<b>Aprovada pelo mestre.</b>' : s.hpOk ? '<b>Mudou depois da aprovação:</b> o mestre precisa aprovar de novo.' : h.enviada ? 'Esperando o mestre aprovar.' : 'Ainda não enviada ao mestre.';
    return `<section class="card"><h2>Habilidade própria: ${esc(h.nome || 'sem nome')} (grau ${n0(h.grau) || 1})</h2>
<label class=fld>Nome${inp('sfl.hp.nome', h.nome || '', ed ? 'data-rr' : 'disabled')}</label>
<label class=fld>Como ela parece${inp('sfl.hp.desc', h.desc || '', (ed ? '' : 'disabled ') + 'placeholder="garras de osso, grito sônico, pele que escurece"')}</label>
<label class=fld>Molde ${sel('sfl.hp.molde', [['', '— escolha —']].concat(M.MOLDES.map(m => [m[0], m[1] + ': ' + m[2]])), h.molde || '', 'data-rr' + (ed ? '' : ' disabled'))}</label>
<p class="m" style="margin:6px 0 2px">Mutações (${(h.mut || []).length}/${g.mut})</p><div class="itr" style="flex-wrap:wrap">${chip('mut', M.MUTACOES, h.mut)}</div>
<p class="m" style="margin:6px 0 2px">Fraqueza (o preço; não dá desconto)</p><div class="itr" style="flex-wrap:wrap">${chip('fraq', M.FRAQUEZAS, h.fraq)}${n0(h.grau) > 1 ? `<button class="mini ${h.reforco ? 'on' : ''}" data-act="sfl-hp-reforco" type="button" ${ed ? '' : 'disabled'}>Reforçar a fraqueza</button>` : ''}</div>
<p class="m" style="margin:8px 0 2px">${esc(M.hpTexto(h))}.</p>
${prob.length ? `<p class="m" style="margin:4px 0">Falta: ${prob.map(esc).join(' ')}</p>` : ''}<p class="m" style="margin:4px 0">${est}${s.hpNota ? ' Nota do mestre: <i>' + esc(s.hpNota) + '</i>' : ''}</p>
<div class="itr">${ed && !ok && !prob.length ? '<button class="mini" data-act="sfl-hp-enviar" type="button">Enviar ao mestre</button>' : ''}${ehM && !ok && !prob.length ? '<button class="mini" data-act="sfl-hp-ok" type="button">Aprovar</button><button class="mini" data-act="sfl-hp-nota" type="button">Pedir ajuste</button>' : ''}${ok && ed ? '<button class="roll" data-act="sfl-hp-usar" type="button">Usar</button>' : ''}${ed && !s.hpOk ? '<button class="x" data-act="sfl-hp-apagar" type="button">Apagar</button>' : ''}</div>
<p class="m" style="font-size:12px;margin:6px 0 0">Custo por uso = 1 + mutações. Subir de grau ocupa a escolha do marco 6 (grau 2) ou 8 (grau 3), só se a história deu motivo; cada grau pede uma segunda fraqueza ou reforça a que já tem, e deixa uma marca visível no corpo.</p></section>`;
  }

  const vNotas = f => vDocsSec(f) + vNotasSec(f);

  /* ---------- atualização sem redesenhar ---------- */
  function derive(f) {
    const D = ULT || calc(f).D;
    f.stats.forEach((s, i) => { const e = document.getElementById('sb' + i); if (e) { e.style.width = (s.max > 0 ? Math.max(0, Math.min(100, s.cur / s.max * 100)) : 0) + '%'; e.style.background = s.c } });
    f.skills.forEach((k, i) => { const at = R.atr(f, k.a), b = n0(k.t) + n0(k.o), t = (at > 0 ? at : 2) + 'd20' + (at > 0 ? '' : '↓') + (b ? ' ' + sinal(b) : ''), e = document.getElementById('sk' + i); if (e) e.textContent = t });
    const set = (k, v) => document.querySelectorAll(`[data-d="${k}"]`).forEach(e => e.textContent = v);
    ['pv', 'pe', 'medo', 'inf'].forEach(id => { const s = f.stats.find(x => x.id == id); if (s) { set('mx-' + id, n0(s.max)); set('max-' + id, 'máx. ' + n0(s.max)) } });
    set('faixa', ' · ' + D.faixa[1]); set('pts', D.pontos);
    const ct = document.getElementById('ct'); if (ct) { ct.textContent = `${n0(D.usado)} / ${D.slots} espaços` + (D.excesso ? ' — passou do limite: não dá para carregar' : D.sobre ? ' — sobrecarregado (−3 m, desvantagem em Parkour e Furtividade, sem Impulso)' : ''); ct.className = D.sobre ? 'over' : 'm' }
  }
  function depois(f, rr) {
    const antes = ss(f.sfl), { msg } = calc(f);
    if (msg.length) toast(msg.map(esc).join(' · '));
    if (rr || msg.length || ss(f.sfl) != antes) return true;
    derive(f); return false;
  }

  /* ---------- rolagens ---------- */
  const rotuloR = f => esc(f.nome || 'Ficha');
  function rola(f, titulo, at, bonus, extra, nota) {
    const r = R.teste(at, VD + n0(extra), bonus), vd = VD + n0(extra);
    toast(`${rotuloR(f)} · ${esc(titulo)}${vd ? (vd > 0 ? ' (vantagem)' : ' (desvantagem)') : ''}: [${r.r}] → ${r.d}${bonus ? ' ' + sinal(bonus) : ''} = <b>${r.total}</b>${nota ? ' · ' + nota : ''}`);
    return r;
  }
  function gasta(f, id, v) { const s = f.stats.find(x => x.id == id); if (!s) return; s.cur = Math.max(0, n0(s.cur) - v); const i = document.querySelector(`[data-p="stats.${f.stats.indexOf(s)}.cur"]`); if (i) i.value = s.cur; touch(f); derive(f) }
  function sobe(f, id, v) { const s = f.stats.find(x => x.id == id); if (!s) return; s.cur = Math.min(n0(s.max), n0(s.cur) + v); const i = document.querySelector(`[data-p="stats.${f.stats.indexOf(s)}.cur"]`); if (i) i.value = s.cur; touch(f); derive(f) }

  /* perícia livre da criação (Técnico: 2) e perícia dos marcos 3 e 7 */
  const nivelTxt = t => (R.TREINO.find(x => x[0] == n0(t)) || [0, '+' + n0(t)])[1];
  function escolherLivre(f) {
    if (!ULT.C) { toast('Escolha a classe primeiro.'); return } if (!ULT.livrePend) return;
    janela('Perícia livre', '<p class="m" style="margin:0">Qualquer perícia que você ainda não treinou pela origem, pela classe ou por um marco.</p>',
      f.skills.map(k => botao(k.n, k.n, R.jaTreinada(f, k.n) ? 'já treinada' : n0(k.t) >= 3 ? nivelTxt(k.t) + ' na ficha: só registra' : 'treinar (+3)', R.jaTreinada(f, k.n))).join(''),
      (b, fecha) => { const ok = R.poeLivre(f, b.dataset.k); fecha(); if (!ok) return; calc(f); touch(f); render() });
  }
  function escolherPerMarco(f, m) {
    if (!ULT.perPend.includes(m)) return;
    janela('Perícia do marco ' + m, `<p class="m" style="margin:0">Suba uma perícia em um nível <b>ou</b> treine uma do zero. Não gasta a escolha dos marcos pares.${ULT.teto < 9 ? ' Expert só a partir do marco 7.' : ''}</p>`,
      f.skills.map(k => { const novo = n0(k.t) + 3, cheio = novo > ULT.teto; return botao(k.n, k.n, nivelTxt(k.t) + (cheio ? (n0(k.t) >= 9 ? ' (máximo)' : ' (expert só no marco 7)') : ' → ' + nivelTxt(novo)), cheio) }).join(''),
      (b, fecha) => { const ok = R.poePerMarco(f, m, b.dataset.k); fecha(); if (!ok) return; calc(f); touch(f); render() });
  }

  function escolher(f) {
    const s = f.sfl, C = ULT.C; if (!C) { toast('Escolha a classe primeiro.'); return }
    const tem = n => s.esc.some(e => e.k == 'hab' && e.n == n);
    janela('Escolha de marco', '<p class="m" style="margin:0">Uma habilidade da classe <b>ou</b> um benefício geral.</p>',
      `<p class="m" style="margin:8px 0 2px"><b>Habilidades de ${esc(C.n)}</b></p>` + C.habs.map(h => botao('h:' + h.n, h.n, h.d, tem(h.n))).join('') +
      '<p class="m" style="margin:8px 0 2px"><b>Benefícios gerais</b></p>' + R.BENEFICIOS.map(b => botao('b:' + b[0], b[1], '', false)).join('') +
      (M.marcoInfo(f).podeGrau ? '<p class="m" style="margin:8px 0 2px"><b>Habilidade própria</b></p>' + botao('g:grau', 'Subir para o grau ' + M.marcoInfo(f).proxGrau, 'Só se a história deu motivo. Pede mutação/fraqueza nova e a aprovação do mestre.', false) : ''),
      (b, fecha) => { const k = b.dataset.k;
        if (k.startsWith('h:')) { s.esc.push({ k: 'hab', n: k.slice(2) }); fecha(); calc(f); touch(f); render(); return }
        if (k == 'g:grau') { const h = M.hpDe(f), g = n0(h.grau) + 1; h.grau = g; h.enviada = false; s.esc.push({ k: 'grau', n: String(g) }); fecha(); calc(f); touch(f); render(); toast('Grau ' + g + ': escolha a mutação e a fraqueza novas e envie ao mestre.'); return }
        const t = k.slice(2);
        if (t == 'atr') { fecha(); janela('Qual atributo?', '', R.ATR.map(([id, n]) => botao(id, n, 'valor atual ' + R.atr(f, id), R.atr(f, id) >= 5)).join(''), (b2, f2) => { const i = idxAt(f, b2.dataset.k); f.attrs[i].v = n0(f.attrs[i].v) + 1; s.esc.push({ k: 'atr', n: b2.dataset.k }); f2(); calc(f); touch(f); render() }); return }
        if (t == 'per') { fecha(); janela('Qual perícia?', '', f.skills.map((k2, i) => botao(String(i), k2.n, nivelTxt(k2.t) + (n0(k2.t) < 9 && n0(k2.t) + 3 > ULT.teto ? ' (expert só no marco 7)' : ''), n0(k2.t) + 3 > ULT.teto)).join(''), (b2, f2) => { const k2 = f.skills[+b2.dataset.k]; k2.t = n0(k2.t) + 3; s.esc.push({ k: 'per', n: k2.n }); f2(); calc(f); touch(f); render() }); return }
        if (t == 'arma') { fecha(); trocarArma(f, true); return }
        if (t == 'vida') { const v = R.atr(f, 'cor'); s.esc.push({ k: 'vida', n: String(v) }); fecha(); calc(f); touch(f); render(); toast(`+${v} de Vida máxima.`); return } });
  }
  function trocarArma(f, viaMarco) {
    const s = f.sfl;
    janela('Arma especial', '<p class="m" style="margin:0">Treino próprio para cada arma. Arco curto e composto dividem o mesmo treino; besta leve e pesada também.</p>',
      R.ESPECIAIS.map(n => botao(n, n, s.armas.some(a => a.f == n) ? 'já treinada: sobe um nível' : 'treino +3', false)).join(''),
      (b, fecha) => { const n = b.dataset.k, a = s.armas.find(x => x.f == n);
        if (a) { if (n0(a.t) >= 9) { toast('Já é expert.'); return } a.t = n0(a.t) + 3 } else s.armas.push({ f: n, t: 3 });
        if (viaMarco) s.esc.push({ k: 'arma', n }); fecha(); calc(f); touch(f); render() });
  }
  function catalogo(f) {
    const o = janela('Catálogo', '<input id="catq" placeholder="Buscar" style="width:100%">', R.GRUPOS.map(([t, l]) => `<p class="m cat-g" style="margin:8px 0 2px"><b>${l}</b></p>` + R.CAT.map((it, i) => [it, i]).filter(([it]) => it.tipo == t)
      .map(([it, i]) => botao(String(i), it.n, [it.arma ? it.arma.dano + ' · crít. ' + it.arma.crit : it.desc || ''].concat(R.etiquetas(it)).filter(Boolean).join(' · '), false)).join('')).join(''),
      (b, fecha) => { const c = R.CAT[+b.dataset.k], it = R.poeItem(f, c.n, n0(c.lote || 1));
        if (it.tipo == 'mochila' && !f.inv.items.some(x => x !== it && x.tipo == 'mochila' && x.eq)) it.eq = true;
        fecha(); calc(f); touch(f); render(); toast(esc(c.n) + ' adicionado.') });
    o.oninput = e => { const q = R.norm(e.target.value); o.querySelectorAll('.cat-i').forEach(b => b.style.display = R.norm(b.textContent).includes(q) ? '' : 'none') };
  }
  const cDT = (f, per) => { const k = f.skills.find(x => x.n == per); return { at: R.atr(f, k ? k.a : 'men'), b: R.treinoDe(f, per) } };
  /* pergunta onde a ação acontece: na base (oficina) ou fora */
  function ondeFaz(titulo, txtBase, txtFora, ok) {
    janela(titulo, '', botao('base', 'Na oficina da base', txtBase, false) + botao('fora', 'Fora da base', txtFora, false), (b, fecha) => { fecha(); ok(b.dataset.k == 'base') });
  }
  function modificar(f, i) {
    const it = f.inv.items[i], lim = R.limiteMods(it), M = it.mods || [], cheio = M.length >= lim;
    janela('Modificar: ' + (it.n || 'arma'), `<p class="m" style="margin:0">Limite desta arma: <b>${lim}</b> (tem ${M.length}). Cada modificação entra uma vez. Instalar leva 1 hora: na oficina da base sem teste; fora da base, Técnica DT 15 e kit de ferramentas.</p>`,
      R.modsPossiveis(it).map(m => { const falta = R.faltaMat(f, m.mat), ja = M.includes(m.id);
        return botao(m.id, m.n, `${m.d} · materiais: ${Object.entries(m.mat).map(([k, q]) => q + ' ' + k.split('|').join(' ou ')).join(', ')}${ja ? ' · já instalada' : falta.length ? ' · faltam ' + falta.join(', ') : ''}`, ja || cheio || (falta.length && !podeMec(f))) }).join('') || '<p class="m">Nenhuma modificação serve nesta arma.</p>',
      (b, fecha) => { const m = R.dados.mods.find(x => x.id == b.dataset.k), falta = R.faltaMat(f, m.mat); fecha();
        const instala = gasta => { if (gasta) R.gastaMat(f, m.mat); const alvo = f.inv.items.find(x => x === it); if (!alvo) return; alvo.mods = (alvo.mods || []).concat(m.id); calc(f); touch(f); render(); toast(`${esc(m.n)} instalada em ${esc(it.n)}.${gasta ? '' : ' (sem gastar materiais)'}`) };
        if (falta.length) { pergunta({ titulo: 'Modificação', texto: `Faltam ${falta.join(', ')}. Instalar mesmo assim, sem gastar materiais? (só o mestre)`, sim: 'Instalar', perigo: false }).then(ok => { if (ok) instala(false) }); return }
        ondeFaz('Onde vai instalar?', 'Sem teste.', 'Técnica DT 15; precisa de kit de ferramentas.', base => {
          if (base) return instala(true);
          if (!R.temMat(f, 'Kit de ferramentas')) { toast('Fora da base precisa de um <b>kit de ferramentas</b> no inventário.'); return }
          const c = cDT(f, 'Técnica'), r = rola(f, 'Técnica (instalar ' + m.n + ')', c.at, c.b, 0, 'DT 15');
          if (r.total >= 15) instala(true); else toast(`Técnica ${r.total}: não conseguiu instalar ${esc(m.n)} (DT 15). Os materiais ficam; dá para tentar de novo.`) }) });
  }
  function fabricar(f) {
    janela('Fabricar', '<p class="m" style="margin:0">Escolha a receita. A ficha confere e gasta os materiais do inventário.</p>',
      R.dados.receitas.map((r, k) => { const falta = R.faltaMat(f, r.mat);
        return botao(String(k), r.n + (r.q > 1 ? ' (' + r.q + ')' : ''), `${Object.entries(r.mat).map(([m, q]) => q + ' ' + m).join(', ')} · ${r.dt ? r.per.join(' ou ') + ' DT ' + r.dt : 'sem teste'}${r.quim ? ' · química' : ''}${r.nota ? ' · ' + r.nota : ''}${falta.length ? ' · faltam ' + falta.join(', ') : ''}`, falta.length > 0) }).join(''),
      (b, fecha) => { const r = R.dados.receitas[+b.dataset.k]; fecha();
        const faz = base => {
          if (!base && r.quim && !R.temMat(f, 'Kit de química')) { toast('Receita química fora da base precisa de um <b>kit de química</b>.'); return }
          if (!r.dt) { R.gastaMat(f, r.mat); R.poeItem(f, r.n, r.q); calc(f); touch(f); render(); toast(`Fabricou ${esc(r.n)}.`); return }
          const per = r.per.slice().sort((x, y) => R.treinoDe(f, y) - R.treinoDe(f, x))[0], c = cDT(f, per), x = rola(f, per + ' (fabricar ' + r.n + ')', c.at, c.b, 0, 'DT ' + r.dt);
          if (x.total >= r.dt) { R.gastaMat(f, r.mat); R.poeItem(f, r.n, r.q); toast(`${esc(per)} ${x.total} (DT ${r.dt}): fabricou <b>${esc(r.n)}${r.q > 1 ? ' ×' + r.q : ''}</b>.`) }
          else { R.gastaMat(f, r.mat, 0.5); let t2 = `${esc(per)} ${x.total} (DT ${r.dt}): falhou e perdeu metade dos materiais.`;
            if (r.explode && r.dt - x.total >= 5) { const dn = 1 + Math.floor(Math.random() * 6); gasta(f, 'pv', dn); t2 += ` <b>Explodiu na mão: ${dn} de dano.</b>` }
            toast(t2) }
          calc(f); touch(f); render() };
        ondeFaz('Onde vai fabricar?', 'Na oficina da base.', r.quim ? 'Precisa de kit de química.' : 'Mesmo teste.', faz) });
  }
  function usar(f, i) {
    const it = f.inv.items[i], s = f.sfl, q = n0(it.qtd === undefined ? 1 : it.qtd); if (q <= 0) { toast('Acabou.'); return }
    const menos = () => { if (it.usos !== undefined) { it.usos = n0(it.usos) - 1; if (it.usos <= 0) { it.qtd = q - 1; it.usos = q - 1 > 0 ? 5 : 0 } } else it.qtd = q - 1;
      if (n0(it.qtd) <= 0) f.inv.items.splice(f.inv.items.indexOf(it), 1) };
    const fim = t2 => { calc(f); touch(f); render(); toast(t2) };
    if (it.uso == 'bandagem' || it.uso == 'kit') {
      const outros = f._camp ? ALL.filter(x => x.id != f.id && x._camp == f._camp && x.sfl) : [];
      const aplica = async alvo => {
        const ax = alvo || f, sx = ax.sfl || {};
        if (sx.tratado && !await pergunta({ titulo: 'Ferimento já tratado', texto: 'Bandagem é uma vez por ferimento. Usar mesmo assim? (o mestre decide)', sim: 'Usar mesmo assim', perigo: false })) return;
        const c = cDT(f, 'Medicina'), r = rola(f, 'Medicina (' + it.n + (alvo ? ' em ' + (alvo.nome || 'aliado') : '') + ')', c.at, c.b, it.uso == 'kit' ? 1 : 0, 'DT 15'); menos();
        if (r.total < 15) return fim(`Medicina ${r.total} (DT 15): não fez efeito. ${esc(it.n)} gasto.`);
        let cura = 1 + Math.floor(Math.random() * (R.tem(f, 'Remendo') ? 6 : 4)); if (s.origem == 'veterinario') cura = Math.max(0, cura - 1);
        const cond = (sx.cond || []).filter(k => k.k != 'sangra');
        if (!alvo) { s.cond = cond; s.tratado = true; sobe(f, 'pv', cura) }
        else { const q = await db.from('sfl_acoes').insert({ campanha_id: f._camp, tipo: 'cura', atacante: f.id, alvo: alvo.id, dados: { item: it.n, cura } }).select('id');
          if (q.error) { toast('Não consegui curar a outra ficha: ' + esc(q.error.message) + ' (o mestre precisa rodar a etapa 31)'); return }
          const rr = await db.rpc('sfl_responder', { p_acao: q.data[0].id, p_resposta: { cura, item: it.n }, p_efeitos: [{ f: 'b', st: 'pv', d: cura }, { f: 'b', tratado: true }, { f: 'b', cond }] });
          if (rr.error) { toast('Não consegui curar: ' + esc(rr.error.message)); return } }
        return fim(`Medicina ${r.total}: <b>+${cura} Vida</b> em ${esc(alvo ? alvo.nome || 'aliado' : 'você')}${R.tem(f, 'Remendo') ? ' (Remendo: 1d6)' : ''}${s.origem == 'veterinario' ? ' (Veterinário: −1 em humanos)' : ''}; para o sangramento. Uma vez por ferimento.`) };
      if (!outros.length) return aplica(null);
      janela('Usar ' + (it.n || 'bandagem') + ' em quem?', '', botao('eu', 'Em mim', '', false) + outros.map(x => botao(x.id, x.nome || 'Sem nome', (x.sfl && x.sfl.tratado ? 'ferimento já tratado' : ''), false)).join(''),
        (b, fecha) => { fecha(); aplica(b.dataset.k == 'eu' ? null : outros.find(x => x.id == b.dataset.k)) });
      return }
    if (it.uso == 'adrenalina') { menos(); s.adren = n0(s.adren) + 1; calc(f); sobe(f, 'pe', 3); return fim('Adrenalina: <b>+3 Fôlego</b> agora; −1 de Fôlego máximo até o descanso longo.') }
    if (it.uso == 'estabilizador') { const hoje = f._camp ? 'dia ' + T_(f).dia : new Date().toISOString().slice(0, 10);
      const estab = () => { menos(); s.estabDia = hoje; gasta(f, 'inf', 2); fim('Estabilizador: <b>Infecção −2</b>. Só 1 por dia.') };
      if (s.estabDia == hoje) { pergunta({ titulo: 'Estabilizador', texto: 'Só 1 estabilizador por dia. Usar outro mesmo assim? (o mestre decide)', sim: 'Usar mesmo assim', perigo: false }).then(ok => { if (ok) estab() }); return }
      return estab() }
    if (it.uso == 'analgesico') { menos(); return fim('Analgésico: por uma cena ignora desvantagens de dor e ganha 2 PV temporários.') }
    menos(); fim(`${esc(it.n)} usado.${/ra[cç][aã]o|água/i.test(it.n || '') ? ' Um dia de ' + (/água/i.test(it.n) ? 'água' : 'comida') + '.' : ''}`);
  }
  function parkour(f) {
    const D = ULT, s = f.sfl, T = T_(f);
    const o = janela('Teste de Parkour', `<p class="m" style="margin:0">Reflexo ${R.atr(f, 'ref')}d20 + Parkour ${sinal(R.treinoDe(f, 'Parkour'))}${s.pers ? ' · em perseguição (estágio ' + s.pers + ')' : ''}${s.impVant && D.impulso == 3 ? ' · Impulso 3: vantagem' : ''}.</p>
<label class="sm"><input type="checkbox" id="pkseq"> Sequência complexa (+2 na DT)</label> <label class="sm"><input type="checkbox" id="pkexi"> Esforço extra (+1 Fôlego)</label>${s.pers ? ' <label class="sm"><input type="checkbox" id="pkatr" checked> O obstáculo atrapalha o perseguidor</label>' : ''}
<div class="itr"><label class="sm">Outra DT <input type="number" id="pkdt" value="15" min="0" style="width:70px"></label><label class="sm">Fôlego <input type="number" id="pkfo" value="1" min="0" style="width:60px"></label></div><button class="cat-i" data-k="x"><b>Rolar com a DT acima</b><small>obstáculo que o mestre descreveu</small></button>`,
      R.MOVIMENTOS.map((m, k) => botao(String(k), m[0], m[1] ? `DT ${m[1]} · Fôlego ${m[2]}` : 'automático', false)).join(''),
      (b, fecha) => { const k = b.dataset.k, g = id => o.querySelector('#' + id);
        let dt, fo, nome; if (k == 'x') { dt = n0(g('pkdt').value); fo = n0(g('pkfo').value); nome = 'Obstáculo' } else { [nome, dt, fo] = R.MOVIMENTOS[+k] }
        if (g('pkseq').checked) dt += 2; if (g('pkexi').checked) fo += 1; const atrapalha = !!(g('pkatr') && g('pkatr').checked); fecha();
        if (!dt) { toast(`${esc(nome)}: automático, sem teste.`); return }
        const desv = R.desvAuto(f, D, 'Parkour'), vant = s.impVant && D.impulso == 3 ? 1 : 0;
        if (vant) s.impVant = false;
        const r = rola(f, 'Parkour: ' + nome, R.atr(f, 'ref'), R.treinoDe(f, 'Parkour'), (desv.length ? -1 : 0) + vant, `DT ${dt}${desv.length ? ' · desvantagem: ' + desv.join(', ') : ''}${vant ? ' · vantagem do Impulso' : ''}`);
        const res = R.parkourResultado(r.total, dt);
        if (fo) gasta(f, 'pe', fo);
        let t2 = `Parkour ${r.total} (DT ${dt}): ${res.t}${fo ? ' Fôlego −' + fo + '.' : ''}`;
        if (s.pers) {
          if (res.k <= 1) {
            if (!D.sobre && s.impulso < 3 && s.impRod !== T.rodada + ':' + T.cena) { s.impulso++; s.impRod = T.rodada + ':' + T.cena; if (s.impulso == 3) s.impVant = true }
            if (res.k == 0 && atrapalha) s.pers = Math.min(6, s.pers + 1);
            t2 += ` Impulso ${D.sobre ? '0 (sobrecarregado)' : s.impulso}${s.impRod === T.rodada + ':' + T.cena ? '' : ''}; perseguição: ${R.ESTAGIOS[s.pers]}${s.pers == 6 ? ' (rompa o contato para fugir de vez)' : ''}.`;
          } else { s.impulso = 0; s.impVant = false; s.pers = Math.max(1, s.pers - 1); t2 += ` Impulso zerado; perseguição: ${R.ESTAGIOS[s.pers]}.` }
        }
        calc(f); touch(f); render(); toast(t2);
        if (res.k == 1) janela('Falha por pouco', '<p class="m" style="margin:0">Você consegue, mas o mestre escolhe o custo.</p>', botao('tempo', 'Perde tempo', 'o perseguidor se aproxima ou a cena anda', false) + botao('fol', 'Gasta 1 Fôlego a mais', '', false),
          (b2, f2) => { f2(); if (b2.dataset.k == 'fol') { gasta(f, 'pe', 1); toast('Falha por pouco: −1 Fôlego a mais.') } else { if (s.pers) { s.pers = Math.max(1, s.pers - 1); calc(f); touch(f); render() } toast('Falha por pouco: perdeu tempo.') } });
      });
  }
  /* ---------- volante (livro V1.3, cap. 14). O veículo é da campanha: o mestre cria em base.html ---------- */
  let VSEL = '';
  function vVolante(f) {
    const c = campDe(f); if (!c) return '<section class="card"><h2>Pilotagem e veículos</h2><p class="m">Ponha a ficha numa campanha para usar os veículos do grupo. O teste de Pilotagem está na aba Perícias.</p></section>';
    const L = BS.veiculos(c), meuV = L.find(v => v.cond == f.id), v = L.find(x => x.id == VSEL) || meuV || L[0], at = (k, t, x) => `<button class="mini" data-act="sfl-vol" data-k="${k}" ${v ? `data-v="${esc(v.id)}"` : ''} type="button" ${x || ''}>${t}</button>`;
    if (!v) return `<section class="card"><h2>Pilotagem e veículos</h2><p class="m">O grupo ainda não tem veículo. Quando achar um, o mestre cria na <a href="base.html?camp=${encodeURIComponent(c.id)}">página da base</a>.</p>${at('ler', 'Atualizar')}</section>`;
    const t = BS.tipoV(v.tipo), dir = v.cond == f.id, par = BS.parado(v), outro = v.cond && !dir;
    return `<section class="card"><h2>Pilotagem e veículos</h2>${L.length > 1 ? `<div class="itr" style="flex-wrap:wrap;row-gap:8px;margin-top:8px">${L.map(x => `<button class="mini ${x.id == v.id ? 'on' : ''}" data-act="sfl-vol" data-k="sel" data-v="${esc(x.id)}" type="button">${esc(x.n)}</button>`).join('')}</div>` : ''}
<div class="selos"><div class="selo larga"><b>${esc(v.n)}</b><small>${esc(t.n)}</small></div><div class="selo larga"><b>${v.int}/${v.intMax}</b><small>Integridade</small></div><div class="selo"><b>${v.tq}/${v.tqMax}</b><small>Tanque</small></div><div class="selo"><b>${v.vel}</b><small>Velocidade</small></div>${v.est ? `<div class="selo larga"><b>${v.est} · ${esc(R.ESTAGIOS[v.est])}</b><small>Perseguição</small></div>` : ''}</div>
<p class="m" style="font-size:13px;margin:8px 0">${esc(t.d)}${v.av ? ' Avarias: ' + esc(v.av) + '.' : ''} ${par ? '<b>' + par + '</b>' : dir ? '<b>Você está no volante.</b>' : outro ? 'No volante: <b>' + esc(v.condN || 'outra pessoa') + '</b>.' : 'Ninguém no volante.'}</p>
${dir ? `<button class="add" data-act="sfl-vol" data-k="manobra" data-v="${esc(v.id)}" type="button" ${par ? 'disabled' : ''}>Teste de Pilotagem (${R.atr(f, 'ref')}d20 ${sinal(R.treinoDe(f, 'Pilotagem'))})</button>` : ''}
${dir && v.est ? `<div class="itr" style="flex-wrap:wrap;row-gap:8px;margin-top:8px"><span class="m">Perseguição:</span>${at('est-', '−')}<b>${v.est}</b>${at('est+', '＋')}${at('est0', v.est == 6 ? 'Rompeu o contato' : 'Terminar')}</div>` : ''}
<div class="itr" style="flex-wrap:wrap;row-gap:8px;margin-top:8px">${dir ? at('larga', 'Sair do volante') : at('pega', 'Assumir o volante', outro && !mestre(f) ? 'disabled' : '')}${dir && !v.est ? at('ini', 'Começar perseguição') : ''}${dir ? at('gasta', 'Gastar 1 de combustível', v.tq < 1 ? 'disabled' : '') : ''}${at('galao', 'Pôr 1 galão', v.tq >= v.tqMax ? 'disabled' : '')}${at('conserta', 'Consertar', v.int >= v.intMax ? 'disabled' : '')}${at('ler', 'Atualizar')}</div>
<p class="m" style="font-size:12px;margin:8px 0 0">Dirigir sem perigo não pede teste. Manobra de risco gasta a ação do piloto e o movimento; passageiros agem normalmente, com desvantagem para atirar. Gaste 1 de combustível por travessia longa ou cena de perseguição. Consertar: 1 hora, 2 Peças, 1 Sucata e Técnica DT 15. <a href="base.html?camp=${encodeURIComponent(c.id)}">Ver a base e os veículos</a></p></section>`;
  }
  async function lerCamp(f) { const r = await db.from('campanhas').select('config').eq('id', f._camp).maybeSingle(), c = campDe(f); if (r.data && c) c.config = r.data.config || {} }
  async function mexeV(f, id, ef) {
    const r = await db.rpc('sfl_veiculo', { p_camp: f._camp, p_veic: id, p_ef: ef }); if (r.error) { toast('Não consegui mudar o veículo: ' + esc(r.error.message)); await lerCamp(f); render(); return null }
    const L = (((campDe(f) || {}).config || {}).sfl || {}).veiculos || [], i = L.findIndex(x => x.id == id), nv = typeof r.data == 'string' ? JSON.parse(r.data) : r.data; if (i >= 0) L[i] = nv; return BS.veiculo(nv);
  }
  async function volante(f, k, id) {
    if (k == 'sel') { VSEL = id; render(); return }
    if (k == 'ler') { await lerCamp(f); render(); return }
    await lerCamp(f); const v = BS.veiculos(campDe(f)).find(x => x.id == id); if (!v) { render(); toast('Esse veículo não existe mais.'); return } VSEL = id;
    const mx = async (ef, t) => { const n = await mexeV(f, id, ef); if (n) { render(); if (t) toast(t) } return n };
    if (k == 'pega') return mx({ cond: f.id }, `${esc(v.n)}: você está no volante.`);
    if (k == 'larga') return mx({ cond: '' }, 'Você saiu do volante.');
    if (k == 'ini') return mx({ est: 3 }, 'Perseguição: começa em Perto (3).');
    if (k == 'est0') return mx({ est: 0 }, 'A perseguição terminou. Lembre de gastar 1 de combustível pela cena.');
    if (k == 'est+' || k == 'est-') return mx({ est: Math.max(1, Math.min(6, v.est + (k == 'est+' ? 1 : -1))) });
    if (k == 'gasta') return mx({ tq: -1 }, 'Combustível −1.');
    if (k == 'galao') { const mat = { 'Combustível (galão pequeno)': 1 }; if (R.faltaMat(f, mat).length) { toast('Você não tem um galão de combustível no inventário.'); return }
      if (await mexeV(f, id, { tq: 1 })) { R.gastaMat(f, mat); calc(f); touch(f); render(); toast('Tanque +1: gastou 1 galão.') } return }
    if (k == 'conserta') { const mat = { 'Peças': 2, 'Sucata': 1 }, falta = R.faltaMat(f, mat); if (falta.length) { toast('Faltam ' + esc(falta.join(', ')) + '. O conserto pede 2 Peças e 1 Sucata.'); return }
      const c = cDT(f, 'Técnica'), r = rola(f, 'Técnica (consertar ' + v.n + ')', c.at, c.b, 0, 'DT 15'), g = BS.bonusReparo(campDe(f));
      if (r.total < 15) { R.gastaMat(f, mat, 0.5); calc(f); touch(f); render(); toast(`Técnica ${r.total}: não conseguiu (DT 15) e perdeu metade dos materiais.`); return }
      const q = M.rolar('1d6').soma + g; if (await mexeV(f, id, { int: q })) { R.gastaMat(f, mat); calc(f); touch(f); render(); toast(`Técnica ${r.total}: <b>+${q} de Integridade</b>${g ? ' (garagem +2)' : ''}. Levou 1 hora.`) } return }
    if (k == 'manobra') pilotar(f, v);
  }
  function pilotar(f, v) {
    const s_ = (id, L) => `<select id="${id}">${L.map(([a, b]) => `<option value="${a}">${esc(b)}</option>`).join('')}</select>`;
    const o = janela('Teste de Pilotagem', `<p class="m" style="margin:0">${esc(v.n)}: Reflexo ${R.atr(f, 'ref')}d20, Pilotagem ${sinal(R.treinoDe(f, 'Pilotagem'))}${v.est ? '. Perseguição no estágio ' + v.est : ''}.</p>
<div class="itr" style="flex-wrap:wrap;row-gap:8px;margin-top:8px"><label class="sm">Lugar ${s_('vter', BS.TERRENOS)}</label><label class="sm"><input type="checkbox" id="vaj"> Um passageiro ajudou (vantagem)</label></div>
${v.est ? `<div class="itr" style="flex-wrap:wrap;row-gap:8px;margin-top:8px"><label class="sm">Você ${s_('vpap', [['f', 'foge'], ['p', 'persegue']])}</label><label class="sm">Resultado do rival <input type="number" id="vriv" style="width:70px" placeholder="—"></label><label class="sm">DT do rival <input type="number" id="vrdt" style="width:70px" placeholder="—"></label></div><p class="m" style="font-size:12px;margin:0">O mestre diz o resultado do rival. Deixe em branco para acertar a distância depois.</p>` : ''}
<div class="itr" style="flex-wrap:wrap;row-gap:8px;margin-top:8px"><label class="sm">Outra DT <input type="number" id="vdt" value="15" min="0" max="40" style="width:70px"></label></div>`,
      (v.est ? botao('livre', 'Trecho livre', 'sem obstáculo: compara os resultados; o veículo mais rápido tem vantagem', false) : '') + botao('x', 'Usar a DT acima', 'manobra que o mestre descreveu', false) + BS.MANOBRAS.map((m, i) => botao(String(i), m[0], 'DT ' + m[1], false)).join(''),
      async (b, fecha) => {
        const g = id => o.querySelector('#' + id), k = b.dataset.k, livre = k == 'livre', m = BS.MANOBRAS[+k], dt = livre ? 0 : k == 'x' ? n0(g('vdt').value) : m[1];
        const ter = g('vter').value || (m && m[2]) || '', aj = BS.ajusteV(v, ter), ajuda = g('vaj').checked, foge = !g('vpap') || g('vpap').value == 'f', tR = g('vriv') && g('vriv').value !== '' ? n0(g('vriv').value) : null, dR = g('vrdt') && g('vrdt').value !== '' ? n0(g('vrdt').value) : dt;
        let rapido = false; if (livre) rapido = await pergunta({ titulo: 'Trecho livre', texto: 'O seu veículo (velocidade ' + v.vel + ') é mais rápido que o do rival?', sim: 'É mais rápido', nao: 'Não é', perigo: false });
        fecha(); const vd = Math.sign((aj > 0 || ajuda || rapido ? 1 : 0) + (aj < 0 ? -1 : 0));
        const r = rola(f, 'Pilotagem: ' + (livre ? 'trecho livre' : m ? m[0] : 'manobra'), R.atr(f, 'ref'), R.treinoDe(f, 'Pilotagem'), vd, livre ? '' : 'DT ' + dt);
        const res = livre ? { k: 0, t: 'Trecho livre.' } : BS.manobra(r.total, dt), ef = {}; let t2 = `Pilotagem ${r.total}${livre ? '' : ' (DT ' + dt + ')'}: ${res.t}`;
        if (v.est && tR !== null) { const d = livre ? BS.disputa(v.est, foge, r.total, tR) : BS.disputa(v.est, foge, r.total - dt, tR - dR); ef.est = d.est; t2 += ` Distância: <b>${d.est} · ${esc(R.ESTAGIOS[d.est])}</b>${d.est == 6 ? ' (falta romper o contato)' : ''}.` }
        if (res.d && await pergunta({ titulo: res.k == 3 ? 'Complicação grave' : 'A manobra falhou', texto: `${t2.replace(/<[^>]*>/g, '')}\nHouve colisão? O veículo perde ${res.d} de Integridade.`, sim: 'Bateu', nao: 'Não bateu', perigo: false })) {
          const dn = M.rolar(res.d).soma; ef.int = -dn; t2 += ` Colisão: <b>−${dn} de Integridade</b>.`;
          if (res.k == 3) { const oc = BS.danoOcup(v, dn); if (oc > 0) { M.aplicaDano(f, oc, T_(f)); touch(f); t2 += ` Cada ocupante sofre <b>${oc} de dano</b> (o seu já foi descontado).` } }
          if (v.int - dn <= 0) t2 += ' <b>O veículo parou de funcionar.</b>'; }
        if (Object.keys(ef).length) await mexeV(f, v.id, ef); calc(f); render(); toast(t2);
      });
  }
  function descanso(f, tipo) {
    const s = f.sfl, st = id => f.stats.find(x => x.id == id);
    if (tipo == 'curto') { const fo = st('pe'); fo.cur = n0(fo.max); s.enx = null; if(s.usos)delete s.usos.enxaqueca; calc(f); touch(f); render(); toast('Descanso curto: Fôlego cheio e a enxaqueca passa.'); return }
    const bb = f._camp ? BS.bonusDescanso(campDe(f)) : { enf: 0, medo: 0 };
    janela('Descanso longo', '<p class="m" style="margin:0">Uma noite. O mestre decide se o lugar é seguro.</p>', (bb.enf || bb.medo ? botao('base', 'Na base', 'Lugar seguro' + (bb.enf ? ', mais ' + (bb.enf > 1 ? '1d4' : '2') + ' de Vida (enfermaria)' : '') + (bb.medo ? ', Medo −3 (alojamento)' : ''), false) : '') + botao('seg', 'Lugar seguro', '1d6 + Corpo de Vida, Medo −2, Infecção −1', false) +
      botao('imp', 'Lugar improvisado', s.origem == 'morador-de-rua' ? 'Morador de rua: Medo −2, Infecção não baixa' : 'Vida e Fôlego, sem baixar Medo nem Infecção', false), (b, fecha) => { fecha();
      const naBase = b.dataset.k == 'base', seguro = naBase || b.dataset.k == 'seg', medoOk = seguro || s.origem == 'morador-de-rua';
      const cura = 1 + Math.floor(Math.random() * 6) + R.atr(f, 'cor') + (naBase && bb.enf ? bb.enf > 1 ? 1 + Math.floor(Math.random() * 4) : 2 : 0), mMedo = 2 + (naBase ? bb.medo : 0); s.adren = 0; s.impulso = 0; s.pers = 0; s.enx = null; if(s.usos)delete s.usos.enxaqueca; calc(f);
      const pv = st('pv'), m = st('medo'), inf = st('inf'), fo = st('pe');
      pv.cur = Math.min(n0(pv.max), n0(pv.cur) + cura); if (medoOk) m.cur = Math.max(0, n0(m.cur) - mMedo); if (seguro) inf.cur = Math.max(0, n0(inf.cur) - 1); fo.cur = n0(fo.max);
      calc(f); touch(f); render(); toast(`Descanso longo: <b>+${cura} Vida</b> (1d6 + Corpo${naBase && bb.enf ? ' + enfermaria' : ''})${medoOk ? ', Medo −' + mMedo : ''}${seguro ? ', Infecção −1' : ''}. Fôlego cheio.`) });
  }
  /* fim de cena: fraquezas que cobram no fim (Predador, Toxina) e a enxaqueca da Mente */
  function fimCena(f) {
    const s = f.sfl, T = T_(f), L = R.linha(s.linha), usou = s.poderCena === T.cena || M.usado(f, 'poderCena', 'cena', T), msg = [];
    if (L && usou && L.id == 'predador') { const st = M.temInf(f, 'Estômago de ferro'); const c = f.inv.items.find(it => /ra[cç][aã]o/i.test(it.n || '') && R.qtdDe(it) > 0);
      if (st) msg.push('Estômago de ferro: a Fome espera três cenas.'); else if (c) { c.qtd = R.qtdDe(c) - 1; if (c.qtd <= 0) f.inv.items.splice(f.inv.items.indexOf(c), 1); msg.push('Fome: gastou 1 Ração.') } else { s.fome = true; msg.push('Fome: sem comida, desvantagem em Vontade até comer.') } }
    if (L && usou && L.id == 'toxina') { const inf = n0((f.stats.find(x => x.id == 'inf') || {}).cur), d = M.rolar(inf >= 6 ? '1d6' : '1d4').soma - (M.temInf(f, 'Imunidade') ? 1 : 0); if (d > 0) { M.aplicaDano(f, d, T); msg.push('Intoxicação: −' + d + ' PV (a armadura não reduz).') } }
    if (s.enx) { s.enx = null; if(s.usos)delete s.usos.enxaqueca; msg.push('A enxaqueca da cena passa.') }
    s.poderCena = null; if (s.usos) delete s.usos.poderCena; calc(f); touch(f); render(); toast(msg.length ? msg.join(' ') : 'Fim de cena: nada a pagar.');
  }

  /* ---------- combate com o motor (sfl-motor.js) ---------- */
  function gastaMun(f, it, g) {
    const m = g.mun; if (!m) return { ok: true, txt: '' };
    const n = g.ataques > 1 && m.rajada ? 2 : 1;
    if (m.tipo == 'proprio') { if (R.qtdDe(it) < 1) return { ok: false, txt: 'Acabou.' };
      it.qtd = R.qtdDe(it) - 1; if (m.recupera) { s_(f).recuperar = (s_(f).recuperar || []).concat([{ n: it.n, q: 1 }]) } if (it.qtd <= 0 && !m.recupera) f.inv.items.splice(f.inv.items.indexOf(it), 1); return { ok: true, txt: '' } }
    if (m.combustivel) { const T = T_(f); if (M.usado(f, 'comb:' + it.id, 'cena', T)) return { ok: true, txt: '' }; if (M.reserva(f, m.nome) < 1) return { ok: false, txt: 'Sem combustível.' }; R.gastaMat(f, { 'Combustível': 1 }); M.marca(f, 'comb:' + it.id, T); return { ok: true, txt: ' · −1 combustível (a cena)' } }
    if (m.arco || !m.cap) { if (M.reserva(f, m.nome) < n) return { ok: false, txt: 'Sem ' + (m.arco ? 'flechas' : 'munição') + ' na reserva.' };
      R.gastaMat(f, { [m.nome.split(' (')[0]]: n }); if (m.arco) s_(f).recuperar = (s_(f).recuperar || []).concat([{ n: 'Flechas ou virotes', q: n, metade: 1 }]); return { ok: true, txt: ' · −' + n + (m.arco ? ' flecha' : ' bala') } }
    if (n0(it.carga) < n) return { ok: false, txt: 'Pente vazio: recarregue.' };
    it.carga = n0(it.carga) - n; return { ok: true, txt: ' · pente ' + it.carga + '/' + m.cap };
  }
  const s_ = f => f.sfl;
  function atacar(f, i) {
    const it = itemDe(f, i); if (!it) return; if (it.quebrada) { toast(esc(it.n) + ' está quebrada. Conserte antes.'); return }
    const T = T_(f), o = Object.assign({}, OPC); const trava=M.impedimento(f,T,'acao'); if(trava){toast(trava);return}
    if (o.pancada) { if (n0((f.stats.find(x => x.id == 'pe') || {}).cur) < 1) { toast('Sem Fôlego para a Pancada pesada.'); return } gasta(f, 'pe', 1) }
    const g = M.golpe(f, it, o, T), mu = it.virtual ? { ok: true, txt: '' } : gastaMun(f, it, g);
    if (!mu.ok) { toast(esc(mu.txt)); return }
    M.marcaTurno(f,T,'acao'); g.usos.forEach(k => M.marca(f, { _facaCostas: 'faca-costas', _maoFirme: 'mao-firme', _golpeRapido: 'golpe-rapido' }[k], T));
    const linhas = [];
    for (let k = 0; k < g.ataques; k++) { const r = M.rolaGolpe(g, VD + (k && g.ataques > 1 && /Rajada/.test(g.nome) ? -1 : 0));
      linhas.push(`[${r.r}] → ${r.d}${g.bonus ? ' ' + sinal(g.bonus) : ''} = <b>${r.total}</b>${r.critico ? ' · <b>CRÍTICO ×' + g.crit.x + '</b> se acertar' + (g.fx.length ? ' (' + esc(g.fx.join('; ')) + ')' : '') : ''}${r.nat1 && g.quebra ? ' · 1 em um dado: se falhou, a arma quebra <button class="mini" data-act="sfl-quebra" data-i="' + i + '">Marcar quebrada</button>' : ''}${r.nat1 && g.explode ? ' · <b>1: explode na mão!</b>' : ''}`) }
    LAST = { i, g }; OPC = {}; calc(f); touch(f); render();
    toast(`${rotuloR(f)} · ${esc(g.nome)}${g.nota.length ? ' (' + esc(g.nota.join('; ')) + ')' : ''}: ${linhas.join(' · ')}${mu.txt}${g.alerta ? ' · Alerta +' + g.alerta : ''}`);
  }
  function recarregar(f, i) {
    const it = f.inv.items[i], m = it && M.municaoDe(it); if (!m || !m.cap) return;
    const falta = m.cap - n0(it.carga), tem = M.reserva(f, m.nome), q = Math.min(falta, tem);
    if (falta <= 0) { toast('Já está cheia.'); return } if (q <= 0) { toast('Sem munição na reserva.'); return }
    R.gastaMat(f, { [m.nome.split(' (')[0]]: q }); it.carga = n0(it.carga) + q;
    const lenta = m.lenta && !(it.mods || []).includes('carregador-rapido') && !R.tem(f, 'Recarga rápida');
    calc(f); touch(f); render(); toast(`${esc(it.n)}: +${q} no pente (${it.carga}/${m.cap}). ${R.tem(f, 'Recarga rápida') ? 'Recarga rápida: ação de movimento.' : lenta ? 'Recarga lenta: gasta a ação e o movimento.' : m.besta ? 'Recarga completa: gasta a ação.' : 'Gasta a ação.'}`);
  }
  function recuperar(f) {
    const s = f.sfl, L = s.recuperar || [], msg = [];
    const fl = L.filter(x => x.metade).reduce((t, x) => t + x.q, 0), vol = Math.floor(fl / 2);
    if (vol) { R.poeItem(f, 'Flechas ou virotes', vol); msg.push(vol + ' flecha(s) de ' + fl) }
    L.filter(x => !x.metade).forEach(x => { const it = f.inv.items.find(y => y.n == x.n); if (it) it.qtd = R.qtdDe(it) + x.q; else R.poeItem(f, x.n, x.q); msg.push(x.q + ' ' + x.n) });
    s.recuperar = []; calc(f); touch(f); render(); toast('Recuperou: ' + esc(msg.join(', ') || 'nada') + '.');
  }
  /* reação rolada na ficha (sem atacante): esquiva, bloqueio ou contra-ataque */
  function reagir(f, k) {
    const T = T_(f), RE = M.reacoes(f, { melee: true, fx: [] }, T), r0 = RE.find(r => r.k == k);
    if (!r0) { toast(k == 'contra' ? 'Contra-ataque precisa de uma arma corpo a corpo pronta.' : 'Indisponível.'); return }
    if (r0.ok === false) { toast('Sem Fôlego para esquivar.'); return }
    const r = M.rolaReacao(f, Object.assign({}, r0, { dados: r0.dados + VD }), T); calc(f); touch(f); render();
    let x = `${rotuloR(f)} · ${esc(r0.n)}: [${r.r}] → ${r.d}${r0.bonus ? ' ' + sinal(r0.bonus) : ''} = <b>${r.total}</b>`;
    if (k == 'esquiva') x += r0.custo ? ' · −' + r0.custo + ' Fôlego' : ' · sem gastar Fôlego';
    if (k == 'bloqueio') { x += ` · bloqueia <b>${Math.floor(r.total / r0.div)}</b> de dano; a armadura reduz o resto`; const ix = r0.item ? f.inv.items.findIndex(it => it.id == r0.item) : -1;
      if (r.nat1 && ix >= 0) x += ` · 1 em um dado: se o bloqueio falhou, ${esc(f.inv.items[ix].n)} quebra <button class="mini" data-act="sfl-quebra" data-i="${ix}">Marcar quebrada</button>` }
    if (k == 'contra') x += ' · se vencer o ataque, evita o golpe e causa o dano da arma';
    toast(x);
  }
  function usarPoderFicha(f, nv) {
    const s = f.sfl, L = R.linha(s.linha), p = L && nv <= ULT.nivelPoder && L.niveis.find(x => x.nv == nv && x.n === ((s.opcoes || {})[L.id] || {})[nv]); if (!p) return;
    const T = T_(f), u = M.usarPoder(f, p.n, T); if (!u.ok) { toast(esc(u.msg.join(' '))); return }
    s.poderCena = T.cena; if(u.perdeRodada){calc(f);touch(f);render();toast(esc(u.msg.join(' · ')));return} let x = `${rotuloR(f)} · <b>${esc(p.n)}</b>: Infecção ${u.antes} → ${u.depois}${u.msg.length ? ' · ' + esc(u.msg.join(' · ')) : ''}`;
    if (p.teste == 'ataque') { const it = p.arma ? (f.inv.items.find(i => i.tipo == 'arma' && i.pronto && !i.quebrada) || R.PUNHOS(f)) : R.PUNHOS(f), g = M.golpe(f, it, Object.assign({}, OPC, { poder: p, bonusPoder: u.bonus }), T);
      for (let k = 0; k < g.ataques; k++) { const r = M.rolaGolpe(g, VD + (k ? (p.n == 'Rajada' ? -1 : 0) : 0)); x += ` · ataque [${r.r}] → ${r.d} ${sinal(g.bonus)} = <b>${r.total}</b>${r.critico ? ' (crítico se acertar)' : ''}` }
      LAST = { i: -99, g }; x += ` · dano ${esc(g.dano)}${g.dadosDano.length ? ' +' + esc(g.dadosDano.join(' +')) : ''} <button class="mini" data-act="sfl-dano" data-i="-99">Dano</button><button class="mini" data-act="sfl-dano" data-i="-99" data-c="1">Dano crít.</button>` }
    else if (p.teste == 'mente') { const r = R.teste(R.atr(f, 'pre'), VD, R.treinoDe(f, 'Vontade') + u.bonus); x += ` · Presença + Vontade: [${r.r}] → ${r.d} ${sinal(R.treinoDe(f, 'Vontade') + u.bonus)} = <b>${r.total}</b> (DT ${p.dt || 15} contra comuns; humanos rolam Vontade)` }
    else { const ef = M.efeitoPoder(p, f); if (ef.cura && p.alvo == 'si') { sobe(f, 'pv', ef.cura); x += ' · ' + esc(ef.txt) } else if (ef.txt) x += ' · ' + esc(ef.txt) + (p.alvo == 'aliado' ? ' (na mesa, escolha o aliado)' : '') }
    calc(f); touch(f); render(); toast(x);
    if (u.transformacao) transformacao(f);
  }
  function usarHPFicha(f) {
    const T = T_(f), u = M.usarHP(f, T); if (!u.ok) { toast(esc(u.msg.join(' '))); return }
    const s = f.sfl; s.poderCena = T.cena;
    if (u.comida) { const c = f.inv.items.find(it => /ra[cç][aã]o/i.test(it.n || '') && R.qtdDe(it) > 0); if (c) { c.qtd = R.qtdDe(c) - 1; if (c.qtd <= 0) f.inv.items.splice(f.inv.items.indexOf(c), 1) } else u.msg.push('sem comida na mochila') }
    if(u.perdeRodada){calc(f);touch(f);render();toast(esc(u.msg.join(" · ")));return}
    let x = `${rotuloR(f)} · <b>${esc(s.hp.nome)}</b>: Infecção ${u.antes} → ${u.depois} · ${esc(u.msg.join(' · '))}`;
    if (u.poder.teste == 'ataque') { const g = M.golpe(f, R.PUNHOS(f), { poder: u.poder, bonusPoder: u.bonus }, T); for (let k = 0; k < g.ataques; k++) { const r = M.rolaGolpe(g, VD); x += ` · ataque [${r.r}] → ${r.d} ${sinal(g.bonus)} = <b>${r.total}</b>` } LAST = { i: -99, g };
      x += ' <button class="mini" data-act="sfl-dano" data-i="-99">Dano</button><button class="mini" data-act="sfl-dano" data-i="-99" data-c="1">Dano crít.</button>' }
    if (u.poder.teste == 'mente') { const r = R.teste(R.atr(f, 'pre'), VD, R.treinoDe(f, 'Vontade') + u.bonus); x += ` · teste [${r.r}] → <b>${r.total}</b> contra o alvo` }
    calc(f); touch(f); render(); toast(x);
    if (u.transformacao) transformacao(f);
  }
  /* Infecção 10 (cap. 4): janela de intervenção na campanha; Vontade DT 15 e Persuasão do grupo DT 15 */
  async function transformacao(f) {
    let acao = null;
    if (f._camp && typeof db != 'undefined') { const r = await db.from('sfl_acoes').insert({ campanha_id: f._camp, tipo: 'transformacao', alvo: f.id, dados: { nome: f.nome || '' } }).select('*');
      if (r.error) toast('Janela da transformação sem o banco (etapa 31): ' + esc(r.error.message)); else acao = r.data[0] }
    const o = janela('Infecção 10: a transformação começa', `<p class="m" style="margin:0">Aliados podem baixar a sua Infecção agora (Segurar a mão, Segurar o dom, Cura para tudo, Vacina, laço humano) até você rolar Vontade. Se cair abaixo de 10, não há transformação.</p><div id="trest" class="m" style="margin:6px 0">${acao ? 'Esperando os aliados…' : 'Sem campanha: resolva com o mestre.'}</div>`,
      botao('vont', 'Rolar Vontade (DT 15)', 'Presença + Vontade', false), async (b, fecha) => {
        let atual = acao; if (acao) { const q = await db.from('sfl_acoes').select('*').eq('id', acao.id).maybeSingle(); atual = q.data || acao }
        if (atual && atual.estado != 'pendente') { fecha(); clearInterval(tm); toast(atual.resposta && atual.resposta.evitada ? 'Os aliados baixaram a Infecção: não há transformação.' : 'A janela já foi resolvida.'); return }
        const r = R.teste(R.atr(f, 'pre'), VD, R.treinoDe(f, 'Vontade')), G = ((atual || {}).dados || {}).grupo || [], gok = G.length ? M.grupo(G.map(x => x.total >= 15)) : true, passou = r.total >= 15 && gok;
        const volta = M.ADJ.voltaDaTransformacao;
        if (acao) { const rr = await db.rpc('sfl_responder', { p_acao: acao.id, p_resposta: { vontade: r.total, dados: r.r, grupo: G.map(x => x.total), passou }, p_efeitos: passou ? [{ f: 'b', st: 'inf', d: volta - 10 }] : [] });
          if (rr.error) { toast('Não consegui registrar: ' + esc(rr.error.message)); return } }
        if (passou) { const inf = f.stats.find(x => x.id == 'inf'); inf.cur = volta } fecha(); clearInterval(tm); calc(f); touch(f); render();
        toast(`Vontade [${r.r}] → <b>${r.total}</b> (DT 15)${G.length ? ' · Persuasão do grupo: ' + G.map(x => x.total).join(', ') + (gok ? ' (passou)' : ' (falhou)') : ''} · ${passou ? '<b>Volta.</b> Infecção ' + volta + '.' : '<b>Não voltou.</b> O mestre decide: morre ou fica infectado para sempre.'}`) });
    const tm = acao ? setInterval(async () => { if (!document.body.contains(o)) { clearInterval(tm); return }
      const q = await db.from('sfl_acoes').select('*').eq('id', acao.id).maybeSingle(); const a = q.data; if (!a) return; const e = o.querySelector('#trest');
      const I = (a.dados || {}).intervencoes || [], G = (a.dados || {}).grupo || [];
      if (e) e.textContent = (I.length ? 'Intervenções: ' + I.map(x => x.n + ' (' + x.origem + ', −' + x.reduz + ')').join(', ') + '. ' : 'Nenhuma intervenção ainda. ') + (G.length ? 'Persuasão do grupo: ' + G.map(x => x.n + ' ' + x.total).join(', ') + '.' : '');
      if (a.estado != 'pendente') { clearInterval(tm); o.remove(); const fx = await db.from('personagens').select('dados').eq('id', f.id).maybeSingle(); if (fx.data) { const inf = (fx.data.dados.stats || []).find(x => x.id == 'inf'); if (inf) f.stats.find(x => x.id == 'inf').cur = inf.cur }
        calc(f); render(); toast(a.resposta && a.resposta.evitada ? '<b>Os aliados seguraram você.</b> Infecção ' + a.resposta.inf + ': não há transformação.' : 'Janela resolvida.') } }, 2000) : 0;
  }

  async function acao(a, d, f) {
    const s = f.sfl;
    if (a == 'sfl-vd') { VD = +d.v; render(); return true }
    if (a == 'sfl-marco') { s.marco = Math.max(0, Math.min(8, s.marco + +d.d)); calc(f); touch(f); render(); toast(`Marco ${s.marco}.`); return true }
    if (a == 'sfl-esc') { escolher(f); return true }
    if (a == 'sfl-esc-x') { const e = s.esc[+d.i]; if (!e) return true;
      if (e.k == 'atr') { const i = idxAt(f, e.n); f.attrs[i].v = Math.max(0, n0(f.attrs[i].v) - 1) }
      if (e.k == 'per') { const k = f.skills.find(x => x.n == e.n); if (k) k.t = Math.max(0, n0(k.t) - 3) }
      if (e.k == 'arma') { const x = s.armas.find(y => y.f == e.n); if (x) { x.t = n0(x.t) - 3; if (x.t < 3) s.armas = s.armas.filter(y => y !== x) } }
      if (e.k == 'grau') { const h = M.hpDe(f); if (h) { h.grau = Math.max(1, n0(h.grau) - 1); h.mut = (h.mut || []).slice(0, M.GRAUS[h.grau].mut); h.enviada = false } }
      s.esc.splice(+d.i, 1); calc(f); touch(f); render(); return true }
    if (a == 'sfl-livre') { escolherLivre(f); return true }
    if (a == 'sfl-livre-x') { R.tiraLivre(f, +d.i); calc(f); touch(f); render(); return true }
    if (a == 'sfl-per') { escolherPerMarco(f, +d.m); return true }
    if (a == 'sfl-per-x') { R.tiraPerMarco(f, +d.m); calc(f); touch(f); render(); return true }
    if (a == 'sfl-arma') { trocarArma(f, false); return true }
    if (a == 'sfl-arma-x') { s.armas.splice(+d.i, 1); calc(f); touch(f); render(); return true }
    if (a == 'sfl-cat') { catalogo(f); return true }
    if (a == 'sfl-eq') { const it = f.inv.items[+d.i]; it.eq = !it.eq;
      if (it.eq && (it.tipo == 'armadura' || it.tipo == 'mochila')) f.inv.items.forEach(o => { if (o !== it && o.tipo == it.tipo && o.eq && ((o.sub == 'escudo') == (it.sub == 'escudo'))) o.eq = false });
      calc(f); touch(f); render(); return true }
    if (a == 'sfl-pronto') { const it = f.inv.items[+d.i]; it.pronto = !it.pronto; calc(f); touch(f); render();
      if (it.pronto && ULT.prontos > ULT.prontosMax) toast(`Itens prontos: ${ULT.prontos} de ${ULT.prontosMax}. Bolsa de cintura, coldre e mochila militar dão mais.`); return true }
    if (a == 'sfl-quebra') { const it = f.inv.items[+d.i]; if (it) { it.quebrada = true; it.pronto = it.pronto; calc(f); touch(f); render(); toast(esc(it.n) + ' quebrou. As modificações ficam; voltam ao consertar.') } return true }
    if (a == 'sfl-conserta') { const it = f.inv.items[+d.i]; if (!it) return true;
      if (R.tem(f, 'Reparo rápido')) { it.quebrada = false; calc(f); touch(f); render(); toast(`Reparo rápido: ${esc(it.n)} consertada (ação de movimento, sem teste).`); return true }
      const c = cDT(f, 'Técnica'), r = rola(f, 'Técnica (consertar ' + it.n + ')', c.at, c.b, 0, 'DT 15');
      if (r.total >= 15) { it.quebrada = false; calc(f); touch(f); render(); toast(`Técnica ${r.total}: ${esc(it.n)} consertada.`) } else toast(`Técnica ${r.total}: não conseguiu consertar (DT 15).`); return true }
    if (a == 'sfl-mod') { modificar(f, +d.i); return true }
    if (a == 'sfl-modx') { const it = f.inv.items[+d.i], m = R.dados.mods.find(x => x.id == d.m); if (!it || !m) return true;
      it.mods = (it.mods || []).filter(x => x != m.id); Object.entries(m.mat).forEach(([k, q]) => { const v = Math.floor(q / 2); if (v && !k.includes('|')) R.poeItem(f, k, v) });
      calc(f); touch(f); render(); toast(`${esc(m.n)} removida. Volta metade dos materiais.`); return true }
    if (a == 'sfl-usar') { usar(f, +d.i); return true }
    if (a == 'sfl-fab') { fabricar(f); return true }
    if (a == 'sfl-pk') { parkour(f); return true }
    if (a == 'sfl-vol') { volante(f, d.k, d.v); return true }
    if (a == 'sfl-imp') { if (d.d == 'parado') { s.impulso = 0; s.impVant = false; calc(f); touch(f); render(); toast('Ficou uma rodada parado: Impulso 0.'); return true }
      if (ULT.sobre && +d.d > 0) { toast('Sobrecarregado não ganha Impulso.'); return true } const v = Math.max(0, Math.min(3, s.impulso + +d.d)); if (v == 3 && s.impulso < 3) s.impVant = true; if (v < 3) s.impVant = false; s.impulso = v; calc(f); touch(f); render(); return true }
    if (a == 'sfl-pers') { if (d.d == 'ini') s.pers = 3; else if (d.d == '0') { s.pers = 0; s.impulso = 0; s.impVant = false }
      else if (d.d == 'contato') { s.pers = 0; s.impulso = 0; s.impVant = false; calc(f); touch(f); render(); toast('Escapou: rompeu o contato. A perseguição acaba e o Impulso zera.'); return true }
      else s.pers = Math.max(1, Math.min(6, s.pers + +d.d)); calc(f); touch(f); render(); return true }
    if (a == 'sfl-desc') { descanso(f, d.t); return true }
    if (a == 'sfl-fimcena') { fimCena(f); return true }
    if (a == 'sfl-ini') { const r = M.iniciativa(f, VD); toast(`${rotuloR(f)} · Iniciativa (Reflexo): [${r.r}] → ${r.d}${r.bonus ? ' ' + sinal(r.bonus) : ''} = <b>${r.total}</b>`); return true }
    if (a == 'sfl-opc') { OPC[d.k] = !OPC[d.k]; render(); return true }
    if (a == 'sfl-esq' || a == 'sfl-blq' || a == 'sfl-ctr') { reagir(f, { esq: 'esquiva', blq: 'bloqueio', ctr: 'contra' }[a.slice(4)]); return true }
    if (a == 'sfl-atk') { atacar(f, +d.i); return true }
    if (a == 'sfl-recarga') { recarregar(f, +d.i); return true }
    if (a == 'sfl-recup') { recuperar(f); return true }
    if (a == 'sfl-dano') { const it = itemDe(f, d.i); if (!it) return true; const g = LAST && LAST.i == +d.i ? LAST.g : M.golpe(f, it, Object.assign({}, OPC), T_(f)), r = M.rolaDano(g, !!d.c);
      toast(`${rotuloR(f)} · ${esc(g.nome)} dano${d.c ? ' crítico ×' + r.mult : ''}: ${esc(r.txt)} = <b>${r.soma}</b>${g.ign ? ' · ignora armadura ' + (g.ign == 'toda' ? '' : 'leve') : ''}`); return true }
    if (a == 'sfl-cond+') { const k = (document.getElementById('sflcond') || {}).value; if (!k) return true; const dur = { atordoado: 1, lento: 1, queimando: 3, veneno: 3 }[k];
      s.cond = M.condJunta(s.cond, Object.assign({ k }, dur ? { r: dur } : {}, k == 'sangra' ? { v: 1 } : {}, k == 'armadura' ? { v: 2 } : {})); calc(f); touch(f); render(); return true }
    if (a == 'sfl-cond-x') { (s.cond || []).splice(+d.i, 1); calc(f); touch(f); render(); return true }
    if (a == 'sfl-estab') { s.cond = (s.cond || []).filter(c => c.k != 'caido').concat([{ k: 'estavel' }]); calc(f); touch(f); render(); toast('Estabilizado: segue em 0 PV, sem sangrar, e a contagem para.'); return true }
    if (a == 'sfl-rodada') { const r = M.tickRodada(f); if (r.dano) M.aplicaDano(f, r.dano, T_(f)); calc(f); touch(f); render();
      toast(`${rotuloR(f)} · início da rodada: ${r.txt.length ? esc(r.txt.join(', ')) : 'nada acontece'}${r.dano ? ' · <b>−' + r.dano + ' PV</b>' : ''}${r.morreu ? ' · <b>Morreu sem socorro.</b> O mestre confirma.' : ''}`); return true }
    if (a == 'sfl-poder') { usarPoderFicha(f, +d.nv); return true }
    if (a == 'sfl-hp-novo') { s.hp = { nome: '', desc: '', molde: '', mut: [], fraq: [], grau: 1 }; calc(f); touch(f); render(); return true }
    if (a == 'sfl-hp-apagar') { pergunta({ titulo: 'Habilidade própria', texto: 'Apagar a habilidade própria?', sim: 'Apagar' }).then(ok => { if (!ok) return; delete s.hp; calc(f); touch(f); render() }); return true }
    if (a == 'sfl-hp-mut' || a == 'sfl-hp-fraq') { const h = M.hpDe(f), k = a == 'sfl-hp-mut' ? 'mut' : 'fraq'; h[k] = Array.isArray(h[k]) ? h[k] : [];
      const g = M.GRAUS[n0(h.grau) || 1], i = h[k].indexOf(d.k);
      if (i >= 0) h[k].splice(i, 1); else { if (k == 'mut' && h.mut.length >= g.mut) { toast('Grau ' + (h.grau || 1) + ': no máximo ' + g.mut + ' mutação' + (g.mut > 1 ? 'ões' : '') + '. Tire uma antes.'); return true } h[k].push(d.k) }
      h.enviada = false; calc(f); touch(f); render(); return true }
    if (a == 'sfl-hp-reforco') { const h = M.hpDe(f); h.reforco = !h.reforco; h.enviada = false; calc(f); touch(f); render(); return true }
    if (a == 'sfl-hp-enviar') { M.hpDe(f).enviada = true; calc(f); touch(f); render(); toast('Enviada. O mestre aprova na ficha.'); return true }
    if (a == 'sfl-hp-ok') { s.hpOk = M.hpCanon(M.hpDe(f)); s.hpNota = ''; calc(f); touch(f); render(); toast('Habilidade própria aprovada.'); return true }
    if (a == 'sfl-hp-nota') { const n = prompt('O que ajustar?', s.hpNota || ''); if (n === null) return true; s.hpNota = String(n).slice(0, 300); M.hpDe(f).enviada = false; calc(f); touch(f); render(); return true }
    if (a == 'sfl-hp-usar') { usarHPFicha(f); return true }
    return false;
  }

  /* mudar dinheiro (só mestre) */
  async function dinheiro(f, v) {
    const { data, error } = await db.from('personagens').update({ dinheiro: Math.max(0, n0(v)) }).eq('id', f.id).select('dinheiro');
    if (error || !data || !data.length) { toast('Não consegui mudar o dinheiro: ' + esc(error ? error.message : 'sem permissão')); return }
    f._din = +data[0].dinheiro; status('salvo ✓');
  }

  /* rolagem de perícia da ficha (botão Rolar) */
  function rolarPericia(f, i) {
    const k = f.skills[i], at = R.atr(f, k.a), b = n0(k.t) + n0(k.o), L = R.desvAuto(f, ULT || calc(f).D, k.n);
    const r = rola(f, k.n, at, b, L.length ? -1 : 0, L.length ? 'desvantagem: ' + L.join(', ') : '');
    const dt = n0(DTP); if (dt > 0) { const c = M.comDT(r, dt); toast(`${rotuloR(f)} · ${esc(k.n)}: [${r.r}] → ${r.d}${b ? ' ' + sinal(b) : ''} = <b>${r.total}</b> contra DT ${dt}: <b>${esc(c.txt)}</b>`) }
  }

  window.SFL = { TABS, views: { g: vFicha, c: vCombate, p: vPericias, i: vInv, h: vHab, n: vNotas }, calc, derive, depois, acao, dinheiro, podeMec, mestre, rolarPericia };
})();
