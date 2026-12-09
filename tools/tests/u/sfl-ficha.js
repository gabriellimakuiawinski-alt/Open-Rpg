/* Monta uma ficha do SFL pronta (para os testes): node tools/tests/u/sfl-ficha.js '<json de opções>'
   Opções: {classe, origem, attrs:{cor,ref,men,pre}, itens:[[nome, qtd, {campos}]], linha, opcoes, infectado, stats:{inf:9}} */
'use strict';
const path = require('path'), R0 = path.resolve(__dirname, '../../..');
global.window = global; ['sistemas.js', 'sfl-dados.js', 'sfl-regras.js', 'sfl-motor.js'].forEach(f => require(path.join(R0, f)));
const R = window.SIS.sfl, o = JSON.parse(process.argv[2] || '{}');
const f = { attrs: [], skills: [], stats: [], inv: { items: [] }, sfl: { classe: o.classe || '', origem: o.origem || '', marco: o.marco || 0, linha: o.linha || '', opcoes: o.opcoes || {} } };
if (o.infectado) Object.assign(f.sfl, { infectado: o.infectado, arm: o.arm || 0 });
R.preparar(f); f.attrs.forEach(a => a.v = (o.attrs || {})[a.id] !== undefined ? o.attrs[a.id] : 2);
(o.itens || []).forEach(([n, q, ex]) => { const it = R.poeItem(f, n, q || 1); if (it) Object.assign(it, ex || {}) });
if (o.bonus) f.sfl.bonus = o.bonus;
R.aplicar(f);
Object.entries(o.stats || {}).forEach(([k, v]) => { const s = f.stats.find(x => x.id == k); if (s) s.cur = v });
process.stdout.write(JSON.stringify(f));
