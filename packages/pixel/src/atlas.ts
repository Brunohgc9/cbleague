/**
 * O atlas — os desenhos.
 *
 * Nenhum hex aqui. Todo pixel aponta para um degrau de uma rampa do tema, então
 * o mesmo sprite serve `storm`, `night`, `moon` e `day` sem uma segunda arte.
 *
 * ── Como um sprite nasce ───────────────────────────────────────────────────
 * Desenha-se a **silhueta** — só `#` e vazio — e `iluminar` calcula o volume.
 * Sombrear à mão é onde o pixel art amador morre: cada sprite acaba com uma
 * iluminação ligeiramente diferente e o conjunto perde unidade. Aqui a luz vem
 * de cima e da esquerda em todo lugar, porque vem da mesma função.
 *
 * A exceção é o personagem. Personagem tem material demais no mesmo corpo —
 * cabelo, pele, camisa, calça — e merece mão. Ali cada caractere é um material.
 *
 * ── Por que forma, e não só cor ────────────────────────────────────────────
 * Os nove escudos têm nove **emblemas diferentes**. Um jogador daltônico
 * precisa distinguir Ouro de Platina, e "é o dourado" não é resposta. A mesma
 * regra que faz o vetor ordenado ter hachura além de verde.
 */
import type { Animado, Desenho, Grade, Paleta } from './Sprite.js';
import { comContorno, escrever, iluminar, recortar, sobrepor } from './grade.js';

const cor = (material: string, degrau: number): string => `var(--sp-${material}-${degrau})`;

/** Os cinco degraus de um material, nos caracteres `0`–`4`. */
const rampa = (material: string): Paleta => ({
  '0': cor(material, 0),
  '1': cor(material, 1),
  '2': cor(material, 2),
  '3': cor(material, 3),
  '4': cor(material, 4),
});

/* ── Logo ─────────────────────────────────────────────────────────────────── */

/**
 * `CBLEAGUE` em blocos, com o contorno deslocado que dá volume sem sombra.
 *
 * É o gesto do logo do LazyVim: a "sombra" é feita dos mesmos pixels inteiros
 * que a letra, um passo abaixo e à direita. Nada de blur — o terminal não tem
 * profundidade de campo.
 */
export const LOGO: Desenho = {
  grade: comContorno(escrever('CBLEAGUE'), '0', 1, 1),
  paleta: { '#': cor('ceu', 2), '0': cor('ceu', 0) },
};

/** O mesmo tratamento para qualquer palavra — títulos de tela usam isto. */
export function titulo(texto: string, material = 'ceu'): Desenho {
  return {
    grade: comContorno(escrever(texto), '0', 1, 1),
    paleta: { '#': cor(material, 2), '0': cor(material, 0) },
  };
}

/* ── Escudos de rank ──────────────────────────────────────────────────────── */

/** A silhueta comum. O volume sai da passada de luz, não da mão. */
const SILHUETA_ESCUDO: Grade = [
  '.############.',
  '##############',
  '##############',
  '##############',
  '##############',
  '##############',
  '##############',
  '##############',
  '.############.',
  '.############.',
  '..##########..',
  '...########...',
  '....######....',
  '.....####.....',
  '......##......',
];

const ESCUDO: Grade = iluminar(SILHUETA_ESCUDO);

/**
 * Emblemas 8×7. `e` é o brilho do metal; `f`, a sombra dentro do emblema.
 *
 * Foram 6×6 na primeira versão e não deu: coroa não cabe em seis pixels, sai
 * um borrão. O escudo tem doze pixels de largura útil — dá para gastar oito.
 */
