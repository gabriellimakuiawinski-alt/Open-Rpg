/* ficha-treta.js — ficha do Cai pra Treta! Usa as funções da ficha.html (inp, num, esc, toast, touch, render, curF, CAMPS, meuPapel...)
   e as regras de treta.js (SIS.treta). */
(function () {
  'use strict';
  const S = window.SIS, T = S.treta, n0 = S.n0, sinal = T.sinal;
  const campDe = f => CAMPS.find(c => c.id == f._camp) || null;
  const mestre = f => !!f._camp && meuPapel(f._camp) == 'mestre';
  const podeMec = f => f._camp ? mestre(f) : f._dono == ME.id;   // estágio, PE e pontos dados pelo mestre
  const moeda = f => S.moedaDe(campDe(f));
  const TABS = [['g', 'RG'], ['c', 'Treta'], ['p', 'Perícias'], ['i', 'Inventário'], ['h', 'Habilidades'], ['n', 'Notas']];
  let ULT = null, USP = false, QT = 1;
  function calc(f) { const r = T.aplicar(f); ULT = r.D; if (!temUSP(f)) USP = false; return r }
  const temUSP = f => f.treta.arq == 'cdf' && T.estagio(f.treta) >= 4;
  const sel = (p, op, v, ex = '') => `<select data-p="${p}" ${ex}>${op.map(([k, l]) => `<option value="${esc(k)}" ${String(k) == String(v ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const st = (f, id) => f.stats.find(s => s.id == id);
  const nAtr = id => T.ATR.find(a => a[0] == id)[1];

  /* ---------- RG ---------- */
  function pendencias(f, D) {
    const t = f.treta, L = [], rest = D.pontosMax - D.pontos;
    if (!D.C) L.push('Escolha o <b>arquétipo</b>.');
    if (rest > 0) L.push(`Falta distribuir <b>${rest}</b> ponto${rest > 1 ? 's' : ''} de atributo.`);
    if (rest < 0) L.push(`Atributos: passou <b>${-rest}</b> ponto${rest < -1 ? 's' : ''} do limite.`);
    if (D.acima.length) L.push(`No estágio ${D.n} o máximo é ${D.limAtr} por atributo: ${D.acima.map(esc).join(', ')}.`);
    if (D.C) { D.C.ou.forEach((p, i) => { if (!p.includes(t.ou[t.arq + i])) L.push(`Escolha uma: <b>${p.map(esc).join('</b>, <b>')}</b> (aba Perícias).`) });
      const fp = D.livresMax - D.livres.length; if (fp > 0) L.push(`Falta escolher <b>${fp}</b> perícia${fp > 1 ? 's' : ''} para treinar.`); if (fp < 0) L.push(`Tem <b>${-fp}</b> perícia${fp < -1 ? 's' : ''} treinada${fp < -1 ? 's' : ''} a mais.`);
      [1, 3].forEach(e => { if (D.n >= e && !(t.hab['e' + e] || {}).n) L.push(`Escolha a habilidade do <b>estágio ${e}</b> (aba Habilidades).`) }) }
    if (!t.trampo.k) L.push('Escolha <b>Trampo ou Facul</b> e combine o poder com o mestre.');
    return L.length ? `<details class="card tr-pend"><summary>Falta terminar a ficha (${L.length})</summary>${L.map(x => `<p>${x}</p>`).join('')}</details>` : '';
  }
  const digital = '<svg class="tr-dig" viewBox="0 0 60 76" aria-hidden="true"><path d="M14 60C8 44 8 22 30 20s23 20 20 38M20 66c-6-16-6-36 10-37s15 18 12 34M26 70c-4-14-4-31 4-32s8 16 5 30M30 46c1 8 0 17 1 26M9 34C12 18 22 11 32 12c12 1 19 9 21 21M17 11c8-6 20-6 28 1"/></svg>';
  function vRG(f) {
    const D = ULT, t = f.treta, meu = f._dono == ME.id, pp = meuPapel(f._camp), M = podeMec(f), N = nm => `<label class="tr-c">${nm}`;
    return `${meu ? '' : `<p class="m tr-fora">Ficha de <b>${esc(f._donoNome || 'outro jogador')}</b>. ${podeEditar(f) ? 'Você a edita como ' + (pp == 'mestre' ? 'mestre' : 'admin') + ' da campanha.' : 'Somente leitura.'}</p>`}
<section class="tr-rg"><header class="tr-rgh"><b>Registro geral</b><span>Cai pra Treta!</span></header>
<div class="tr-rgb"><div class="tr-foto">${digital}<small>Polegar direito</small></div><div class="tr-cs">
<label class="tr-c tr-nome">Nome${inp('nome', f.nome)}</label>
${T.RG.map(([k, l]) => `<label class="tr-c">${l}${inp('treta.rg.' + k, t.rg[k] || '', `maxlength=80${k == 'cpf' ? ' placeholder="invente um, nunca o seu"' : k == 'nasc' ? ' placeholder="xx/yy/2000"' : ''}`)}</label>`).join('')}</div></div></section>
${pendencias(f, D)}
<section class="card"><h2>Quem é na rua</h2><div class="tr-duo"><label class=fld>Arquétipo${sel('treta.arq', [['', 'Escolher']].concat(Object.entries(T.ARQ).map(([k, a]) => [k, a.n])), t.arq, 'data-rr')}</label>
<div class="fld">Estágio<div class="tr-est" role="group" aria-label="Estágio">${[1, 2, 3, 4].map(e => `<button type="button" data-act="tr-est" data-e="${e}" class="${e <= D.n ? 'on' : ''}" ${M ? '' : 'disabled'} aria-label="Estágio ${e}">${e}</button>`).join('')}</div></div></div>
${D.C ? `<p class="m">${esc(D.C.d)}</p>` : ''}${M ? '' : '<p class="m tr-mini">O mestre sobe o estágio.</p>'}</section>
<section class="card"><h2>Atributos</h2><div class="tr-ats">${T.ATR.map(([id, n]) => { const i = f.attrs.findIndex(a => a.id == id), v = T.av(f, id); return `<div class="tr-at"><span>${n}</span><b>${v}</b><div><button type="button" data-act="tr-at" data-i="${i}" data-d="-1" aria-label="Menos ${n}" ${v <= 0 ? 'disabled' : ''}>−</button><button type="button" data-act="tr-at" data-i="${i}" data-d="1" aria-label="Mais ${n}" ${v >= D.limAtr ? 'disabled' : ''}>+</button></div></div>` }).join('')}</div>
<p class="m tr-mini">Usou ${D.pontos} de ${D.pontosMax} pontos. Todos começam em 1; zerar um devolve 1 ponto. Máximo no estágio ${D.n}: ${D.limAtr}.</p></section>
<section class="card"><h2>PV, PE e CA</h2>${barra(f, 'pv')}${barra(f, 'pe')}<div class="tr-ca"><b>${D.ca}</b><span>CA<small>${D.caDet.map(x => esc(x[0]) + ' ' + x[1]).join(' + ')}</small></span></div>
${M ? `<div class="tr-duo"><label class=fld>PE dado pelo mestre${num('treta.peMestre', t.peMestre || 0, 'data-rr')}</label><label class=fld>Pontos de atributo do mestre${num('treta.ptsMestre', t.ptsMestre || 0, 'data-rr')}</label></div>` : n0(t.peMestre) ? `<p class="m tr-mini">Inclui ${sinal(n0(t.peMestre))} PE dado pelo mestre.</p>` : ''}
<details class="ajuste"><summary>Ajustes manuais</summary><div class="g3">${[['pv', 'PV'], ['pe', 'PE'], ['ca', 'CA'], ['inv', 'Espaços'], ['per', 'Perícias']].map(([k, l]) => `<label class=sm>${l} ${num('treta.bonus.' + k, t.bonus[k] || 0, 'data-rr')}</label>`).join('')}</div></details></section>
<details class="card tr-mais"><summary>Campanha e privacidade</summary>
${meu ? `<label class=fld>Campanha<select data-camp><option value="">Nenhuma (só você vê)</option>${CAMPS.filter(c => c.id == f._camp || meuPapel(c.id)).map(c => `<option value="${c.id}" ${c.id == f._camp ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>` : ''}
${sisCampo(f)}
${meu || pp == 'mestre' ? `<label class="sm tr-ck"><input type=checkbox data-flag=_priv ${f._priv ? 'checked' : ''}> Ficha privada (só o dono e o mestre veem)</label>` : ''}
${pp == 'mestre' ? `<label class="sm tr-ck"><input type=checkbox data-flag=_npc ${f._npc ? 'checked' : ''}> NPC (só o mestre vê)</label>` : ''}</details>`;
  }
  function barra(f, id) { const s = st(f, id), p = s.max > 0 ? Math.max(0, Math.min(100, s.cur / s.max * 100)) : 0;
    return `<div class="tr-b tr-${id}"><div class="tr-bt"><b>${s.n}</b><span><b>${n0(s.cur)}</b> / ${n0(s.max)}</span></div><div class="tr-bl"><i style="width:${p}%"></i></div></div>` }

  /* ---------- Treta (combate) ---------- */
  function vTreta(f) {
    const D = ULT, t = f.treta, armas = f.inv.items.map((it, i) => [it, i]).filter(([it]) => it.tipo == 'arma' && T.qtd(it) > 0);
    return `${t.morr ? `<section class="tr-morr"><b>${t.morr.r > 0 ? 'Morrendo' : 'Morreu'}</b><p>${t.morr.r > 0 ? `${t.morr.r} rodada${t.morr.r > 1 ? 's' : ''} para alguém levantar.` : 'Ninguém levantou a tempo.'}</p><div>${t.morr.r > 0 ? '<button type="button" data-act="tr-rod">Passou uma rodada</button>' : ''}<button type="button" data-act="tr-lev">Levantaram (1 PV)</button></div></section>` : ''}
<section class="card"><h2>Condição</h2>${barra(f, 'pv')}<div class="tr-mx"><label>Quanto<input type="number" id="trq" min="1" value="${QT}" inputmode="numeric"></label><button type="button" class="tr-bt1" data-act="tr-pv" data-s="-1">Tomou dano</button><button type="button" class="tr-bt2" data-act="tr-pv" data-s="1">Curou</button></div>
${barra(f, 'pe')}<div class="tr-mx"><button type="button" class="tr-bt2" data-act="tr-pe" data-s="-1">Gastar PE</button><button type="button" class="tr-bt2" data-act="tr-pe" data-s="1">Recuperar PE</button></div>
<div class="tr-linha"><div class="tr-ca"><b>${D.ca}</b><span>CA</span></div><button type="button" class="tr-bt1" data-act="tr-ini">Iniciativa <small>${dados(f, 'agi')}, só Agilidade</small></button></div>
${t.arq == 'marrento' && D.n >= 4 ? `<p class="m">EU TO DE PÉ KRL!: <b>${t.dePe ? 'já usado neste combate' : 'pronto'}</b></p>` : ''}
<button type="button" class="add" data-act="tr-fim">Fim do combate</button></section>
<section class="card"><h2>Armas</h2>${usp(f)}${armas.map(([it, i]) => arma(f, D, it, i)).join('') || '<p class="m">Nenhuma arma no inventário. Pegue uma no catálogo.</p>'}
<button type="button" class="add" data-act="tr-cat">Pegar no catálogo</button></section>`;
  }
  const dados = (f, id) => { const v = T.av(f, id); return v > 0 ? v + 'd20' : '2d20, pior' };
  const usp = f => temUSP(f) ? `<button type="button" class="tr-usp ${USP ? 'on' : ''}" data-act="tr-usp" aria-pressed="${USP}">Eu passei na USP e você? <small>${USP ? 'Ligado: o próximo teste usa Intelecto, +5, e gasta 5 PE' : 'Próximo teste com Intelecto e +5 por 5 PE'}</small></button>` : '';
  const critTxt = c => c || 'não tem';
  function arma(f, D, it, i) {
    const a0 = it.arma || {}, ms = a0.alt ? [0, 1] : [0];
    return `<div class="tr-arma"><div class="tr-an"><b>${esc(it.n || 'Arma')}</b>${a0.mun ? `<small>Usa ${esc(a0.mun)}</small>` : ''}</div>${ms.map(m => { const a = T.modo(it, m), b = D.bonus(a.per), c = T.crit(a.crit), tem = !!a.dano && a.dano != '0';
      return `<div class="tr-am"><p><b>${esc(a.dano || 'sem dano')}</b> crítico ${esc(critTxt(a.crit))}${a.alc ? ' · ' + esc(a.alc) : ''}${a.td ? ' · ' + esc(a.td) : ''}<small>${esc(a.per)}: ${dados(f, T.atrPer(a.per))}${b ? ' ' + sinal(b) : ''}${a.n ? ' · ' + esc(a.n) : ''}</small></p><div><button type="button" class="tr-bt1" data-act="tr-atk" data-i="${i}" data-m="${m}">Atacar</button>${tem ? `<button type="button" class="tr-bt2" data-act="tr-dano" data-i="${i}" data-m="${m}">Dano</button>${c ? `<button type="button" class="tr-bt2" data-act="tr-dano" data-i="${i}" data-m="${m}" data-c="1">Dano crítico</button>` : ''}` : ''}</div></div>` }).join('')}</div>`;
  }

  /* ---------- perícias ---------- */
  function vPer(f) {
    const D = ULT, t = f.treta, cheio = D.livres.length >= D.livresMax;
    return `<section class="card"><h2>Perícias</h2>${D.C ? `${D.C.ou.map((p, k) => `<label class=fld>${esc(p.slice(0, -1).join(', '))} ou ${esc(p[p.length - 1])}${sel('treta.ou.' + t.arq + k, [['', 'Escolher']].concat(p.map(x => [x, x])), t.ou[t.arq + k], 'data-rr')}</label>`).join('')}<p class="m">Perícias à escolha: <b>${D.livres.length} de ${D.livresMax}</b>. Treinada soma +5.</p>` : '<p class="m">Escolha o arquétipo na aba RG para saber quantas perícias treinar.</p>'}
${usp(f)}${T.ATR.filter(([id]) => T.PERICIAS.some(p => p[1] == id)).map(([id, n]) => `<h3 class="tr-g">${n} <small>${dados(f, id)}</small></h3>${T.PERICIAS.map(([p, a], i) => a != id ? '' : `<div class="tr-p ${D.treinadas.has(p) ? 'on' : ''}"><label><input type="checkbox" data-trper="${i}" ${D.treinadas.has(p) ? 'checked' : ''} ${D.garantidas.has(p) || (!D.treinadas.has(p) && cheio) ? 'disabled' : ''}><span>${esc(p)}${D.garantidas.has(p) ? '<small>do arquétipo</small>' : ''}</span></label><input type="number" data-trout="${i}" value="${n0(t.outros[p])}" aria-label="Outro bônus em ${esc(p)}" title="Outro bônus"><button type="button" class="tr-bt2" data-act="tr-per" data-i="${i}">Rolar ${D.bonus(p) ? sinal(D.bonus(p)) : ''}</button></div>`).join('')}`).join('')}
<p class="m tr-mini">Rola 1d20 por ponto do atributo e fica com o maior. Com 0 no atributo rola 2 e fica com o pior.</p></section>`;
  }

  /* ---------- inventário ---------- */
  function vInv(f) {
    const D = ULT, M = podeMec(f), livre = !f._camp || mestre(f) || (S.cfgDe(campDe(f)).catalogoLivre !== false), p = D.cap ? Math.min(100, D.usado / D.cap * 100) : D.usado ? 100 : 0;
    return `<section class="card"><h2>Espaço e grana</h2><div class="tr-b tr-inv ${D.sobre ? 'cheio' : ''}"><div class="tr-bt"><b>Espaço</b><span><b>${D.usado}</b> / ${D.cap}</span></div><div class="tr-bl"><i style="width:${p}%"></i></div></div>${D.sobre ? '<p class="alerta">Passou do espaço: largue alguma coisa.</p>' : ''}<p class="m tr-mini">5 espaços, mais 5 por ponto de Força.</p>
${f._din !== undefined ? `<div class="carteira">${mestre(f) ? `<label class=sm>Dinheiro (${esc(moeda(f))}) <input type=number data-din value="${n0(f._din)}" min=0 step="0.01" style="width:110px"></label>` : `<b>${esc(moeda(f))} ${n0(f._din).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}</b>`}${f._camp ? `<a class="tl loja-l" href="loja.html?camp=${f._camp}&ficha=${f.id}">Loja</a>` : ''}</div>` : ''}</section>
<section class="card"><h2>Itens</h2>${f.inv.items.map((it, i) => item(f, it, i, M)).join('') || '<p class="m">Bolso vazio.</p>'}
<div class="g2b">${livre ? '<button type="button" class="add" data-act="tr-cat">Pegar no catálogo</button>' : ''}<button class="add" data-act="add" data-l="items">Criar item</button></div></section>${vDocsSec(f)}`;
  }
  function item(f, it, i) {
    const a = it.arma, def = n0(it.def);
    return `<div class="it op-it ${it.eq ? 'eq' : ''}"><div class="itr">${inp(`inv.items.${i}.n`, it.n, 'placeholder="Nome do item" class=in')}${def ? `<button type="button" class="eqb ${it.eq ? 'on' : ''}" data-act="tr-eq" data-i="${i}">${it.eq ? 'Em uso' : 'Usar'} (CA +${def})</button>` : ''}<button class=x data-act=del data-l=items data-i=${i}>Remover</button></div>
<div class="itr"><label class=sm>Qtd ${num(`inv.items.${i}.qtd`, T.qtd(it), 'min=0 data-rr')}</label><label class=sm>Espaço ${num(`inv.items.${i}.esp`, it.esp, 'min=0 step=.5 data-rr')}</label>${it.catg ? `<span class="m">Categoria ${S.ROMANO[it.catg] || ''}</span>` : ''}</div>
${inp(`inv.items.${i}.desc`, it.desc || '', 'placeholder="Descrição e notas"')}
<details class="mec"><summary>Mais detalhes</summary><label class=sm>Tipo ${sel(`inv.items.${i}.tipo`, S.TIPOS_ITEM.filter(x => x[0] != 'paranormal'), it.tipo || 'geral', 'data-rr')}</label>
${it.tipo == 'arma' ? `<div class="itr"><label class=sm>Dano ${inp(`inv.items.${i}.arma.dano`, (a || {}).dano || '', 'placeholder=1d8')}</label><label class=sm>Crítico ${inp(`inv.items.${i}.arma.crit`, (a || {}).crit || '', 'placeholder="19/x3"')}</label></div><label class=sm>Teste ${sel(`inv.items.${i}.arma.per`, [['Pancadaria', 'Pancadaria'], ['Trocar tiro', 'Trocar tiro']], T.modo(it).per, 'data-rr')}</label>` : ''}
<label class=sm>Bônus de CA quando em uso ${num(`inv.items.${i}.def`, def, 'data-rr')}</label></details></div>`;
  }

  /* ---------- habilidades ---------- */
  function campoHab(f, p, h, usar) { return `<label class=fld>Nome${inp(p + '.n', h.n || '', 'maxlength=80')}</label><label class=fld>O que faz<textarea data-p="${p}.d" rows="3">${esc(h.d || '')}</textarea></label><div class="itr"><label class=sm>Custo em PE ${num(p + '.pe', h.pe || 0, 'min=0')}</label><button type="button" class="tr-bt2" data-act="tr-hab" data-h="${usar}">Usar</button></div>` }
  function vHab(f) {
    const D = ULT, t = f.treta, C = D.C, tr = t.trampo;
    const caixa = (e, tit, corpo) => `<section class="card tr-h ${D.n >= e ? '' : 'trava'}"><div class="tr-he">Estágio ${e}</div><h2>${tit}</h2>${corpo}</section>`;
    const fixa = (e, h, ex = '') => caixa(e, esc(h[0]), `<p>${esc(h[1])}</p>${D.n >= e ? ex : ''}`);
    const livre = e => { const k = 'e' + e; t.hab[k] = t.hab[k] || {}; return caixa(e, 'Habilidade de ' + esc(C.n), D.n >= e ? campoHab(f, 'treta.hab.' + k, t.hab[k], k) : '<p class="m">Libera neste estágio.</p>') };
    return `${C ? livre(1) + fixa(2, C.e2, t.arq == 'gostosao' ? '<button type="button" class="tr-bt1" data-act="tr-per" data-i="' + T.PERICIAS.findIndex(p => p[0] == 'Desenrolar') + '">Rolar Desenrolar</button>' : '') + livre(3) + fixa(4, C.e4, t.arq == 'cdf' ? usp(f) : '') : '<section class="card"><h2>Habilidades</h2><p class="m">Escolha o arquétipo na aba RG.</p></section>'}
<section class="card"><h2>Trampo ou Facul</h2><label class=fld>Qual dos dois${sel('treta.trampo.k', [['', 'Escolher'], ['trampo', 'Trampo'], ['facul', 'Facul']], tr.k, 'data-rr')}</label>
${tr.k ? `<label class=fld>${tr.k == 'facul' ? 'Curso' : 'Profissão'}${inp('treta.trampo.q', tr.q || '', 'maxlength=80')}</label><p class="m">O poder é combinado entre você e o mestre.</p>${campoHab(f, 'treta.trampo', tr, 'trampo')}` : ''}</section>
<section class="card"><h2>Outras habilidades</h2>${f.poderes.map((p, i) => `<div class=po><div class=itr>${inp(`poderes.${i}.n`, p.n, 'placeholder=Nome class=in')}<button class=x data-act=del data-l=poderes data-i=${i}>Remover</button></div><textarea data-p="poderes.${i}.desc" placeholder="O que faz">${esc(p.desc)}</textarea></div>`).join('')}<button class=add data-act=add data-l=poderes>Nova habilidade</button></section>`;
  }

  /* ---------- catálogo ---------- */
  function catalogo(f) {
    const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), o = document.createElement('div'); o.id = 'md'; let g = '';
    o.innerHTML = `<div class="mb tr-cat"><h3>Catálogo</h3><input id="catq" placeholder="Buscar arma ou munição"><div class="catl">${T.CAT.map((it, i) => { const h = it.sub != g ? `<h4>${esc(g = it.sub)}</h4>` : '', a = it.arma;
      return h + `<button class="cat-i" data-k="${i}"><b>${esc(it.n)}</b><small>${[a ? [a.dano, a.alt && a.alt.dano].filter(Boolean).join(' ou ') : '', a ? 'crítico ' + critTxt([...new Set([a.crit, a.alt && a.alt.crit])].filter(Boolean).join(' ou ')) : '', a && a.alc, it.def ? 'CA +' + it.def : '', it.esp + ' esp.', it.catg ? 'cat. ' + S.ROMANO[it.catg] : ''].filter(Boolean).map(esc).join(' · ')}</small></button>` }).join('')}</div><button data-x style="align-self:flex-end">Fechar</button></div>`;
    document.body.append(o);
    o.oninput = e => { if (e.target.id != 'catq') return; const q = norm(e.target.value); o.querySelectorAll('.cat-i').forEach(b => b.hidden = !norm(T.CAT[+b.dataset.k].n + ' ' + T.CAT[+b.dataset.k].sub).includes(q)); o.querySelectorAll('h4').forEach(h => { let n = h.nextElementSibling, v = false; while (n && n.tagName != 'H4') { if (!n.hidden) v = true; n = n.nextElementSibling } h.hidden = !v }) };
    o.onclick = e => { if (e.target === o || e.target.closest('[data-x]')) return o.remove(); const b = e.target.closest('.cat-i'); if (!b) return;
      const c = JSON.parse(JSON.stringify(T.CAT[+b.dataset.k])), ja = c.tipo == 'municao' && f.inv.items.find(x => x.ref == c.ref);
      if (ja) ja.qtd = T.qtd(ja) + 1; else f.inv.items.push(Object.assign(c, { id: uid(), qtd: 1, eq: false, desc: '' }));
      o.remove(); fim(f, esc(c.n) + ' no inventário.') };
  }

  /* ---------- ações ---------- */
  function fim(f, ...msg) { calc(f); touch(f); render(); msg = msg.flat().filter(Boolean); if (msg.length) toast(msg.join(' · ')) }
  const quem = f => esc(f.nome || 'Ficha');
  function usaUSP(f) { if (!USP) return false; const s = st(f, 'pe'); if (n0(s.cur) < 5) { USP = false; toast('Faltam PE: a habilidade gasta 5.'); return null } T.mexe(f, 'pe', -5); USP = false; return true }
  async function acao(a, d, f) {
    const D = calc(f).D, t = f.treta, it = f.inv.items[+d.i];
    if (a == 'tr-est') { if (!podeMec(f)) return toast('Só o mestre muda o estágio.'); t.estagio = +d.e; return fim(f, 'Estágio ' + d.e) }
    if (a == 'tr-at') { const x = f.attrs[+d.i], v = T.av(f, x.id) + +d.d; if (v < 0 || (v > D.limAtr && +d.d > 0)) return; if (+d.d > 0 && D.pontos >= D.pontosMax && !podeMec(f)) return toast('Acabaram os pontos. Tire de outro atributo.'); x.v = v; return fim(f) }
    if (a == 'tr-pv' || a == 'tr-pe') { const q = Math.max(0, Math.round(n0(($('#trq') || {}).value))); if (!q) return toast('Diga quanto.'); QT = q; const pe = a == 'tr-pe';
      if (pe && d.s < 0 && n0(st(f, 'pe').cur) < q) return toast('Não tem ' + q + ' PE.'); return fim(f, T.mexe(f, pe ? 'pe' : 'pv', q * d.s).map(esc)) }
    if (a == 'tr-rod') return fim(f, T.rodada(f));
    if (a == 'tr-lev') return fim(f, T.mexe(f, 'pv', 1));
    if (a == 'tr-fim') { delete t.dePe; return fim(f, 'Combate encerrado.') }
    if (a == 'tr-ini') { const r = S.teste(T.av(f, 'agi'), 0); return toast(`${quem(f)} · Iniciativa: ${T.txtTeste(r, 0)} = <b>${r.total}</b>`) }
    if (a == 'tr-usp') { USP = !USP; return render() }
    if (a == 'tr-eq') { it.eq = !it.eq; return fim(f) }
    if (a == 'tr-cat') return catalogo(f);
    if (a == 'tr-per') { const p = T.PERICIAS[+d.i][0], u = usaUSP(f); if (u === null) return render(); const r = T.testar(f, D, p, u), b = D.bonus(p) + (u ? 5 : 0); if (u) fim(f);
      return toast(`${quem(f)} · ${esc(p)}${u ? ' (Intelecto)' : ''}: ${T.txtTeste(r, b)} = <b>${r.total}</b>`) }
    if (a == 'tr-atk') { const u = usaUSP(f); if (u === null) return render(); const r = T.atacar(f, D, it, +d.m, u), b = D.bonus(r.a.per) + (u ? 5 : 0); if (u) fim(f);
      return toast(`${quem(f)} · ${esc(it.n)} (${esc(r.a.per)}): ${T.txtTeste(r, b)} = <b>${r.total}</b>${r.crit ? ' · <b>CRÍTICO</b>' : ''}`) }
    if (a == 'tr-dano') { const r = T.dano(it, +d.m, !!d.c); return toast(r ? `${quem(f)} · ${esc(it.n)} dano${d.c ? ' crítico' : ''} ${esc(r.e)}: ${r.txt} = <b>${r.total}</b>` : 'Não entendi o dano dessa arma.') }
    if (a == 'tr-hab') { const h = d.h == 'trampo' ? t.trampo : t.hab[d.h] || {}, c = Math.max(0, n0(h.pe)), nm = esc(h.n || 'Habilidade'); if (n0(st(f, 'pe').cur) < c) return toast('Não tem ' + c + ' PE.'); T.mexe(f, 'pe', -c); return fim(f, `${quem(f)} usou <b>${nm}</b>${c ? ' (−' + c + ' PE)' : ''}`) }
  }
  document.addEventListener('change', e => { const x = e.target.dataset; if (!x || !('trper' in x || 'trout' in x)) return; const f = curF(); if (!f || !podeEditar(f)) return; const t = f.treta;
    if ('trper' in x) { const p = T.PERICIAS[+x.trper][0]; t.livres = ULT.livres.filter(k => k != p); if (e.target.checked) t.livres.push(p) }
    else { const p = T.PERICIAS[+x.trout][0], v = n0(e.target.value); if (v) t.outros[p] = v; else delete t.outros[p] }
    fim(f) });

  window.TRETA = { TABS, calc, acao, derive() { }, views: { g: vRG, c: vTreta, p: vPer, i: vInv, h: vHab, n: f => vNotasSec(f) },
    depois(f, rr) { const m = calc(f).msg; if (m.length) toast(m.map(esc).join(' · ')); return rr || m.length > 0 } };
})();
