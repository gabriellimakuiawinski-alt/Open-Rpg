/* ---------- locais novos do Centro Velho ---------- */
const PXDE=(x,z)=>[Math.round(x/S+PX0),Math.round(z/SY+PY0)];
const POIS=[
  ['cv_tribo','Suur Hiis · Base dos Tribais','fortaleza','tribo','Uma aldeia fortificada dentro da cidade: paliçada de troncos afiados, portões com costelas gigantes, cabanas de palha em volta de um círculo de pedras e uma fogueira que não apaga. O grande salão e a torre do chefe se veem de longe.','Três entradas: o portão oeste (principal), o norte e uma porta estreita a leste. O fosso dos prisioneiros fica a sudeste do círculo; a carga tirada do porto, a leste.'],
  ['cv_provas','Katsete auk · Poço das Provas','marco','provas','Arena redonda de madeira e pedra, com arquibancada, portas de ferro nos dois lados e um trono de ossos no alto.','Os Tribais resolvem disputas aqui. Quem vence uma prova pode atravessar o território por um dia.'],
  ['cv_castelo','Toomlinnus · Castelo do Morro','castelo','castelo','Castelo no ponto mais alto do lado oeste: muralha com quatro torres, ponte sobre o fosso, palácio rosa meio desabado, capela, torre velha e um salão sem teto.','O porão da torre velha tem uma porta soldada por fora.'],
  ['cv_mosteiro','Dominiiklaste klooster · Mosteiro','igreja','mosteiro','Igreja comprida com parte do telhado no esqueleto e um claustro onde a horta de ervas ainda é cuidada por alguém.','Há sempre uma fogueira morna no claustro e nunca ninguém por perto.'],
  ['cv_teatro','Linnateater · Teatro da Cidade','marco','teatro','A fachada de colunas segue de pé, mas o teto caiu sobre a plateia. As poltronas vermelhas olham para um palco a céu aberto.','O porão do palco liga os camarins à rua de trás.'],
  ['cv_kino','Kino · Cinema','loja','kino','Cinema com letreiro vertical e marquise. A entrada foi barricada na evacuação.','A sala de projeção tem um rolo com a última sessão e um gerador pequeno.'],
  ['cv_biblioteca','Raamatukogu · Biblioteca','museu','biblioteca','Salão redondo com cúpula de cobre furada. A ala leste abriu ao meio e as estantes ficaram penduradas nos andares.','As plantas antigas da cidade, com os túneis do morro, ficam na ala que ainda está inteira.'],
  ['cv_estufa','Botaanikaaed · Jardim Botânico','horta','estufa','Estufas de ferro e vidro quebrado, tomadas por plantas que cresceram demais. O jardim formal em volta virou mato com flores.','Plantas medicinais de verdade no pavilhão central, e algo que fez ninho na nave oeste.'],
  ['cv_mercado','Turuhall · Mercado Coberto','mercado','mercado','Galpão de ferro com o telhado aos pedaços. As bancas continuam alinhadas e há sinais de um acampamento recente.',''],
  ['cv_cervejaria','Õlletehas · Cervejaria','oficina','cervejaria','Fábrica de tijolo com tanques de cobre, chaminé alta e uma pilha de barris no pátio.','A adega funda é fria, seca e só tem uma entrada.'],
  ['cv_moinho','Tuuleveski · Moinho da Muralha','vigia','moinho','Moinho de vento colado na muralha norte. Falta uma das pás.','Do alto dá para ver o mar, o farol e a fumaça da base dos Tribais.'],
  ['cv_hospital','Püha Vaimu · Hospital Velho','saude','hospital','Hospital antigo que virou triagem na Queda. As tendas brancas e as macas ainda estão no pátio.','O armário da farmácia foi arrombado, mas o frigorífico do subsolo não.'],
  ['cv_cemiterio','Vana kalmistu · Cemitério Velho','marco','cemiterio','Lápides tortas, ciprestes, mausoléus e uma capela pequena no meio. Há covas abertas há pouco tempo.','Uma das tampas dos mausoléus esconde uma escada para baixo.'],
  ['cv_banhos','Vana saun · Banhos Públicos','marco','banhos','Prédio de cúpulas de cobre com um tanque ao lado. A chaminé ainda solta fumaça.','Alguém mantém a caldeira acesa.'],
  ['cv_hotel','Hotell Vanalinn · Hotel Partido','perigo','hotel','A frente do hotel desabou e deixou seis andares de quartos à mostra, cada um com a mobília no lugar.','Uma luz no quarto andar pisca à noite.'],
  ['cv_aviao','Lennuõnnetus · Avião Caído','perigo','aviao','Um avião de evacuação caiu no Dia da Queda e abriu um corredor pelas casas. Está partido em três, com malas e poltronas pela rua.','A caixa de carga da cauda nunca foi aberta.'],
  ['cv_carvalho','Hiietamm · O Carvalho','marco','carvalho','Um carvalho enorme cresceu por dentro de uma capela e a engoliu. Há fitas e ossos pendurados nos galhos.','Lugar sagrado dos Tribais: ninguém luta debaixo dele.'],
  ['cv_cratera','Vajumisauk · O Buraco','tunel','cratera','O chão cedeu e levou um quarteirão. Nas bordas aparecem porões e bocas de galeria; no fundo há água parada.','Duas das galerias seguem por baixo do morro.'],
  ['cv_corredores','Katusepesa · Telhado dos Corredores','segura','corredores','Prédio com o térreo todo fechado. No telhado há abrigo, rádio, luz UV e tirolesas para as casas vizinhas.','Abrigo neutro dos Corredores Noturnos. Os Tribais sabem dele e fingem que não.'],
  ['cv_ninho','Surnud kvartal · Quarteirão Morto','perigo','ninho','Casas queimadas em volta de uma massa escura que sobe pelas paredes. De dia há dezenas de infectados parados ali.','Os Tribais marcaram as ruas em volta e não passam delas.'],
  ['cv_escola','Vanalinna kool · Escola Velha','escola','escola','Escola de tijolo com relógio parado e um parquinho enferrujado atrás da grade.',''],
  ['cv_bondes','Trammidepoo · Garagem dos Bondes','trem','bondes','Quatro galpões com o telhado furado e bondes antigos ainda sobre os trilhos.','Um dos bondes tem baterias que podem ser recuperadas.'],
  ['cv_irmas','Kolm õde · As Três Irmãs','casa','irmas','Três casas de mercador geminadas. Duas continuam inteiras; a terceira é só casca e mato.',''],
  ['cv_torta','Viltune maja · A Casa Torta','casa','torta','Uma casa que afundou de um lado e continua de pé, escorada por vigas.',''],
  ['cv_observatorio','Observatoorium · Observatório','vigia','observatorio','Pequeno observatório junto à muralha, com a luneta apontada para fora da fenda.','As últimas anotações do livro de registro são de depois da Queda.'],
  ['cv_relogio','Kellatorn · Torre do Relógio','portao',[X0,-1440],'Porta interna por cima da rua que vem do portão. O relógio parou às 3h17.','']
];
const AVISTA={vanalinn:[650,192,420,520,560],tribo:['tribo',150,190,190],castelo:['castelo',150,150,170],aviao:['aviao',60,120,150]};
function migra(data){
  if(data.centroV14)return data;const em=l=>PXDE(...(typeof l==='string'?LUG[l]:l));
  for(const [id,nome,tipo,l,desc,segredo] of POIS)if(!data.locais.some(q=>q.id===id)){const [px,py]=em(l);data.locais.push({id,nome,tipo,px,py,mestre:false,descoberto:false,desc,segredo})}
  // os alojamentos antigos ficavam soltos entre as casas: agora são a ala das cabanas, dentro da base (só se o mestre não mexeu)
  const a=data.locais.find(p=>p.id==='tri_aldeia');if(a&&a.px===720&&a.py===200){[a.px,a.py]=PXDE(LUG.tribo[0]+44,LUG.tribo[1]+52);if(a.desc==='Casas antigas adaptadas, fogueiras, totens e armazéns nos pátios atrás das fachadas.')a.desc='Cabanas redondas de palha e casas compridas de turfa, com horta, curral e fogueiras, na parte de dentro da paliçada.'}
  const h=data.distritos[0];if(h&&h.desc===DEFAULT_DATA.distritos[0].desc)h.desc='Ruas estreitas de pedra ligam a praça da prefeitura a sete pedaços bem diferentes: as casas dos mercadores, as oficinas de enxaimel, o morro do castelo, os armazéns do lado do mar, o quarteirão queimado onde caiu o avião, os jardins e o domínio dos Tribais, a leste do portão. Quase todo quarteirão tem um beco que leva a um pátio.';
  data.centroV14=true;return data}