const EMBLEMAS: Readonly<Record<string, Grade>> = {
  // Ferro: uma barra. O rank de quem acabou de chegar não tem ornamento.
  ferro: ['........', '........', '.eeeeee.', '.ffffff.', '........', '........', '........'],
  // Bronze: duas barras.
  bronze: ['........', '.eeeeee.', '.ffffff.', '........', '.eeeeee.', '.ffffff.', '........'],
  // Prata: losango vazado.
  prata: ['...ee...', '..e..e..', '.e....e.', 'e......e', '.e....e.', '..e..e..', '...ee...'],
  // Ouro: estrela cheia.
  ouro: ['...ee...', '..eeee..', 'eeeeeeee', '.eeeeee.', '..eeee..', '..e..e..', '.e....e.'],
  // Platina: a mesma estrela, com asas.
  platina: ['...ee...', '..eeee..', 'eeeeeeee', '.eeeeee.', 'e.eeee.e', 'e.e..e.e', '.e....e.'],
  // Diamante: gema facetada, com as faces de baixo na sombra.
  diamante: ['.eeeeee.', 'eeeeeeee', 'effffffe', '.ffffff.', '..ffff..', '...ff...', '........'],
  // Mestre: coroa.
  mestre: ['e..ee..e', 'e.eeee.e', 'eeeeeeee', 'eeeeeeee', 'effffffe', '.eeeeee.', '........'],
  // Grão-mestre: a coroa ganha a joia do meio.
  'grao-mestre': ['...ee...', 'e.eeee.e', 'eeeeeeee', 'eeffffee', 'effffffe', '.eeeeee.', '........'],
  // Desafiante: chama, com o miolo escavado. É o único assimétrico, de propósito.
  desafiante: ['...ee...', '..eeee..', '..effe..', '.eeffee.', 'eeeffeee', '.eeeeee.', '..eeee..'],
};

/** Faixa → material da rampa. Nove matizes distintos, nenhum vizinho parecido. */
const MATERIAL_DA_FAIXA: Readonly<Record<string, string>> = {
  ferro: 'pedra',
  bronze: 'madeira',
  prata: 'gelo',
  ouro: 'ouro',
  platina: 'agua',
  diamante: 'ceu',
  mestre: 'joia',
  'grao-mestre': 'sangue',
  desafiante: 'fogo',
};

/**
 * O escudo de uma faixa.
 *
 * Devolve o escudo de Ferro para faixa desconhecida em vez de estourar: um id
 * de rank vindo do servidor não pode derrubar a tela de perfil.
 */
export function escudo(faixa: string): Desenho {
  const material = MATERIAL_DA_FAIXA[faixa] ?? 'pedra';
  const emblema = EMBLEMAS[faixa] ?? EMBLEMAS['ferro'] ?? [];

  return {
    grade: sobrepor(ESCUDO, emblema, 3, 2),
    paleta: {
      ...rampa(material),
      // O emblema é sempre o topo e o pé da rampa: precisa saltar do metal
      // atrás dele em qualquer uma das nove cores.
      e: cor(material, 4),
      f: cor(material, 0),
    },
  };
}

export const FAIXAS_COM_ESCUDO: readonly string[] = Object.keys(MATERIAL_DA_FAIXA);

/* ── Peças do Trick Towers ────────────────────────────────────────────────── */

const TIJOLO: Grade = iluminar([
  '################',
  '################',
  '################',
  '################',
  '################',
  '################',
  '################',
  '################',
]);

/**
 * Os três estados de um bloco da torre.
 *
 * A rachadura é **desenhada**, não pintada de outra cor: numa partida a torre
 * do adversário está do outro lado da tela e pequena, e "ficou mais escuro"
 * não se lê a essa distância. Rachou tem que ter forma de rachadura.
 */
export const BLOCO_INTEIRO: Desenho = { grade: TIJOLO, paleta: rampa('pedra') };

export const BLOCO_RACHADO: Desenho = {
  grade: sobrepor(
    TIJOLO,
    [
      '......x.........',
      '.....x..........',
      '......x.........',
      '.......x........',
      '......x.........',
      '.......x........',
      '........x.......',
      '.......x........',
    ],
    0,
    0,
  ),
  paleta: { ...rampa('madeira'), x: cor('madeira', 0) },
};

export const BLOCO_CAINDO: Desenho = {
  grade: sobrepor(
    // Primeiro lasca — o bloco perde pedaço de verdade —, depois racha.
    recortar(TIJOLO, [
      '##....##.....##.',
      '#..............#',
      '................',
      '................',
      '................',
      '#..............#',
      '#.....#.......##',
      '##...###....####',
    ]),
    // Fissura que se ramifica: é isso que separa "rachou" de "vai partir".
    [
      '......x.........',
      '......x...x.....',
      '.....x....x.....',
      '....xx...x......',
      '...x....x.......',
      '..x....x........',
      '.x....x.........',
      'x.....x.........',
    ],
    0,
    0,
  ),
  paleta: { ...rampa('sangue'), x: cor('sangue', 0) },
};

/* ── Ícones de jogo ───────────────────────────────────────────────────────── */

/** Duelo rápido: duas lâminas cruzadas. */
export const ESPADAS: Desenho = {
  grade: iluminar([
    '##........##',
    '###......###',
    '.###....###.',
    '..###..###..',
    '...######...',
    '....####....',
    '....####....',
    '...######...',
    '..###..###..',
    '.###....###.',
    '###......###',
    '##........##',
  ]),
  paleta: rampa('gelo'),
};

