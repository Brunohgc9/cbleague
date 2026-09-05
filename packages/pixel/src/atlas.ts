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
