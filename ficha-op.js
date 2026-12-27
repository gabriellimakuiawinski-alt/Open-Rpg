/* ficha-op.js — ficha de Ordem Paranormal (automática). Usa as funções da ficha.html
   (inp, num, esc, toast, touch, render, curF, CAMPS, meuPapel...) e as regras de sistemas.js. */
(function () {
  'use strict';
  const S = window.SIS, n0 = S.n0;
  const campDe = f => CAMPS.find(c => c.id == f._camp) || null;
  const cfgDe = f => S.cfgDe(campDe(f));
  const mestre = f => !!f._camp && meuPapel(f._camp) == 'mestre';
  /* números de regra (defesa, luz, efeitos de item) só o mestre muda; sem campanha, o dono */
  /* o mestre mexe livre nas fichas de NPC e nas dos jogadores; na própria ficha de personagem vale a patente (pedido) */
  const livre = f => mestre(f) && (f._npc || f._dono != ME.id);
  const podeMec = f => f._camp ? mestre(f) : f._dono == ME.id;
  const idxAt = (f, id) => f.attrs.findIndex(a => a.id == id);
  const sinal = v => (v > 0 ? '+' : '') + v;
  /* complementos: ficha de campanha só vê os que o mestre ligou; ficha avulsa vê todos */
  const compOn = (f, id) => !f._camp || (Array.isArray(cfgDe(f).complementos) && cfgDe(f).complementos.includes(id));
  const compTag = x => { const c = x && x.comp && S.compDe(x.comp); return c ? `<span class="compt" title="${esc(c.nome)}">${esc(c.sigla)}</span>` : '' };
  const moeda = f => (cfgDe(f).moeda || 'R$');
  const dinheiroTxt = (f, v) => moeda(f) + ' ' + (n0(v)).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  let ULT = null; // última derivação, para mostrar sem recalcular

  const TABS = [['g', 'Ficha'], ['c', 'Combate'], ['p', 'Perícias'], ['i', 'Inventário'], ['h', 'Poderes'], ['n', 'Notas']];
  const TIPOS_HAB = [['poder', 'Poder'], ['ritual', 'Ritual'], ['trilha', 'Trilha'], ['classe', 'Classe'], ['origem', 'Origem'], ['paranormal', 'Paranormal'], ['homebrew', 'Homebrew']];
  const ELEM = ['', 'Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'];

  function calc(f) { const r = S.aplicar(f, cfgDe(f)); ULT = r.D; return r }

  /* ---------- pedaços ---------- */
  const sel = (p, opts, v, ex = '') => `<select data-p="${p}" ${ex}>${opts.map(([k, l]) => `<option value="${esc(k)}" ${String(k) == String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const anel = (pct, txt, sub) => { const r = 44, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
    return `<svg class="anel" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" class="a0"/><circle cx="50" cy="50" r="${r}" class="a1" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 50 50)"/>
<text x="50" y="${sub ? 50 : 58}" text-anchor="middle" class="at1">${esc(txt)}</text>${sub ? `<text x="50" y="68" text-anchor="middle" class="at2">${esc(sub)}</text>` : ''}</svg>` };
  const sigilo = `<svg class="sigilo" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="70"/><path d="M100 8 L180 146 L20 146 Z M100 192 L20 54 L180 54 Z"/><circle cx="100" cy="100" r="22"/><path d="M100 30v140M30 100h140"/></svg>`;

  function avisos(f) {
    const L = f.op.avisos || [], livro = temLivro(f.op.classe);
    const faltaTrilha = livro && nexDe(f) >= 10 && !f.op.trilha && !L.some(a => a.k == 'trilha');
    if (!L.length && !faltaTrilha) return '';
    const atr = S.ATR.map(([id, ab]) => `<button class="mini" data-act="op-atr" data-at="${id}">${ab} +1</button>`).join('');
    const rot = a => !livro ? '＋ Adicionar habilidade' : a.k == 'trilha' ? (f.op.trilha ? 'Ver habilidades da trilha' : 'Escolher trilha') : a.k == 'poder' ? 'Escolher poder' : a.k == 'vers' ? 'Escolher (poder ou outra trilha)' : a.k == 'ritual' ? 'Escolher ritual' : '＋ Ver habilidade de classe';
    const obrig = a => a.k == 'trilha' && livro && !f.op.trilha;          // sem trilha não dá para dispensar
    return `<section class="card aviso-nex"><h2>Novidades do personagem</h2>${faltaTrilha ? `<div class="av-l"><div class="av-t"><b>NEX ${nexDe(f)}%</b> — Você precisa escolher uma trilha de ${esc((S.CLASSES[f.op.classe] || {}).n || 'sua classe')}.</div>
<div class="av-b"><button class="mini" data-act="op-trilha">Escolher trilha</button></div></div>` : ''}${L.map(a => `<div class="av-l" data-aviso="${a.id}">
<div class="av-t"><b>${f.op.classe == 'sobrevivente' ? 'Estágio ' + a.nv : 'NEX ' + nexAviso(a) + '%'}</b> — ${esc(a.t)}</div>
<div class="av-b">${a.k == 'atr' ? atr : a.k == 'grau' ? `<button class="mini" data-act="op-grau" data-av="${a.id}">Escolher perícias</button>` : `<button class="mini" data-act="op-hab" data-av="${a.id}">${rot(a)}</button>`}${obrig(a) ? '' : `<button class="mini fino" data-act="op-dispensa" data-av="${a.id}">Dispensar</button>`}</div></div>`).join('')}
<p class="m" style="font-size:12px;margin:8px 0 0">Ao subir de NEX os PV, PE e SAN já aumentam sozinhos. Aqui ficam só as escolhas que são suas.</p></section>`;
  }

  function barras(f, D) {
    const ids = D.determinacao ? ['pv', 'pe'] : ['pv', 'pe', 'san'];
    return ids.map(id => { const i = f.stats.findIndex(s => s.id == id), s = f.stats[i]; if (i < 0) return '';
      return `<div class="st op-st st-${id}"><div class="sth"><b class="k">${esc(s.n)}</b><span class="sp"></span><span class="m" data-d="max-${id}">máx. ${n0(s.max)}</span></div>
<div class="bar"><i id="sb${i}"></i></div>
<div class="ctl"><button data-act=sd data-i=${i} data-d=-5 class="b5">−5</button><button data-act=sd data-i=${i} data-d=-1>−</button>${num(`stats.${i}.cur`, s.cur, 'min=0')}<span class=m>/ <span data-d="mx-${id}">${n0(s.max)}</span></span><button data-act=sd data-i=${i} data-d=1>＋</button><button data-act=sd data-i=${i} data-d=5 class="b5">+5</button></div></div>` }).join('');
  }

  function pentagono(f) {
    const pos = { agi: [50, 9], for: [90, 38], int: [75, 86], pre: [25, 86], vig: [10, 38] };
    return `<div class="penta"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="40"/><polygon points="50,12 88,40 74,86 26,86 12,40"/><polygon points="50,12 74,86 12,40 88,40 26,86"/></svg>
${S.ATR.map(([id, ab, nome]) => { const i = idxAt(f, id), [x, y] = pos[id];
      return `<label class="pn" style="left:${x}%;top:${y}%" title="${nome}"><span>${ab}</span>${num(`attrs.${i}.v`, f.attrs[i].v, 'min=0 max=6 class=big data-rr')}</label>` }).join('')}</div>`;
  }

  /* ---------- telas ---------- */
  function vAgente(f) {
    const D = ULT, op = f.op, C = D.classe, meu = f._dono == ME.id, pp = meuPapel(f._camp);
    const nexOpts = S.NEX.map(x => [x, x + '%']), cls = Object.entries(S.CLASSES).filter(([k, c]) => !c.oculta || op.classe == k).map(([k, c]) => [k, c.n]);
    return `${meu ? '' : `<p class=m style="margin:0 0 10px;color:var(--giz2)">Ficha de <b>${esc(f._donoNome || 'outro jogador')}</b>. ${podeEditar(f) ? 'Você a edita como ' + (pp == 'mestre' ? 'mestre' : 'admin') + ' da campanha.' : 'Somente leitura.'}</p>`}${avisos(f)}
<section class="card dossie">${sigilo}<div class="carimbo-op">Arquivo de agente</div>
<label class=fld>Nome do personagem${inp('nome', f.nome)}</label>
<div class="g2b"><label class=fld>Classe${sel('op.classe', cls, op.classe, 'data-rr')}</label>
${C.estagio ? `<label class=fld>Estágio${sel('op.estagio', [1, 2, 3, 4, 5].map(x => [x, 'Estágio ' + x]), op.estagio || 1, 'data-n data-rr')}</label>` : `<label class=fld>NEX (nível do agente)${sel('op.nex', nexOpts, op.nex || 5, 'data-n data-rr')}</label>`}</div>
<div class="selos">
<div class="selo-nex">${anel(C.estagio ? D.n / 5 : (D.nex || 5) / 100, C.estagio ? 'E' + D.n : (D.nex || 5) + '%', C.estagio ? 'estágio' : 'NEX')}</div>
<div class="selo"><b data-d="def">${D.def}</b><small>Defesa</small></div>
<div class="selo"><b data-d="desloc">${D.desloc}m</b><small>Desloc.</small></div>
<div class="selo"><b data-d="lim">${D.limPE}</b><small>PE/turno</small></div>
<div class="selo larga"><b>${esc(D.patente[1])}</b><small>Patente · crédito ${esc(D.patente[2].toLowerCase())}</small></div></div>
<details class="mais"><summary>Mais dados do personagem</summary>
<div class="g3"><label class=fld>Origem${inp('op.origem', op.origem || '', 'placeholder="Ex.: Policial"')}${meu && temLivro(op.classe) ? '<button class="mini" data-act="op-livro" data-g="origem" type="button">Escolher do livro</button>' : ''}</label>
<label class=fld>Trilha${inp('op.trilha', op.trilha || '', 'placeholder="Escolha no NEX 10%"')}</label>
<label class=fld>Jogador${inp('op.jogador', op.jogador || f._donoNome || '', '')}</label>
<label class=fld>Pontos de prestígio${num('op.pp', op.pp || 0, 'min=0 data-rr')}</label></div>
${f._camp ? `<p class="m mini-l">Campanha: <b>${esc((campDe(f) || {}).nome || '')}</b> · Sistema <b>Ordem Paranormal</b>${cfgDe(f).determinacao ? ' · regra de Determinação' : ''}</p>` : ''}
${meu ? `<label class=fld>Campanha<select data-camp><option value="">— nenhuma (só você vê) —</option>${CAMPS.filter(c => c.id == f._camp || meuPapel(c.id)).map(c => `<option value="${c.id}" ${c.id == f._camp ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>` : ''}
${!f._camp && meu ? `<label class=fld>Sistema da ficha<select data-sis>${Object.entries(S.SISTEMAS).filter(([, x]) => !x.soCampanha).map(([k, s]) => `<option value="${k}" ${k == 'op' ? 'selected' : ''}>${s.n}</option>`).join('')}</select></label>` : ''}
${meu || pp == 'mestre' ? `<label class=sm style="font-size:14px;margin:0 0 6px"><input type=checkbox data-flag=_priv ${f._priv ? 'checked' : ''}> Ficha privada (só o dono e o mestre veem)</label>` : ''}
${pp == 'mestre' ? `<label class=sm style="font-size:14px;margin:0 0 6px"><input type=checkbox data-flag=_npc ${f._npc ? 'checked' : ''}> NPC (só o mestre vê)</label>` : ''}
</details>
</section>
<section class="card"><h2>Condição</h2>${barras(f, D)}
<details class="ajuste"><summary>Ajustes manuais nos máximos</summary><p class="m" style="font-size:13px;margin:6px 0">Para efeitos que o sistema ainda não conhece. Habilidades com efeito automático já somam sozinhas.</p>
<div class="g3">${[['pv', 'PV'], ['pe', D.determinacao ? 'PD' : 'PE'], ['san', 'SAN'], ['def', 'Defesa'], ['desloc', 'Desloc.'], ['carga', 'Carga']].filter(([k]) => !(D.determinacao && k == 'san')).map(([k, l]) => `<label class=sm>${l} ${num('op.bonus.' + k, (op.bonus || {})[k] || 0, 'data-rr')}</label>`).join('')}</div></details></section>
<section class="card"><h2>Atributos</h2>${pentagono(f)}<p class="m" style="font-size:12px;margin:4px 0 0;text-align:center">Mudar um atributo recalcula PV, PE, Defesa e carga na hora.</p></section>`;
  }

  function vCombate(f) {
    const D = ULT, its = f.inv.items, armas = its.map((it, i) => [it, i]).filter(([it]) => it.tipo == 'arma' && S.n0(it.qtd === undefined ? 1 : it.qtd) > 0);
    const res = [['Fortitude', 'vig'], ['Reflexos', 'agi'], ['Vontade', 'pre']];
    return `<section class="card"><h2>Defesa</h2><div class="defesa"><div class="escudo-d"><b data-d="def">${D.def}</b><small>Defesa</small></div>
<ul class="det">${D.defDet.map(([n, v]) => `<li><span>${esc(n)}</span><b>${sinal(v)}</b></li>`).join('')}</ul></div>
${D.pesadaSemProf ? '<p class="alerta">Proteção pesada sem a habilidade Proteção Pesada: −2 dados em testes de Força e Agilidade.</p>' : ''}
<p class="m" style="font-size:13px;margin:8px 0 0">Equipe proteções no <b>Inventário</b>: a Defesa muda sozinha.</p></section>
<section class="card"><h2>Ataques</h2>${armas.map(([it, i]) => { const a = it.arma || {}, ef = S.armaEf(it), per = a.per || 'Luta', sk = f.skills.find(s => s.n == per);
      return `<div class="arma"><div class="ar-n"><b>${esc(it.n || 'Arma')}</b><small>${esc([ef.dano, ef.crit && 'crít. ' + ef.crit, ef.atk && 'ataque ' + sinal(ef.atk), a.alc, a.td].filter(Boolean).join(' · '))}${(it.mods || []).length ? ' · ' + esc(it.mods.map(S.modNome).join(', ')) : ''}</small></div>
<button class="roll" data-act="op-atk" data-i="${i}" title="Atacar (${esc(per)})">Atacar</button><button class="mini" data-act="op-dano" data-i="${i}">Dano</button><button class="mini" data-act="op-modif" data-i="${i}">Modificar</button></div>` }).join('') || '<p class="m">Nenhuma arma no inventário.</p>'}</section>
<section class="card"><h2>Resistências</h2><div class="res">${res.map(([n]) => { const i = f.skills.findIndex(s => s.n == n); return i < 0 ? '' : `<button class="btn-res" data-act="roll" data-i="${i}"><b>${n}</b><small id="rs${i}"></small></button>` }).join('')}</div>
${D.res ? `<p class="m" style="font-size:13px">Habilidades: ${sinal(D.res)} em testes de resistência (já somado).</p>` : ''}</section>
${condCard(f)}${regrasCard(f)}`;
  }
  /* regras opcionais do SaH que a campanha usa (marcadas em Sistema e regras) */
  function regrasCard(f) {
    const L = (cfgDe(f).regrasSah || []).map(id => S.REGRAS_SAH.find(r => r.id == id)).filter(Boolean);
    return L.length ? `<section class="card"><h2>Regras opcionais da campanha</h2><p class="m" style="margin:0">${L.map(r => esc(r.nome) + ' <span class="compt">SaH</span>').join(' · ')}</p><a class="tl" href="regras.html#opcional">Ver as regras</a></section>` : '';
  }
  /* condições (livro, Apêndice): marcadas na ficha, com o texto da regra vindo da tabela livro_regras */
  let REGRAS = null, REG_TENTOU = false;
  async function regrasCarrega() {
    if (REGRAS) return REGRAS;
    const r = await db.from('livro_regras').select('ref,grupo,subgrupo,nome,ordem,pagina,texto,dados').eq('sistema', 'op').eq('grupo', 'condicao').order('ordem');
    if (r.error || !r.data.length) { toast('Condições do livro indisponíveis (rode o SQL schema_etapa11_regras.sql no Supabase).'); return null }
    return REGRAS = r.data;
  }
  function condCard(f) {
    const L = f.op.cond || [], R = REGRAS || [];
    if (L.length && !REGRAS && !REG_TENTOU) { REG_TENTOU = true; regrasCarrega().then(r => { if (r) render() }) }
    return `<section class="card"><h2>Condições</h2>${L.map(n => { const r = R.find(x => x.nome == n);
      return `<div class="itr"><span class="m" style="flex:1"><b>${esc(n)}</b>${r ? ' — ' + esc(r.texto) : ''}</span><button class="mini" data-act="op-cond-x" data-n="${esc(n)}">Remover</button></div>` }).join('') || '<p class="m" style="margin:0 0 8px">Nenhuma condição ativa.</p>'}
<button class="mini" data-act="op-cond">Adicionar condição</button></section>`;
  }
  async function condPicker(f) {
    const R = await regrasCarrega(); if (!R) return;
    janela('Condições', () => ['<p class="m" style="margin:0">Toque para marcar a condição na ficha. Efeitos iguais não acumulam: vale o mais severo.</p>',
      R.map(r => `<button class="cat-i" data-n="${esc(r.nome)}"><b>${esc(r.nome)}${(f.op.cond || []).includes(r.nome) ? ' (ativa)' : ''}</b><small style="white-space:normal">${esc(r.texto)}</small></button>`).join('')],
    (b, fecha) => { const n = b.dataset.n; f.op.cond = (f.op.cond || []).includes(n) ? f.op.cond.filter(x => x != n) : (f.op.cond || []).concat([n]); touch(f); fecha(); render() });
  }

  let PER_ADV = false;   // mostrar atributo e bônus extra de cada perícia (modo avançado)
  function vPericias(f) {
    return `<section class="card per-sec ${PER_ADV ? 'adv' : ''}"><h2>Perícias</h2><p class="m" style="margin:0 0 8px;font-size:13px">Toque em <b>Rolar</b> ao lado da perícia. O resultado aparece na hora. Para ficar treinado, mude o grau da perícia.</p>
<button class="mini" data-act="op-per-adv" type="button">${PER_ADV ? 'Esconder ajustes' : 'Mostrar ajustes (atributo e bônus)'}</button>
${f.skills.map((s, i) => `<div class="sk"><button class="roll" data-act="roll" data-i="${i}" title="Rolar">Rolar</button><span class="sn">${esc(s.n)}</span><select data-p="skills.${i}.t" data-n title="Grau de treinamento">${S.TREINO.map(([v, l]) => `<option value=${v} ${s.t == v ? 'selected' : ''}>${l}</option>`).join('')}</select><b id="sk${i}"></b><span class="sk-adv"><select data-p="skills.${i}.a" title="Atributo">${attrOpts(f, s.a)}</select>${num(`skills.${i}.o`, s.o, 'title="Outros bônus"')}</span></div>`).join('')}
</section>`;
  }

  function itemCard(f, it, i) {
    if (!ITENS && !KICK_) { KICK_ = true; itensCarrega().then(() => render()) }
    const M = podeMec(f), tipo = it.tipo || 'geral', luzT = it.luz ? (it.luz.t == 'c' ? 'Lanterna (cone)' : 'Lampião (raio)') + ' ' + n0(it.luz.m) + ' m' : '';
    const eqv = tipo == 'protecao' || tipo == 'arma' || !!it.precisaEq;
    const tag = [tipo == 'protecao' ? 'Defesa ' + sinal(n0(it.def)) : '', luzT].filter(Boolean);
    return `<div class="it op-it ${it.eq ? 'eq' : ''}"><div class="itr">${inp(`inv.items.${i}.n`, it.n, 'placeholder="Nome do item" class=in')}${compTag(it)}${eqv ? `<button class="eqb ${it.eq ? 'on' : ''}" data-act="op-eq" data-i="${i}">${it.eq ? 'Equipado' : 'Equipar'}</button>` : ''}${podeMod(it) ? `<button class="mini" data-act="op-modif" data-i="${i}">Modificar</button>` : ''}<button class=x data-act=del data-l=items data-i=${i}>Remover</button></div>
<div class="itr"><label class=sm>Quantidade${num(`inv.items.${i}.qtd`, it.qtd === undefined ? 1 : it.qtd, 'min=0 data-rr')}</label><span class="m it-res">${esc(S.ROMANO[Math.round(n0(it.catg))] ? 'Cat. ' + S.ROMANO[Math.round(n0(it.catg))] : '')} · ${n0(it.esp)} espaço${n0(it.esp) == 1 ? '' : 's'}</span></div>
${fxHtml(fxLista(itemFull(it)))}${fxGrande(it)}
${(it.mods || []).length ? `<div class="mods">${it.mods.map((m, k) => `<span class="modt">${esc(S.modNome(m))}${typeof m == 'object' && m.desc ? ` <small>${esc(m.desc)}</small>` : ''} <button class="mini" data-act="op-modx" data-i="${i}" data-k="${k}">Remover</button></span>`).join('')}</div>` : ''}
${tag.length ? `<div class="tags">${tag.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
<details class="mec"><summary>Mais detalhes do item</summary>
<div class="itr"><label class=sm>Tipo ${sel(`inv.items.${i}.tipo`, S.TIPOS_ITEM, tipo, 'data-rr' + (M ? '' : ' disabled'))}</label><label class=sm>Cat. ${sel(`inv.items.${i}.catg`, [0, 1, 2, 3, 4].map(x => [x, S.ROMANO[x]]), Math.round(n0(it.catg)), 'data-n data-rr' + (M ? '' : ' disabled'))}</label><label class=sm>Espaços${num(`inv.items.${i}.esp`, it.esp, 'min=0 step=.5' + (M ? '' : ' disabled'))}</label></div>
${inp(`inv.items.${i}.desc`, it.desc || '', 'placeholder="Descrição e notas"')}
${M ? `<p class="m" style="font-size:12px;margin:8px 0 2px">Regras do item ${f._camp ? '(só o mestre mexe)' : ''}</p>
${tipo == 'protecao' ? `<div class="itr"><label class=sm>Proteção ${sel(`inv.items.${i}.sub`, [['leve', 'Leve'], ['pesada', 'Pesada'], ['escudo', 'Escudo']], it.sub || 'leve')}</label><label class=sm>Defesa ${num(`inv.items.${i}.def`, it.def || 0, 'data-rr')}</label></div>` : ''}
${tipo == 'arma' ? `<div class="itr"><label class=sm>Dano ${inp(`inv.items.${i}.arma.dano`, (it.arma || {}).dano || '', 'style="width:70px" placeholder=1d8')}</label><label class=sm>Crít. ${inp(`inv.items.${i}.arma.crit`, (it.arma || {}).crit || '', 'style="width:60px" placeholder=x2')}</label><label class=sm>Teste ${sel(`inv.items.${i}.arma.per`, [['Luta', 'Luta'], ['Pontaria', 'Pontaria']], (it.arma || {}).per || 'Luta')}</label></div>` : ''}
<div class="itr"><label class=sm>Luz ${sel(`inv.items.${i}.luz.t`, [['', 'nenhuma'], ['c', 'Lanterna (cone)'], ['l', 'Lampião (raio)']], (it.luz || {}).t || '', 'data-rr')}</label>${it.luz && it.luz.t ? `<label class=sm>Alcance ${num(`inv.items.${i}.luz.m`, it.luz.m || 0, 'step=1.5 min=0')} m</label>` : ''}</div>
<div class="efs">${(it.ef || []).map((e, j) => efLinha(`inv.items.${i}.ef.${j}`, e, 'items', i, j, false)).join('')}<button class="mini" data-act="op-ef+" data-l="items" data-i="${i}">＋ Bônus do item</button></div>` : ''}</details></div>`;
  }
  const efLinha = (p, e, l, i, j, nv) => `<div class="ef">${sel(p + '.a', S.ALVOS, e.a || 'pv')}${num(p + '.v', e.v || 0, 'data-rr')}${nv ? `<label class=sm><input type=checkbox data-chk="${p}.nv" ${e.nv ? 'checked' : ''}> × nível</label>` : ''}<button class="x" data-act="op-ef-" data-l="${l}" data-i="${i}" data-j="${j}">Remover</button></div>`;

  function vInv(f) {
    const D = ULT, pat = D.patente, pct = D.cap > 0 ? Math.min(100, D.usado / D.cap * 100) : 100;
    const din = f._din, eM = mestre(f);
    return `<section class="card"><h2>Carga e dinheiro</h2><div class="bar"><i style="width:${pct}%;background:${D.sobre ? '#e44' : 'var(--a)'}"></i></div>
<div class="${D.sobre ? 'over' : 'm'}" id="ct">${S.n0(D.usado)} / ${D.cap} espaços${D.sobre ? ' — sobrecarregado (−5 Defesa, −3 m)' : ''}${D.usado > D.maxCarga ? ' — acima do máximo!' : ''}</div>
<div class="carteira">${din === undefined ? '<span class="m">Dinheiro: peça ao mestre para rodar o SQL da etapa 5.</span>' : eM ? `<label class=sm>Dinheiro (${esc(moeda(f))}) <input type=number data-din value="${n0(din)}" min=0 step="0.01" style="width:110px"></label>` : `<b>${esc(dinheiroTxt(f, din))}</b>`}
${f._camp ? `<a class="tl loja-l" href="loja.html?camp=${f._camp}&ficha=${f.id}">Loja</a>` : ''}</div>
<p class="m" style="font-size:13px;margin:6px 0 0">Patente <b>${esc(pat[1])}</b>: até ${[1, 2, 3, 4].filter(c => pat[3][c - 1]).map(c => pat[3][c - 1] + '× cat. ' + S.ROMANO[c]).join(', ') || 'só categoria 0'}.</p>
${D.excesso.length ? `<p class="alerta">Acima do limite da patente: ${esc(D.excesso.join('; '))}.</p>` : ''}
${D.vestExcesso ? `<p class="alerta">Regra de itens vestidos (SaH): ${D.vestidos} vestidos, limite ${D.limVest}. Os ${D.vestExcesso} últimos não dão benefício até você tirar outro.</p>` : ''}
<p class="m" style="font-size:13px;margin:6px 0 0">Luz para a mesa: ${D.luz.c ? `Lanterna: ${esc(D.luz.cn)} (${D.luz.c} m)` : 'sem lanterna'} · ${D.luz.l ? `Lampião: ${esc(D.luz.ln)} (${D.luz.l} m)` : 'sem lampião'}</p></section>
${vPedidos(f)}<section class="card"><h2>Itens</h2>${f.inv.items.map((it, i) => itemCard(f, it, i)).join('') || '<p class=m>Inventário vazio.</p>'}
<div class="g2b"><button class=add data-act=add data-l=items>＋ Item próprio</button>${podeMec(f) || cfgDe(f).catalogoLivre !== false ? '<button class=add data-act="op-cat">＋ Do catálogo</button>' : ''}</div></section>`;
  }

  function vHab(f) {
    const D = ULT, pe = f.stats.find(s => s.id == 'pe');
    return `<section class="card"><h2>Habilidades, poderes e rituais</h2>
<p class="m" style="font-size:13px;margin:0 0 8px">PE: <b data-d="pecur">${n0(pe && pe.cur)}</b> · limite por turno <b>${D.limPE}</b> · DT de rituais <b>${D.dtRitual}</b></p>
${f.poderes.map((p, i) => { const t = p.tipo || 'poder', rit = t == 'ritual';
      return `<div class="po op-po t-${t} ${p.off ? 'off' : ''}"><div class="itr">${inp(`poderes.${i}.n`, p.n, 'placeholder=Nome class=in')}<button class=x data-act=del data-l=poderes data-i=${i}>Remover</button></div>
<div class="itr">${rit ? `<label class=sm>Círculo ${sel(`poderes.${i}.circ`, [1, 2, 3, 4].map(x => [x, x + 'º']), p.circ || 1, 'data-n data-rr')}</label><label class=sm>Elemento ${sel(`poderes.${i}.el`, ELEM.map(e => [e, e || '—']), p.el || '')}</label>` : ''}
<label class=sm>Custo ${num(`poderes.${i}.pe`, p.pe === undefined ? (rit ? S.CIRCULO_PE[p.circ || 1] : 0) : p.pe, 'min=0 style="width:54px"')} PE</label>
${n0(p.pe === undefined ? (rit ? S.CIRCULO_PE[p.circ || 1] : 0) : p.pe) > 0 ? `<button class="usar" data-act="op-usar" data-i="${i}">${rit ? 'Conjurar' : 'Usar'}</button>` : ''}</div>
<textarea data-p="poderes.${i}.desc" placeholder="Descrição">${esc(p.desc || '')}</textarea>
<details class="mec" ${(p.ef || []).length || t == 'homebrew' ? 'open' : ''}><summary>Opções avançadas (tipo e efeito automático)</summary>
<label class=sm>Tipo ${sel(`poderes.${i}.tipo`, TIPOS_HAB, t, 'data-rr')}</label>
<label class=sm><input type=checkbox data-chk="poderes.${i}.off" ${p.off ? 'checked' : ''}> Desligado (não soma)</label>
${(p.ef || []).map((e, j) => efLinha(`poderes.${i}.ef.${j}`, e, 'poderes', i, j, true)).join('')}<button class="mini" data-act="op-ef+" data-l="poderes" data-i="${i}">＋ Efeito</button>
${f._camp && (t == 'homebrew' || p.ef && p.ef.length) ? `<button class="mini" data-act="op-share" data-i="${i}">Enviar para a campanha${mestre(f) ? '' : ' (o mestre aprova)'}</button>` : ''}</details></div>` }).join('') || '<p class="m">Nenhuma habilidade ainda.</p>'}
${temLivro(f.op.classe) ? `<div class="g2b"><button class=add data-act="op-livro">＋ Do livro</button></div>
<details style="margin-top:10px"><summary class="m">Criar habilidade própria (homebrew)</summary><div class="g2b"><button class=add data-act="op-nova" data-t="poder">＋ Habilidade</button><button class=add data-act="op-nova" data-t="ritual">＋ Ritual</button><button class=add data-act="op-nova" data-t="homebrew">＋ Homebrew</button>${f._camp ? '<button class=add data-act="op-camp">＋ Da campanha</button>' : ''}</div></details>`
: `<div class="g2b"><button class=add data-act="op-nova" data-t="poder">＋ Habilidade</button><button class=add data-act="op-nova" data-t="ritual">＋ Ritual</button><button class=add data-act="op-nova" data-t="homebrew">＋ Homebrew</button>${f._camp ? '<button class=add data-act="op-camp">＋ Da campanha</button>' : ''}</div>`}</section>`;
  }

  function vDocs(f) { return vDocsSec(f) + vNotasSec(f) }

  /* ---------- atualização sem redesenhar (mantém o foco no campo) ---------- */
  function derive(f) {
    const D = ULT || calc(f).D;
    f.stats.forEach((s, i) => { const e = document.getElementById('sb' + i); if (e) { e.style.width = (s.max > 0 ? Math.max(0, Math.min(100, s.cur / s.max * 100)) : 0) + '%'; e.style.background = s.c } });
    f.skills.forEach((s, i) => { const at = av(f, s.a), b = n0(s.t) + n0(s.o) + n0(D.per[s.n]) + (['Fortitude', 'Reflexos', 'Vontade'].includes(s.n) ? D.res : 0);
      const t = (at > 0 ? at : 2) + 'd20' + (at > 0 ? '' : '↓') + (b ? ' ' + sinal(b) : '') + (D.per[s.n] ? ' ★' : '');
      const e = document.getElementById('sk' + i); if (e) e.textContent = t; const r = document.getElementById('rs' + i); if (r) r.textContent = t });
    const set = (k, v) => document.querySelectorAll(`[data-d="${k}"]`).forEach(e => e.textContent = v);
    set('def', D.def); set('desloc', D.desloc + 'm'); set('lim', D.limPE);
    ['pv', 'pe', 'san'].forEach(id => { const s = f.stats.find(x => x.id == id); if (s) { set('mx-' + id, n0(s.max)); set('max-' + id, 'máx. ' + n0(s.max)) } });
    const pe = f.stats.find(s => s.id == 'pe'); if (pe) set('pecur', n0(pe.cur));
  }

  /* depois de qualquer edição: regra aplicada, mensagens e campos atualizados */
  function depois(f, rr) {
    const na = (f.op && f.op.avisos || []).length, { msg } = calc(f);
    if (msg.length) toast(msg.map(esc).join(' · '));
    if (rr || msg.length || (f.op.avisos || []).length != na) return true;
    patch(f); return false;
  }

  /* ---------- ações ---------- */
  function remAviso(f, id) { f.op.avisos = (f.op.avisos || []).filter(a => a.id != id) }
  async function acao(a, d, f) {
    if (a == 'op-atr') { const i = idxAt(f, d.at), v = n0(f.attrs[i].v); if (v >= 5) { toast('Atributo já está no máximo (5).'); return true }
      const av_ = d.av || (f.op.avisos.find(x => x.k == 'atr') || {}).id; f.attrs[i].v = v + 1; remAviso(f, av_); calc(f); touch(f); render(); toast(f.attrs[i].n + ' agora é ' + (v + 1) + '.'); return true }
    if (a == 'op-per-adv') { PER_ADV = !PER_ADV; render(); return true }
    if (a == 'op-dispensa') { remAviso(f, d.av); touch(f); render(); return true }
    if (a == 'op-grau') { const av_ = (f.op.avisos || []).find(x => x.id == d.av); treinar(f, { modo: 'grau', av: d.av, nex: av_ ? nexAviso(av_) : nexDe(f) }); return true }
    if (a == 'op-hab') { await doAviso(f, d.av); return true }
    if (a == 'op-trilha') { await escolherTrilha(f); return true }
    if (a == 'op-cond') { condPicker(f); return true }
    if (a == 'op-cond-x') { f.op.cond = (f.op.cond || []).filter(x => x != d.n); touch(f); render(); return true }
    if (a == 'op-eq') { const it = f.inv.items[+d.i], antes = ULT.def; it.eq = !it.eq;
      if (it.eq && it.tipo == 'protecao') f.inv.items.forEach(o => { if (o !== it && o.tipo == 'protecao' && o.eq && ((o.sub == 'escudo') == (it.sub == 'escudo'))) o.eq = false });
      calc(f); touch(f); render(); if (it.tipo == 'protecao') toast(`Defesa ${antes} → <b>${ULT.def}</b>`); return true }
    if (a == 'op-ef+') { const o = d.l == 'items' ? f.inv.items[+d.i] : f.poderes[+d.i]; (o.ef = o.ef || []).push({ a: d.l == 'items' ? 'per:Percepção' : 'pv', v: 1 }); calc(f); touch(f); render(); return true }
    if (a == 'op-ef-') { const o = d.l == 'items' ? f.inv.items[+d.i] : f.poderes[+d.i]; o.ef.splice(+d.j, 1); calc(f); touch(f); render(); return true }
    if (a == 'op-nova') { f.poderes.push({ id: S.uid(), n: '', tipo: d.t, desc: '', ef: [], ...(d.t == 'ritual' ? { circ: 1, pe: 1 } : {}) }); touch(f); render(); setTimeout(() => { const l = document.querySelectorAll('.op-po'); const x = l[l.length - 1]; if (x) { x.scrollIntoView({ behavior: 'smooth', block: 'center' }); const i = x.querySelector('input'); i && i.focus() } }, 60); return true }
    if (a == 'op-usar') { const p = f.poderes[+d.i], custo = n0(p.pe === undefined ? (p.tipo == 'ritual' ? S.CIRCULO_PE[p.circ || 1] : 0) : p.pe), pe = f.stats.find(s => s.id == 'pe');
      if (!pe || n0(pe.cur) < custo) { toast(`PE insuficientes (precisa ${custo}).`); return true }
      if (custo > ULT.limPE) toast(`Atenção: custo ${custo} passa do limite de ${ULT.limPE} PE por turno.`);
      pe.cur = n0(pe.cur) - custo; touch(f); derive(f); const i = document.querySelector(`[data-p="stats.${f.stats.indexOf(pe)}.cur"]`); if (i) i.value = pe.cur;
      toast(`${esc(p.n || 'Habilidade')}: −${custo} ${esc(pe.n)} (restam ${pe.cur})${p.tipo == 'ritual' ? ` · DT ${ULT.dtRitual}` : ''}`); return true }
    if (a == 'op-atk') { const it = f.inv.items[+d.i], ar = it.arma || {}, sk = f.skills.find(s => s.n == (ar.per || 'Luta')) || { a: 'for', t: 0, o: 0 },
      at = av(f, sk.a), b = n0(sk.t) + n0(sk.o) + n0(ULT.per[sk.n]) + S.armaEf(it).atk, r = S.teste(at, b);
      toast(`${esc(it.n)} · ataque (${esc(sk.n)}): [${r.r}] → ${r.d}${b ? ' ' + sinal(b) : ''} = <b>${r.total}</b>`); return true }
    if (a == 'op-dano') { const it = f.inv.items[+d.i], dn = S.armaEf(it).dano, r = S.rolar(dn); toast(r ? `${esc(it.n)} · dano ${esc(dn)}: ${r.txt} = <b>${r.total}</b>` : 'Preencha o dano da arma (ex.: 1d8).'); return true }
    if (a == 'op-ped-x') { db.from('pedidos').delete().eq('id', d.id).then(() => { PED = (PED || []).filter(x => x.id != d.id); render() }); return true }
    if (a == 'op-modif') { modificar(f, +d.i); return true }
    if (a == 'op-modx') { const it = f.inv.items[+d.i], m = (it.mods || [])[+d.k]; if (!m) return true;
      if (typeof m == 'object') { it.catg = Math.max(0, Math.round(n0(it.catg)) - (m.catg || 0)); it.esp = Math.max(0, n0(it.esp) - (m.esp || 0)); if (m.def) it.def = n0(it.def) - m.def; if (m.lz && it.luz) it.luz.m = n0(it.luz.m) / 2 }
      it.mods.splice(+d.k, 1); calc(f); touch(f); render(); toast(esc(S.modNome(m)) + ' removida de ' + esc(it.n) + '.'); return true }
    if (a == 'op-cat') { catalogo(f); return true }
    if (a == 'op-camp') { await daCampanha(f); return true }
    if (a == 'op-livro') { await doLivro(f, d.g); return true }
    if (a == 'op-share') { await compartilhar(f, f.poderes[+d.i]); return true }
    return false;
  }
  function setTab(t) { const b = document.querySelector(`[data-tab="${t}"]`); if (b) b.click(); else render() }

  /* catálogo base + itens da campanha */
  /* catálogo de itens: livro_itens (global) + itens da campanha + extras locais (luz do token etc.) */
  let ITENS = null;
  const ABAS_IT = [['arma', 'Armas'], ['protecao', 'Proteções'], ['municao', 'Munição'], ['acessorio', 'Acessórios'], ['explosivo', 'Explosivos'], ['operacional', 'Operacionais'], ['paranormal', 'Paranormais'], ['modificacao', 'Modificações'], ['medicamento', 'Medicamentos'], ['maldicao', 'Maldições'], ['amaldicoado', 'Amaldiçoados'], ['campanha', 'Campanha'], ['outros', 'Outros']];
  async function itensCarrega() {
    if (ITENS) return ITENS;
    const r = await db.from('livro_itens').select('ref,grupo,subgrupo,nome,ordem,dados,fonte').eq('sistema', 'op').order('ordem');
    ITENS = (r.error ? [] : r.data).map(x => ({ ...x.dados, n: x.nome, ref: 'livro:' + x.ref, _g: x.grupo, _sub: x.subgrupo || '', ...(x.fonte && x.fonte != 'livro-basico' && !(x.dados || {}).comp ? { comp: x.fonte } : {}) }));
    const nomes = new Set(ITENS.filter(x => !x.comp).map(x => x.n));
    S.CATALOGO.op.filter(x => !nomes.has(x.n)).forEach(x => ITENS.push({ ...x, _g: 'outros', _sub: '' }));   // se o complemento tem o mesmo nome, o catalogo() esconde o genérico   // Celular, Lanterna, Vela, Lampião…
    if (r.error || !r.data.length) toast('Itens do livro indisponíveis (rode o SQL schema_etapa6d_itens.sql no Supabase).');
    return ITENS;
  }
  /* resumo do item em etiquetas (Dano, Alcance, Efeito…), para entender sem ler a descrição */
  const TD_ = { I: 'impacto', C: 'corte', P: 'perfuração', B: 'balístico', Fogo: 'fogo' }, MC_ = { corpo: 'Corpo a corpo', disparo: 'Disparo', fogo: 'Arma de fogo', pesada: 'Arma pesada' };
  const APL_ = { corpo: 'armas corpo a corpo', disparo: 'armas de disparo', fogo: 'armas de fogo', pesada: 'armas pesadas', municao: 'munição', protecao: 'proteções', acessorio: 'acessórios' };
  const ELC_ = { Sangue: '#b3261e', Morte: '#555', Conhecimento: '#a07800', Energia: '#7b3fb0', Medo: '#222' };
  let KICK_ = false;
  function itemFull(it) { if (it.fx || !ITENS) return it; const o = ITENS.find(x => (it.ref && x.ref == it.ref) || x.n == it.n); return o && o.fx ? { ...it, fx: o.fx } : it }
  function fxLista(it) {
    const L = [], a = it.arma;
    if (a) {
      L.push(['Dano', (a.dano || '') + (TD_[a.td] ? ' ' + TD_[a.td] : '')]);
      if (a.crit) L.push(['Crítico', String(a.crit).includes('x') ? a.crit : a.crit + '/x2']);
      L.push(['Alcance', it.mc == 'corpo' ? 'Corpo a corpo' + (a.alc ? ' · arremesso ' + a.alc : '') : (a.alc || '—')]);
      if (a.per) L.push(['Teste', a.per]);
      const emp = (it._sub || '').split(',').pop().trim(); if (/leve|mão|mãos/.test(emp)) L.push(['Empunhadura', emp]);
    }
    (it.fx || []).forEach(x => L.push(x));
    if (it.comp && S.compDe(it.comp)) L.push(['Complemento', S.compDe(it.comp).nome + (it.pag ? ' · p.' + it.pag : '')]);
    if (it.tipo == 'modificacao') { if ((it.aplica || []).length) L.push(['Vale em', it.aplica.map(c => APL_[c] || c).join(', ')]); L.push(['Categoria', it.maldicao ? 'sobe I (a 1ª maldição sobe II)' : 'sobe I']) }
    if (it.elemento && (it.maldicao || it.amaldicoado)) L.unshift(['Elemento', it.elemento]);
    if (it.amaldicoado) { L.push(['Categoria', S.ROMANO[it.catg || 0]]); L.push(['Espaço', n0(it.esp)]) }
    return L;
  }
  const fxHtml = L => L.length ? `<span class="fx">${L.map(([k, v]) => `<span class="${/^(Dano|Cura)$/.test(k) ? 'd' : ''}"><i>${esc(k)}</i>${esc(v)}</span>`).join('')}</span>` : '';
  const fxGrande = it => (it.maldicao || it.amaldicoado) && it.desc ? `<span class="fxbig" style="--el:${ELC_[it.elemento] || '#7a705d'}">${esc(it.desc)}</span>` : '';
  const infoIt = it => esc([S.TIPOS_ITEM.find(t => t[0] == it.tipo)?.[1], it.tipo == 'modificacao' ? '' : 'Cat. ' + S.ROMANO[it.catg || 0], it.tipo == 'modificacao' ? '' : n0(it.esp) + ' esp.', it._sub && it._g == 'arma' ? it._sub : '', it.def && 'Def +' + it.def, it.luz && (it.luz.t == 'c' ? 'cone ' : 'raio ') + it.luz.m + 'm', it.arma && [it.arma.dano, it.arma.crit && 'crít. ' + it.arma.crit, it.arma.alc].filter(Boolean).join(' '), (it.ef || []).length ? 'efeito automático' : ''].filter(Boolean).join(' · '));
  const NOTAS_IT = {
    maldicao: 'Maldição funciona como modificação: a primeira sobe a categoria do item em II, as seguintes em I. Um item pode ter várias, mas maldições iguais não acumulam. Só agentes especiais, oficiais de operações e agentes de elite recebem itens amaldiçoados. Cada maldição tem um preço em Sanidade (veja Amaldiçoados).',
    amaldicoado: 'Itens especiais têm regras próprias; contam como categoria II e 1 espaço, salvo indicação. Preço da maldição: Conhecimento, Energia, Morte e Sangue tiram 2 de Sanidade por maldição do elemento quando você falha em teste de Intelecto, Agilidade, Presença e Força/Vigor, nessa ordem. Itens de Medo têm preço definido pelo mestre. O preço só acaba entre missões. Bônus de itens amaldiçoados não acumulam.' };
  async function catalogo(f) {
    const base = await itensCarrega();
    let extra = [];
    if (f._camp) try { const r = await db.from('catalogo').select('id,tipo,nome,dados,aprovado').eq('campanha_id', f._camp).eq('tipo', 'item'); if (!r.error) extra = r.data.filter(x => x.aprovado).map(x => ({ ...x.dados, n: x.nome, ref: 'cat:' + x.id, _g: 'campanha', _sub: '' })) } catch (e) { }
    const vis = base.filter(x => x.comp ? compOn(f, x.comp) : true), nomC = new Set(vis.filter(x => x.comp).map(x => x.n));
    const L = extra.concat(vis.filter(x => !(x._g == 'outros' && nomC.has(x.n))));
    let ab = 'arma', q = '';
    const tem = g => L.some(x => x._g == g);
    const o = document.createElement('div'); o.id = 'md';
    const lista = () => {
      const t = q.toLowerCase(), A = t ? L : L.filter(x => x._g == ab);
      let ult = null, h = '';
      A.filter(x => !t || x.n.toLowerCase().includes(t)).forEach(x => { if (!t && x._sub != ult && x._g == 'arma') { ult = x._sub; h += titulo2(x._sub) } h += `<button class="cat-i" data-k="${L.indexOf(x)}"><b>${esc(x.n)}${compTag(x)}</b><small>${infoIt(x)}</small>${fxHtml(fxLista(x))}${fxGrande(x) || (x.fx || x.arma ? (x.arma && x.desc ? `<small style="white-space:normal">${esc(x.desc.replace(/^Arma [^.]*\.\s*/, ''))}</small>` : '') : (x.desc ? `<small style="white-space:normal">${esc(x.desc)}</small>` : ''))}</button>` });
      return h || '<p class="m">Nada por aqui.</p>';
    };
    const tela = () => {
      o.innerHTML = `<div class="mb"><h3>Catálogo</h3><input id="catq" placeholder="Buscar item" value="${esc(q)}"><div class="g2b">${ABAS_IT.filter(a => tem(a[0])).map(a => `<button class="mini" data-ab="${a[0]}" ${!q && a[0] == ab ? 'style="outline:2px solid currentColor"' : ''}>${a[1]}</button>`).join('')}</div><div class="catl" id="catlst">${lista()}</div>
${NOTAS_IT[ab] && !q ? `<p class="m" style="font-size:12px;margin:0">${NOTAS_IT[ab]}</p>` : ''}<p class="m" style="font-size:12px;margin:0">${f._camp && !mestre(f) ? 'Você pega o item; o mestre confere a patente e pode remover.' : ''}</p><button data-x style="align-self:flex-end">Fechar</button></div>`;
      const i = o.querySelector('#catq'); if (q) { i.focus(); i.setSelectionRange(q.length, q.length) }
    };
    tela(); document.body.append(o);
    o.oninput = e => { if (e.target.id == 'catq') { q = e.target.value; o.querySelector('#catlst').innerHTML = lista() } };
    o.onclick = e => {
      if (e.target === o || e.target.closest('[data-x]')) { o.remove(); return }
      const a = e.target.closest('[data-ab]'); if (a) { ab = a.dataset.ab; q = ''; tela(); return }
      const b = e.target.closest('.cat-i'); if (!b) return; const it0 = L[+b.dataset.k];
      if (it0.tipo == 'modificacao') return aplicaMod(f, it0, () => o.remove());
      const it = JSON.parse(JSON.stringify(it0)); ['_g', '_sub', 'mc'].forEach(k => delete it[k]); it.mc = it0.mc || '';
      f.inv.items.push({ ...it, id: S.uid(), qtd: 1, eq: false, desc: it.desc || '' }); calc(f); touch(f); o.remove(); render(); toast(esc(it.n) + ' adicionado ao inventário.') };
  }
  /* põe a modificação no item (sem checar patente) */
  function poeMod(f, it, m, e) {
    it.mods = (it.mods || []).concat([{ n: m.n, desc: m.desc, catg: e.catg, esp: e.esp, def: e.def, ...(m.maldicao ? { mal: 1 } : {}) }]);
    if (m.n == 'Bateria Potente' && it.luz && it.luz.m) { it.luz.m = n0(it.luz.m) * 2; it.mods[it.mods.length - 1].lz = 1 }   // dobra o alcance da luz
    it.catg = Math.min(4, Math.round(n0(it.catg)) + e.catg); it.esp = Math.max(0, n0(it.esp) + e.esp); if (e.def) it.def = n0(it.def) + e.def;
    calc(f); touch(f);
  }
  /* patente não permite: oferece mandar um pedido ao mestre (aba Pedidos da campanha) */
  function pedeAoMestre(f, it, m, e, D, c1) {
    const lim = D.patente[3][c1 - 1], txt = `Sua patente (${D.patente[1]}) permite ${lim} item(ns) de categoria ${S.ROMANO[c1]}; ${esc(m.n)} deixaria ${esc(it.n)} nessa categoria.`;
    if (!f._camp) { toast(txt + ' Não dá para aplicar.'); return }
    const o = document.createElement('div'); o.id = 'md';
    o.innerHTML = `<div class="mb"><h3>Patente não permite</h3><p class="m" style="margin:0">${txt} Quer pedir ao mestre? Ele avalia na aba Pedidos da campanha e, se aprovar, a modificação entra sozinha na arma.</p><div class="g2b"><button class="add" data-env>Enviar pedido ao mestre</button><button data-x>Cancelar</button></div></div>`;
    document.body.append(o);
    o.onclick = async ev => {
      if (ev.target === o || ev.target.closest('[data-x]')) { o.remove(); return }
      if (!ev.target.closest('[data-env]')) return;
      if ((PED || []).some(x => x.estado == 'pendente' && x.dados && x.dados.item == it.id && x.dados.m && x.dados.m.n == m.n)) { o.remove(); toast('Esse pedido já está esperando o mestre.'); return }
      const r = await db.from('pedidos').insert({ campanha_id: f._camp, personagem_id: f.id, tipo: 'modificacao', titulo: `${m.n} em ${it.n}`,
        detalhe: `${f.nome || 'Personagem'} (${D.patente[1]}) quer aplicar ${m.n} em ${it.n}. Categoria ${S.ROMANO[Math.round(n0(it.catg))]} → ${S.ROMANO[c1]}. ${m.desc || ''}`.trim(), dados: { item: it.id, m: { n: m.n, desc: m.desc }, e } });
      o.remove();
      if (r.error) { toast('Não consegui enviar o pedido (o mestre precisa rodar o SQL da etapa 8).'); return }
      PEDF = null; toast('Pedido enviado ao mestre.'); render() };
  }
  /* pedidos desta ficha: carrega, aplica os aprovados e mostra o estado no Inventário */
  let PED = null, PEDF = null, PEDCH = null;
  async function pedidosCarrega(f) {
    if (!f._camp || livre(f) || f._dono != ME.id) { PED = []; return }
    const r = await db.from('pedidos').select('id,titulo,estado,resposta,dados,criado_em').eq('personagem_id', f.id).order('criado_em', { ascending: false });
    if (r.error) { PED = null; return }
    PED = r.data; let mudou = false;
    for (const x of PED.filter(x => x.estado == 'aprovado')) {
      const it = f.inv.items.find(i => i.id == (x.dados || {}).item), d = x.dados || {};
      if (it && d.m && !(it.mods || []).some(mm => S.modNome(mm) == d.m.n)) { poeMod(f, it, d.m, d.e || { catg: 1, esp: 0, def: 0 }); toast(`Pedido aprovado: ${esc(d.m.n)} aplicada em ${esc(it.n)}.`) }
      const u = await db.from('pedidos').update({ estado: 'aplicado' }).eq('id', x.id); if (!u.error) { x.estado = 'aplicado'; mudou = true }
    }
    render();
  }
  function pedidosOuve(f) {
    if (PEDCH && PEDCH.f == f.id) return; try { if (PEDCH) db.removeChannel(PEDCH.c) } catch (e) { }
    try { const c = db.channel('ped-' + f.id, { config: { private: true } }).on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: 'personagem_id=eq.' + f.id }, () => { PEDF = null; pedidosCarrega(f) }); c.subscribe(); PEDCH = { f: f.id, c } } catch (e) { }
  }
  const vPedidos = f => { if (!f._camp || livre(f) || f._dono != ME.id) return '';
    if (PEDF !== f.id) { PEDF = f.id; setTimeout(() => { pedidosOuve(f); pedidosCarrega(f) }, 0) }
    const L = (PED || []).filter(x => x.estado != 'aplicado' || Date.now() - new Date(x.criado_em) < 864e5 * 3); if (!L.length) return '';
    const ET = { pendente: 'esperando o mestre', aprovado: 'aprovado', recusado: 'recusado', aplicado: 'aplicado' };
    return `<section class="card"><h2>Pedidos ao mestre</h2>${L.map(x => `<div class="itr"><span class="m" style="flex:1"><b>${esc(x.titulo)}</b> — ${ET[x.estado]}${x.resposta ? '. Mestre: ' + esc(x.resposta) : ''}</span>${x.estado == 'pendente' || x.estado == 'recusado' ? `<button class="mini" data-act="op-ped-x" data-id="${x.id}">${x.estado == 'pendente' ? 'Cancelar' : 'Limpar'}</button>` : ''}</div>`).join('')}</section>` };
  /* classes de modificação que o item aceita: pelo catálogo (mc) ou, se for item próprio/antigo, pelo tipo */
  const mcsDe = it => /^Câmera de aura/.test(it.n || '') ? ['camera'] : it.mc ? [it.mc] : it.tipo == 'arma' ? ((it.arma || {}).per == 'Pontaria' ? ['disparo', 'fogo'] : ['corpo']) : it.tipo == 'protecao' ? ['protecao'] : it.tipo == 'geral' ? ['acessorio'] : [];
  const podeMod = it => mcsDe(it).length > 0;
  const tem1 = (it, m) => (it.mods || []).map(S.modNome).includes(m.n);
  /* aplica a modificação neste item (checa a patente; se não couber, oferece pedido ao mestre) */
  function aplicaNoItem(f, it, m) {
    const d = m.mod || {}, c0 = Math.round(n0(it.catg)), c1 = Math.min(4, c0 + (d.catg || 0) + (m.maldicao && !(it.mods || []).some(x => x.mal) ? 1 : 0)), D = ULT || calc(f).D;
    const efeito = { catg: c1 - c0, esp: Math.min(0, d.esp || 0), def: d.def || 0 };
    if (c1 > c0 && c1 >= 1 && !livre(f) && D.porCat[c1] + 1 > D.patente[3][c1 - 1]) { pedeAoMestre(f, it, m, efeito, D, c1); return }
    poeMod(f, it, m, efeito); render(); toast(esc(m.n) + ' aplicada em ' + esc(it.n) + '.');
  }
  /* do catálogo: escolhe um item compatível do inventário */
  function aplicaMod(f, m, fecha) {
    const ap = m.aplica || [], its = f.inv.items.map((it, i) => [it, i]).filter(([it]) => mcsDe(it).some(c => ap.includes(c)) && !tem1(it, m));
    if (!its.length) { toast('Nenhum item do inventário aceita ' + esc(m.n) + '. Adicione primeiro a arma, proteção ou item comum.'); return }
    const o = document.createElement('div'); o.id = 'md';
    o.innerHTML = `<div class="mb"><h3>${esc(m.n)}</h3><p class="m" style="margin:0">${esc(m.desc)} A modificação fica equipada no item e não ocupa espaço. Ela sobe a categoria do item em I e por isso depende da sua patente. Em qual item?</p><div class="catl">${its.map(([it, i]) => `<button class="cat-i" data-i="${i}"><b>${esc(it.n)}</b><small>Cat. ${S.ROMANO[Math.round(n0(it.catg))]}${(it.mods || []).length ? ' · ' + esc(it.mods.map(S.modNome).join(', ')) : ''}</small></button>`).join('')}</div><button data-x style="align-self:flex-end">Cancelar</button></div>`;
    document.body.append(o);
    o.onclick = e => {
      if (e.target === o || e.target.closest('[data-x]')) { o.remove(); return }
      const b = e.target.closest('.cat-i'); if (!b) return; o.remove(); fecha(); aplicaNoItem(f, f.inv.items[+b.dataset.i], m) };
  }
  /* botão Modificar: todas as modificações que este item aceita, de qualquer categoria */
  async function modificar(f, i) {
    const it = f.inv.items[i]; if (!it) return;
    const cl = mcsDe(it); if (!cl.length) { toast('Este item não pode ser modificado.'); return }
    const base = await itensCarrega(), L = base.filter(x => x.tipo == 'modificacao' && (x.aplica || []).some(c => cl.includes(c)) && (!x.comp || compOn(f, x.comp)));
    if (!L.length) { toast('Nenhuma modificação do livro para este item (o mestre precisa rodar o SQL dos itens).'); return }
    const o = document.createElement('div'); o.id = 'md';
    o.innerHTML = `<div class="mb"><h3>Modificar ${esc(it.n)}</h3><p class="m" style="margin:0">Todas as modificações que este item aceita. Cada uma sobe a categoria em I; se a sua patente não permitir, você pode pedir ao mestre.</p><div class="catl">${L.map((m, k) => `<button class="cat-i" data-k="${k}" ${tem1(it, m) ? 'disabled' : ''}><b>${esc(m.n)}${tem1(it, m) ? ' (já aplicada)' : ''}</b><small style="white-space:normal">${esc(m.desc)}</small></button>`).join('')}</div><button data-x style="align-self:flex-end">Fechar</button></div>`;
    document.body.append(o);
    o.onclick = e => {
      if (e.target === o || e.target.closest('[data-x]')) { o.remove(); return }
      const b = e.target.closest('.cat-i'); if (!b || b.disabled) return; o.remove(); aplicaNoItem(f, it, L[+b.dataset.k]) };
  }
  async function daCampanha(f) {
    const r = await db.from('catalogo').select('id,tipo,nome,dados,aprovado,criado_por').eq('campanha_id', f._camp).eq('tipo', 'habilidade');
    if (r.error) { toast('Catálogo da campanha indisponível (o mestre precisa rodar o SQL da etapa 5).'); return }
    const L = r.data.filter(x => x.aprovado);
    const o = document.createElement('div'); o.id = 'md';
    o.innerHTML = `<div class="mb"><h3>Habilidades da campanha</h3><div class="catl">${L.map((x, i) => `<button class="cat-i" data-k="${i}"><b>${esc(x.nome)}</b><small>${esc((x.dados.tipo || 'homebrew') + ((x.dados.ef || []).length ? ' · efeito automático' : ''))}</small></button>`).join('') || '<p class="m">Nenhuma ainda. Crie um homebrew e envie para a campanha.</p>'}</div><button data-x style="align-self:flex-end">Fechar</button></div>`;
    document.body.append(o);
    o.onclick = e => { if (e.target === o || e.target.closest('[data-x]')) { o.remove(); return }
      const b = e.target.closest('.cat-i'); if (!b) return; const x = L[+b.dataset.k];
      f.poderes.push({ ...JSON.parse(JSON.stringify(x.dados)), id: S.uid(), n: x.nome, ref: 'cat:' + x.id }); calc(f); touch(f); o.remove(); render(); toast(esc(x.nome) + ' adicionada.') };
  }
  /* habilidades do livro (classe, poderes, trilhas) — tabela global livro_habilidades */
  let LIVRO = null;
  const CLS3 = [['combatente', 'Combatente'], ['especialista', 'Especialista'], ['ocultista', 'Ocultista'], ['sobrevivente', 'Sobrevivente']];
  const temLivro = c => CLS3.some(x => x[0] == c);
  const REPETE = ['Transcender', 'Treinamento em Perícia', 'Aprender Ritual', 'Resistir a <Elemento>', 'Foco em Perícia'];           // o livro deixa escolher várias vezes
  const GENERICA = /^(Habilidade de Trilha|Poder de |Aumento de Atributo|Grau de Treinamento|Versatilidade)/;
  const nexDe = f => n0(f.op.nex) || 5;
  const nvDe = f => f.op.classe == 'sobrevivente' ? (n0(f.op.estagio) || 1) : nexDe(f);      // compara com a coluna nex (estágio no sobrevivente)
  /* livro visível nesta ficha: complementos só se a campanha usa (ficha avulsa vê todos) */
  const LV = f => (LIVRO || []).filter(x => !x.comp || compOn(f, x.comp));
  /* poderes que a classe pode escolher: os da classe + os gerais do SaH (sem repetir nome que a classe já tem) */
  const poderesDe = (f, cl) => { const L = LV(f), C = L.filter(x => x.classe == cl && x.grupo == 'poder'), nm = new Set(C.map(x => x.nome));
    return C.concat(cl == 'sobrevivente' ? [] : L.filter(x => x.classe == 'geral' && x.grupo == 'poder' && !nm.has(x.nome))) };
  const nexAviso = a => a.nv >= 20 ? 99 : a.nv * 5;
  const jaTem = (f, x) => !REPETE.includes(x.nome) && f.poderes.some(p => p.ref == 'livro:' + x.ref);
  async function livroCarrega() {
    if (LIVRO) return true;
    const r = await db.from('livro_habilidades').select('ref,classe,grupo,trilha,nex,ordem,nome,dados,circulo,elemento,fonte').eq('sistema', 'op').order('ordem');
    if (r.error || !r.data.length) { toast('Habilidades do livro indisponíveis (rode o SQL schema_etapa6_livro.sql no Supabase).'); return false }
    LIVRO = r.data.map(x => ({ ...x, comp: (x.dados || {}).comp || (x.fonte && x.fonte != 'livro-basico' ? x.fonte : '') })); return true;
  }
  const trilhasDe = (f, cl) => [...new Set(LV(f).filter(x => x.classe == cl && x.grupo == 'trilha').map(x => x.trilha))];
  const resumo = (f, x) => {
    const d = x.dados || {}, sub = [x.grupo == 'ritual' ? (x.elemento || 'Elemento à escolha') : x.grupo == 'paranormal' ? (x.elemento || 'Geral') : '', x.grupo == 'ritual' ? x.circulo + 'º círculo' : '', x.grupo == 'origem' ? 'Poder: ' + x.nome + ' · ' + (d.pericias && d.pericias.length ? d.pericias.join(' e ') : 'perícias à escolha do mestre') : '', x.grupo == 'paranormal' && d.pre ? 'Pré-requisito: ' + d.pre : '', x.nex ? (x.classe == 'sobrevivente' ? 'Estágio ' + x.nex : 'NEX ' + x.nex + '%') : '', x.classe == 'geral' ? 'Poder geral (todas as classes)' : '', d.pag ? 'p.' + d.pag : '', d.pe ? d.pe + ' PE' : '', (d.ef || []).length ? 'efeito automático' : '', jaTem(f, x) ? 'já na ficha' : ''].filter(Boolean).join(' · ');
    return `<button class="cat-i" data-r="${esc(x.ref)}"><b>${esc(x.grupo == 'origem' ? d.origem : x.nome)} ${compTag(x)}</b><small>${esc(sub)}</small><small style="white-space:normal">${esc(d.desc || '')}</small></button>`;
  };
  const titulo2 = t => `<p class="m" style="margin:10px 0 2px"><b>${esc(t)}</b></p>`;
  /* janela de escolha. corpo() -> [topo, lista]; aoEscolher(botão, fechar); aoFiltro(botão) muda o estado */
  function janela(titulo, corpo, aoEscolher, aoFiltro) {
    const o = document.createElement('div'); o.id = 'md';
    const tela = () => { const [topo, lista] = corpo(); o.innerHTML = `<div class="mb"><h3>${esc(titulo)}</h3>${topo || ''}<div class="catl">${lista}</div><button data-x style="align-self:flex-end">Fechar</button></div>` };
    tela(); document.body.append(o);
    o.onclick = e => {
      if (e.target === o || e.target.closest('[data-x]')) { o.remove(); return }
      const fl = aoFiltro && e.target.closest('[data-f]'); if (fl) { aoFiltro(fl.dataset.f); tela(); return }
      const b = e.target.closest('.cat-i'); if (b) aoEscolher(b, () => o.remove());
    };
    return o;
  }
  function addLivro(f, x) {
    const p = { ...JSON.parse(JSON.stringify(x.dados)), id: S.uid(), n: x.nome, ref: 'livro:' + x.ref };
    if (x.comp && !p.comp) p.comp = x.comp;
    /* SaH: "treinado na perícia; se já for, +2 nela" */
    if (p.treina) { const k = (f.skills || []).find(y => y.n == p.treina);
      if (k && n0(k.t) < 5) k.t = 5; else if (k) p.ef = (p.ef || []).concat([{ a: 'per:' + p.treina, v: 2 }]) }
    f.poderes.push(p);
    if (x.grupo == 'trilha' && !f.op.trilha) f.op.trilha = x.trilha;
  }
  function fim(f, fecha, x, av) { if (av) remAviso(f, av); calc(f); touch(f); fecha(); render(); toast(esc(x.nome) + ' adicionada.');
    if (x.nome == 'Treinamento em Perícia') setTimeout(() => treinar(f, { modo: 'poder' }), 80) }

  /* escolher perícias para treinar: lista TODAS, mostra o grau de cada uma e quais podem subir agora (e por que as outras não) */
  const GRAU = { 0: 'Destreinado', 5: 'Treinado', 10: 'Veterano', 15: 'Expert' };
  function treinar(f, o) {
    const nx = nexDe(f), gm = o.modo == 'grau', n70 = o.nex >= 70;
    /* livro (cap. 2): Grau de Treinamento escolhe perícias treinadas igual a 2 + Int (combatente), 5 + Int (especialista) ou 3 + Int (ocultista) */
    const base = { combatente: 2, especialista: 5, ocultista: 3 }[f.op.classe] ?? 2;
    const total = gm ? base + Math.max(0, av(f, 'int')) : 2, sel = new Set();
    const pode = s => { const t = n0(s.t);
      if (t >= 15) return [false, 'Já é Expert'];
      if (gm) { if (t < 5) return [false, 'Precisa ser Treinado antes (hoje: ' + GRAU[t] + ')'];
        if (t == 10 && !n70) return [false, 'Veterano vira Expert só em NEX 70% (hoje: Veterano)'];
        return [true, GRAU[t] + ' → ' + GRAU[t + 5]] }
      if (t == 10 && nx < 70) return [false, 'Expert só a partir de NEX 70% (hoje: Veterano)'];
      if (t == 5 && nx < 35) return [false, 'Veterano só a partir de NEX 35% (hoje: Treinado)'];
      return [true, GRAU[t] + ' → ' + GRAU[t + 5]] };
    const o2 = document.createElement('div'); o2.id = 'md';
    const linhas = f.skills.map((s, i) => { const [ok, txt] = pode(s); return `<button class="cat-i ${ok ? '' : 'off'}" data-s="${i}" ${ok ? '' : 'disabled'}><b>${esc(s.n)}</b><small class="gr-t">${esc(txt)}</small></button>` }).join('');
    const quantas = f.skills.filter(s => pode(s)[0]).length;
    o2.innerHTML = `<div class="mb"><h3>${gm ? 'Grau de treinamento' : 'Treinamento em Perícia'}</h3>
<p class="m" style="margin:0">${gm ? `NEX ${o.nex}%: escolha até <b>${total}</b> perícias já treinadas e suba o grau de cada uma em um (${n70 ? 'Treinado para Veterano ou Veterano para Expert' : 'Treinado para Veterano'}). Regra do livro: ${base} + Intelecto.` : `Escolha <b>${total}</b> perícias para treinar. Destreinada vira Treinado; ${nx >= 35 ? 'Treinado vira Veterano' : 'Veterano só a partir de NEX 35%'}${nx >= 70 ? '; Veterano vira Expert' : ''}.`}</p>
<p class="m" style="margin:0"><b id="gr-c">0 / ${total}</b> escolhidas${quantas ? '' : ' · nenhuma perícia pode subir agora'}</p>
<div class="catl">${linhas}</div>
<div class="g2b"><button class="prim" data-ok>Confirmar</button><button data-x>Fechar</button></div></div>`;
    document.body.append(o2);
    o2.onclick = e => {
      if (e.target === o2 || e.target.closest('[data-x]')) { o2.remove(); return }
      const b = e.target.closest('[data-s]');
      if (b) { const i = +b.dataset.s;
        if (sel.has(i)) sel.delete(i); else if (sel.size >= total) { toast('Você já escolheu ' + total + '. Toque numa escolhida para tirar.'); return } else sel.add(i);
        b.classList.toggle('on', sel.has(i)); o2.querySelector('#gr-c').textContent = sel.size + ' / ' + total; return }
      if (e.target.closest('[data-ok]')) {
        if (!sel.size) { toast('Escolha ao menos uma perícia.'); return }
        const nomes = [...sel].map(i => { const s = f.skills[i]; s.t = n0(s.t) + 5; return s.n });
        if (o.av) remAviso(f, o.av);
        calc(f); touch(f); o2.remove(); render(); toast('Perícias melhoradas: ' + esc(nomes.join(', ')) + '.') }
    };
  }
  const achar = b => LIVRO.find(y => y.ref == b.dataset.r);

  /* botão "＋ Do livro": navegar por classe / grupo */
  async function doLivro(f, g0) {
    if (!await livroCarrega()) return;
    let cl = temLivro(f.op.classe) ? f.op.classe : 'combatente', gr = g0 || 'trilha', ci = 0, el = '', pe = '';
    const mk = (k, v, t, on) => `<button class="mini" data-f="${k}:${v}" ${on ? 'style="outline:2px solid currentColor"' : ''}>${t}</button>`;
    const ELS = ['Conhecimento', 'Energia', 'Morte', 'Sangue', 'Medo'];
    const circMax = f.op.classe == 'ocultista' ? (nexDe(f) >= 85 ? 4 : nexDe(f) >= 55 ? 3 : nexDe(f) >= 25 ? 2 : 1) : 0;
    const dica = f.op.classe == 'ocultista' ? `Seu NEX libera rituais até o ${circMax}º círculo; a cada avanço de NEX você aprende um novo.` : 'Rituais vêm do poder paranormal Aprender Ritual (até seu Intelecto).';
    const ABAS = [['trilha', 'Trilhas'], ['poder', 'Poderes'], ['classe', 'Classe'], ['ritual', 'Rituais'], ['origem', 'Origens'], ['paranormal', 'Paranormal'], ['criadas', 'Criadas']];
    const abas = () => `<div class="g2b">${ABAS.map(g => mk('gr', g[0], g[1], g[0] == gr)).join('')}</div>`;
    const criada = p => p && p.n && !/^(livro|cat):/.test(String(p.ref || '')) && p.tipo != 'origem';
    const CR = new Map((f.poderes || []).filter(criada).map(p => [p.n, p]));       // minhas habilidades criadas (esta ficha + as outras)
    try { const r = await db.from('personagens').select('dados').eq('user_id', ME.id); (r.data || []).forEach(row => ((row.dados || {}).poderes || []).forEach(p => { if (criada(p) && !CR.has(p.n)) CR.set(p.n, p) })) } catch (e) { }
    const CRL = [...CR.values()];
    janela('Habilidades do livro', () => {
      if (gr == 'criadas') {
        return [abas() + '<p class="m" style="margin:4px 0 0;font-size:12px">Habilidades que você já criou (nesta ou em outras fichas). Toque para copiar para esta ficha, ou crie uma nova.</p>',
          '<button class="cat-i" data-c="novo"><b>Criar habilidade nova</b><small>Abre uma habilidade em branco na aba Habilidades</small></button>' +
          CRL.map((p, k) => `<button class="cat-i" data-c="${k}"><b>${esc(p.n)}</b><small>${esc([p.tipo || 'poder', n0(p.pe) ? p.pe + ' PE' : '', (p.ef || []).length ? 'efeito automático' : '', f.poderes.some(x => x.n == p.n) ? 'já na ficha' : ''].filter(Boolean).join(' · '))}</small><small style="white-space:normal">${esc(p.desc || '')}</small></button>`).join('')];
      }
      if (gr == 'origem') {
        const L = LV(f).filter(x => x.grupo == 'origem');
        return [abas() + `<p class="m" style="margin:4px 0 0;font-size:12px">Toque na origem: você recebe as 2 perícias treinadas e o poder da origem. Origem atual: <b>${esc(f.op.origem || 'nenhuma')}</b>.</p>`, L.map(x => resumo(f, x)).join('')];
      }
      if (gr == 'paranormal') {
        const L = LV(f).filter(x => x.grupo == 'paranormal' && (!pe || (pe == 'Geral' ? !x.elemento : x.elemento == pe)));
        return [abas() + `<div class="g2b">${[mk('pe', '', 'Todos', !pe)].concat(['Geral', ...ELS.slice(0, 4)].map(e => mk('pe', e, e, pe == e))).join('')}</div><p class="m" style="margin:4px 0 0;font-size:12px">Vêm do poder de classe Transcender (você não recebe a Sanidade daquele NEX). Confira os pré-requisitos na descrição.</p>`, L.map(x => resumo(f, x)).join('') || '<p class="m">Nenhum poder.</p>'];
      }
      if (gr == 'ritual') {
        const L = LV(f).filter(x => x.grupo == 'ritual' && (!ci || x.circulo == ci) && (!el || !x.elemento || x.elemento == el));
        let h = '', ult = 0;
        L.forEach(x => { if (!ci && x.circulo != ult) { ult = x.circulo; h += titulo2(x.circulo + 'º círculo') } h += resumo(f, x) });
        return [`${abas()}
<div class="g2b">${[mk('ci', 0, 'Todos', !ci)].concat([1, 2, 3, 4].map(n => mk('ci', n, n + 'º', ci == n))).join('')}</div>
<div class="g2b">${[mk('el', '', 'Todos', !el)].concat(ELS.map(e => mk('el', e, e, el == e))).join('')}</div>
<p class="m" style="margin:4px 0 0;font-size:12px">${esc(dica)} Conjurar (exceto Medo) exige Ocultismo DT 20 + custo em PE; falhar custa Sanidade igual ao custo.</p>`, h || '<p class="m">Nenhum ritual com esse filtro.</p>'];
      }
      let L = gr == 'poder' ? poderesDe(f, cl) : LV(f).filter(x => x.classe == cl && x.grupo == gr), ult = null, h = '';
      if (gr == 'trilha' && f.op.trilha) L = L.filter(x => x.trilha == f.op.trilha).concat(L.filter(x => x.trilha != f.op.trilha));
      L.forEach(x => {
        if (gr == 'trilha' && x.trilha != ult) { ult = x.trilha; h += titulo2(x.trilha + (f.op.trilha == x.trilha ? ' · sua trilha' : '')) }
        if (gr == 'poder' && x.classe == 'geral' && ult != 'geral') { ult = 'geral'; h += titulo2('Poderes gerais (Sobrevivendo ao Horror) — valem para qualquer classe') }
        h += resumo(f, x);
      });
      return [`<div class="g2b">${CLS3.map(c => mk('cl', c[0], c[1], c[0] == cl)).join('')}</div>${abas()}`, h];
    }, (b, fecha) => {
      if (b.dataset.c !== undefined) {
        if (b.dataset.c == 'novo') { fecha(); f.poderes.push({ id: S.uid(), n: '', tipo: 'poder', desc: '', ef: [] }); touch(f); setTab('h'); render(); setTimeout(() => { const l = document.querySelectorAll('.op-po'), x = l[l.length - 1]; if (x) { x.scrollIntoView({ behavior: 'smooth', block: 'center' }); const i = x.querySelector('input'); i && i.focus() } }, 60); return }
        const p = CRL[+b.dataset.c]; if (!p) return;
        if (f.poderes.some(x => x.n == p.n)) { toast(esc(p.n) + ' já está na ficha.'); return }
        f.poderes.push({ ...JSON.parse(JSON.stringify(p)), id: S.uid() }); calc(f); touch(f); fecha(); render(); toast(esc(p.n) + ' adicionada.'); return }
      const x = achar(b); if (!x) return;
      if (x.grupo == 'origem') return escolherOrigem(f, x, fecha);
      if (jaTem(f, x)) { toast(esc(x.nome) + ' já está na ficha.'); return }
      addLivro(f, x); fim(f, fecha, x);
    }, k => { const i = k.indexOf(':'), a = k.slice(0, i), v = k.slice(i + 1); if (a == 'cl') cl = v; else if (a == 'gr') gr = v; else if (a == 'ci') ci = +v; else if (a == 'pe') pe = v; else el = v });
  }

  /* origem do livro: grava o nome, treina as 2 perícias e troca o poder de origem anterior */
  function escolherOrigem(f, x, fecha) {
    const on = x.dados.origem;
    if (f.op.origem == on && jaTem(f, x)) { toast(esc(on) + ' já é a sua origem.'); return }
    f.poderes = f.poderes.filter(p => !String(p.ref || '').startsWith('livro:op:origem:'));
    f.op.origem = on;
    ((x.dados || {}).pericias || []).forEach(n => { const k = (f.skills || []).find(y => y.n == n); if (k && n0(k.t) < 5) k.t = 5 });
    addLivro(f, x); calc(f); touch(f); fecha(); render();
    toast(esc(on) + ': perícias treinadas e poder adicionados.' + (on == 'Cultista Arrependido' ? ' Escolha agora um poder paranormal.' : ''));
  }

  /* NEX 10%: o personagem precisa escolher uma das 5 trilhas da classe (recebe a 1ª habilidade) */
  async function escolherTrilha(f, av) {
    if (!await livroCarrega()) return;
    const cl = f.op.classe, T = trilhasDe(f, cl), sob = cl == 'sobrevivente';
    if (!T.length) { toast('Sem trilhas do livro para esta classe.'); return }
    const n1 = sob ? 2 : 10, cmp = t => { const x = LV(f).find(y => y.classe == cl && y.trilha == t); return x ? compTag(x) : '' };
    janela('Escolha sua trilha', () => [`<p class="m" style="margin:0">Toque na trilha para ficar com ela. Você recebe a 1ª habilidade agora e ${sob ? 'a 2ª no estágio 4' : 'as outras em NEX 40%, 65% e 99%'}.</p>`,
      T.map(t => `<button class="cat-i" data-t="${esc(t)}"><b>${esc(t)} ${cmp(t)}</b><small style="white-space:normal">${esc(LV(f).filter(x => x.classe == cl && x.trilha == t).map(x => x.nome).join(' · '))}</small></button>`).join('')],
    (b, fecha) => {
      const t = b.dataset.t, x = LV(f).find(y => y.classe == cl && y.trilha == t && y.nex == n1); if (!x) return;
      f.op.trilha = t; if (!jaTem(f, x)) addLivro(f, x);
      const a_ = av || ((f.op.avisos || []).find(y => y.k == 'trilha') || {}).id; fim(f, fecha, { nome: t + ' — ' + x.nome }, a_);
    });
  }

  /* clique no aviso de subida de NEX: leva direto às habilidades que o personagem pode pegar agora */
  async function doAviso(f, av) {
    const a = (f.op.avisos || []).find(x => x.id == av); if (!a) return;
    if (!temLivro(f.op.classe)) {                      // outras classes (sem dados do livro): cria em branco
      remAviso(f, av); f.poderes.push({ id: S.uid(), n: a.t, tipo: a.k == 'trilha' ? 'trilha' : a.k == 'classe' ? 'classe' : 'poder', desc: '', ef: [] });
      touch(f); setTab('h'); toast('Habilidade criada: preencha o nome e a descrição.'); return }
    if (!await livroCarrega()) return;
    if (!LV(f).some(x => x.classe == f.op.classe)) {   // sobrevivente sem o SaH ligado: cria em branco
      remAviso(f, av); f.poderes.push({ id: S.uid(), n: a.t, tipo: a.k == 'trilha' ? 'trilha' : 'classe', desc: '', ef: [] });
      touch(f); setTab('h'); toast('Habilidade criada: preencha o nome e a descrição (ligue o complemento SaH na campanha para ver as do livro).'); return }
    const cl = f.op.classe, sob = cl == 'sobrevivente', nx = sob ? a.nv : nexAviso(a), nxF = nvDe(f), LL = LV(f);
    if (a.k == 'trilha') {
      if (!f.op.trilha) return escolherTrilha(f, av);
      const L = LL.filter(x => x.classe == cl && x.grupo == 'trilha' && x.trilha == f.op.trilha && x.nex <= nxF && !jaTem(f, x));
      if (!L.length) { remAviso(f, av); touch(f); render(); toast('Você já tem todas as habilidades da sua trilha disponíveis neste NEX.'); return }
      janela('Trilha: ' + f.op.trilha, () => [`<p class="m" style="margin:0">Habilidade de trilha do ${sob ? 'estágio ' + nx : 'NEX ' + nx + '%'}. Toque para adicionar.</p>`, L.map(x => resumo(f, x)).join('')],
        (b, fecha) => { const x = achar(b); if (!x) return; addLivro(f, x); fim(f, fecha, x, av) });
    } else if (a.k == 'poder') {
      const L = poderesDe(f, cl).filter(x => !jaTem(f, x));
      janela('Poder de ' + (S.CLASSES[cl] || {}).n, () => ['<p class="m" style="margin:0">Veja os pré-requisitos na descrição. Toque para adicionar.</p>', L.map(x => resumo(f, x)).join('')],
        (b, fecha) => { const x = achar(b); if (!x) return; addLivro(f, x); fim(f, fecha, x, av) });
    } else if (a.k == 'ritual') {
      const mx = nxF >= 85 ? 4 : nxF >= 55 ? 3 : nxF >= 25 ? 2 : 1;       // círculo máximo por NEX (livro p.33)
      const L = LV(f).filter(x => x.grupo == 'ritual' && x.circulo <= mx && !jaTem(f, x));
      let ult = 0;
      janela('Aprender ritual', () => [`<p class="m" style="margin:0">NEX ${nx}%: o ocultista aprende 1 ritual de qualquer círculo até o ${mx}º. Ele não conta no limite de rituais conhecidos.</p>`,
        L.map(x => { const t = x.circulo != ult ? (ult = x.circulo, titulo2(x.circulo + 'º círculo')) : ''; return t + resumo(f, x) }).join('') || '<p class="m">Você já conhece todos os rituais disponíveis.</p>'],
        (b, fecha) => { const x = achar(b); if (!x) return; addLivro(f, x); fim(f, fecha, x, av) });
    } else if (a.k == 'vers') {
      const P = poderesDe(f, cl).filter(x => !jaTem(f, x)), T = LL.filter(x => x.classe == cl && x.grupo == 'trilha' && x.nex == 10 && x.trilha != f.op.trilha && !jaTem(f, x));
      janela('Versatilidade', () => ['<p class="m" style="margin:0">NEX 50%: escolha UM poder da classe ou o 1º poder de outra trilha.</p>', titulo2('Poderes da classe') + P.map(x => resumo(f, x)).join('') + titulo2('1º poder de outra trilha') + T.map(x => resumo(f, x)).join('')],
        (b, fecha) => { const x = achar(b); if (!x) return; f.poderes.push({ ...JSON.parse(JSON.stringify(x.dados)), id: S.uid(), n: x.nome, ref: 'livro:' + x.ref }); fim(f, fecha, x, av) });
    } else {                                             // 'classe': evolução de habilidade de classe
      const L = LL.filter(x => x.classe == cl && x.grupo == 'classe' && !GENERICA.test(x.nome) && x.nex && x.nex <= nxF && !jaTem(f, x));
      if (!L.length) { remAviso(f, av); touch(f); render(); toast('Sua habilidade de classe já está na ficha: só o custo e o bônus evoluíram (veja a descrição).'); return }
      janela('Habilidade de classe', () => [`<p class="m" style="margin:0">${esc(a.t)}</p>`, L.map(x => resumo(f, x)).join('')],
        (b, fecha) => { const x = achar(b); if (!x) return; addLivro(f, x); fim(f, fecha, x, av) });
    }
  }
  async function compartilhar(f, p) {
    if (!p.n) { toast('Dê um nome à habilidade antes.'); return }
    const { id, ref, off, ...dados } = p;
    const r = await db.from('catalogo').insert({ campanha_id: f._camp, tipo: 'habilidade', nome: p.n, dados, aprovado: mestre(f), criado_por: ME.id }).select('id');
    if (r.error) { toast('Não consegui enviar: ' + esc(r.error.message)); return }
    toast(mestre(f) ? 'Homebrew disponível para a campanha.' : 'Enviado! Aparece para todos quando o mestre aprovar (na Loja → Catálogo).');
  }

  /* mudar dinheiro (só mestre) */
  async function dinheiro(f, v) {
    const { data, error } = await db.from('personagens').update({ dinheiro: Math.max(0, n0(v)) }).eq('id', f.id).select('dinheiro');
    if (error || !data || !data.length) { toast('Não consegui mudar o dinheiro: ' + esc(error ? error.message : 'sem permissão')); return }
    f._din = +data[0].dinheiro; status('salvo ✓');
  }

  window.OP = { treinar, TABS, views: { g: vAgente, c: vCombate, p: vPericias, i: vInv, h: vHab, n: vDocs }, calc, derive, depois, acao, dinheiro, podeMec, mestre };
})();
