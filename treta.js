/* treta.js — regras do sistema "Cai pra Treta!" (homebrew estilo GTA, sem poderes). Ficha, loja e mesa usam este arquivo.
   Regras: docs/treta.md. Só depende do sistemas.js (SIS). Os dados da ficha ficam em f.treta; atributos, PV, PE e
   inventário usam os campos comuns (f.attrs, f.stats, f.inv). As perícias de Ordem (f.skills) não são tocadas. */
(function () {
  'use strict';
  const S = window.SIS; if (!S) return;
  const n0 = S.n0;
  S.SISTEMAS.treta = { n: 'Cai pra Treta!', d: 'Ficha automática: RG, estágios, arquétipo, PV, PE, CA, perícias e armas.' };

  const ATR = [['for', 'Força'], ['agi', 'Agilidade'], ['pre', 'Presença'], ['int', 'Intelecto'], ['vig', 'Vigor']];
  const PERICIAS = [['Crime', 'agi'], ['Parkour', 'agi'], ['Pilotagem', 'agi'], ['Reflexos', 'agi'], ['Surdina', 'agi'], ['Trocar tiro', 'agi'],
    ['Atletismo', 'for'], ['Pancadaria', 'for'],
    ['Atualidades', 'int'], ['Ciências', 'int'], ['"Cozinhar"', 'int'], ['Engenharia', 'int'], ['Investigação', 'int'], ['Medicina', 'int'], ['Tática', 'int'], ['Tecnologia', 'int'],
    ['Atividade', 'pre'], ['Desconfiança', 'pre'], ['Desenrolar', 'pre'], ['Intimidação', 'pre'], ['Malandragem', 'pre'], ['Pspspspsps', 'pre'],
    ['Fortitude', 'vig']];
  const RG = [['social', 'Nome social'], ['cpf', 'Registro geral / CPF'], ['nasc', 'Data de nascimento'], ['natural', 'Naturalidade'], ['sexo', 'Sexo'], ['nacion', 'Nacionalidade'], ['valid', 'Data de validade']];
  const TREINO = 5, PONTOS = 4, RODADAS = 3;

  /* fixas: sempre treinadas; ou: escolhe uma de cada grupo; livres: quantas à escolha (+ Intelecto quando int) */
  const ARQ = {
    marrento: { n: 'Marrento', d: 'Tu é aquele mlk que nunca passa despercebido. Atitude de dono do morro, pronto para desafiar qualquer um. A boca nunca para de falar; se tiver que parar, a Dolores ou o canela seca falam por ti.',
      fixas: [], ou: [['Fortitude', 'Reflexos'], ['Parkour', 'Atletismo']], livres: 2, int: true,
      e2: ['Durão', '+4 PV. Ao subir para o 3º estágio, mais +2 PV.'],
      e4: ['EU TO DE PÉ KRL!', 'Quando um inimigo reduz seu PV a 0, você resiste, fica com 1 PV e não entra em morrendo. Uma vez por combate.'] },
    cdf: { n: 'CDF', d: 'Nunca foi o mais gato, nem o melhor nos esportes, mas ninguém duvidava da tua inteligência. Agora vai usar o intelecto para subir na vida de novo.',
      fixas: ['Atualidades', 'Investigação'], ou: [], livres: 5, int: true,
      e2: ['Estudado', 'Treinamento em mais 3 perícias.'],
      e4: ['Eu passei na USP e você?', 'Gasta 5 PE para rolar qualquer teste de perícia com Intelecto e recebe +5 nesse teste.'] },
    gostosao: { n: 'Gostosão', d: 'Tu era do grupinho dos populares, dos padrões do shopping Interlagos. Beleza não é tudo nessa vida, mas ela e a tua personalidade são as principais ferramentas.',
      fixas: [], ou: [['Desenrolar', 'Intimidação', 'Desconfiança']], livres: 3, int: false,
      e2: ['"Senta pro Aurélio, mas é sem fazer careta"', 'Desenrolar contra a Desconfiança do alvo. Se o alvo passa, fica imune a esta habilidade; se não passa, é obrigado a te fazer um favor. Com cunho sexual, se a pessoa não sente atração pelo teu gênero, o teste falha sozinho, mas dá para tentar de novo. Não funciona em personagem de jogador.'],
      e4: ['Cadê o baiano?', 'Você interroga o inimigo e ele é obrigado a passar pelo menos uma informação que você queira. Ele precisa estar vulnerável.'] }
  };

  /* ---------- armas ---------- */
  const PC = 'Pancadaria', TT = 'Trocar tiro';
  const A = (g, per, L) => L.map(([n, catg, dano, crit, alc, td, esp, x]) => Object.assign({ ref: 'treta:' + n, n, tipo: 'arma', catg, esp, sub: g, arma: { dano, crit, alc, td, per } }, x && x.item || {}, x && x.arma ? { arma: Object.assign({ dano, crit, alc, td, per }, x.arma) } : {}));
  const mu = m => ({ arma: { mun: m } });
  const BC = 'Balas curtas', BL = 'Balas longas';
  /* 1) tabela "Armas extras" do mestre (27/12/2026) */
  const EXTRAS = [].concat(
    A('Simples · corpo a corpo, leve', PC, [['Adaga longa', 0, '1d4', 'x2', 'Curto', 'P', 1], ['Chave de fenda', 0, '1d6-1', '19', '', 'P', 0], ['Tesoura', 0, '2', 'x2', '', 'P', 0], ['Régua', 0, '1', 'x2', '', 'I', 0], ['Canivete', 0, '1d6', 'x3', '', 'C', 0]]),
    A('Simples · corpo a corpo, uma mão', PC, [['Cano enferrujado', 0, '1d6', '21/x5', 'Curto', 'I', 1], ['Cutelo', 0, '1d6', '18', '', 'C', 1], ['Serra', 0, '1d6', 'x2', '', 'I', 1], ['Costela', 1, '1d4', 'x3', '', 'Morte', 1], ['Pé de mesa', 0, '1d4', '19', 'Curto', 'I', 1],
      ['Espeto de churrasco', 0, '3', 'x2', 'Curto', 'P/C', 1], ['Foice de mão', 0, '1d6', '25/x3', '', 'C', 1], ['Espada esgrima', 1, '1d4+1', 'x2', 'Curto', 'C', 1], ['Chave inglesa', 1, '1d8', '', '', 'I', 1], ['Frigideira', 0, '1d8', 'x2', 'Curto', 'I', 1]]),
    A('Simples · corpo a corpo, duas mãos', PC, [['Vassoura', 0, '2', '19', 'Curto', 'I', 1], ['Foice longa', 0, '3', 'x3', 'Curto', 'C', 1], ['Galhada', 0, '1d8', '22', '', 'I', 1], ['Taco de golfe', 0, '2', 'x4', '', 'I', 1], ['Pá', 0, '1d8', '21/x2', '', 'I', 2], ['Picareta', 0, '2d4', '19', '', 'I', 2]]),
    A('Simples · fogo, uma mão', TT, [['Mag 357', 1, '1d10', '17', 'Curto', 'B', 1, mu(BC)], ['Mata moscas', 2, '3d4', 'x3', 'Curto', 'B', 1, mu('Bala explosiva')], ['Glock 9mm', 1, '1d8', 'x3', 'Curto', 'B', 1, mu(BC)], ['1839 Percussion', 2, '4d6', '', 'Curto', 'B', 1, mu(BC)],
      ['Mini besta', 2, '8', 'x1+1d8', 'Curto', 'P', 1, mu('Virote')], ['Nambu Tipo A', 1, '1d6+6', 'x2', 'Médio', 'B', 1, mu(BC)], ['Pistola de pregos', 0, '1d6', 'x2', 'Curto', 'P', 1, mu('Prego')]]),
    A('Simples · fogo, duas mãos', TT, [['Rico', 1, '1d4', 'x5', 'Médio', 'B', 2, mu(BL)], ['Winchester M1941', 1, '3d6', '20', 'Médio', 'B', 2, mu(BL)],
      ['Fumaça', 2, '1d6', '25/x4', 'Médio', 'B', 2, { arma: { mun: BL, alt: { dano: '1d12', crit: '25/x4', alc: 'Longo', td: 'B' } } }],
      ['Barril duplo', 1, '1d20', '19', 'Curto', 'I', 2, { arma: { mun: 'Cartuchos', alt: { dano: '1d6', crit: '19', alc: 'Médio', td: 'B' } } }],
      ['Chumbinho', 1, '1d6', 'x2', 'Médio', 'B', 2, mu('Chumbinho (munição)')], ['Rickson 91', 2, '2d10', '30', 'Curto', 'B', 2, mu(BL)]]),
    A('Tática · corpo a corpo, leve', PC, [['Carambite', 1, '1d6', 'x3', '', 'C', 1], ['Tonfa', 1, '2d4', 'x2', '', 'C', 1], ['Espada disco', 1, '1d8+2', '19', '', 'C', 1], ['Adaga de soco', 1, '2d6', 'x2', '', 'P', 1], ['Leque lâmina', 1, '1d8', '16/x1', '', 'C', 1], ['Sai', 1, '1d6', 'x2+5', 'Curto', 'P', 1],
      ['Shuriken', 1, '2d4', 'x2', '', 'C', 1, { arma: { alt: { dano: '2d4', crit: '10', alc: 'Curto', td: 'C', per: TT, n: 'arremesso' } } }]]),
    A('Tática · corpo a corpo, uma mão', PC, [['Maça pesada', 1, '1d8+4', '20', '', 'C', 1], ['Falcione', 1, '2d4', '+9', '', 'C', 1], ['Cimitarra', 1, '1d6', 'x2', 'Curto', 'C', 1, { arma: { alt: { dano: '1d6', crit: 'x3', alc: 'Curto', td: 'C' } } }], ['Chicote', 1, '2d8', '', 'Curto', 'C', 1], ['Jitte', 1, '1d10', 'x2', '', 'C', 1], ['Faca retrátil', 1, '1d6', 'x3', '', 'C', 1],
      ['Escudo de mão', 1, '1d4', '', '', 'I', 2, { item: { def: 3 } }]]),
    A('Tática · corpo a corpo, duas mãos', PC, [['Manoplas', 1, '2d6', '21/x3', '', 'I', 2], ['Foice com corrente', 1, '3d4', 'x2', 'Curto', 'C', 1], ['Escudo de polícia', 1, '1d6', '', '', '', 3, { item: { def: 5 } }], ['Tridente', 1, '2d4+4', '+8', '', 'P', 1],
      ['Lâmina dobrável', 1, '3d4', '', '', 'C', 1, { arma: { alt: { dano: '3d6', crit: 'x3', alc: '', td: 'C' } } }], ['Taco metálico', 1, '2d8', '', '', 'C', 2], ['Martelo M48', 1, '2d6', '19', 'Curto', 'I', 2],
      ['Bastão elétrico', 1, '1d4', 'x2', '', 'I', 1, { arma: { mun: 'Bateria', alt: { dano: '1d4+8', crit: 'x3', alc: '', td: 'Elétrico' } } }]]),
    A('Tática · disparo', TT, [['Arco recurvo', 1, '2d6', '19', 'Médio', 'P', 2, mu('Flechas')], ['Taser', 1, '0', '', 'Curto', 'Elétrico', 1, { arma: { mun: 'Bateria', alt: { dano: '1d8', crit: 'x2', alc: 'Curto', td: 'Elétrico' } } }], ['Estilingue', 0, '1d8', '18', 'Curto', 'I', 1, mu('Esferas metálicas')], ['Arco longo', 1, '1d8', 'x3', 'Longo', 'P', 3, mu('Flechas')]]),
    A('Tática · fogo, uma mão', TT, [['Black Bird', 1, '2d6', '17/x1', 'Curto', 'B', 1, mu(BC)], ['75bz', 1, '2d4+4', '', 'Curto', 'B', 1, mu(BC)], ['Mini Uzi', 1, '4d4', 'x2', 'Curto', 'B', 1, mu(BC)], ['Mk.3', 1, '1d12', '+1d10', 'Curto', 'B', 1, mu(BC)], ['Colt 45', 1, '3d4', '15/x1', 'Curto', 'B', 1, mu(BC)], ['Toro Bravo', 1, '2d8', 'x2', 'Médio', 'B', 1, mu(BL)]]),
    A('Tática · fogo, duas mãos', TT, [['Bugshot', 1, '2d8', 'x3', 'Longo', 'B', 2, mu(BL)], ['MP5', 1, '3d6', 'x2', 'Curto', 'B', 1, mu(BC)], ['Hazard 33', 1, '2d8', '18', 'Longo', 'B', 2, mu(BC)], ['Teco Teco', 1, '1d10', '+15', 'Longo', 'B', 2, mu(BL)], ['P90', 1, '1d8', 'x5', 'Curto', 'B', 1, mu(BC)],
      ['AK-47', 2, '3d10', 'x2', 'Médio', 'B', 3, mu(BL)], ['M4A1', 2, '2d12', 'x3', 'Médio', 'B', 3, mu(BL)], ['Thompson', 2, '2d10', 'x4', 'Médio', 'B', 5, mu('Tambor de Thompson')]]),
    A('Pesada', TT, [['Canhoneira de mão', 3, '4d10', 'x3', 'Médio', 'I', 3, mu('Balas de canhão')], ['Crioneira', 3, '2d10', '+10', 'Médio', 'Gelo', 2, mu('Tanque criogênico')], ['Canhão laser', 3, '2d10', '', 'Longo', 'P', 2, mu('Bateria')], ['Mega montante', 2, '1d20', '18', 'Curto', 'C', 3, { arma: { per: PC } }], ['Granadeira', 3, '', '', 'Longo', '', 2, mu('Granada / explosivo')]]));
  /* 2) armas de Ordem já catalogadas (só números). Ficaram de fora as repetidas da tabela acima — Picareta, Shuriken, Estilingue,
     Pregador pneumático (= Pistola de pregos), Espingarda de cano duplo (= Barril duplo) — e as amaldiçoadas (o sistema não tem paranormal). */
  const OP = [].concat(
    A('Ordem · simples, corpo a corpo', PC, [['Coronhada', 0, '1d4', 'x2', '', 'I', 0], ['Faca', 0, '1d4', '19', 'Curto', 'C', 1], ['Martelo', 0, '1d6', 'x2', '', 'I', 1], ['Punhal', 0, '1d4', 'x3', '', 'P', 1], ['Bastão', 0, '1d6', 'x2', '', 'I', 1], ['Machete', 0, '1d6', '19', '', 'C', 1], ['Lança', 0, '1d6', 'x2', 'Curto', 'P', 1], ['Cajado', 0, '1d6', 'x2', '', 'I', 2]]),
    A('Ordem · simples, à distância', TT, [['Arco', 0, '1d6', 'x3', 'Médio', 'P', 2, mu('Flechas')], ['Besta', 0, '1d8', '19', 'Médio', 'P', 2, mu('Flechas')], ['Pistola', 1, '1d12', '18', 'Curto', 'B', 1, mu(BC)], ['Revólver', 1, '2d6', '19/x3', 'Curto', 'B', 1, mu(BC)], ['Revólver compacto', 1, '2d4', '19/x3', 'Curto', 'B', 1, mu(BC)], ['Fuzil de caça', 1, '2d8', '19/x3', 'Médio', 'B', 2, mu(BL)]]),
    A('Ordem · tática, corpo a corpo', PC, [['Machadinha', 0, '1d6', 'x3', 'Curto', 'C', 1], ['Nunchaku', 0, '1d8', 'x2', '', 'I', 1], ['Baioneta', 0, '1d4', '19', '', 'P', 1], ['Faca tática', 1, '1d6', '19', 'Curto', 'C', 1], ['Gancho de carne', 0, '1d4', 'x4', '', 'P', 1], ['Corrente', 0, '1d8', 'x2', '', 'I', 1], ['Espada', 1, '1d8', '19', '', 'C', 1], ['Florete', 1, '1d6', '18', '', 'C', 1], ['Machado', 1, '1d8', 'x3', '', 'C', 1], ['Maça', 1, '2d4', 'x2', '', 'I', 1], ['Bastão policial', 1, '1d6', 'x2', 'Curto', 'I', 1],
      ['Acha', 1, '1d12', 'x3', '', 'C', 2], ['Gadanho', 1, '2d4', 'x4', '', 'C', 2], ['Katana', 1, '1d10', '19', '', 'C', 2], ['Marreta', 1, '3d4', 'x2', '', 'I', 2], ['Montante', 1, '2d6', '19', '', 'C', 2], ['Motosserra', 1, '3d6', 'x2', '', 'C', 2]]),
    A('Ordem · tática, à distância', TT, [['Arco composto', 1, '1d10', 'x3', 'Médio', 'P', 2, mu('Flechas')], ['Balestra', 1, '1d12', '19', 'Médio', 'P', 2, mu('Flechas')], ['Submetralhadora', 1, '2d6', '19/x3', 'Curto', 'B', 1, mu(BC)], ['Pistola pesada', 1, '2d8', '18', 'Curto', 'B', 1, mu(BC)], ['Espingarda', 1, '4d6', 'x3', 'Curto', 'B', 2, mu('Cartuchos')], ['Fuzil de assalto', 2, '2d10', '19/x3', 'Médio', 'B', 2, mu(BL)], ['Fuzil de precisão', 3, '2d10', '19/x3', 'Longo', 'B', 2, mu(BL)]]),
    A('Ordem · pesada', TT, [['Bazuca', 3, '10d8', 'x2', 'Médio', 'I', 2, mu('Foguete')], ['Lança-chamas', 3, '6d6', 'x2', 'Curto', 'Fogo', 2, mu('Combustível')], ['Metralhadora', 2, '2d12', '19/x3', 'Médio', 'B', 2, mu(BL)]]));
  const MUN = [[BC, 0, 1], [BL, 1, 1], ['Cartuchos', 1, 1], ['Bala explosiva', 1, 1], ['Virote', 0, 1], ['Flechas', 0, 1], ['Prego', 0, 0], ['Chumbinho (munição)', 0, 1], ['Esferas metálicas', 0, 1], ['Bateria', 0, 1], ['Tambor de Thompson', 1, 2], ['Balas de canhão', 1, 2], ['Tanque criogênico', 1, 2], ['Granada / explosivo', 1, 1], ['Foguete', 1, 1], ['Combustível', 1, 1]]
    .map(([n, catg, esp]) => ({ ref: 'treta:' + n, n, tipo: 'municao', catg, esp, sub: 'Munição' }));
  const CAT = EXTRAS.concat(OP, MUN);
  S.CATALOGO.treta = CAT;

  /* ---------- ficha ---------- */
  const av = (f, id) => { const a = (f.attrs || []).find(a => a.id == id); return a ? Math.max(0, n0(a.v)) : 0 };
  const estagio = t => Math.max(1, Math.min(4, Math.round(n0(t && t.estagio)) || 1));
  const qtd = it => it.qtd === undefined || it.qtd === '' ? 1 : Math.max(0, n0(it.qtd));
  const obj = v => v && typeof v == 'object' && !Array.isArray(v) ? v : {};
  /* estagio, peMestre e ptsMestre são do mestre (o banco trava): só existem na ficha quando o mestre põe */
  function preparar(f) {
    const t = f.treta = obj(f.treta);
    t.rg = obj(t.rg); t.ou = obj(t.ou); t.hab = obj(t.hab); t.trampo = obj(t.trampo); t.bonus = obj(t.bonus); t.outros = obj(t.outros);
    if (!Array.isArray(t.livres)) t.livres = [];
    if (!Array.isArray(f.attrs)) f.attrs = [];
    ATR.forEach(([id, n]) => { if (!f.attrs.some(a => a.id == id)) f.attrs.push({ id, n: n.slice(0, 3).toUpperCase(), v: 1 }) });
    if (!Array.isArray(f.stats)) f.stats = [];
    [['pv', 'PV', '#ee4444'], ['pe', 'PE', '#b980ff']].forEach(([id, n, c]) => { if (!f.stats.some(s => s.id == id)) f.stats.push({ id, n, cur: 0, max: 0, c }) });
    if (!f.inv || !Array.isArray(f.inv.items)) f.inv = { items: [] };
    if (!Array.isArray(f.poderes)) f.poderes = [];
    return f;
  }
  function derivar(f) {
    const t = f.treta, n = estagio(t), C = ARQ[t.arq] || null, at = id => av(f, id), b = t.bonus;
    const garantidas = new Set(C ? C.fixas : []);
    if (C) C.ou.forEach((par, i) => { if (par.includes(t.ou[t.arq + i])) garantidas.add(t.ou[t.arq + i]) });
    const livres = [...new Set(t.livres)].filter(x => PERICIAS.some(p => p[0] == x) && !garantidas.has(x));
    const livresMax = (C ? C.livres + (C.int ? at('int') : 0) + (t.arq == 'cdf' && n >= 2 ? 3 : 0) : 0) + n0(b.per);
    const treinadas = new Set([...garantidas, ...livres]);
    const bonus = p => (treinadas.has(p) ? TREINO : 0) + n0(t.outros[p]);
    const durao = t.arq == 'marrento' ? (n >= 3 ? 6 : n >= 2 ? 4 : 0) : 0;
    const pvMax = Math.max(1, 8 + at('vig') + (n - 1) * (2 + at('vig')) + durao + n0(b.pv));
    const peMax = Math.max(0, 3 + at('pre') + n0(t.peMestre) + n0(b.pe));
    const itens = f.inv.items.filter(it => qtd(it) > 0), prot = itens.filter(it => it.eq && n0(it.def));
    const fo = bonus('Fortitude'), re = bonus('Reflexos'), det = [['Base', 10], ['Agilidade', at('agi')], [re >= fo ? 'Reflexos' : 'Fortitude', Math.max(fo, re)]];
    prot.forEach(it => det.push([it.n || 'Proteção', n0(it.def)])); if (n0(b.ca)) det.push(['Outros', n0(b.ca)]);
    const usado = itens.reduce((s, it) => s + n0(it.esp) * qtd(it), 0), cap = Math.max(0, 5 + 5 * at('for') + n0(b.inv));
    const pontos = ATR.reduce((s, [id]) => s + at(id), 0) - 5, pontosMax = PONTOS + n0(t.ptsMestre), limAtr = n >= 2 ? 5 : 3;
    return { n, C, garantidas, livres, livresMax, treinadas, bonus, durao, pvMax, peMax, ca: det.reduce((s, x) => s + x[1], 0), caDet: det, usado: Math.round(usado * 100) / 100, cap, sobre: usado > cap,
      pontos, pontosMax, limAtr, acima: ATR.filter(([id]) => at(id) > limAtr).map(x => x[1]) };
  }
  /* PV em 0: "EU TO DE PÉ KRL!" segura uma vez por combate; senão entra em morrendo (3 rodadas para ser levantado) */
  function conferePV(f, D) {
    const t = f.treta, s = f.stats.find(x => x.id == 'pv'), msg = [];
    if (n0(s.cur) > 0) { if (t.morr) { delete t.morr; msg.push('Saiu de morrendo') } return msg }
    if (t.morr) return msg;
    if (t.arq == 'marrento' && D.n >= 4 && !t.dePe) { t.dePe = true; s.cur = 1; msg.push('EU TO DE PÉ KRL! Ficou com 1 PV') }
    else { t.morr = { r: RODADAS }; msg.push('Morrendo: ' + RODADAS + ' rodadas para ser levantado') }
    return msg;
  }
  function aplicar(f) {
    preparar(f); const D = derivar(f), t = f.treta, msg = [], ult = obj(t.ult);
    [['pv', D.pvMax], ['pe', D.peMax]].forEach(([id, mx]) => { const s = f.stats.find(x => x.id == id);
      if (ult[id] === undefined) s.cur = mx;                        // primeira vez neste sistema: começa cheio
      else if (mx > n0(ult[id])) { if (!(id == 'pv' && t.morr)) s.cur = n0(s.cur) + mx - n0(ult[id]); msg.push('+' + (mx - n0(ult[id])) + ' ' + s.n + ' máximo') }
      s.cur = Math.max(0, Math.min(mx, n0(s.cur))); s.max = mx; ult[id] = mx });
    t.ult = ult; msg.push(...conferePV(f, D));
    return { D, msg };
  }
  /* muda PV ou PE atual; devolve as mensagens (morrendo, de pé) */
  function mexe(f, id, v) { const s = f.stats.find(x => x.id == id); s.cur = Math.max(0, Math.min(n0(s.max), n0(s.cur) + v)); return id == 'pv' ? conferePV(f, derivar(f)) : [] }
  function rodada(f) { const m = f.treta.morr; if (!m || m.r <= 0) return ''; m.r--; return m.r > 0 ? 'Morrendo: faltam ' + m.r + ' rodada' + (m.r > 1 ? 's' : '') : 'Passaram as 3 rodadas: morreu' }

  /* ---------- rolagens ---------- */
  /* "19", "x3", "19/x3", "+9", "+1d10", "x2+5", "x1+1d8", "" (sem crítico). Margem sem multiplicador = x2.
     Como em Ordem: vale o número do dado, sem bônus. Margem acima de 20 na tabela conta como 20 (o 20 natural sempre é crítico). */
  function crit(c) {
    c = String(c || '').replace(/\s+/g, '').toLowerCase().replace(/×/g, 'x'); if (!c || c == '-') return null;
    const m = c.match(/^(\d+)?\/?(?:x(\d+))?(\+[\dd+]+)?$/); if (!m) return null;
    return { m: m[1] ? Math.min(20, +m[1]) : 20, x: m[2] ? +m[2] : m[3] ? 1 : 2, mais: m[3] || '' };
  }
  const ehCrit = (c, dado) => !!c && dado >= c.m;
  /* o multiplicador vale para os dados; dano fixo (sem dado) multiplica o número */
  function danoCrit(dano, c) {
    dano = String(dano || '').replace(/\s+/g, ''); if (!c || !dano) return dano;
    const r = /d/i.test(dano) ? dano.replace(/(\d*)d(\d+)/gi, (_, q, d) => (+q || 1) * c.x + 'd' + d) : dano.replace(/\d+/, v => +v * c.x);
    return r + c.mais;
  }
  const perArma = p => ({ Luta: PC, Pontaria: TT })[p] || (PERICIAS.some(x => x[0] == p) ? p : PC);
  function modo(it, alt) { const a = it.arma || {}; const r = alt && a.alt ? Object.assign({}, a, a.alt) : Object.assign({}, a); r.per = perArma(r.per); return r }
  const atrPer = p => (PERICIAS.find(x => x[0] == p) || [0, 'for'])[1];
  function testar(f, D, per, usp) { return S.teste(av(f, usp ? 'int' : atrPer(per)), D.bonus(per) + (usp ? 5 : 0)) }
  function atacar(f, D, it, alt, usp) { const a = modo(it, alt), r = testar(f, D, a.per, usp), c = crit(a.crit); return Object.assign(r, { a, crit: ehCrit(c, r.d) }) }
  function dano(it, alt, critico) { const a = modo(it, alt), e = critico ? danoCrit(a.dano, crit(a.crit)) : a.dano, r = S.rolar(e); return r ? { e, total: Math.max(0, r.total), txt: r.txt } : null }
  const sinal = v => (v > 0 ? '+' : '') + v;
  const txtTeste = (r, b) => `[${r.r}] → ${r.d}${b ? ' ' + sinal(b) : ''}`;

  S.treta = { ATR, PERICIAS, RG, ARQ, CAT, EXTRAS, OP, MUN, preparar, derivar, aplicar, mexe, rodada, crit, ehCrit, danoCrit, modo, atrPer, testar, atacar, dano, estagio, qtd, av, sinal, txtTeste };
})();
