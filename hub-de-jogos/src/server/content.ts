// Conteúdo editável dos jogos. Separe as palavras com vírgula.

const w = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

/** Forca e Impostor. Cada categoria precisa de pelo menos 8 palavras. */
export const WORDS: Record<string, string[]> = {
  'Bichos': w('cachorro, elefante, girafa, tartaruga, papagaio, jacaré, borboleta, tamanduá, capivara, golfinho, pinguim, camaleão, hipopótamo, coruja, tubarão, formiga, canguru, onça, preguiça, tatu, beija-flor, caranguejo, avestruz, morcego'),
  'Comidas': w('feijoada, brigadeiro, coxinha, lasanha, pipoca, churrasco, pão de queijo, macarrão, sorvete, tapioca, pastel, moqueca, estrogonofe, acarajé, pamonha, farofa, hambúrguer, panqueca, omelete, pudim, rapadura, quindim, esfirra, polenta'),
  'Frutas': w('abacaxi, melancia, jabuticaba, morango, maracujá, goiaba, carambola, abacate, tangerina, framboesa, pitanga, caju, graviola, acerola, cereja, mamão, banana, ameixa, kiwi, romã'),
  'Lugares do mundo': w('Portugal, Japão, Egito, Argentina, Austrália, Canadá, Itália, México, Grécia, Marrocos, Paris, Londres, Nova York, Islândia, Tailândia, Alemanha, Chile, Cuba, Veneza, Índia'),
  'Lugares do Brasil': w('Salvador, Fernando de Noronha, Brasília, Gramado, Pantanal, Amazônia, Ouro Preto, Florianópolis, Recife, Copacabana, Foz do Iguaçu, Fortaleza, Manaus, Belo Horizonte, Paraty, Curitiba, Jericoacoara, Lençóis Maranhenses'),
  'Profissões': w('bombeiro, astronauta, padeiro, dentista, eletricista, professor, palhaço, carteiro, jornalista, cozinheiro, encanador, veterinário, piloto, cabeleireiro, detetive, garçom, pescador, mágico, arquiteto, motorista'),
  'Coisas de casa': w('geladeira, travesseiro, liquidificador, vassoura, chuveiro, tapete, espelho, abajur, cortina, panela, ventilador, controle remoto, guarda-roupa, escada, torneira, saca-rolhas, fogão, sofá, relógio, almofada'),
  'Esportes': w('futebol, natação, vôlei, basquete, capoeira, surfe, boliche, xadrez, esgrima, ginástica, ciclismo, tênis, judô, handebol, skate, maratona, sinuca, peteca, golfe, remo'),
  'Festas e datas': w('carnaval, réveillon, casamento, aniversário, festa junina, Natal, Páscoa, formatura, Halloween, amigo secreto, chá de bebê, Dia das Mães, batizado, churrascão, baile, micareta'),
  'Transportes': w('bicicleta, helicóptero, submarino, caminhão, foguete, jangada, metrô, patinete, balão, trator, ambulância, carroça, navio, motocicleta, trem, bondinho, canoa, limusine'),
  'Personagens clássicos': w('Saci, Curupira, Cinderela, Drácula, Pinóquio, Robin Hood, Frankenstein, Chapeuzinho Vermelho, lobisomem, Papai Noel, Sherlock Holmes, Dom Quixote, Branca de Neve, sereia, Iara, Peter Pan, múmia, Aladim'),
  'Na escola': w('mochila, caderno, recreio, lousa, apontador, borracha, biblioteca, boletim, merenda, uniforme, tabuada, redação, estojo, dicionário, régua, prova, cantina, matemática'),
  'Música': w('violão, bateria, sanfona, pandeiro, cavaquinho, trompete, samba, forró, piano, bossa nova, karaokê, orquestra, microfone, berimbau, saxofone, coral, maestro, triângulo'),
  'Praia e verão': w('guarda-sol, protetor solar, castelo de areia, água de coco, canga, chinelo, picolé, salva-vidas, prancha, concha, biquíni, caipirinha, frescobol, óculos de sol, maresia, gaivota'),
};

/** Rabisco: fáceis de desenhar sem escrever. */
export const DRAWABLE: string[] = w(`
casa, árvore, sol, gato, cachorro, peixe, barco, avião, bicicleta, guarda-chuva, pizza, sorvete, banana, abacaxi, cacto,
foguete, robô, dinossauro, fantasma, bruxa, pirata, sereia, castelo, vulcão, ilha, arco-íris, boneco de neve, chuva, raio,
lua, estrela, óculos, chapéu, sapato, meia, relógio, telefone, televisão, violão, piano, tambor, microfone, câmera, lâmpada,
vela, bolo, cachorro-quente, hambúrguer, ovo frito, queijo, cenoura, melancia, uva, xícara, garrafa, panela, garfo, tesoura,
martelo, escada, chave, cadeado, cama, cadeira, sofá, geladeira, chuveiro, banheira, escova de dentes, pente, espelho,
elefante, girafa, cobra, borboleta, aranha, caracol, tartaruga, pinguim, coruja, polvo, baleia, tubarão, jacaré, macaco,
coelho, vaca, porco, galinha, abelha, formiga, morcego, camelo, unicórnio, dragão, carro, caminhão, trem, ônibus, helicóptero,
submarino, balão, skate, patins, semáforo, ponte, farol, igreja, pirâmide, barraca, fogueira, montanha, praia, palmeira,
coqueiro, futebol, basquete, pescaria, troféu, medalha, coroa, espada, escudo, arco e flecha, mapa do tesouro, bússola,
presente, árvore de Natal, Papai Noel, palhaço, circo, roda-gigante, montanha-russa, carrossel, pipa, bola de gude, dado,
quebra-cabeça, livro, lápis, mochila, computador, mouse, fone de ouvido, pilha, tomada, ventilador, vassoura, balde, regador,
flor, folha, cogumelo, nuvem, planeta, satélite, extraterrestre, telescópio, ímã, bomba, osso, caveira, múmia, vampiro,
coração, bigode, dentadura, mão, pé, orelha, nariz, bebê, noiva, bailarina, cozinheiro, astronauta, bombeiro, rede de descanso,
churrasqueira, coxinha, brigadeiro, pão de queijo, picolé, pipoca, milho, água de coco, âncora, ampulheta, dominó, ratoeira`);

/** Stop: as três primeiras sempre entram; o resto é sorteado a cada partida. */
export const STOP_FIXED = ['Nome', 'Animal', 'Lugar'];
export const STOP_POOL = [
  'Comida', 'Objeto', 'Profissão', 'Cor ou adjetivo', 'Fruta ou legume', 'Filme ou série', 'Parte do corpo',
  'Marca', 'Famoso', 'Coisa de cozinha', 'Coisa que irrita', 'Desculpa para faltar', 'Tem na praia', 'Verbo',
  'Música ou cantor', 'Minha sogra é…', 'Bebida', 'Roupa ou acessório',
];
/** Sem H, K, Q, W, X, Y e Z: rendem pouco em português. */
export const STOP_LETTERS = 'ABCDEFGIJLMNOPRSTUV';