/** Maratona: ampulheta. A areia embaixo é o degrau quente. */
export const AMPULHETA: Desenho = {
  grade: sobrepor(
    iluminar([
      '##########',
      '##########',
      '.########.',
      '..######..',
      '...####...',
      '...####...',
      '..######..',
      '.########.',
      '##########',
      '##########',
    ]),
    ['..........', '..........', '..........', '..........', '..........',
     '....ss....', '...ssss...', '..ssssss..', '.ssssssss.', '..........'],
    0,
    0,
  ),
  paleta: { ...rampa('gelo'), s: cor('ouro', 2) },
};

/** Bot: o adversário que não é gente. Olhos acesos, boca de traço. */
export const BOT: Desenho = {
  grade: sobrepor(
    iluminar([
      '.....##.....',
      '.....##.....',
      '.##########.',
      '############',
      '############',
      '############',
      '############',
      '############',
      '############',
      '.##########.',
      '...##..##...',
      '...##..##...',
    ]),
    ['............', '............', '............', '............',
     '...e....e...', '...e....e...', '............', '...eeeeee...'],
    0,
    0,
  ),
  paleta: { ...rampa('pedra'), e: cor('gelo', 2) },
};

/* ── Personagem ───────────────────────────────────────────────────────────── */

/**
 * O jogador.
 *
 * Feito à mão, e é a única coisa aqui que é. Um corpo tem cabelo, pele, camisa
 * e calça no mesmo sprite de 12×16, e a passada de luz automática só conhece um
 * material por vez. Personagem é onde vale gastar o desenho.
 *
 * A camisa é vermelha de propósito: numa tela inteira em azul-acinzentado, o
 * único ponto quente é onde a pessoa está.
 */
export const HEROI: Desenho = {
  grade: [
    '....0000....',
    '...0HHHH0...',
    '..0HHHHHH0..',
    '..0Hpppph0..',
    '..0popopp0..',
    '..0pppppp0..',
    '...0pppp0...',
    '..0CCCCCC0..',
    '.0pCCCCCCp0.',
    '.0pCCCCCCp0.',
    '.00CCCCCC00.',
    '..0cccccc0..',
    '..0BB00BB0..',
    '..0BB..BB0..',
    '..0BB..BB0..',
    '..0zz..zz0..',
  ],
  paleta: {
    '0': cor('pedra', 0),
    H: cor('madeira', 1),
    h: cor('madeira', 0),
    p: cor('madeira', 3),
    o: cor('pedra', 0),
    C: cor('sangue', 2),
    c: cor('sangue', 1),
    B: cor('ceu', 1),
    z: cor('madeira', 0),
  },
};

/* ── Cenário ──────────────────────────────────────────────────────────────── */

/** Tufo de mato. Três alturas para a linha do chão não ficar de régua. */
export const TUFO: Desenho = {
  grade: iluminar([
    '..#....#....',
    '.##..#.##.#.',
    '.##.#####.##',
    '############',
  ]),
  paleta: rampa('folha'),
};

/** Tábua do píer, com os dois pregos. */
export const TABUA: Desenho = {
  grade: sobrepor(
    iluminar(['################', '################', '################', '################']),
    ['.n............n.', '................', '................', '.n............n.'],
    0,
    0,
  ),
  paleta: { ...rampa('madeira'), n: cor('madeira', 0) },
};

/** Água, dois quadros: o brilho anda um pixel e a superfície respira. */
export const AGUA: Animado = {
  quadros: [
    ['2222222222222222', '2232222232222322', '2222222222222222', '1111111111111111'],
    ['2222222222222222', '2222232222232223', '2222222222222222', '1111111111111111'],
  ],
  paleta: rampa('agua'),
  ritmo: 620,
};

/* ── Animados ─────────────────────────────────────────────────────────────── */

/** Moeda, quatro quadros: gira sobre o próprio eixo. */
export const MOEDA: Animado = {
  quadros: [
    iluminar(['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..']),
    iluminar(['...##...', '..####..', '..####..', '..####..', '..####..', '..####..', '..####..', '...##...']),
    iluminar(['........', '...##...', '...##...', '...##...', '...##...', '...##...', '...##...', '........']),
    iluminar(['...##...', '..####..', '..####..', '..####..', '..####..', '..####..', '..####..', '...##...']),
  ],
  paleta: rampa('ouro'),
  ritmo: 140,
};

