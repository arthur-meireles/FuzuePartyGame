// Conteúdo editável dos jogos. Tudo livre para crianças: palavras do dia a dia, nada de filmes ou famosos.
// Separe as palavras com vírgula.

const w = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

/** Forca e Impostor. Cada categoria precisa de pelo menos 8 palavras. */
export const WORDS: Record<string, string[]> = {
  'Animais': w('cachorro, gato, elefante, girafa, tartaruga, papagaio, jacaré, borboleta, macaco, capivara, golfinho, pinguim, coelho, cavalo, coruja, tubarão, formiga, canguru, onça, galinha, tatu, beija-flor, caranguejo, zebra, baleia, urso, leão'),
  'Comidas': w('feijoada, brigadeiro, coxinha, lasanha, pipoca, churrasco, pão de queijo, macarrão, sorvete, tapioca, pastel, batata frita, hambúrguer, panqueca, omelete, pudim, pizza, sanduíche, bolo de chocolate, sopa, queijo'),
  'Frutas': w('abacaxi, melancia, jabuticaba, morango, maracujá, goiaba, abacate, tangerina, caju, acerola, cereja, mamão, banana, ameixa, kiwi, laranja, limão, manga, uva, pera, maçã, coco'),
  'Coisas de casa': w('geladeira, travesseiro, vassoura, chuveiro, tapete, espelho, abajur, cortina, panela, ventilador, controle remoto, escada, torneira, fogão, sofá, relógio, almofada, cama, mesa, janela, televisão'),
  'Escola': w('mochila, caderno, recreio, lousa, apontador, borracha, biblioteca, merenda, uniforme, tabuada, estojo, dicionário, régua, prova, cantina, lápis de cor, tesoura, professora, livro'),
  'Brinquedos e brincadeiras': w('boneca, carrinho, pipa, pião, peteca, bola de gude, quebra-cabeça, esconde-esconde, amarelinha, pega-pega, massinha, dominó, ioiô, bambolê, patinete, balanço, escorregador, gangorra, pula-corda, bolha de sabão'),
  'Profissões': w('bombeiro, astronauta, padeiro, dentista, eletricista, palhaço, carteiro, cozinheiro, encanador, veterinário, piloto, cabeleireiro, detetive, garçom, pescador, mágico, motorista, jardineiro, médico, fotógrafo'),
  'Esportes': w('futebol, natação, vôlei, basquete, capoeira, surfe, boliche, xadrez, ginástica, ciclismo, tênis, judô, handebol, skate, corrida, patinação, pingue-pongue, queimada'),
  'Transportes': w('bicicleta, helicóptero, submarino, caminhão, foguete, metrô, balão, trator, ambulância, carroça, navio, trem, canoa, avião, ônibus, caminhão de lixo, barco, carro'),
  'Praia': w('guarda-sol, protetor solar, castelo de areia, água de coco, chinelo, picolé, salva-vidas, prancha, concha, óculos de sol, gaivota, boia, baldinho, canga, onda, estrela-do-mar'),
  'Natureza': w('cachoeira, arco-íris, vulcão, floresta, montanha, trovão, nuvem, praia deserta, deserto, rio, lua, cometa, neve, girassol, cogumelo, caverna, tempestade, ilha'),
  'Festa': w('bexiga, brigadeirão, vela, presente, convite, chapéu de festa, docinho, palhaçada, dança das cadeiras, pula-pula, algodão-doce, festa junina, fogueira, bandeirinha, Natal, Páscoa, carnaval, fantasia'),
  'Fantasia': w('fada, dragão, castelo, princesa, bruxa, sereia, unicórnio, fantasma, robô, gigante, pirata, varinha mágica, tesouro, cavaleiro, duende, tapete voador, Papai Noel, lobisomem'),
  'Música': w('violão, bateria, sanfona, pandeiro, cavaquinho, piano, flauta, microfone, tambor, triângulo, trompete, violino, chocalho, berimbau, maestro, karaokê'),
};

