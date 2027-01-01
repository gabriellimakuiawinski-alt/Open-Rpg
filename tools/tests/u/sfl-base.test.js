/* Base e veículos do SFL (livro V1.3, caps. 14 e 15): node tools/tests/u/sfl-base.test.js */
'use strict';
const path = require('path'), R0 = path.resolve(__dirname, '../../..');
global.window = global; ['sistemas.js', 'sfl-dados.js', 'sfl-regras.js', 'sfl-motor.js', 'sfl-base.js'].forEach(f => require(path.join(R0, f)));
const S = window.SIS, R = S.sfl, B = S.sflb; let ok = 0, falhas = 0;
const chk = (n, c, e) => { if (c) ok++; else { falhas++; console.log('  XX ' + n + (e !== undefined ? ' :: ' + JSON.stringify(e) : '')) } };
/* exemplos do livro */
let b = B.normaliza({ comida: 3, comb: 2, moral: 3, inst: { gerador: 1 } }), r = B.fechaDia(b, 1);
chk('exemplo de um dia: Comida 2, Combustível 1, Energia 2', r.base.comida == 2 && r.base.comb == 1 && r.base.energia == 2, r);
b = r.base; B.lanca(b, 'comida', 2, 'mercado', 2); B.lanca(b, 'tes', 150, '', 2); chk('volta com 2 cargas e € 150: Comida 4', b.comida == 4 && b.tes == 150);
b = B.normaliza({ comida: 3, moral: 3 }); for (let i = 1; i <= 3; i++) { r = B.fechaDia(b, i); b = r.base; chk('dia ' + i + ' alimentado', !r.faltou && b.moral == 3) }
r = B.fechaDia(b, 4); chk('no quarto dia falta comida e a Moral cai 1', r.faltou && r.base.comida == 0 && r.base.moral == 2, r.base);
b = B.normaliza({ comida: 4 }); B.lanca(b, 'comida', 2); chk('passa de 5: credita 1 e guarda 1', b.comida == 5 && b.sobra == 1, b);
b = B.normaliza({ comida: 5, inst: { horta: 3 } }); r = B.fechaDia(b, 1); chk('horta N3 paga a comida do dia', r.base.comida == 5);
b = B.normaliza({ comida: 5, inst: { horta: 1 } }); for (let i = 1; i <= 3; i++) b = B.fechaDia(b, i).base; chk('horta N1: +1 no terceiro dia', b.comida == 3, b.comida);
b = B.normaliza({ comida: 5, hortaParada: true, inst: { horta: 3 } }); chk('horta suspensa não produz', B.fechaDia(b, 1).base.comida == 4);
b = B.normaliza({ comb: 1, inst: { gerador: 2, uv: 3 } }); r = B.fechaDia(b, 1); chk('último galão: funciona no dia', r.base.energia == 4 && r.base.uv == 5 && r.base.comb == 0, r.base);
r = B.fechaDia(r.base, 2); chk('no outro dia para', r.base.energia == 0 && r.base.uv == 0);
b = B.normaliza({ comb: 3, inst: { gerador: 1, uv: 3 } }); chk('Energia 2 segura só UV 3', B.fechaDia(b, 1).base.uv == 3);
chk('ligar na hora gasta 1', B.ligaGerador(b, 1) === '' && b.comb == 2 && b.energia == 2 && B.ligaGerador(b, 1) === '' && b.comb == 2, b);
b.eletri = 1; B.energiaUv(b); chk('Eletricista: +1 só com fonte ligada', b.energia == 3 && b.uv == 5); b.lig = false; B.energiaUv(b); chk('desligado não conta', b.energia == 0);
chk('base antiga guarda os números do mestre', (x => x.energia == 4 && x.uv == 2 && x.moral == 5)(B.fechaDia({ energia: 4, comida: 2, uv: 2, moral: 5 }, 1).base));
b = B.normaliza({ mat: 8 }); chk('obra N1 custa 3', B.constroi(b, 'horta', 5) === '' && b.mat == 5 && !b.inst.horta); chk('uma obra por vez', /andamento/.test(B.constroi(b, 'radio', 5)));
b = B.fechaDia(b, 5).base; chk('fica pronta no fim do dia', b.inst.horta == 1 && !b.obra && b.horta == 0); chk('N2 custa 5', B.constroi(b, 'horta', 6) === '' && b.mat == 0); chk('sem Materiais não começa', (B.cancelaObra(b, 6), b.mat == 5) && (b.mat = 4, /Faltam/.test(B.constroi(b, 'horta', 6))));
chk('não gasta o que não tem', /só tem/.test(B.lanca(b, 'comb', -1)));
/* veículos */
const v = (t, o) => B.veiculo(Object.assign({ id: 'x', tipo: t, tq: 3 }, o));
chk('perfis da tabela 14.2', v('moto').intMax == 12 && v('moto').vel == 3 && v('carro').intMax == 20 && v('caminhonete').intMax == 28 && v('caminhonete').carga == 2 && v('van').vel == 1 && v('van').oc == 8);
chk('características', B.ajusteV(v('moto'), 'estreita') == 1 && B.ajusteV(v('caminhonete'), 'irregular') == 1 && B.ajusteV(v('van'), 'apertada') == -1 && B.ajusteV(v('carro'), 'estreita') == 0);
chk('falhas da tabela 14.5', [15, 14, 11, 10, 6, 5].map(t => B.manobra(t, 15).k).join() == '0,1,1,2,2,3');
chk('ocupantes: metade, moto inteiro', B.danoOcup(v('van'), 7) == 3 && B.danoOcup(v('moto'), 7) == 7);
chk('disputa', B.disputa(3, true, 15, 10).est == 4 && B.disputa(3, true, 10, 15).est == 2 && B.disputa(3, true, 9, 9).est == 3 && B.disputa(3, false, 15, 10).est == 2 && B.disputa(6, true, 9, 1).est == 6);
chk('sem combustível ou destruído não anda', B.parado(v('carro', { tq: 0 })) && B.parado(v('carro', { int: 0 })) && !B.parado(v('carro')));
/* Pilotagem nas fichas antigas */
const velha = o => { const f = { attrs: [], skills: [], stats: [], inv: { items: [] }, sfl: o }; R.aplicar(f); f.skills = f.skills.filter(k => k.n != 'Pilotagem'); return f };
let f = velha({ classe: 'combatente', origem: 'militar' }); f.skills.find(k => k.n == 'Tiro').t = 6; f.skills.find(k => k.n == 'Vontade').t = 3; const ids = f.skills.map(k => k.id).join(); R.aplicar(f);
chk('ficha antiga ganha Pilotagem e não perde treino', f.skills.length == 16 && f.skills.find(k => k.n == 'Tiro').t == 6 && f.skills.find(k => k.n == 'Vontade').t == 3 && f.skills.filter(k => k.n != 'Pilotagem').map(k => k.id).join() == ids);
f = velha({ classe: 'tecnico', origem: 'motorista-ou-piloto' }); f.skills.find(k => k.n == 'Parkour').t = 3; R.aplicar(f); chk('Motorista troca Parkour por Pilotagem', f.skills.find(k => k.n == 'Pilotagem').t == 3 && f.skills.find(k => k.n == 'Parkour').t == 0);
f = velha({ classe: 'batedor', origem: 'motorista-ou-piloto', perClasse: ['Parkour'] }); f.skills.find(k => k.n == 'Parkour').t = 3; R.aplicar(f); chk('mas não perde o Parkour da classe', f.skills.find(k => k.n == 'Parkour').t == 3);
chk('Batedor pode escolher Pilotagem', R.classe('batedor').pericias.includes('Pilotagem'));
console.log(falhas ? 'FALHOU: ' + falhas : 'PASSOU: ' + ok); process.exit(falhas ? 1 : 0);