/** Chama, três quadros, com o miolo quente. Anima o topo do ranking. */
const nucleo = (g: Grade): Grade =>
  sobrepor(g, ['........', '........', '........', '...q....', '...qq...', '..qqq...', '..qq....', '........'], 0, 0);

export const CHAMA: Animado = {
  quadros: [
    nucleo(iluminar(['...##...', '..####..', '..####..', '.######.', '.######.', '########', '########', '.######.'])),
    nucleo(iluminar(['....##..', '...####.', '..####..', '.######.', '.######.', '########', '########', '.######.'])),
    nucleo(iluminar(['..##....', '.####...', '..####..', '.######.', '.######.', '########', '########', '.######.'])),
  ],
  paleta: { ...rampa('fogo'), q: cor('sangue', 2) },
  ritmo: 110,
};

/** Cursor de terminal — o mesmo bloco que pisca no LazyVim. */
export const CURSOR: Animado = {
  quadros: [['2222', '2222', '2222', '2222'], ['....', '....', '....', '....']],
  paleta: rampa('ceu'),
  ritmo: 530,
};

/* ── Estruturas de dados ──────────────────────────────────────────────────── */

/**
 * Um ícone por estrutura, 12×12, para a árvore do catálogo.
 *
 * Aqui a `iluminar` não serve: a doze pixels o bisel vira sujeira, e o que
 * precisa aparecer é a **forma da estrutura**, não o volume dela. Então são
 * chapados, de um tom só, e o que distingue é o desenho — três células em fila
 * é array, três nós com uma aresta fechando embaixo é grafo, e assim por
 * diante. Cor ajuda; forma decide.
 */
const DESENHO_DA_ESTRUTURA: Readonly<Record<string, readonly string[]>> = {
  // Fila de células — o vetor.
  array: [
    '............', '............', '............', '............',
    '000000000000', '022002200220', '022002200220', '000000000000',
    '............', '............', '............', '............',
  ],
  // Raiz e dois filhos, ligados por diagonais.
  'árvore': [
    '.....22.....', '....2222....', '....2222....', '.....22.....',
    '...2....2...', '..2......2..', '.2........2.', '2222....2222',
    '2222....2222', '............', '............', '............',
  ],
  // O mesmo triângulo, com a aresta de baixo fechando o ciclo: grafo não
  // tem raiz, e é a aresta que diz isso.
  grafo: [
    '....2222....', '....2222....', '...2....2...', '..2......2..',
    '.2........2.', '2222....2222', '2222....2222', '..22222222..',
    '............', '............', '............', '............',
  ],
  // Caixas enfiadas num fio.
  'lista ligada': [
    '............', '............', '............', '222.222.222.',
    '22222222222.', '222.222.222.', '............', '............',
    '............', '............', '............', '............',
  ],
  // Baldes com correntes de comprimentos diferentes — a colisão desenhada.
  'hash map': [
    '............', '222.222.....', '............', '222.222.222.',
    '............', '222.........', '............', '222.222.222.',
    '............', '............', '............', '............',
  ],
  // Grade três por três.
  matriz: [
    '............', '............', '222.222.222.', '222.222.222.',
    '............', '222.222.222.', '222.222.222.', '............',
    '222.222.222.', '222.222.222.', '............', '............',
  ],
  // Quadros que afundam: cada nível entra um degrau.
  'recursão': [
    '............', '222222222222', '............', '..2222222222',
    '............', '....22222222', '............', '......222222',
    '............', '............', '............', '............',
  ],
  // Quadros empilhados, sem indentação — a pilha não afunda, ela cresce.
  'pilha de chamadas': [
    '............', '............', '222222222222', '............',
    '222222222222', '............', '222222222222', '............',
    '............', '............', '............', '............',
  ],
};

/** Estrutura → material. Oito matizes, nenhum vizinho parecido. */
const MATERIAL_DA_ESTRUTURA: Readonly<Record<string, string>> = {
  array: 'ceu',
  'árvore': 'folha',
  grafo: 'joia',
  'lista ligada': 'gelo',
  'hash map': 'ouro',
  matriz: 'agua',
  'recursão': 'sangue',
  'pilha de chamadas': 'madeira',
};

/** As estruturas que têm ícone, na ordem em que viram pasta no catálogo. */
export const ESTRUTURAS: readonly string[] = Object.keys(DESENHO_DA_ESTRUTURA);

/**
 * O ícone de uma estrutura.
 *
 * Estrutura sem desenho devolve o de `array` em vez de estourar: o catálogo
 * cresce e um algoritmo novo não pode derrubar a tela por chegar com uma
 * etiqueta que este arquivo ainda não conhece.
 */
