/* sfl-base.js — base da campanha e veículos do Search For Light (livro V1.3, caps. 14 e 15; 01/01/2027).
   Só regras e o fechamento do dia: as telas ficam em base.html (base), ficha-sfl.js (volante) e mesa-sfl.js (painel).
   Dados em campanhas.config.sfl.base e .veiculos: todos da campanha leem, só o mestre grava (RLS).
   Quem dirige mexe só no veículo, pela função sfl_veiculo do banco (etapa 49). */
(function () {
  'use strict';
  const S = window.SIS, M = S.sflm, R = S.sfl, n0 = S.n0;
  const lim = (v, a, b) => Math.max(a, Math.min(b, n0(v))), int = v => Math.round(n0(v));
  const CUSTO = [3, 5, 8];                                   // Materiais para chegar ao N1, N2 e N3
  const INST = [
    { id: 'horta', n: 'Horta e abastecimento', ef: ['+1 Comida a cada 3 dias', '+1 Comida a cada 2 dias', '+1 Comida por dia'] },
    { id: 'gerador', n: 'Gerador', ef: ['Energia 2 (gasta 1 Combustível por dia)', 'Energia 4 (gasta 1 Combustível por dia)'] },
    { id: 'uv', n: 'Rede UV', ef: ['UV 1: uma zona protegida', 'UV 3: entradas protegidas', 'UV 5: perímetro protegido'] },
    { id: 'enfermaria', n: 'Enfermaria', ef: ['+2 PV no descanso longo na base', '+1d4 PV no descanso longo na base'] },
    { id: 'alojamento', n: 'Alojamento', ef: ['Abrigo contra o frio', 'Abrigo e −1 Medo a mais no descanso longo'] },
    { id: 'oficina', n: 'Oficina', ef: ['Instala modificações sem teste', 'Vantagem em fabricação e manutenção (com Energia)'] },
    { id: 'garagem', n: 'Garagem', ef: ['Estacionamento protegido', '+2 de Integridade nos reparos'] },
    { id: 'radio', n: 'Rádio', ef: ['Recebe transmissões e missões', 'Avisa os riscos da região antes de sair (com Energia)'] },
    { id: 'fort', n: 'Fortificações', ef: ['Entradas protegidas contra comuns', 'Vantagem em Percepção na vigilância'] }];
  const inst = id => INST.find(x => x.id == id);
  const MORAL = ['Colapso', 'Desesperança', 'Insatisfação', 'Estabilidade', 'Confiança', 'Esperança'];
  const ESTOQUE = [['comida', 'Comida', 5], ['mat', 'Materiais', 9999], ['comb', 'Combustível', 9999], ['tes', 'Tesouro (€)', 9999999]];

  /* completa a base sem perder nada do que já existe (bases antigas só tinham os 4 indicadores) */
  function normaliza(b) {
    b = b && typeof b == 'object' && !Array.isArray(b) ? JSON.parse(JSON.stringify(b)) : {};
    ['energia', 'comida', 'uv', 'moral'].forEach(k => b[k] = lim(b[k] === undefined ? 3 : int(b[k]), 0, 5));
    ['mat', 'comb'].forEach(k => b[k] = lim(int(b[k]), 0, 9999)); b.tes = Math.round(lim(b.tes, 0, 9999999) * 100) / 100; b.sobra = lim(int(b.sobra), 0, 99);
    const i = b.inst && typeof b.inst == 'object' ? b.inst : {}; b.inst = {}; INST.forEach(x => { const v = lim(int(i[x.id]), 0, x.ef.length); if (v) b.inst[x.id] = v });
    if (!b.obra || !inst(b.obra.id)) b.obra = null;
    if (b.lig === undefined) b.lig = true; if (!Array.isArray(b.log)) b.log = [];
    b.horta = lim(int(b.horta), 0, 9);
    return energiaUv(b);
  }
  const nivel = (b, id) => n0(((b || {}).inst || {})[id]);
  const tetoUv = e => e <= 0 ? 0 : e == 1 ? 1 : e == 2 ? 3 : 5;
  /* sem gerador nem rede UV montados, Energia e UV são os números que o mestre pôs à mão */
  const energiaAuto = b => nivel(b, 'gerador') > 0, uvAuto = b => energiaAuto(b) || nivel(b, 'uv') > 0;
  function energiaUv(b) {
    if (energiaAuto(b)) b.energia = b.rodou && b.lig ? Math.min(5, [0, 2, 4][nivel(b, 'gerador')] + (b.eletri ? 1 : 0)) : 0;
    if (uvAuto(b)) b.uv = Math.min([0, 1, 3, 5][nivel(b, 'uv')], tetoUv(b.energia)); else if (!b.energia) b.uv = 0;
    return b;
  }
  const anota = (b, dia, t) => { b.log = [{ d: dia, t: String(t).slice(0, 300) }, ...b.log].slice(0, 20) };

  /* fechamento do dia, na ordem do livro. dia = o dia que termina */
  function fechaDia(b0, dia) {
    const b = normaliza(b0), t = [];
    let prod = 0; const h = nivel(b, 'horta');
    if (h && !b.hortaParada) { b.horta++; if (b.horta >= [0, 3, 2, 1][h]) { prod = 1; b.horta = 0; t.push('a horta rendeu +1 Comida') } }
    const faltou = b.comida + prod <= 0;
    b.comida = Math.min(5, Math.max(0, b.comida + prod - 1));
    t.push(faltou ? 'faltou comida' : 'todos comeram (Comida ' + b.comida + ')');
    if (energiaAuto(b)) {
      b.rodou = !!b.lig && b.comb > 0; if (b.rodou) b.comb--;
      energiaUv(b); t.push(b.rodou ? 'gerador: −1 Combustível (sobra ' + b.comb + ')' : b.lig ? 'gerador parado: sem Combustível' : 'gerador desligado');
      t.push('Energia ' + b.energia + ', UV ' + b.uv);
    }
    if (faltou) { b.moral = Math.max(0, b.moral - 1); t.push('Moral −1 (' + b.moral + ')') }
    if (b.obra && n0(b.obra.fim) <= dia) { const x = inst(b.obra.id); b.inst[x.id] = Math.min(x.ef.length, n0(b.obra.nv)); t.push('obra pronta: ' + x.n + ' N' + b.inst[x.id]); b.obra = null; energiaUv(b) }
    anota(b, dia, 'Dia ' + dia + ': ' + t.join('; ') + '.');
    return { base: b, faltou, txt: t };
  }
  const podeObra = (b, id) => { const x = inst(id), nv = nivel(b, id) + 1; return !x || nv > x.ef.length ? 'Já está no nível máximo.' : b.obra ? 'Já há uma obra em andamento.' : b.mat < CUSTO[nv - 1] ? 'Faltam Materiais (custa ' + CUSTO[nv - 1] + ').' : '' };
  function constroi(b, id, dia) { const e = podeObra(b, id); if (e) return e; const nv = nivel(b, id) + 1; b.mat -= CUSTO[nv - 1]; b.obra = { id, nv, fim: dia }; anota(b, dia, 'Começou a obra: ' + inst(id).n + ' N' + nv + ' (−' + CUSTO[nv - 1] + ' Materiais).'); return '' }
  function cancelaObra(b, dia) { if (!b.obra) return; b.mat += CUSTO[b.obra.nv - 1]; anota(b, dia, 'Obra cancelada: ' + inst(b.obra.id).n + ' (Materiais devolvidos).'); b.obra = null }
  /* entrega de missão ou gasto: Comida para em 5 e o resto fica guardado para depois */
  function lanca(b, k, q, motivo, dia) {
    const e = ESTOQUE.find(x => x[0] == k); q = k == 'tes' ? Math.round(n0(q) * 100) / 100 : int(q); if (!e || !q) return 'Diga a quantidade.';
    if (b[k] + q < 0) return 'A base só tem ' + b[k] + ' de ' + e[1] + '.';
    let sobra = 0; const novo = Math.round((b[k] + q) * 100) / 100;
    if (k == 'comida' && novo > 5) { sobra = novo - 5; b.sobra = Math.min(99, b.sobra + sobra) } b[k] = Math.min(e[2], novo);
    anota(b, dia, (q > 0 ? 'Entrada: +' : 'Saída: −') + Math.abs(q) + ' ' + e[1] + (motivo ? ' (' + motivo + ')' : '') + (sobra ? '; ' + sobra + (sobra == 1 ? ' carga ficou guardada' : ' cargas ficaram guardadas') : '') + '.'); return '';
  }
  function ligaGerador(b, dia) { if (b.rodou) { b.lig = true; energiaUv(b); return '' } if (b.comb < 1) return 'Sem Combustível na base.'; b.comb--; b.lig = b.rodou = true; energiaUv(b); anota(b, dia, 'Gerador ligado: −1 Combustível, Energia ' + b.energia + '.'); return '' }

  /* ---------- veículos (cap. 14) ---------- */
  const TIPOS_V = [
    { id: 'moto', n: 'Motocicleta', int: 12, vel: 3, oc: 2, carga: 0, tq: 3, d: 'Vantagem em passagens estreitas; ocupantes expostos.' },
    { id: 'carro', n: 'Carro comum', int: 20, vel: 2, oc: 5, carga: 1, tq: 5, d: 'Protege passageiros; espaço para equipamento.' },
    { id: 'caminhonete', n: 'Caminhonete', int: 28, vel: 2, oc: 5, carga: 2, tq: 5, d: 'Vantagem em terreno irregular e mais carga.' },
    { id: 'van', n: 'Van', int: 24, vel: 1, oc: 8, carga: 3, tq: 5, d: 'Transporte maior; desvantagem em manobras apertadas.' }];
  const VEL = ['', 'lento', 'médio', 'rápido'];
  const MANOBRAS = [['Desviar de um obstáculo simples', 10], ['Curva fechada sob pressão', 15], ['Conduzir depressa em terreno irregular', 15, 'irregular'], ['Desviar de vários obstáculos', 18], ['Atravessar rua cheia de infectados', 20], ['Manobra extremamente perigosa', 25]];
  const TERRENOS = [['', 'Normal'], ['estreita', 'Passagem estreita'], ['irregular', 'Terreno irregular'], ['apertada', 'Manobra apertada']];
  const tipoV = id => TIPOS_V.find(x => x.id == id) || TIPOS_V[1];
  function veiculo(v) { const t = tipoV((v || {}).tipo), mx = lim(int(v.intMax || t.int), 1, 200), tq = lim(int(v.tqMax === undefined ? t.tq : v.tqMax), 0, 99);
    return { id: String(v.id), tipo: t.id, n: String(v.n || t.n).slice(0, 60), intMax: mx, int: lim(int(v.int === undefined ? mx : v.int), 0, mx), tqMax: tq, tq: lim(int(v.tq), 0, tq), vel: lim(int(v.vel || t.vel), 1, 3), oc: lim(int(v.oc || t.oc), 1, 60), carga: lim(int(v.carga === undefined ? t.carga : v.carga), 0, 20), cargaAt: lim(int(v.cargaAt), 0, 20), av: String(v.av || '').slice(0, 300), cond: String(v.cond || ''), condN: String(v.condN || '').slice(0, 60), est: lim(int(v.est), 0, 6) } }
  const veiculos = camp => { const L = (((camp || {}).config || {}).sfl || {}).veiculos; return Array.isArray(L) ? L.filter(v => v && v.id).map(veiculo) : [] };
  const parado = v => v.int <= 0 ? 'Integridade 0: não funciona.' : v.tq <= 0 ? 'Tanque vazio.' : '';
  /* dados a mais (+) ou a menos (−) pelo tipo de veículo e pelo terreno */
  const ajusteV = (v, ter) => v.tipo == 'moto' && ter == 'estreita' ? 1 : v.tipo == 'caminhonete' && ter == 'irregular' ? 1 : v.tipo == 'van' && ter == 'apertada' ? -1 : 0;
  function manobra(total, dt) {
    const f = dt - total;
    return f <= 0 ? { k: 0, t: 'Completa a manobra.' } : f <= 4 ? { k: 1, t: 'Completa com dificuldade e perde tempo.' } : f <= 9 ? { k: 2, d: '1d6', t: 'Não completa a manobra.' } : { k: 3, d: '2d6', t: 'Complicação grave.' };
  }
  const danoOcup = (v, dano) => v.tipo == 'moto' ? dano : Math.floor(dano / 2);      // só na colisão grave
  /* trecho livre compara os totais; com obstáculo, a margem de cada um (total − a própria DT) */
  function disputa(est, souFugitivo, eu, rival) { const d = Math.sign(eu - rival) * (souFugitivo ? 1 : -1); return { est: lim(est + d, 1, 6), d } }
  const bonusReparo = camp => nivel(normaliza((((camp || {}).config || {}).sfl || {}).base), 'garagem') >= 2 ? 2 : 0;
  const bonusDescanso = camp => { const b = normaliza((((camp || {}).config || {}).sfl || {}).base); return { enf: nivel(b, 'enfermaria'), medo: nivel(b, 'alojamento') >= 2 ? 1 : 0 } };

  /* ---------- gravação (mestre) ---------- */
  async function muda(db, camp, fn) {
    const r = await db.from('campanhas').select('config').eq('id', camp).maybeSingle(); if (r.error || !r.data) throw new Error('Não consegui ler a campanha.');
    const c = r.data.config && typeof r.data.config == 'object' ? r.data.config : {}; c.sfl = c.sfl && typeof c.sfl == 'object' ? c.sfl : {};
    const e = fn(c.sfl); if (typeof e == 'string' && e) throw new Error(e);
    const u = await db.from('campanhas').update({ config: c }).eq('id', camp).select('id'); if (u.error) throw new Error(u.error.message); if (!u.data || !u.data.length) throw new Error('Só o mestre da campanha muda isso.');
    return c;
  }
  /* comida e água dos personagens: quem come na base (e ela tem comida) não gasta a própria ração */
  async function consumo(db, camp, c, faltou) {
    const T = M.relogio({ config: c }), msg = [], naBase = !!c.sfl.naBase && !faltou;
    const r = await db.from('personagens').select('id,nome,npc,dados').eq('campanha_id', camp); if (r.error) throw new Error('Não consegui consultar as fichas: ' + r.error.message);
    for (const p of r.data || []) {
      if (p.npc || !p.dados || !p.dados.sfl) continue;
      const f = JSON.parse(JSON.stringify(p.dados)); R.aplicar(f); let x = M.sobrevivenciaDia(f, T); if (!x) continue;
      if (naBase) x = { ef: [{ uso: 'sobrevivencia-dia', v: { d: T.dia, comida: 0, agua: 0 } }], txt: ['comeu na base'] };
      const q = await db.rpc('sfl_ajustar', { p_ficha: p.id, p_efeitos: x.ef }); msg.push((p.nome || 'Personagem') + ': ' + (q.error ? q.error.message : x.txt.join(', ')));
    }
    return msg;
  }
  async function avancaDia(db, camp, hora) {
    let fd; const c = await muda(db, camp, s => { const dia = Math.max(1, n0(s.dia) || 1); fd = fechaDia(s.base, dia); s.base = fd.base; s.dia = dia + 1; s.faltouComida = fd.faltou; if (hora !== undefined) s.hora = hora });
    return { config: c, dia: c.sfl.dia, base: fd, fichas: await consumo(db, camp, c, fd.faltou) };
  }
  S.sflb = { INST, CUSTO, MORAL, ESTOQUE, inst, nivel, normaliza, energiaUv, energiaAuto, uvAuto, fechaDia, podeObra, constroi, cancelaObra, lanca, ligaGerador, anota, tetoUv,
    TIPOS_V, VEL, MANOBRAS, TERRENOS, tipoV, veiculo, veiculos, parado, ajusteV, manobra, danoOcup, disputa, bonusReparo, bonusDescanso, muda, consumo, avancaDia };
})();
