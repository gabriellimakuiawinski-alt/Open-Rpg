#!/usr/bin/env python3
# Acrescenta a mecânica de cada poder ao docs/sfl/poderes-v12.json (livro V1.2, cap. 7).
# teste: 'ataque' = reserva do atributo (Corpo perto, Reflexo longe) + treino de Vontade, o alvo reage;
#        'mente'  = Presença + Vontade contra DT (infectados) ou Vontade do alvo (humanos);
#        'livre'  = só afeta você ou aliados que concordam, sem teste.
# arma=True: o poder é um ataque com a arma na mão (soma o 'extra' ao dano da arma).
import json, pathlib, re
R = pathlib.Path(__file__).resolve().parents[2]; P = R/'docs/sfl/poderes-v12.json'
d = json.loads(P.read_text(encoding='utf-8'))
A = lambda **k: dict(teste='ataque', **k)
M = lambda **k: dict(teste='mente', **k)
REG = {
 'Garras': A(melee=True, dano='1d8', ign='leve', duracao='cena', nota='desarmado vira 1d8 e ignora armadura leve'),
 'Salto': A(melee=True, arma=True, extra='1d6'), 'Mandíbula': A(melee=True, dano='1d6', cond='agarrado'),
 'Investida': A(melee=True, arma=True, cond='derrubado', semFolego=True), 'Rugido': M(dt=15, cond='recuam 2 rodadas'),
 'Dilacerar': A(melee=True, arma=True, extra='2d6', cond='sangramento 2', limite='cena'),
 'Chamado': M(dt=15), 'Isca': M(dt=15), 'Sussurro': M(dt=15), 'Calar': M(dt=15), 'Redirecionar': M(dt=15), 'Rebanho': M(dt=15),
 'Comando': M(dt=15), 'Horda amiga': M(dt=15), 'Voz do volátil': M(dt=15),
 'Golpe da sombra': A(arma=True, extra='2d6', furtivo=True),
 'Espinho de osso': A(melee=False, dano='1d8', alcance=12), 'Cuspe de ácido': A(melee=False, dano='1d6', alcance=6, cond='−1 de armadura até o fim da cena'),
 'Rajada': A(melee=False, dano='1d8', alcance=12, ataques=2), 'Chuva de agulhas': A(melee=False, dano='1d6', alcance=10, area=3),
 'Espinho perfurante': A(melee=False, dano='2d6', alcance=12, ign='toda', pv=2),
 'Bater e sair': A(arma=True, nota='move depois sem sofrer reação do alvo'),
 'Granada ácida': A(melee=False, dano='1d8', alcance=10, area=3),
 'Peste': A(melee=True, dano='2d6', cond='1d4 por rodada por 3 rodadas'),
 'Fechar feridas': dict(teste='livre', cura='1d6', alvo='si'), 'Cura em outro': dict(teste='livre', cura='1d6', alvo='aliado', infAlvo=1),
 'Cuidar': dict(teste='livre', cura='1d6', alvo='aliado'), 'Regeneração': dict(teste='livre', nota='recupera 1 PV no início de cada rodada'),
 'Pele dura': dict(teste='livre', armadura=2, duracao='cena'), 'Calma contagiosa': dict(teste='livre', medoAlvo=-1, alvo='aliado'),
 'Segurar o dom': dict(teste='livre', infAlvo=-1, infSi=1, alvo='aliado'), 'Trazer de volta': dict(teste='livre', alvo='aliado', levanta='1d6', danoSi='1d4'),
 'Não cair': dict(teste='livre', levanta='1d6', limite='sessão'),
}
# fraqueza que o próprio poder cobra (aplicada pela ficha ao usar)
FRAQ = {'espinho': {'pv': 1}, 'veloz': {'pe': 1}, 'eco': {'alerta': 1}, 'mente': {'enxaqueca': 1}}
for c in d:
    for n in c['niveis']:
        if n['n'].startswith('recuam por 2 rodadas'):    # célula da tabela quebrada no PDF
            n['n'] = 'Rugido'; n['d'] = 'Presença + Vontade; comuns e virais recuam por 2 rodadas; Medo +1'
        n.update({'teste': 'livre'}); n.update(REG.get(n['n'], {}))
        n['medo'] = 1 if re.search(r'Medo \+1', n['d']) else 2 if 'Medo +2' in n['d'] else 0
    for t in c['trilhas']:
        t[0] = t[0].replace('Franco- atirador', 'Francoatirador')
        for i in range(1, len(t)): t[i] = t[i].replace('contra- ataque', 'contra-ataque')
    c['fraqueza'] = c['t'].split('FRAQUEZA', 1)[1].split(':', 1)[1].strip() if 'FRAQUEZA' in c['t'] else ''
    c['custoUso'] = FRAQ.get(c['id'], {})
v = next(c for c in d if c['id'] == 'vinculo')
if 'no Nível 1 você FRAQUEZA' in v['t']:
    a = v['t'].split(' FRAQUEZA')[0].replace('Cada poder seu liga você a um aliado por uma cena: no Nível 1 você', '').rstrip()
    v['t'] = a + ' Cada poder seu liga você a um aliado por uma cena: no Nível 1 você mantém 1 aliado ligado, no Nível 2, até 2, e no Nível 3, até 3. FRAQUEZA' + v['t'].split(' FRAQUEZA', 1)[1]
assert all(len(c['niveis']) == 9 and len(c['trilhas']) == 3 and all(len(t) == 5 for t in c['trilhas']) for c in d)
assert sum(1 for c in d for n in c['niveis'] if n['n'] == 'Rugido') == 1
P.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('poderes ok:', sum(len(c['niveis']) for c in d), 'opções,', sum(4 * len(c['trilhas']) for c in d), 'habilidades de trilha')
