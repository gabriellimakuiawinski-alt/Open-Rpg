/* sfl-motor.js — motor de regras do Search For Light, livro do Jogador V1.2 (08/12/2026).
   Funções puras usadas pela ficha (ficha-sfl.js) e pela mesa (mesa-sfl.js): as duas chamam as mesmas regras.
   Depende de sistemas.js (SIS) e sfl-regras.js (SIS.sfl). Nada aqui grava no banco nem mexe na tela.
   Decisões do mestre que o livro deixa abertas ficam em ADJ (docs/sfl/motor-v12.md). */
(function () {
  'use strict';
  const S = window.SIS, R = S && S.sfl; if (!R) return;
  const n0 = S.n0, D = R.dados;
  const st = (f, id) => (f.stats || []).find(x => x.id == id) || { cur: 0, max: 0 };
  const cur = (f, id) => n0(st(f, id).cur);
  const dado = n => 1 + Math.floor(Math.random() * n);
  const rolar = expr => { const m = /^(\d*)d(\d+)\s*([+-]\s*\d+)?$/.exec(String(expr || '').trim()); if (!m) return { r: [], soma: n0(expr), txt: String(n0(expr)) };
    const r = Array.from({ length: Math.min(50, +m[1] || 1) }, () => dado(+m[2])), fx = m[3] ? +m[3].replace(/\s+/g, '') : 0;
    return { r, soma: r.reduce((t, x) => t + x, 0) + fx, txt: '[' + r.join(', ') + ']' + (fx ? (fx > 0 ? ' +' : ' ') + fx : '') } };

  /* ---------- decisões abertas no livro (o mestre pode mudar em docs/sfl/motor-v12.md) ---------- */
  const ADJ = {
    faixaDepoisDePagar: true,     // a faixa de Infecção (Inquieto +2, descontrole) é lida depois de pagar o custo do poder
    reacaoFixa: 10,               // ataque sem reação contra personagem: vence a reação fixa 10 (empate favorece quem defende)
    comumAcerta: 10,              // infectado comum não reage: o ataque acerta com total 10 ou mais
    voltaDaTransformacao: 9,      // quem resiste à Infecção 10 volta com 9 (o mestre pode mudar na hora)
  };

  /* ---------- tempo de jogo da campanha (campanhas.config.sfl) ---------- */
  function relogio(camp) {
    const c = (camp && camp.config && camp.config.sfl) || {};
    const b = c.base || {}, lim = v => Math.max(0, Math.min(5, v === undefined ? 3 : n0(v)));
    return { cena: n0(c.cena), sessao: n0(c.sessao), dia: Math.max(1, n0(c.dia) || 1), hora: c.hora === undefined ? 8 : Math.max(0, Math.min(23, n0(c.hora))),
      rodada: n0(c.rodada), alerta: Math.max(0, Math.min(5, n0(c.alerta))), fechado: !!c.fechado, uv: !!c.uv, escuro: !!c.escuro,
      base: { energia: lim(b.energia), comida: lim(b.comida), uv: lim(b.uv), moral: lim(b.moral) }, rep: Object.assign({}, c.rep || {}) };
  }
  const noite = T => T.hora < 6 || T.hora >= 19;
  /* "1 vez por cena/sessão/dia/campanha": guardado na ficha em sfl.usos[chave] = {c, s, d} */
  function usado(f, chave, escopo, T) {
    const u = ((f.sfl || {}).usos || {})[chave]; if (!u) return false;
    return escopo == 'rodada' ? u.c === T.cena && u.s === T.sessao && u.r === T.rodada : escopo == 'cena' ? u.c === T.cena : escopo == 'sessão' || escopo == 'sessao' ? u.s === T.sessao : escopo == 'dia' ? u.d === T.dia : escopo == 'campanha';
  }
  function marca(f, chave, T) { const s = f.sfl; s.usos = s.usos && typeof s.usos == 'object' ? s.usos : {}; s.usos[chave] = { c: T.cena, s: T.sessao, d: T.dia, r: T.rodada } }

  /* O relógio de combate começa na primeira rodada. Fora de combate não trava ações. */
  function impedimento(f, T, tipo) {
    if (!T.rodada) return '';
    if (cur(f, 'pv') <= 0 || (f.sfl || {}).perdido) return 'Personagem incapacitado.';
    if (usado(f, 'perde-rodada', 'rodada', T)) return 'Perdeu esta rodada.';
    if (tipo === 'acao' && (f.sfl.cond || []).some(c => c.k === 'atordoado')) return 'Atordoado: perdeu a ação.';
    if (usado(f, 'turno-' + tipo, 'rodada', T)) return tipo === 'reacao' ? 'Já reagiu nesta rodada.' : 'Já usou esta ' + tipo + ' na rodada.';
    return '';
  }
  function marcaTurno(f, T, tipo) { if (T.rodada) marca(f, 'turno-' + tipo, T) }
  function tipoPoder(p) {
    const d = String(p.d || '');
    return /como reação|usa sua reação|gasta (?:a |sua )?reação/i.test(d) ? 'reacao' : /como ação livre|é ação livre/i.test(d) ? 'livre' : 'acao';
  }
  function perdeRodada(f, T) { if (T.rodada) marca(f, 'perde-rodada', T) }
  /* O custo diário é um efeito idempotente por ficha/dia. Uma falta por
     dois dias seguidos causa 1d4, sem duplicar dano por fome e sede. */
  function sobrevivenciaDia(f, T) {
    const anterior = ((f.sfl || {}).usos || {})['sobrevivencia-dia'] || {};
    if (anterior.d === T.dia || ehInfectado(f)) return null;
    const ef = [], txt = [], faltas = {};
    for (const [k, re, rot] of [['comida', /^racao$/, 'comida'], ['agua', /^agua(?: |$)/, 'água']]) {
      const it = (f.inv.items || []).find(x => x.id && re.test(R.norm(x.n)) && R.qtdDe(x) > 0);
      if (it) { ef.push({item:it.id,qtd:-1}); faltas[k]=0; txt.push('−1 '+rot) }
      else { faltas[k] = anterior.d === T.dia - 1 ? n0(anterior[k])+1 : 1; txt.push('sem '+rot+' ('+faltas[k]+' dia(s))') }
    }
    const dano = Math.max(faltas.comida,faltas.agua) >= 2 ? dado(4) : 0;
    if (dano) { ef.push({st:'pv',d:-dano},{tratado:false}); if(cur(f,'pv')>0 && cur(f,'pv')<=dano) ef.push({cond:condJunta(f.sfl.cond,{k:'caido',r:3})}); txt.push('−'+dano+' PV') }
    ef.push({uso:'sobrevivencia-dia',v:{d:T.dia,...faltas}});
    return {ef,txt,dano};
  }
  function baseAjustada(b) { const v={energia:3,comida:3,uv:3,moral:3,...b}; if(v.energia===0)v.uv=0; return v }
  const fracoUV = f => (f.sfl||{}).linha==='sombra' || (!!hpAprovada(f) && (hpDe(f).fraq||[]).includes('uv'));
  function fatorReputacao(r) { r=Math.max(-3,Math.min(3,n0(r))); return r>=0 ? 1-r/15 : 1-r*2/15 }
  function precoReputacao(p,r) { return Math.round((n0(p)*fatorReputacao(r)+Number.EPSILON)*100)/100 }
  /* ---------- poderes de infectado (cap. 7) ---------- */
  const linhaDe = f => R.linha((f.sfl || {}).linha);
  /* opções escolhidas em cada nível liberado */
  function poderesDe(f, Dv) {
    const L = linhaDe(f), s = f.sfl || {}, nv = (Dv || R.derivar(f)).nivelPoder; if (!L) return [];
    return [1, 2, 3].filter(n => n <= nv).map(n => L.niveis.find(x => x.nv == n && x.n === ((s.opcoes || {})[L.id] || {})[n])).filter(Boolean);
  }
  /* habilidades da trilha de infectado liberadas pelos marcos de infectado */
  function trilhaInfDe(f) {
    const L = linhaDe(f), s = f.sfl || {}; if (!L) return null;
    const t = L.trilhas.find(x => x[0] === ((s.trilhasInf || {})[L.id])); if (!t) return null;
    return { n: t[0], habs: t.slice(1, 1 + Math.max(0, Math.min(4, n0(s.marcosInf)))) };
  }
  const temInf = (f, nome) => { const t = trilhaInfDe(f); return !!t && t.habs.some(h => h.startsWith(nome + ':') || h.startsWith(nome + ' (')) };
  const temPoder = (f, nome) => poderesDe(f).some(p => p.n == nome);
  const temTudo = (f, nome) => R.tem(f, nome) || temInf(f, nome) || temPoder(f, nome);
  const faces = v => ({ 6: 12, 7: 10, 8: 8, 9: 6 })[v] || 0;

  /* paga o poder na ficha (muta f) e devolve o que aconteceu. Não rola o ataque: veja golpe(). */
  function usarPoder(f, nome, T, o) {
    o = o || {}; const L = linhaDe(f), p = L && poderesDe(f).find(x => x.n == nome);
    if (!p) return { ok: false, msg: ['Poder não liberado nesta ficha.'] };
    const s = f.sfl, inf = st(f, 'inf'), msg = [], cU = L.custoUso || {};
    const tipo = tipoPoder(p), trava = impedimento(f,T,tipo); if (trava) return {ok:false,msg:[trava]};
    if (cU.pe && cur(f, 'pe') < 1) return { ok: false, msg: ['Veloz com Fôlego 0 não usa poderes até descansar.'] };
    if (p.limite && usado(f, 'poder:' + p.n, p.limite, T)) return { ok: false, msg: [p.n + ': já usado nesta ' + p.limite + '.'] };
    const antes = n0(inf.cur); let custo = n0(p.custo);
    let extra = 0;
    /* Carne Viva: um poder que cura cobra +1 de Infecção (no máximo +1 por cena) */
    if (L.id == 'carne-viva' && (p.cura || p.levanta) && !usado(f, 'carne-cura', 'cena', T)) { extra = 1; marca(f, 'carne-cura', T); msg.push('a carne volta errada: +1 de Infecção') }
    inf.cur = Math.min(10, antes + custo + extra); if (tipo !== 'livre') marcaTurno(f,T,tipo);
    if (p.limite) marca(f, 'poder:' + p.n, T);
    const out = { ok: true, poder: p, antes, depois: inf.cur, custo: custo + extra, msg, alerta: 0, pv: 0, pe: 0, medo: n0(p.medo) };
    if (cU.pv) { const c = n0(p.pv || cU.pv); out.pv = c; st(f, 'pv').cur = Math.max(0, cur(f, 'pv') - c); msg.push('o corpo paga: −' + c + ' PV') }
    if (cU.pe) { out.pe = 1; st(f, 'pe').cur = Math.max(0, cur(f, 'pe') - 1); msg.push('−1 Fôlego') }
    if (cU.alerta) { out.alerta = temInf(f, 'Passo do rebanho') ? ((s.ecoUsos = n0(s.ecoUsos) + 1) % 2 ? 0 : 1) : 1; if (out.alerta) msg.push('Alerta +1') }
    if (cU.enxaqueca) { const ant=(s.usos||{}).enxaqueca||s.enx; const e = ant && ant.c === T.cena ? {...ant} : { c: T.cena, n: 0 }; e.n++; s.usos=s.usos||{}; s.usos.enxaqueca=e; s.enx = e; msg.push('Enxaqueca ' + e.n + (e.n >= 3 ? ' (desvantagem em Mente e Percepção até um descanso curto)' : '')) }
    if (out.medo) { st(f, 'medo').cur = Math.min(5, cur(f, 'medo') + out.medo); msg.push('Medo +' + out.medo) }
    const v = ADJ.faixaDepoisDePagar ? inf.cur : antes;
    out.bonus = v >= 3 && v <= 5 ? 2 : 0;
    out.faces = faces(v);
    if (out.faces) { out.descontrole = dado(out.faces); out.perdeRodada = out.descontrole == out.faces;
      msg.push('descontrole d' + out.faces + ' = ' + out.descontrole + (out.perdeRodada ? ': PERDE A RODADA' : ': mantém o controle')) }
    if(out.perdeRodada) perdeRodada(f,T);
    out.transformacao = inf.cur >= 10;
    if (out.transformacao) msg.push('Infecção 10: a transformação começa agora');
    return out;
  }
  /* poder sem teste que cura ou levanta: rola o efeito */
  function efeitoPoder(p, f) {
    const o = {};
    if (p.cura) { const r = rolar(p.cura); o.cura = r.soma; o.txt = p.n + ': cura ' + r.txt + ' = ' + o.cura }
    if (p.levanta) { const r = rolar(p.levanta); o.levanta = r.soma; o.txt = p.n + ': levanta com ' + r.soma + ' PV' }
    if (p.n == 'Cuidar' && f && temInf(f, 'Toque rápido')) { o.cura += 1; o.txt += ' +1 (Toque rápido)' }
    if (p.danoSi) { o.danoSi = rolar(p.danoSi).soma }
    return o;
  }

  /* ---------- habilidade de infectado própria (cap. 8) ---------- */
  const MOLDES = [['ataque', 'Ataque', 'ataque de alcance curto'], ['defesa', 'Defesa', 'armadura por uma cena'], ['movimento', 'Movimento', 'movimento a mais ou escalar sem teste'],
    ['sentido', 'Sentido', 'vantagem em um tipo de percepção (cheiro, vibração, visão no escuro)'], ['controle', 'Controle', 'teste contra o alvo: se vencer, derruba ou atordoa por 1 rodada'],
    ['utilidade', 'Utilidade', 'efeito fora de combate aprovado pelo mestre (abrir passagem, esconder rastro)']];
  const MUTACOES = [['alcance', 'Alcance', 'chega a 10 m'], ['area', 'Área', 'afeta uma área de 3 m'], ['estado', 'Estado', 'causa sangramento, atordoa ou derruba num acerto'],
    ['perfurante', 'Perfurante', 'ignora armadura leve'], ['furtiva', 'Furtiva', 'silenciosa: não sobe o Alerta'], ['dupla', 'Dupla', 'afeta 2 alvos'], ['duradoura', 'Duradoura', 'dura uma cena inteira']];
  const FRAQUEZAS = [['uv', 'Luz UV', 'desvantagem e 1d4 de dano por rodada sob UV'], ['fome', 'Fome', 'cada uso gasta 1 Suprimento de comida'], ['barulho', 'Barulho', 'Alerta +1 a cada uso'],
    ['medo', 'Medo', 'Medo +1 a cada uso'], ['dor', 'Dor', 'você sofre 1d4 de dano a cada uso'], ['limite', 'Limite', 'só funciona 1 vez por cena']];
  /* degraus por grau: só o livro dá dano e metros; o resto o mestre ajusta na aprovação */
  const GRAUS = { 1: { marco: 0, mut: 1, dano: '1d8', m: 3, arm: 2 }, 2: { marco: 6, mut: 2, dano: '1d10', m: 4.5, arm: 2 }, 3: { marco: 8, mut: 2, dano: '2d6', m: 6, arm: 2 } };
  function hpDe(f) { const h = (f.sfl || {}).hp; return h && typeof h == 'object' ? h : null }
  /* versão aprovada pelo mestre: sfl.hpOk guarda o texto da habilidade aprovada (o banco só deixa o mestre mudar) */
  const hpCanon = h => h ? JSON.stringify({ nome: String(h.nome || '').trim(), molde: h.molde || '', mut: (h.mut || []).slice().sort(), fraq: (h.fraq || []).slice().sort(), grau: n0(h.grau) || 1, reforco: !!h.reforco, desc: String(h.desc || '').trim() }) : '';
  const hpAprovada = f => { const h = hpDe(f); return !!h && !!f.sfl.hpOk && f.sfl.hpOk === hpCanon(h) };
  function hpCusto(h) { return 1 + (Array.isArray(h.mut) ? h.mut.length : 0) }
  /* problemas da montagem (vazio = pode enviar ao mestre) */
  function hpProblemas(h, marco) {
    const L = []; if (!h) return ['Monte a habilidade.'];
    const g = GRAUS[n0(h.grau) || 1] || GRAUS[1], mut = Array.isArray(h.mut) ? h.mut : [], fr = Array.isArray(h.fraq) ? h.fraq : [];
    if (!h.nome || !String(h.nome).trim()) L.push('Dê um nome.');
    if (!MOLDES.some(m => m[0] == h.molde)) L.push('Escolha o molde.');
    if (mut.length != g.mut) L.push('Grau ' + (h.grau || 1) + ' tem ' + g.mut + ' mutação' + (g.mut > 1 ? 'ões' : '') + '.');
    if (new Set(mut).size != mut.length || mut.some(x => !MUTACOES.some(m => m[0] == x))) L.push('Mutações repetidas ou inválidas.');
    if (!fr.length) L.push('Escolha a fraqueza obrigatória.');
    if (fr.length < (n0(h.grau) || 1) && !h.reforco) L.push('Cada grau novo pede uma segunda fraqueza ou reforça a que já tem.');
    if (fr.some(x => !FRAQUEZAS.some(m => m[0] == x))) L.push('Fraqueza inválida.');
    if (marco !== undefined && n0(marco) < g.marco) L.push('O grau ' + h.grau + ' só chega no marco ' + g.marco + '.');
    return L;
  }
  function hpTexto(h) {
    if (!h) return ''; const g = GRAUS[n0(h.grau) || 1] || GRAUS[1], M = MOLDES.find(m => m[0] == h.molde);
    const base = h.molde == 'ataque' ? 'ataque de alcance curto, ' + g.dano + ' de dano' : h.molde == 'movimento' ? '+' + String(g.m).replace('.', ',') + ' m de movimento ou escalar sem teste'
      : h.molde == 'defesa' ? '+' + g.arm + ' de armadura por uma cena' : M ? M[2] : '';
    const mut = (h.mut || []).map(x => (MUTACOES.find(m => m[0] == x) || [, x])[1]).join(', '), fr = (h.fraq || []).map(x => (FRAQUEZAS.find(m => m[0] == x) || [, x])[1]).join(', ');
    return base + (mut ? '; mutação: ' + mut : '') + '; fraqueza: ' + fr + (h.reforco ? ' (reforçada)' : '') + '; custa ' + hpCusto(h) + ' de Infecção por uso';
  }

  /* usa a habilidade própria: custo em Infecção, faixa e a fraqueza (cap. 8) */
  function usarHP(f, T) {
    const trava=impedimento(f,T,'acao'); if(trava)return {ok:false,msg:[trava]};
    const h = hpDe(f); if (!h || !hpAprovada(f)) return { ok: false, msg: ['A habilidade própria precisa da aprovação do mestre.'] };
    const fr = h.fraq || [], msg = [], forte = !!h.reforco || n0(h.grau) > 1;
    if (fr.includes('limite') && usado(f, 'hp', 'cena', T)) return { ok: false, msg: ['Limite: só 1 vez por cena.'] };
    const inf = st(f, 'inf'), antes = n0(inf.cur), custo = hpCusto(h); inf.cur = Math.min(10, antes + custo); marca(f, 'hp', T); marcaTurno(f,T,'acao');
    const out = { ok: true, antes, depois: inf.cur, custo, msg, alerta: 0, comida: 0 };
    if (fr.includes('dor')) { const d = rolar(forte ? '1d6' : '1d4').soma; st(f, 'pv').cur = Math.max(0, cur(f, 'pv') - d); msg.push('Dor: −' + d + ' PV') }
    if (fr.includes('medo')) { const m = forte ? 2 : 1; st(f, 'medo').cur = Math.min(5, cur(f, 'medo') + m); msg.push('Medo +' + m) }
    if (fr.includes('barulho')) { out.alerta = 1; msg.push('Alerta +1') }
    if (fr.includes('fome')) { out.comida = 1; msg.push('gasta 1 Suprimento de comida') }
    if (fr.includes('uv')) msg.push('sob UV: desvantagem e ' + (forte ? '1d6' : '1d4') + ' por rodada');
    const v = ADJ.faixaDepoisDePagar ? inf.cur : antes; out.bonus = v >= 3 && v <= 5 ? 2 : 0; out.faces = faces(v);
    if (out.faces) { out.descontrole = dado(out.faces); out.perdeRodada = out.descontrole == out.faces; msg.push('descontrole d' + out.faces + ' = ' + out.descontrole + (out.perdeRodada ? ': PERDE A RODADA' : ': mantém o controle')) }
    if(out.perdeRodada) perdeRodada(f,T);
    out.transformacao = inf.cur >= 10; if (out.transformacao) msg.push('Infecção 10: a transformação começa agora');
    /* o molde vira um "poder" para o ataque e o controle */
    const g = GRAUS[n0(h.grau) || 1] || GRAUS[1], mut = h.mut || [];
    out.poder = h.molde == 'ataque' ? { n: h.nome, teste: 'ataque', melee: !mut.includes('alcance'), dano: g.dano, alcance: mut.includes('alcance') ? 10 : 0, area: mut.includes('area') ? 3 : 0,
      ign: mut.includes('perfurante') ? 'leve' : '', cond: mut.includes('estado') ? 'sangramento' : '', ataques: mut.includes('dupla') ? 2 : 1 }
      : h.molde == 'controle' ? { n: h.nome, teste: 'mente', dt: 15 } : { n: h.nome, teste: 'livre' };
    return out;
  }

  /* ---------- criação da ficha (cap. 11): o que falta para ir à mesa ---------- */
  function criacao(f, priv) {
    const s = f.sfl, Dv = R.derivar(f), L = [];
    const extras = (s.esc || []).filter(e => e.k == 'atr').length, soma = Dv.pontos;
    if (soma != 10 + extras) L.push('Atributos somam ' + soma + '; na criação são 10' + (extras ? ' (+' + extras + ' dos marcos)' : '') + '.');
    if (!s.marco && f.attrs.some(a => n0(a.v) > 4)) L.push('Na criação, nenhum atributo passa de 4.');
    if (f.attrs.some(a => n0(a.v) > 5)) L.push('Atributo máximo é 5.');
    const O = Dv.O, C = Dv.C, pc = (s.perClasse || []).filter(Boolean);
    if (O && C) { const livres = (s.livres || []).map(x => x.n), todas = [...O.pericias, ...pc, ...livres];
      if (pc.length < 2) L.push('Escolha 2 perícias da classe.');
      else if (new Set(todas).size < todas.length) L.push('As perícias treinadas não podem repetir: troque a da classe ou a livre que repete outra.');
      if (Dv.livrePend) L.push('Escolha ' + Dv.livrePend + (Dv.livrePend > 1 ? ' perícias livres.' : ' perícia livre.'));
      if (pc.some(p => !C.pericias.includes(p))) L.push('Perícia de classe fora da lista da classe.') }
    if ((s.armas || []).length < Dv.armasMax) L.push('Treine ' + Dv.armasMax + ' arma' + (Dv.armasMax > 1 ? 's especiais' : ' especial') + ' (' + (s.armas || []).length + '/' + Dv.armasMax + ').');
    if (!s.linha) L.push('Escolha a classe de infectado.');
    else if (!((s.opcoes || {})[s.linha] || {})[1]) L.push('Escolha 1 das 3 opções do Nível 1 da classe de infectado.');
    const h = hpDe(f);
    if (!h || !h.enviada) L.push('Monte a habilidade própria e envie ao mestre.');
    else if (!hpAprovada(f)) L.push('Habilidade própria esperando o mestre aprovar.');
    if (priv && !String(priv.segredo || '').trim()) L.push('Anote um segredo da vida normal (só você e o mestre veem).');
    if (priv && !String(priv.lembranca || '').trim()) L.push('Anote a última lembrança antes da captura (só você e o mestre veem).');
    return L;
  }

  /* escolhas de marco: graus da habilidade própria ocupam a escolha dos marcos 6 e 8 */
  function marcoInfo(f) {
    const s = f.sfl, Dv = R.derivar(f), h = hpDe(f), g = h ? n0(h.grau) || 1 : 1;
    return { podeGrau: !!h && hpAprovada(f) && ((g == 1 && s.marco >= 6) || (g == 2 && s.marco >= 8)), proxGrau: g + 1, escPend: Dv.escPend };
  }

  /* ---------- combate (cap. 5 e 6) ---------- */
  const MUNI = [[/pistola|revolver|smg/, 'Balas de pistola ou revólver'], [/rifle|precisao|fuzil/, 'Balas de rifle ou fuzil'], [/escopeta/, 'Cartuchos de escopeta'], [/arco/, 'Flechas ou virotes'], [/chamas/, 'Combustível']];
  function municaoDe(it) {
    const a = it.arma || {}, tags = (a.tags || []).join(' '), tr = String(a.traco || '');
    if (a.cat == 'arremesso') return { tipo: 'proprio', recupera: /recuperad/i.test(tr) };
    const m = MUNI.find(([re]) => re.test(tags)); if (!m) return null;
    const cap = /[Pp]ente de (\d+)/.exec(tr) || /(\d+) tiros?\b(?! por)/.exec(tr), arco = /arco/.test(tags);
    const besta = /^Besta/.test(it.n || '');
    return { nome: m[1], cap: arco ? 1 : cap ? +cap[1] : 0, lenta: /recarga lenta/.test(tr), besta, arco: arco && !besta, combustivel: m[1] == 'Combustível', rajada: /Rajada/.test(tr) };
  }
  const reserva = (f, nome) => (f.inv.items || []).filter(it => it && it.tipo == 'municao' && R.norm(it.n).startsWith(R.norm(nome).split(' (')[0].slice(0, 12))).reduce((t, it) => t + R.qtdDe(it), 0);
  const ehInfectado = f => !!(f && f.sfl && f.sfl.infectado);
  const TIPOS = [['comum', 'Comum', 'lento, em grupo; só ataca, não rola reação', { pv: 8, cor: 2, ref: 1, treino: 3, dano: '1d6', arm: 0 }],
    ['viral', 'Viral', 'recém-infectado, rápido; ataca duas vezes com golpes fracos', { pv: 6, cor: 2, ref: 3, treino: 3, dano: '1d4', arm: 0, ataques: 2, reage: 1 }],
    ['volatil', 'Volátil', 'ativo à noite e no escuro; a luz UV o machuca e o afasta', { pv: 14, cor: 3, ref: 3, treino: 6, dano: '1d8', arm: 1, reage: 1, uv: 1 }],
    ['brutamonte', 'Brutamonte', 'grande, lento e muito resistente; ignora armadura leve e derruba', { pv: 30, cor: 4, ref: 1, treino: 3, dano: '2d6', arm: 2, reage: 1, ignLeve: 1, derruba: 1 }],
    ['unico', 'Único', 'com nome e história; pode reagir e resiste a poderes de controle', { pv: 20, cor: 3, ref: 3, treino: 6, dano: '1d10', arm: 1, reage: 1 }]];

  /* o golpe: tudo que entra num ataque antes de rolar. o = {mira, furtivo, correu, poder, pancada, flecha} */
  function golpe(f, it, o, T) {
    o = o || {}; T = T || relogio(null);
    const s = f.sfl, a = it.arma || {}, inf = s.infectado ? (TIPOS.find(t => t[0] == s.infectado) || [])[3] || {} : null;
    const at = R.ataque(f, it, !!o.mira), nota = [], P = o.poder || null;
    let dados = at.dados, bonus = at.bonus, dadosDano = [], fixo = 0, ign = '', critM = at.crit ? at.crit.m : 21, critX = at.crit ? at.crit.x : 2, vd = 0;
    let melee = at.melee, danoBase = a.dano || '1d4', rot = it.n || 'Ataque';
    const tags = a.tags || [], arcoArr = /arco/.test(tags.join(' ')) || a.cat == 'arremesso';
    if (P) {   /* poder que ataca: atributo da arma (Corpo perto, Reflexo longe) + treino de Vontade */
      melee = P.melee !== undefined ? !!P.melee : at.melee;
      dados = R.atr(f, melee ? 'cor' : 'ref'); bonus = R.treinoDe(f, 'Vontade') + n0(o.bonusPoder);
      if (!P.arma) { danoBase = P.dano || '1d6'; critM = 20; critX = 2 } else rot = it.n + ' + ' + P.n;
      if (P.extra) dadosDano.push(P.extra);
      if (P.ign) ign = P.ign; rot = P.arma ? rot : P.n; nota.push('poder: ' + P.n + (o.bonusPoder ? ' (Inquieto +2)' : ''));
    }
    if (it.virtual && temPoder(f, 'Garras') && !P) { danoBase = '1d8'; ign = ign || 'leve'; nota.push('Garras') }
    if (it.virtual && !P && temInf(f, 'Garras afiadas')) fixo += 1;
    if (melee && !it.virtual && tags.includes('duas') && R.tem(f, 'Corte limpo')) { fixo += 1; nota.push('Corte limpo +1') }
    if (arcoArr && R.tem(f, 'Rastreador')) { fixo += 1; nota.push('Rastreador +1') }
    if (arcoArr && R.tem(f, 'Ponta certa')) { critM -= 1; nota.push('Ponta certa') }
    if (/Besta pesada/.test(it.n || '')) ign = ign || 'leve';
    if (inf && inf.ignLeve) ign = ign || 'leve';
    if (o.furtivo) {
      let furt = 0;
      if (/Faca de combate/.test(it.n || '')) { furt = Math.max(furt, 1); critM = Math.min(critM, 18) }
      if (temPoder(f, 'Vulto')) furt = Math.max(furt, 1);
      if (R.tem(f, 'Faca nas costas') && !usado(f, 'faca-costas', 'cena', T)) { furt = Math.max(furt, 2); o._facaCostas = 1 }
      if (furt) { dadosDano.push(furt + 'd6'); nota.push('furtivo +' + furt + 'd6') }
      if (temInf(f, 'Lâmina silenciosa')) dados += 1;
    }
    if (o.pancada && melee && R.tem(f, 'Pancada pesada')) { dadosDano.push('1d6'); nota.push('Pancada pesada (−1 Fôlego)') }
    if (!melee && (a.cat == 'tiro' || (a.cat == 'especial' && /fogo/.test(tags.join(' '))))) {
      if (R.tem(f, 'Mão firme') && !usado(f, 'mao-firme', 'cena', T)) { dadosDano.push('1d6'); nota.push('Mão firme +1d6, sem Alerta'); o._maoFirme = 1 } }
    if (temInf(f, 'Golpe rápido') && !usado(f, 'golpe-rapido', 'cena', T)) { dados += 1; fixo += 1; nota.push('Golpe rápido'); o._golpeRapido = 1 }
    if (o.mira && R.tem(f, 'Tiro certeiro') && !at.mira && !/precis/.test(tags.join(' '))) { dados += 1; nota.push('Tiro certeiro +1 dado') }
    if (o.mira && temInf(f, 'Olho firme') && P) { dados += 1; fixo += 1 }
    /* desvantagens */
    const medo = cur(f, 'medo'), limMedo = R.tem(f, 'Cara de pôquer') ? 4 : 3;
    if (!melee && medo >= limMedo && !(R.tem(f, 'Inabalável') && usado(f, 'inabalavel', 'cena', T))) { vd -= 1; nota.push('Medo ' + medo + ': desvantagem') }
    if (!melee && o.correu && !R.tem(f, 'Tiro em movimento') && s.origem != 'biatleta') { vd -= 1; nota.push('atirou depois de correr: desvantagem') }
    if (melee && cur(f, 'pe') <= 0) { vd -= 1; nota.push('sem Fôlego: desvantagem') }
    if ((s.cond || []).some(c => c.k == 'preso')) { vd -= 1; nota.push('preso: desvantagem') }
    if(T.uv && fracoUV(f)){vd-=1;nota.push('luz UV: desvantagem')}
    const falta=(s.usos||{})['sobrevivencia-dia']; if(falta && (falta.comida||falta.agua)){vd-=1;nota.push('fome ou sede: desvantagem')}
    const alerta = /Alerta \+(\d)/.exec(a.traco || ''), mun = P && !P.arma ? null : municaoDe(it);
    return { nome: rot, arma: it.virtual ? null : it.id || null, melee, dados, vd, bonus, crit: { m: Math.min(20, critM), x: critX }, dano: danoBase, dadosDano, fixo,
      corpo: melee ? R.atr(f, 'cor') : 0, ign, mods: P && !P.arma ? [] : at.mods, fx: P && !P.arma ? (P.cond ? [P.cond] : []) : at.fx.concat(P && P.cond ? [P.cond] : []), treinada: at.treinada,
      quebra: !P && at.quebra && !(R.tem(f, 'Escudo vivo') && it.sub == 'escudo'), explode: /explode na mão/i.test(a.traco || ''),
      ataques: P && P.ataques ? P.ataques : (o.rajada && mun && mun.rajada) ? 2 : (inf && inf.ataques && !P) ? inf.ataques : 1,
      alerta: o._maoFirme ? 0 : alerta ? +alerta[1] : 0, mun, nota, area: P && P.area || 0, alcance: P && P.alcance || 0, tiro: a.cat == 'tiro' || /fogo/.test(tags.join(' ')),
      infectado: s.infectado || '', usos: ['_facaCostas', '_maoFirme', '_golpeRapido'].filter(k => o[k]) };
  }
  /* rola o ataque (vd soma vantagem/desvantagem de fora) */
  function rolaGolpe(g, vd) {
    const sinal = Math.sign(n0(g.vd))+Math.sign(n0(vd)); const r = R.teste(Math.max(0, g.dados), Math.sign(sinal), g.bonus);
    return { r: r.r, d: r.d, total: r.total, critico: r.d >= g.crit.m, nat1: r.r.includes(1), baixo: r.baixo };
  }
  function rolaDano(g, critico) {
    const mult = critico ? Math.max(1, g.crit.x) : 1, m = /(\d*)d(\d+)\s*([+-]\s*\d+)?/.exec(String(g.dano || '')), partes = [];
    let soma = 0;
    if (m) { const q = (+m[1] || 1) * mult, r = Array.from({ length: Math.min(60, q) }, () => dado(+m[2])); soma += r.reduce((t, x) => t + x, 0) + (m[3] ? +m[3].replace(/\s+/g, '') : 0); partes.push(q + 'd' + m[2] + ' [' + r.join(', ') + ']' + (m[3] ? ' ' + m[3].replace(/\s+/g, '') : '')) }
    (g.dadosDano || []).forEach(e => { const k = /(\d*)d(\d+)/.exec(e); if (!k) return; const q = (+k[1] || 1) * mult, r = Array.from({ length: q }, () => dado(+k[2])); soma += r.reduce((t, x) => t + x, 0); partes.push('+' + q + 'd' + k[2] + ' [' + r.join(', ') + ']') });
    if (g.fixo) { soma += g.fixo; partes.push((g.fixo > 0 ? '+' : '') + g.fixo) }
    if (g.corpo) { soma += g.corpo; partes.push('+' + g.corpo + ' Corpo') }
    return { soma: Math.max(0, soma), txt: partes.join(' '), mult };
  }

  /* armadura do alvo contra este golpe */
  function armaduraContra(fa, g, T) {
    const Dv = R.derivar(fa), s = fa.sfl || {}, inf = s.infectado ? (TIPOS.find(t => t[0] == s.infectado) || [])[3] || {} : null;
    let arm = inf ? n0(s.arm !== undefined ? s.arm : inf.arm) : Dv.armadura, leve = false;
    const vest = (fa.inv.items || []).find(it => it.tipo == 'armadura' && it.sub != 'escudo' && it.eq);
    if (vest && vest.sub == 'leve') leve = true;
    if (g.tiro && Dv.armaduraTiro) arm = Math.max(arm, Dv.armaduraTiro);
    (s.cond || []).filter(c=>c.cena===undefined||c.cena===T.cena).forEach(c => { if (c.k == 'armadura') arm = Math.max(arm, Dv.armadura + n0(c.v)); if (c.k == 'acido') arm = Math.max(0, arm - n0(c.v || 1)) });
    if (R.tem(fa, 'Couro grosso') || temInf(fa, 'Couro grosso')) arm += 1;
    if (g.ign == 'toda') return 0;
    if (g.ign == 'leve' && (leve || (inf && arm <= 1))) return 0;
    return arm;
  }

  /* reações possíveis do alvo contra este golpe (cap. 5, tabela 5.1) */
  function reacoes(fa, g, T) {
    const s = fa.sfl || {}, inf = s.infectado ? (TIPOS.find(t => t[0] == s.infectado) || [])[3] || {} : null, L = [];
    if (inf && !inf.reage) return [{ k: 'nenhuma', n: 'Infectado comum não reage', fixo: ADJ.comumAcerta, comum: true }];
    const trava=impedimento(fa,T,'reacao'); if(trava) return [{k:'nenhuma',n:trava,fixo:ADJ.reacaoFixa}];
    const fol = cur(fa, 'pe'), ref = R.atr(fa, 'ref'), cor = R.atr(fa, 'cor');
    const esqB = Math.max(R.treinoDe(fa, 'Parkour'), R.treinoDe(fa, 'Atletismo'));
    let esqCusto = 1;
    if (R.tem(fa, 'Pé leve') && n0((s.usos || {})['pe-leve'] && s.usos['pe-leve'].c === T.cena ? s.usos['pe-leve'].n : 0) < 3) esqCusto = 0;
    if (temInf(fa, 'Evasão')) esqCusto = Math.max(0, esqCusto - 1);
    if (g.melee && temPoder(fa, 'Reflexo felino')) esqCusto = 0;
    let esqDados = ref + (g.melee && temPoder(fa, 'Reflexo felino') ? 1 : 0) + (temPoder(fa, 'Antecipar') ? 1 : 0);
    L.push({ k: 'esquiva', n: 'Esquiva', dados: esqDados, bonus: esqB, custo: esqCusto, ok: fol >= esqCusto, motivo: fol >= esqCusto ? '' : 'sem Fôlego' });
    if (g.melee) {
      const B = bloqueio(fa), bb = B.it && (B.it.arma || {}).cat == 'cortante' ? R.treinoDe(fa, 'Cortante') : R.treinoDe(fa, 'Contundente');
      L.push({ k: 'bloqueio', n: 'Bloqueio ' + B.rot, dados: cor + B.dado, bonus: bb, div: B.div, item: B.it ? B.it.id || null : null, ok: true });
      const armas = (fa.inv.items || []).filter(it => it.tipo == 'arma' && it.pronto && !it.quebrada && ['contundente', 'cortante'].includes((it.arma || {}).cat));
      armas.forEach(it => { const at = R.ataque(fa, it); L.push({ k: 'contra', n: 'Contra-ataque com ' + it.n, dados: cor + (temPoder(fa, 'Antecipar') ? 1 : 0), bonus: at.bonus, item: it.id || null, ok: true }) });
    }
    if (R.tem(fa, 'Escapa por pouco') && !usado(fa, 'escapa', 'cena', T)) L.push({ k: 'escapa', n: 'Escapa por pouco (2 Fôlego, dano pela metade)', ok: fol >= 2, motivo: fol >= 2 ? '' : 'sem Fôlego' });
    L.push({ k: 'nenhuma', n: 'Não reagir (reação já usada)', fixo: ADJ.reacaoFixa });
    return L;
  }
  function bloqueio(fa) {
    const its = fa.inv.items || [], esc_ = its.find(it => it.tipo == 'armadura' && it.sub == 'escudo' && (it.eq || it.pronto) && !it.quebrada && R.qtdDe(it) > 0);
    const arma = its.filter(it => it.tipo == 'arma' && it.pronto && !it.quebrada && ['contundente', 'cortante'].includes((it.arma || {}).cat)).sort((a, b) => (R.modsDe(b).some(m => m.auto.blq) ? 1 : 0) - (R.modsDe(a).some(m => m.auto.blq) ? 1 : 0))[0];
    const it = esc_ || arma || null, mao = R.tem(fa, 'Mãos de ferro') || temInf(fa, 'Pele de fera') || temInf(fa, 'Bloqueio vivo');
    const div = esc_ ? (R.tem(fa, 'Escudo vivo') ? 2 : 3) : arma ? 3 : (mao ? 3 : 5);
    return { it, div, dado: it && R.modsDe(it).some(m => m.auto.blq) ? 1 : 0, rot: it ? 'com ' + it.n + ' (÷' + div + ')' : 'com a mão (÷' + div + ')' };
  }
  /* rola a reação escolhida; fa = ficha do alvo; muta o Fôlego gasto */
  function rolaReacao(fa, reac, T) {
    if (reac.k == 'nenhuma') return { k: 'nenhuma', total: reac.fixo, fixo: true, comum: !!reac.comum, r: [] };
    marcaTurno(fa,T,'reacao');
    if (reac.k == 'escapa') { st(fa, 'pe').cur = Math.max(0, cur(fa, 'pe') - 2); marca(fa, 'escapa', T); return { k: 'escapa', total: -1, r: [] } }
    const Dv = R.derivar(fa), vd = (reac.k != 'esquiva' && cur(fa, 'pe') <= 0) ? -1 : 0;
    const desvEsq = reac.k == 'esquiva' && (fa.sfl.cond || []).some(c => c.k == 'lento' || c.k == 'preso') ? -1 : 0;
    const r = R.teste(reac.dados, Math.sign(vd + desvEsq - (T.uv && fracoUV(fa) ? 1 : 0) - (((fa.sfl.usos||{})['sobrevivencia-dia']||{}).comida || ((fa.sfl.usos||{})['sobrevivencia-dia']||{}).agua ? 1 : 0) + (reac.k == 'esquiva' && Dv.desvArm.includes('Parkour') ? -1 : 0)), reac.bonus);
    if (reac.k == 'esquiva') { st(fa, 'pe').cur = Math.max(0, cur(fa, 'pe') - n0(reac.custo));
      if (R.tem(fa, 'Pé leve')) { const u = (fa.sfl.usos = fa.sfl.usos || {}); const p = u['pe-leve'] && u['pe-leve'].c === T.cena ? u['pe-leve'] : { c: T.cena, n: 0 }; p.n++; u['pe-leve'] = p } }
    return { k: reac.k, r: r.r, d: r.d, total: r.total, nat1: r.r.includes(1), div: reac.div, item: reac.item };
  }

  /* resolve um ataque contra a reação (ou o número fixo) e calcula o dano líquido */
  function resolve(g, atk, rea, fa, T) {
    const out = { acertou: false, critico: false, dano: 0, bruto: 0, bloqueado: 0, armadura: 0, txt: [], quebraArma: false, quebraBloqueio: false, contra: null, cond: [] };
    if (rea.k == 'escapa') out.acertou = true;
    else if (rea.comum) out.acertou = atk.total >= rea.total;
    else if (rea.k == 'bloqueio') out.acertou = true;        /* bloqueio não evita: reduz o dano */
    else out.acertou = atk.total > rea.total;                 /* empate favorece quem se defende */
    if (rea.k == 'bloqueio') out.bloqueioVenceu = rea.total >= atk.total;
    out.critico = out.acertou && atk.critico;
    if (!out.acertou) {
      if (atk.nat1 && g.quebra) { out.quebraArma = true; out.txt.push('1 natural num ataque que falhou: a arma quebra') }
      if (atk.nat1 && g.explode) out.txt.push('1 natural: a bomba explode na mão');
      if (rea.k == 'contra') { out.contra = true; out.txt.push('contra-ataque venceu: evita o golpe e causa dano') }
      out.txt.unshift(rea.k == 'nenhuma' && !rea.comum ? 'errou (precisava passar de ' + rea.total + ')' : rea.comum ? 'errou (precisava de ' + rea.total + ')' : 'errou: ' + ({ esquiva: 'esquivou', contra: 'contra-ataque' }[rea.k] || 'defendeu'));
      return out;
    }
    /* o dano vem rolado por quem atacou (atk.danoN / atk.danoC); sem isso, rola aqui */
    const D_ = out.critico ? (atk.danoC || rolaDano(g, true)) : (atk.danoN || rolaDano(g, false)); out.bruto = D_.soma; out.danoTxt = D_.txt;
    let d = out.bruto;
    if (rea.k == 'bloqueio') { out.bloqueado = Math.floor(n0(rea.total) / n0(rea.div || 5)); d = Math.max(0, d - out.bloqueado);
      if (rea.nat1 && !out.bloqueioVenceu && rea.item) out.quebraBloqueio = true }
    out.armadura = armaduraContra(fa, g, T); d = Math.max(0, d - out.armadura);
    /* reduções do alvo */
    const s = fa.sfl || {};
    if (g.melee && g.infectado && (R.tem(fa, 'Resistir') || temInf(fa, 'Resistir')) && d > 0) d = Math.max(1, d - 1);
    if ((s.cond || []).some(c => c.k == 'semdor')) d = Math.max(0, d - 1);
    if (out.critico && temPoder(fa, 'Carne remendada') && !usado(fa, 'poder:Carne remendada', 'cena', T)) { d = Math.floor(d / 2); out.txt.push('Carne remendada: dano pela metade') }
    if (rea.k == 'escapa') { d = Math.ceil(d / 2); out.txt.push('Escapa por pouco: metade (arredonda para cima)') }
    out.dano = d;
    out.txt.unshift((out.critico ? 'CRÍTICO ×' + g.crit.x + ' e acertou' : 'acertou') + ': ' + D_.txt + ' = ' + out.bruto + (out.bloqueado ? ', bloqueia ' + out.bloqueado : '') + (out.armadura ? ', armadura −' + out.armadura : '') + ' → ' + d + ' de dano');
    if (out.critico) g.fx.forEach(x => { const c = condDoEfeito(x); if (c) out.cond.push(c) });
    return out;
  }
  /* efeito de arma (texto do livro) -> condição */
  function condDoEfeito(t) {
    t = String(t || '').toLowerCase();
    if (/sangramento de 2|sangramento 2/.test(t)) return { k: 'sangra', v: 2 };
    if (/sangra/.test(t)) return { k: 'sangra', v: 1 };
    if (/atordoa/.test(t)) return { k: 'atordoado', r: 1 };
    if (/derruba|alvo cai/.test(t)) return { k: 'derrubado' };
    if (/prende|lento/.test(t)) return { k: 'lento', r: 1 };
    if (/queima/.test(t)) return { k: 'queimando', r: 3 };
    if (/agarra/.test(t)) return { k: 'agarrado' };
    if (/armadura/.test(t)) return { k: 'acido', v: 1 };
    if (/1d4 por rodada/.test(t)) return { k: 'veneno', r: 3, dano: '1d4' };
    return null;
  }
  const CONDS = { sangra: 'Sangramento', queimando: 'Queimando', atordoado: 'Atordoado', derrubado: 'Derrubado', lento: 'Lento', preso: 'Preso', agarrado: 'Agarrado',
    caido: 'Caído (0 PV)', estavel: 'Estabilizado', acido: 'Armadura corroída', veneno: 'Veneno', armadura: 'Armadura extra', semdor: 'Corpo sem dor' };
  /* junta uma condição na lista (sangramento: vale o maior) */
  function condJunta(lista, c) {
    lista = Array.isArray(lista) ? lista.slice() : [];
    const i = lista.findIndex(x => x.k == c.k);
    if (i < 0) lista.push(c); else if (c.k == 'sangra') lista[i] = { k: 'sangra', v: Math.max(n0(lista[i].v), n0(c.v)) }; else lista[i] = Object.assign({}, lista[i], c);
    return lista.slice(0, 20);
  }
  const condTxt = c => (CONDS[c.k] || c.k) + (c.k == 'sangra' && n0(c.v) > 1 ? ' ' + c.v : '') + (c.r ? ' (' + c.r + ' rod.)' : '');
  /* início da rodada de uma ficha: dano de sangramento/queimando/veneno e durações. Devolve {dano, txt, morreu} */
  function tickRodada(f) {
    const s = f.sfl, L = Array.isArray(s.cond) ? s.cond : [], txt = []; let dano = 0, morreu = false;
    const nova = [];
    L.forEach(c => {
      if (c.k == 'sangra' && cur(f, 'pv') > 0) { let v = n0(c.v) || 1; if (R.tem(f, 'Pele grossa')) v = Math.max(0, v - 1); dano += v; txt.push('sangra ' + v) ; nova.push(c); return }
      if (c.k == 'queimando' || c.k == 'veneno') { const v = rolar(c.dano || '1d4').soma; dano += v; txt.push((c.k == 'queimando' ? 'queima ' : 'veneno ') + v); if (n0(c.r) > 1) nova.push(Object.assign({}, c, { r: n0(c.r) - 1 })); return }
      if (c.k == 'caido') { const r = n0(c.r) - 1; if (r <= 0) { morreu = true; txt.push('passou 3 rodadas caído sem socorro') } else { nova.push({ k: 'caido', r }); txt.push('caído: ' + r + ' rodada' + (r > 1 ? 's' : '') + ' para morrer') } return }
      if (c.r !== undefined) { if (n0(c.r) > 1) nova.push(Object.assign({}, c, { r: n0(c.r) - 1 })); return }
      nova.push(c);
    });
    s.cond = nova;
    return { dano, txt, morreu };
  }
  /* aplica dano numa ficha (muta): PV, 0 PV, ferimento novo (libera bandagem), Vínculo */
  function aplicaDano(f, d, T) {
    const pv = st(f, 'pv'), antes = n0(pv.cur); pv.cur = Math.max(0, antes - n0(d));
    const s = f.sfl; if (d > 0) s.tratado = false;
    if (antes > 0 && pv.cur == 0) { s.cond = condJunta(s.cond, { k: 'caido', r: 3 }); return { caiu: true } }
    return { caiu: false };
  }
  /* voltar de 0 PV: só uma vez por cena por personagem (glossário) */
  const podeVoltar = (f, T) => !usado(f, 'voltou-0', 'cena', T);

  /* ---------- iniciativa ---------- */
  function iniciativa(f, extra) {
    const s = f.sfl || {}; let n = R.atr(f, 'ref'), b = 0;
    if (s.classe == 'batedor') n += 1;
    if (temPoder(f, 'Ouvido fino')) n += 1;
    if (temPoder(f, 'Antecipar o plano')) n += 1;
    if (temInf(f, 'Olhos abertos')) b += 2;
    const r = R.teste(n, extra || 0, b); return Object.assign(r, { dados: n, bonus: b });
  }

  /* ---------- teste com DT: sucesso excepcional e complicação fora de combate (cap. 1) ---------- */
  function comDT(r, dt, poder) {
    const ok = r.total >= dt;
    return { ok, excepcional: ok && r.d == 20, complicacao: !ok && r.r.includes(1), txt: (ok ? 'passou' : 'falhou') + (ok && r.d == 20 ? ' (sucesso excepcional)' : '') + (!ok && r.r.includes(1) ? ' (complicação' + (poder ? ': +1 Infecção' : '') + ')' : '') };
  }
  /* teste em grupo: passa se metade ou mais passar */
  const grupo = oks => oks.filter(Boolean).length * 2 >= oks.length && oks.length > 0;

  S.sflm = { ADJ, relogio, noite, usado, marca, impedimento, marcaTurno, perdeRodada, sobrevivenciaDia, baseAjustada, fracoUV, fatorReputacao, precoReputacao, poderesDe, trilhaInfDe, temInf, temPoder, temTudo, faces, usarPoder, efeitoPoder,
    MOLDES, MUTACOES, FRAQUEZAS, GRAUS, hpDe, hpCanon, hpAprovada, hpCusto, usarHP, hpProblemas, hpTexto, criacao, marcoInfo,
    TIPOS, municaoDe, reserva, golpe, rolaGolpe, rolaDano, armaduraContra, reacoes, bloqueio, rolaReacao, resolve, condDoEfeito, CONDS, condJunta, condTxt,
    tickRodada, aplicaDano, podeVoltar, iniciativa, comDT, grupo, rolar, ehInfectado };
})();