/** Rabisco e Sem Fio, por tema (os nomes precisam bater com `THEMES` em shared/types.ts). */
export const DRAW_THEMES: Record<string, string[]> = {
  'Animais': w('gato, cachorro, peixe, elefante, girafa, cobra, borboleta, aranha, caracol, tartaruga, pinguim, coruja, polvo, baleia, tubarão, jacaré, macaco, coelho, vaca, porco, galinha, pintinho, abelha, formiga, joaninha, morcego, camelo, leão, zebra, rato, sapo, pato, cavalo, ovelha, caranguejo, urso, dinossauro'),
  'Objetos': w('guarda-chuva, óculos, relógio, telefone, televisão, violão, tambor, microfone, câmera, lâmpada, vela, xícara, garrafa, panela, garfo, colher, tesoura, martelo, escada, chave, cadeado, cama, cadeira, sofá, geladeira, banheira, escova de dentes, pente, espelho, vassoura, balde, regador, ventilador, livro, lápis, mochila, computador, ampulheta, presente, troféu'),
  'Frutas e comidas': w('banana, abacaxi, melancia, uva, maçã, morango, laranja, pera, cereja, coco, limão, cenoura, milho, pizza, sorvete, picolé, bolo, cachorro-quente, hambúrguer, ovo frito, queijo, pipoca, coxinha, brigadeiro, batata frita, pirulito, bala, macarrão, pão, biscoito, água de coco, algodão-doce'),
  'Natureza': w('árvore, sol, lua, estrela, nuvem, chuva, raio, arco-íris, vulcão, ilha, montanha, praia, palmeira, cacto, flor, girassol, folha, cogumelo, cachoeira, rio, fogueira, boneco de neve, planeta, onda, concha'),
  'Lugares e transportes': w('casa, castelo, farol, igreja, ponte, barraca, circo, roda-gigante, montanha-russa, escola, pirâmide, barco, avião, bicicleta, foguete, carro, caminhão, trem, ônibus, helicóptero, submarino, balão, skate, patins, trator, semáforo, navio'),
  'Brinquedos e esportes': w('pipa, bola, boneca, carrinho, pião, dado, dominó, quebra-cabeça, urso de pelúcia, bambolê, ioiô, balanço, escorregador, gangorra, futebol, basquete, tênis, boliche, peteca, pula-corda, medalha, baralho, robô de brinquedo, castelo de areia'),
  'Fantasia': w('robô, fantasma, bruxa, pirata, sereia, unicórnio, dragão, fada, princesa, rei, coroa, espada, escudo, mapa do tesouro, baú do tesouro, varinha mágica, extraterrestre, disco voador, múmia, Papai Noel, palhaço, mágico, super-herói, gigante'),
  'Corpo e roupas': w('mão, pé, orelha, nariz, boca, olho, dente, bigode, coração, chapéu, sapato, meia, camiseta, vestido, calça, luva, cachecol, gravata, boné, bota, saia, cueca, pijama, anel, laço'),
};
export const DRAWABLE: string[] = [...new Set(Object.values(DRAW_THEMES).flat())];

/** Stop: as três primeiras sempre entram; o resto é sorteado a cada partida. */
export const STOP_FIXED = ['Nome', 'Animal', 'Comida ou bebida'];
export const STOP_POOL = [
  'Objeto', 'Lugar', 'Profissão', 'Fruta, legume ou verdura', 'Parte do corpo', 'Brinquedo ou brincadeira',
  'Coisa da escola', 'Coisa de cozinha', 'Tem na praia', 'Tem na rua', 'Roupa ou acessório', 'Coisa gelada ou quente',
  'Tem na floresta', 'Coisa que faz barulho', 'Presente legal', 'Verbo',
];
/** Sem H, K, Q, U, W, X, Y e Z: rendem pouco em português. */
export const STOP_LETTERS = 'ABCDEFGIJLMNOPRSTV';

/** Dedo Duro: completa "Quem é mais provável de…". */
export const LIKELY: string[] = `
esquecer o próprio aniversário|sobreviver a um ataque de zumbis de geleia|virar meme|dormir no meio do filme
mandar mensagem no grupo errado|se perder dentro do shopping|adotar dez gatos|fugir com o circo|comer o último pedaço escondido
rir na hora errada|discutir com um robô|ficar famoso sem querer|cair de uma cadeira parada|fazer amizade no elevador
cantar bem alto no chuveiro|queimar até a água|responder "você também" sem sentido|esquecer onde deixou o chinelo
ser presidente de um clube secreto|falar dormindo|levar lanche escondido na mochila|dizer "tô chegando" ainda no banho
fazer amizade na fila do sorvete|levar bronca na biblioteca|se assustar com a própria sombra|ser o primeiro a dançar na festa
trapacear no jogo de tabuleiro|escrever um livro de aventuras|ter um clone para fazer a lição|sair com um sapato de cada par
saber a coreografia inteira|abrir o presente antes da hora|contar o final da história sem querer|entrar no carro errado
falar por vinte minutos sem parar|derrubar o bolo da festa|virar melhor amigo de um cachorro na rua|chorar de tanto rir
procurar o celular com ele na mão|abrir uma barraca de pastel na praia|morar em uma casa na árvore|viajar para a Lua
comer sobremesa antes do almoço|dar nome para uma planta|falar com os bichos|ganhar um concurso de careta
acordar com o cabelo mais maluco|usar fantasia fora do carnaval|esconder-se e ninguém achar|inventar uma dança nova
rir da própria piada|domar um dragão|encontrar um tesouro e perder o mapa|comer dez brigadeiros seguidos|virar super-herói atrapalhado
passar o dia inteiro de pijama|colecionar coisas esquisitas|ganhar uma corrida de saco|ter medo de galinha
`.split(/[|\n]/).map((x) => x.trim()).filter(Boolean);