export function estrutura(nome: string): Desenho {
  const grade = DESENHO_DA_ESTRUTURA[nome] ?? DESENHO_DA_ESTRUTURA['array'] ?? [];
  const material = MATERIAL_DA_ESTRUTURA[nome] ?? 'ceu';
  return {
    grade,
    paleta: { '0': cor(material, 0), '2': cor(material, 2) },
  };
}

/* ── Medalhas ─────────────────────────────────────────────────────────────── */

/**
 * Uma medalha por conquista, 10×10.
 *
 * Eram glifos tipográficos numa caixinha com borda colorida — dez caixinhas
 * coloridas do lado do nome, e a linha do ranking virava um mosaico. Aqui a
 * caixa some e sobra o desenho: a medalha vira **objeto**, não etiqueta.
 *
 * A raridade dá o material, mas a forma é única em cada uma. Duas medalhas do
 * mesmo material precisam continuar distinguíveis, e "é a dourada" não serve
 * quando o jogador tem três douradas.
 */
const DESENHO_DA_MEDALHA: Readonly<Record<string, readonly string[]>> = {
  // Fundador: o losango vazado.
  fundador: [
    '....22....', '...2222...', '..22..22..', '.22....22.', '22......22',
    '.22....22.', '..22..22..', '...2222...', '....22....', '..........',
  ],
  // Desafiante: a seta que aponta para cima, cheia.
  desafiante: [
    '....22....', '....22....', '...2222...', '...2222...', '..222222..',
    '..222222..', '.22222222.', '2222222222', '..........', '..........',
  ],
  // Veterano: três barras — as listras de quem serviu muito tempo.
  'mil-partidas': [
    '..........', '..........', '2222222222', '..........', '2222222222',
    '..........', '2222222222', '..........', '..........', '..........',
  ],
  // Dominante: o canto cheio, escorrendo para baixo.
  dominante: [
    '2222222222', '222222222.', '22222222..', '2222222...', '222222....',
    '22222.....', '2222......', '222.......', '22........', '2.........',
  ],
  // Demolidor: a picareta.
  demolidor: [
    '2222..2222', '.22222222.', '..222222..', '....22....', '....22....',
    '....22....', '....22....', '....22....', '..........', '..........',
  ],
  // Sequência de dez: o raio.
  'combo-dez': [
    '.....222..', '....222...', '...222....', '..222222..', '.....222..',
    '....222...', '...222....', '..222.....', '..........', '..........',
  ],
  // Mil problemas: o somatório.
  'mil-problemas': [
    '2222222222', '2222......', '.222......', '..222.....', '...222....',
    '..222.....', '.222......', '2222......', '2222222222', '..........',
  ],
  // Poliglota: o nó de quatro voltas.
  poliglota: [
    '22......22', '2222..2222', '.22222222.', '..222222..', '..222222..',
    '.22222222.', '2222..2222', '22......22', '..........', '..........',
  ],
  // Primeira vitória: a estrela de quatro pontas.
  'primeira-vitoria': [
    '....22....', '....22....', '...2222...', '.22222222.', '2222222222',
    '.22222222.', '...2222...', '....22....', '....22....', '..........',
  ],
  // Persistente: o anel que volta ao começo.
  persistente: [
    '..222222..', '.22....22.', '22......22', '22........', '22......22',
    '.22....22.', '..222222..', '.....22...', '....222...', '..........',
  ],
};

/** Raridade → material. Quatro degraus de valor, quatro matizes. */
const MATERIAL_DA_RARIDADE: Readonly<Record<string, string>> = {
  lendaria: 'ouro',
  rara: 'joia',
  incomum: 'gelo',
  comum: 'pedra',
};

export const MEDALHAS: readonly string[] = Object.keys(DESENHO_DA_MEDALHA);

/**
 * A medalha de uma conquista.
 *
 * Conquista sem desenho devolve a de primeira vitória: o catálogo de
 * conquistas cresce mais rápido que o atlas, e uma medalha nova não pode
 * derrubar a linha do ranking.
 */
export function medalha(id: string, raridade: string): Desenho {
  const grade = DESENHO_DA_MEDALHA[id] ?? DESENHO_DA_MEDALHA['primeira-vitoria'] ?? [];
  const material = MATERIAL_DA_RARIDADE[raridade] ?? 'pedra';
  return { grade, paleta: { '2': cor(material, 2) } };
}
