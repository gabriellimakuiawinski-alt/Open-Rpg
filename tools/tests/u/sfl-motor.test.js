/* Teste das regras do SFL V1.2 (sfl-motor.js) sem navegador: node tools/tests/u/sfl-motor.test.js
   Roda nas checagens do CI (tools/tests/ci.sh). Os dados são trocados por valores fixos para checar cada regra. */
'use strict';
const path = require('path'), R0 = path.resolve(__dirname, '../../..');
global.window = global; global.localStorage = { getItem() { return null } };
['sistemas.js', 'sfl-dados.js', 'sfl-regras.js', 'sfl-motor.js'].forEach(f => require(path.join(R0, f)));
const S = window.SIS, R = S.sfl, M = S.sflm;
let ok = 0, falhas = 0;
const chk = (nome, cond, extra) => { if (cond) ok++; else { falhas++; console.log('  XX ' + nome + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')) } };
/* dados viciados: a fila decide o próximo d20/dN */
let fila = [];
const rnd = Math.random; Math.random = () => fila.length ? (fila.shift() - 0.5) / fila._f : rnd();
const vicia = (faces, ...v) => { fila = v.slice(); fila._f = faces };
function ficha(o) {
  const f = { attrs: [], skills: [], stats: [], inv: { items: [] }, sfl: Object.assign({ classe: 'combatente', origem: 'militar', marco: 0 }, o || {}) };
  R.preparar(f); f.attrs.forEach(a => a.v = { cor: 3, ref: 3, men: 2, pre: 2 }[a.id]); R.aplicar(f); return f;
}
const T = M.relogio({ config: { sfl: { cena: 5, sessao: 2, dia: 3 } } });
chk('relógio lê a campanha', T.cena == 5 && T.sessao == 2 && T.dia == 3 && T.alerta == 0 && T.base.moral == 3, T);

/* ---- catálogo ---- */
chk('10 classes de infectado', R.dados.poderes.length == 10);
chk('90 opções de nível', R.dados.poderes.reduce((t, c) => t + c.niveis.length, 0) == 90);
chk('Rugido corrigido', R.dados.poderes.find(c => c.id == 'predador').niveis.some(n => n.n == 'Rugido' && n.teste == 'mente'));
const comb = R.classe('combatente');
chk('Mãos de ferro v1.2 (÷3)', comb.habs.find(h => h.n == 'Mãos de ferro').d.includes('÷3'));
chk('Pancada pesada +1d6', comb.habs.find(h => h.n == 'Pancada pesada').d.includes('+1d6'));
chk('trilha Caçador v1.2 tem Ponta certa', R.classe('batedor').trilhas.find(t => t.id == 'cacador').habs.some(h => h.n == 'Ponta certa'));

/* ---- ataque, reação e dano ---- */
const atk = ficha(), alvo = ficha({ classe: 'batedor', origem: 'atleta' });
const taco = R.poeItem(atk, 'Taco de madeira', 1); taco.pronto = true; R.aplicar(atk);
const g = M.golpe(atk, taco, {}, T);
chk('golpe corpo a corpo: Corpo + Contundente', g.melee && g.dados == 3 && g.bonus == 0 && g.corpo == 3, g);
/* empate favorece quem defende */
let res = M.resolve(g, { total: 15, d: 15, r: [15], critico: false, nat1: false }, { k: 'esquiva', total: 15 }, alvo, T);
chk('empate: defensor vence', !res.acertou);
vicia(8, 4);
res = M.resolve(g, { total: 16, d: 16, r: [16], critico: false, nat1: false }, { k: 'esquiva', total: 15 }, alvo, T);
chk('acerto: 1d8 (4) + Corpo 3 = 7', res.acertou && res.dano == 7, res);
/* crítico que erra não faz nada */
res = M.resolve(g, { total: 20, d: 20, r: [20], critico: true, nat1: false }, { k: 'esquiva', total: 22 }, alvo, T);
chk('crítico que erra não faz nada', !res.acertou && !res.critico && res.dano == 0);
/* 1 em dado descartado num ataque que falhou quebra a arma corpo a corpo */
res = M.resolve(g, { total: 15, d: 12, r: [1, 12], critico: false, nat1: true }, { k: 'esquiva', total: 16 }, alvo, T);
chk('1 descartado + falha: quebra', !res.acertou && res.quebraArma);
vicia(8, 4);
res = M.resolve(g, { total: 15, d: 12, r: [1, 12], critico: false, nat1: true }, { k: 'esquiva', total: 14 }, alvo, T);
chk('1 descartado + acerto: não quebra', res.acertou && !res.quebraArma);
/* crítico que acerta: ×2 nos dados e o efeito (Derruba) */
vicia(8, 3, 5);
res = M.resolve(g, { total: 25, d: 20, r: [20], critico: true, nat1: false }, { k: 'esquiva', total: 10 }, alvo, T);
chk('crítico ×2: 3+5+3 = 11 e derruba', res.critico && res.dano == 11 && res.cond.some(c => c.k == 'derrubado'), res);
/* bloqueio com a mão ÷5, depois armadura */
const jaq = R.poeItem(alvo, 'Jaqueta de couro', 1); jaq.eq = true; R.aplicar(alvo);
vicia(8, 8);
res = M.resolve(g, { total: 18, d: 18, r: [18], critico: false, nat1: false }, { k: 'bloqueio', total: 14, div: 5 }, alvo, T);
chk('bloqueio 14÷5 = 2 e armadura leve 1: 11 − 2 − 1 = 8', res.acertou && res.bloqueado == 2 && res.armadura == 1 && res.dano == 8, res);
/* infectado comum não reage: acerta com 10 ou mais; contra reação fixa 10, empate favorece quem defende */
const com = ficha({ infectado: 'comum' });
chk('comum não reage', M.reacoes(com, g, T).length == 1 && M.reacoes(com, g, T)[0].comum);
vicia(8, 1);
res = M.resolve(g, { total: 10, d: 10, r: [10], critico: false, nat1: false }, M.rolaReacao(com, M.reacoes(com, g, T)[0], T), com, T);
chk('contra comum: 10 acerta', res.acertou);
res = M.resolve(g, { total: 10, d: 10, r: [10], critico: false, nat1: false }, { k: 'nenhuma', total: 10, fixo: true }, alvo, T);
chk('reação fixa 10: 10 não acerta', !res.acertou);
/* bloqueio e contra-ataque só contra corpo a corpo */
const pist = R.poeItem(atk, 'Pistola 9 mm', 1); pist.pronto = true;
const gt = M.golpe(atk, pist, {}, T);
chk('tiro: só esquiva (e não reagir)', M.reacoes(alvo, gt, T).every(r => ['esquiva', 'nenhuma'].includes(r.k)));
chk('pistola: pente de 12, balas de pistola', gt.mun && gt.mun.cap == 12 && gt.mun.nome.startsWith('Balas de pistola') && gt.alerta == 1, gt.mun);
const fuz = R.poeItem(atk, 'Fuzil de assalto', 1), cd = R.poeItem(atk, 'Escopeta de cano duplo', 1), rv = R.poeItem(atk, 'Revólver .38', 1);
chk('fuzil: rajada não é capacidade do pente', M.municaoDe(fuz).cap == 0 && M.municaoDe(fuz).rajada && M.municaoDe(fuz).nome.startsWith('Balas de rifle'), M.municaoDe(fuz));
chk('cano duplo: 2 tiros, cartuchos', M.municaoDe(cd).cap == 2 && M.municaoDe(cd).nome.startsWith('Cartuchos'));
chk('revólver .38: 6 tiros, recarga lenta', M.municaoDe(rv).cap == 6 && M.municaoDe(rv).lenta);
chk('rajada do fuzil: 2 ataques', M.golpe(atk, fuz, { rajada: true }, T).ataques == 2 && M.golpe(atk, fuz, {}, T).ataques == 1);
/* Medo 3+: desvantagem em ataque à distância, inclusive arma especial */
atk.stats.find(s => s.id == 'medo').cur = 3; R.poeItem(atk, 'Arco curto', 1); atk.sfl.armas = [{ f: 'Arco', t: 3 }];
const arco = atk.inv.items.find(i => i.n == 'Arco curto'), ga = M.golpe(atk, arco, {}, T);
chk('Medo 3: arco com desvantagem', ga.vd == -1 && ga.bonus == 3, ga);
chk('Medo 3: corpo a corpo sem desvantagem', M.golpe(atk, taco, {}, T).vd == 0);
atk.stats.find(s => s.id == 'medo').cur = 0;
/* esquiva gasta Fôlego; sem Fôlego não esquiva */
alvo.stats.find(s => s.id == 'pe').cur = 0;
chk('sem Fôlego: esquiva indisponível', !M.reacoes(alvo, g, T).find(r => r.k == 'esquiva').ok);

/* ---- Infecção (cap. 4) ---- */
const inf = ficha({ linha: 'espinho', opcoes: { espinho: { 1: 'Espinho de osso' } } });
inf.stats.find(s => s.id == 'inf').cur = 2; const pv0 = inf.stats.find(s => s.id == 'pv').cur;
let u = M.usarPoder(inf, 'Espinho de osso', T);
chk('Espinho: Infecção +1 e o corpo paga 1 PV', u.ok && u.depois == 3 && inf.stats.find(s => s.id == 'pv').cur == pv0 - 1, u);
chk('Inquieto: +2 no teste', u.bonus == 2);
inf.stats.find(s => s.id == 'inf').cur = 5; vicia(12, 12);
u = M.usarPoder(inf, 'Espinho de osso', T);
chk('Infecção 6: d12, no máximo perde a rodada', u.faces == 12 && u.perdeRodada, u);
inf.stats.find(s => s.id == 'inf').cur = 6; vicia(10, 3);
u = M.usarPoder(inf, 'Espinho de osso', T);
chk('Infecção 7: d10', u.faces == 10 && !u.perdeRodada);
inf.stats.find(s => s.id == 'inf').cur = 8;
u = M.usarPoder(inf, 'Espinho de osso', T);
chk('Infecção 9: d6', u.faces == 6);
u = M.usarPoder(inf, 'Espinho de osso', T);
chk('Infecção 10: transformação', u.transformacao && u.depois == 10);
chk('poder não escolhido é recusado', !M.usarPoder(inf, 'Cuspe de ácido', T).ok);
/* Veloz com Fôlego 0 não usa poder */
const vel = ficha({ linha: 'veloz', opcoes: { veloz: { 1: 'Corrida' } } }); vel.stats.find(s => s.id == 'pe').cur = 0;
chk('Veloz sem Fôlego não usa poder', !M.usarPoder(vel, 'Corrida', T).ok);
/* Carne Viva: cura cobra +1, no máximo uma vez por cena */
const cv = ficha({ linha: 'carne-viva', opcoes: { 'carne-viva': { 1: 'Fechar feridas' } } });
u = M.usarPoder(cv, 'Fechar feridas', T); const u2 = M.usarPoder(cv, 'Fechar feridas', T);
chk('Carne Viva +1 só uma vez por cena', u.custo == 2 && u2.custo == 1, [u.custo, u2.custo]);

/* ---- habilidade própria (cap. 8) ---- */
const hp = { nome: 'Olho de breu', molde: 'sentido', mut: ['duradoura'], fraq: ['medo'], grau: 1 };
chk('habilidade própria válida', M.hpProblemas(hp, 0).length == 0, M.hpProblemas(hp, 0));
chk('custo = 1 + mutações', M.hpCusto(hp) == 2);
chk('grau 2 antes do marco 6 é recusado', M.hpProblemas(Object.assign({}, hp, { grau: 2, mut: ['duradoura', 'alcance'], fraq: ['medo', 'dor'] }), 4).length > 0);
chk('grau 2 no marco 6 com 2 mutações e 2 fraquezas', M.hpProblemas(Object.assign({}, hp, { grau: 2, mut: ['duradoura', 'alcance'], fraq: ['medo', 'dor'] }), 6).length == 0);

/* ---- criação (cap. 11) ---- */
const nova = ficha(); nova.attrs.forEach(a => a.v = 3);
chk('criação: 12 pontos é erro', M.criacao(nova).some(x => /somam 12/.test(x)));
nova.attrs.forEach(a => a.v = { cor: 4, ref: 3, men: 2, pre: 1 }[a.id]); nova.sfl.perClasse = ['Tiro', 'Contundente'];
chk('criação: perícia repetida (Tiro da origem e da classe)', M.criacao(nova).some(x => /não podem repetir/.test(x)));
chk('Militar precisa de 2 armas especiais', M.criacao(nova).some(x => /2 armas especiais/.test(x)));

/* ---- perícias: livre, marcos 3 e 7, expert no 7 (livro V1.3) ---- */
const tr = (f, n) => f.skills.find(k => k.n == n).t;
const pl = ficha({ classe: 'combatente', origem: 'militar', perClasse: ['Contundente', 'Cortante'] });
chk('1 perícia livre pendente', R.derivar(pl).livresMax == 1 && R.derivar(pl).livrePend == 1 && M.criacao(pl).some(x => /1 perícia livre/.test(x)));
chk('livre não repete origem nem classe', !R.poeLivre(pl, 'Tiro') && !R.poeLivre(pl, 'Cortante'));
chk('livre treina +3', R.poeLivre(pl, 'Medicina') && tr(pl, 'Medicina') == 3 && R.derivar(pl).livrePend == 0 && !M.criacao(pl).some(x => /livre|repetir/.test(x)));
chk('5 perícias treinadas', pl.skills.filter(k => k.t >= 3).length == 5);
chk('segunda livre só no Técnico', !R.poeLivre(pl, 'Vontade'));
const tc = ficha({ classe: 'tecnico', origem: 'militar', perClasse: ['Técnica', 'Medicina'] });
chk('Técnico: 2 livres e 6 treinadas', R.derivar(tc).livresMax == 2 && R.poeLivre(tc, 'Vontade') && R.poeLivre(tc, 'Parkour') && !R.poeLivre(tc, 'Furtividade') && tc.skills.filter(k => k.t >= 3).length == 6);
tc.sfl.classe = 'voz'; R.aplicar(tc);
chk('trocar de classe tira a livre que sobra', tc.sfl.livres.length == 1 && tr(tc, 'Parkour') == 0 && tr(tc, 'Vontade') == 3);
R.tiraLivre(pl, 0); chk('remover a livre devolve o treino', tr(pl, 'Medicina') == 0 && R.derivar(pl).livrePend == 1);
chk('marco 3 só no marco 3', R.derivar(pl).perPend.length == 0 && !R.poePerMarco(pl, 3, 'Tiro'));
pl.sfl.marco = 3; chk('marco 3: uma perícia pendente', String(R.derivar(pl).perPend) == '3' && R.derivar(pl).escPend == 1);
chk('marco 3 sobe um nível sem gastar a escolha', R.poePerMarco(pl, 3, 'Tiro') && tr(pl, 'Tiro') == 6 && R.derivar(pl).escPend == 1 && !R.derivar(pl).perPend.length);
R.tiraPerMarco(pl, 3); chk('remover devolve', tr(pl, 'Tiro') == 3);
chk('marco 3 treina do zero', R.poePerMarco(pl, 3, 'Parkour') && tr(pl, 'Parkour') == 3);
R.tiraPerMarco(pl, 3); pl.skills.find(k => k.n == 'Tiro').t = 6;
chk('expert antes do marco 7 é recusado', R.tetoPer(pl) == 6 && !R.poePerMarco(pl, 3, 'Tiro'));
pl.sfl.marco = 7; chk('marco 7: expert liberado, duas pendentes', String(R.derivar(pl).perPend) == '3,7' && R.poePerMarco(pl, 7, 'Tiro') && tr(pl, 'Tiro') == 9);
chk('NPC não tem o limite de expert', R.tetoPer({ _npc: true, sfl: { marco: 0 } }) == 9);
const velha = ficha({ perClasse: ['Contundente', 'Cortante'], marco: 4 }); delete velha.sfl.livres; delete velha.sfl.perMarco; velha.skills.find(k => k.n == 'Tiro').t = 9; velha.skills.find(k => k.n == 'Persuasão').t = 3;
const antesV = JSON.stringify(velha.skills); R.aplicar(velha);
chk('ficha antiga: nada muda sozinho', JSON.stringify(velha.skills) == antesV);
chk('ficha antiga: livre já treinada à mão só registra', R.poeLivre(velha, 'Persuasão') && tr(velha, 'Persuasão') == 3); R.tiraLivre(velha, 0);
chk('…e remover não tira o treino que já existia', tr(velha, 'Persuasão') == 3);

/* ---- condições e 0 PV ---- */
const fer = ficha(); fer.sfl.cond = M.condJunta([], { k: 'sangra', v: 1 }); fer.sfl.cond = M.condJunta(fer.sfl.cond, { k: 'sangra', v: 2 });
chk('sangramento: vale o maior', fer.sfl.cond.length == 1 && fer.sfl.cond[0].v == 2);
const t1 = M.tickRodada(fer); chk('sangramento 2 tira 2', t1.dano == 2);
const pvf = fer.stats.find(s => s.id == 'pv'); pvf.cur = 3; const ca = M.aplicaDano(fer, 5, T);
chk('0 PV: caído por 3 rodadas', ca.caiu && pvf.cur == 0 && fer.sfl.cond.some(c => c.k == 'caido' && c.r == 3));
M.tickRodada(fer); M.tickRodada(fer); const t3 = M.tickRodada(fer);
chk('3 rodadas sem socorro: morre', t3.morreu);
/* teste em grupo e excepcional */
chk('grupo: metade passa', M.grupo([true, false]) && !M.grupo([true, false, false]));
chk('20 natural passando: excepcional', M.comDT({ total: 23, d: 20, r: [20] }, 15).excepcional);
chk('1 em qualquer dado numa falha: complicação', M.comDT({ total: 9, d: 9, r: [1, 9] }, 15).complicacao);
/* iniciativa do Batedor: +1 dado */
chk('Batedor: +1 dado na iniciativa', M.iniciativa(alvo).dados == R.atr(alvo, 'ref') + 1);

/* etapa 39: turno, descontrole, sobrevivência, preços e base */
const turno = {...T, rodada: 1}, jog = ficha();
chk('uma ação disponível no início', !M.impedimento(jog, turno, 'acao'));
M.marcaTurno(jog, turno, 'acao');
chk('segunda ação na mesma rodada bloqueada', !!M.impedimento(jog, turno, 'acao'));
chk('ação não consome reação', !M.impedimento(jog, turno, 'reacao'));
M.marcaTurno(jog, turno, 'reacao');
chk('reação repetida bloqueada', !!M.impedimento(jog, turno, 'reacao'));
chk('nova rodada libera ação e reação', !M.impedimento(jog,{...turno,rodada:2},'acao') && !M.impedimento(jog,{...turno,rodada:2},'reacao'));
M.perdeRodada(jog,turno);
chk('descontrole bloqueia outros tipos', !!M.impedimento(jog,turno,'movimento'));
const sem = ficha(); const dia1=M.sobrevivenciaDia(sem,T);
chk('primeiro dia sem comida/água não causa dano', dia1.dano===0 && dia1.ef.at(-1).v.comida===1 && dia1.ef.at(-1).v.agua===1);
sem.sfl.usos={'sobrevivencia-dia':dia1.ef.at(-1).v};
chk('mesmo dia não é processado duas vezes', M.sobrevivenciaDia(sem,T)===null);
vicia(4,3); const dia2=M.sobrevivenciaDia(sem,{...T,dia:T.dia+1});
chk('segundo dia sem suprimentos tira 1d4 uma única vez', dia2.dano===3 && dia2.ef.filter(e=>e.st==='pv').length===1);
const comSup=ficha(); R.poeItem(comSup,'Ração',2); R.poeItem(comSup,'Água (garrafa)',2);
const sup=M.sobrevivenciaDia(comSup,T);chk('comida e água são consumidas por item',sup.ef.filter(e=>e.item&&e.qtd===-1).length===2 && sup.dano===0,sup);
chk('energia 0 desativa UV mas mantém comida e moral',M.baseAjustada({energia:0,uv:5}).uv===0 && M.baseAjustada({energia:0,uv:5}).moral===3);
chk('reputação aliada/neutra/inimiga',M.precoReputacao(100,3)===80 && M.precoReputacao(100,0)===100 && M.precoReputacao(100,-3)===140);
chk('preços intermediários proporcionais',M.precoReputacao(100,1)===93.33 && M.precoReputacao(100,-1)===113.33);
chk('Sombra vulnerável à UV',M.fracoUV(ficha({linha:'sombra'})));

Math.random = rnd;
console.log((falhas ? 'FALHOU: ' + falhas : 'PASSOU: ' + ok));
process.exit(falhas ? 1 : 0);
