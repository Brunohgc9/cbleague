/**
 * Operações sobre grade de pixels.
 *
 * Existem porque desenhar à mão o que dá para calcular é como se erra em pixel
 * art: um contorno deslocado de 55×8 escrito caractere a caractere tem um furo
 * em algum lugar, e ninguém acha. Aqui o desenho é a silhueta; o contorno, a
 * sombra e a composição saem de função.
 */
import type { Grade } from './Sprite.js';

const VAZIO = new Set(['.', ' ']);

const ler = (grade: Grade, x: number, y: number): string => {
  const linha = grade[y];
  if (linha === undefined) return '.';
  return linha[x] ?? '.';
};

const larguraDe = (grade: Grade): number =>
  grade.reduce((maior, linha) => Math.max(maior, linha.length), 0);

/** Normaliza para retângulo cheio — nenhuma operação precisa pensar em linha curta. */
export function retangular(grade: Grade): Grade {
  const w = larguraDe(grade);
  return grade.map((linha) => linha.padEnd(w, '.'));
}

/**
 * Contorno deslocado: uma cópia da silhueta atrás e para o lado, na cor dada.
 *
 * É o truque do logo do LazyVim — a letra ganha volume sem nenhuma sombra
 * borrada, porque a "sombra" também é feita de pixels inteiros.
 */
export function comContorno(grade: Grade, cor: string, dx = 1, dy = 1): Grade {
  const base = retangular(grade);
  const w = larguraDe(base) + Math.max(0, dx);
  const h = base.length + Math.max(0, dy);
  const saida: string[] = [];

  for (let y = 0; y < h; y += 1) {
    let linha = '';
    for (let x = 0; x < w; x += 1) {
      const proprio = ler(base, x, y);
      if (!VAZIO.has(proprio)) {
        linha += proprio;
        continue;
      }
      const atras = ler(base, x - dx, y - dy);
      linha += VAZIO.has(atras) ? '.' : cor;
    }
    saida.push(linha);
  }

  return saida;
}

/**
 * Contorno fechado, nos oito vizinhos.
 *
 * Serve para descolar o sprite do fundo quando os dois têm luminosidade
 * parecida — o problema clássico de personagem verde em floresta verde.
 */
export function contornar(grade: Grade, cor: string): Grade {
  const base = retangular(grade);
  const w = larguraDe(base) + 2;
  const saida: string[] = [];

  for (let y = 0; y < base.length + 2; y += 1) {
    let linha = '';
    for (let x = 0; x < w; x += 1) {
      const proprio = ler(base, x - 1, y - 1);
      if (!VAZIO.has(proprio)) {
        linha += proprio;
        continue;
      }
      let vizinho = false;
      for (let oy = -1; oy <= 1 && !vizinho; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          if (ox === 0 && oy === 0) continue;
          if (!VAZIO.has(ler(base, x - 1 + ox, y - 1 + oy))) {
            vizinho = true;
            break;
          }
        }
      }
      linha += vizinho ? cor : '.';
    }
    saida.push(linha);
  }

  return saida;
}

/** Compõe `topo` sobre `base` na posição dada. Pixel vazio do topo não apaga. */
export function sobrepor(base: Grade, topo: Grade, dx: number, dy: number): Grade {
  const fundo = retangular(base);
  return fundo.map((linha, y) =>
    linha
      .split('')
      .map((ch, x) => {
        const acima = ler(topo, x - dx, y - dy);
        return VAZIO.has(acima) ? ch : acima;
      })
      .join(''),
  );
}

/**
 * A passada de luz: silhueta entra, volume sai.
 *
 * Desenhar sombra à mão é onde o pixel art amador morre — cada sprite recebe
 * uma iluminação um pouco diferente e o conjunto perde unidade. Aqui a
 * silhueta é a única coisa desenhada, e o volume é **calculado** com a mesma
 * convenção do produto inteiro: luz vindo de cima e da esquerda.
 *
 * A regra, em ordem:
 *
 * - encostou no vazio → `0`, o contorno;
 * - segunda fileira a partir do topo **e** da esquerda → `4`, o brilho da quina;
 * - segunda fileira a partir do topo → `3`, a face que recebe luz;
 * - segunda fileira acima do fundo → `1`, a face que a perde;
 * - o resto → `2`, a cor cheia.
 *
 * Vale para qualquer forma: escudo, bloco, moeda ou personagem saem coerentes
 * entre si sem ninguém combinar nada.
 */
export function iluminar(silhueta: Grade, aceso = '#'): Grade {
  const base = retangular(silhueta);
  const on = (x: number, y: number): boolean => ler(base, x, y) === aceso;

  return base.map((linha, y) =>
    linha
      .split('')
      .map((_, x) => {
        if (!on(x, y)) return '.';
        if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) return '0';

        const topo = !on(x, y - 2);
        const esquerda = !on(x - 2, y);
        if (topo && esquerda) return '4';
        if (topo) return '3';
        if (!on(x, y + 2)) return '1';
        if (esquerda) return '3';
        return '2';
      })
      .join(''),
  );
}

/**
 * Dithering em xadrez: alterna dois tons numa faixa de linhas.
 *
 * É como o pixel art faz degradê sem inventar cor nova — e é o que dá à cena
 * a sensação de profundidade atmosférica sem sair da rampa de cinco degraus.
 */
export function pontilhar(grade: Grade, de: string, para: string, deY: number, ateY: number): Grade {
  return retangular(grade).map((linha, y) => {
    if (y < deY || y > ateY) return linha;
    return linha
      .split('')
      .map((ch, x) => (ch === de && (x + y) % 2 === 0 ? para : ch))
      .join('');
  });
}

/**
 * Recorta: onde a máscara tem `marca`, o pixel some.
 *
 * O contrário de `sobrepor`. Serve para lascar — o bloco que se parte no Trick
 * Towers perde pedaço de verdade, não ganha pedaço escuro por cima.
 */
export function recortar(base: Grade, mascara: Grade, marca = '#'): Grade {
  return retangular(base).map((linha, y) =>
    linha
      .split('')
      .map((ch, x) => (ler(mascara, x, y) === marca ? '.' : ch))
      .join(''),
  );
}

/** Espelha na horizontal — meio sprite desenhado, sprite inteiro entregue. */
export function espelhar(grade: Grade): Grade {
  return retangular(grade).map((linha) => linha.split('').reverse().join(''));
}

/** Empilha grades na horizontal, com um vão de `vao` pixels entre elas. */
export function lado(grades: readonly Grade[], vao = 1): Grade {
  const cheias = grades.map(retangular);
  const altura = cheias.reduce((maior, g) => Math.max(maior, g.length), 0);
  const saida: string[] = [];

  for (let y = 0; y < altura; y += 1) {
    saida.push(
      cheias
        .map((g) => g[y] ?? '.'.repeat(larguraDe(g)))
        .join('.'.repeat(vao)),
    );
  }

  return saida;
}

/**
 * Fonte de bitmap 6×7, traço de 2px.
 *
 * Só maiúsculas e dígitos: é a fonte do logo e dos títulos de tela, não uma
 * fonte de corpo de texto. Quem precisa de prosa usa a JetBrains Mono.
 */
export const FONTE: Readonly<Record<string, Grade>> = {
  A: ['.####.', '##..##', '##..##', '######', '##..##', '##..##', '##..##'],
  B: ['#####.', '##..##', '##..##', '#####.', '##..##', '##..##', '#####.'],
  C: ['.####.', '##..##', '##....', '##....', '##....', '##..##', '.####.'],
  D: ['#####.', '##..##', '##..##', '##..##', '##..##', '##..##', '#####.'],
  E: ['######', '##....', '##....', '#####.', '##....', '##....', '######'],
  F: ['######', '##....', '##....', '#####.', '##....', '##....', '##....'],
  G: ['.####.', '##..##', '##....', '##.###', '##..##', '##..##', '.####.'],
  H: ['##..##', '##..##', '##..##', '######', '##..##', '##..##', '##..##'],
  I: ['######', '..##..', '..##..', '..##..', '..##..', '..##..', '######'],
  J: ['..####', '....##', '....##', '....##', '##..##', '##..##', '.####.'],
  K: ['##..##', '##.##.', '####..', '###...', '####..', '##.##.', '##..##'],
  L: ['##....', '##....', '##....', '##....', '##....', '##....', '######'],
  M: ['##..##', '######', '######', '##.###', '##..##', '##..##', '##..##'],
  N: ['##..##', '###.##', '######', '######', '##.###', '##..##', '##..##'],
  O: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  P: ['#####.', '##..##', '##..##', '#####.', '##....', '##....', '##....'],
  Q: ['.####.', '##..##', '##..##', '##..##', '##.###', '##.##.', '.##.##'],
  R: ['#####.', '##..##', '##..##', '#####.', '####..', '##.##.', '##..##'],
  S: ['.#####', '##....', '##....', '.####.', '....##', '....##', '#####.'],
  T: ['######', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..'],
  U: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  V: ['##..##', '##..##', '##..##', '##..##', '##..##', '.####.', '..##..'],
  W: ['##..##', '##..##', '##..##', '##.###', '######', '######', '##..##'],
  X: ['##..##', '##..##', '.####.', '..##..', '.####.', '##..##', '##..##'],
  Y: ['##..##', '##..##', '.####.', '..##..', '..##..', '..##..', '..##..'],
  Z: ['######', '....##', '...##.', '..##..', '.##...', '##....', '######'],
  '0': ['.####.', '##..##', '##.###', '######', '###.##', '##..##', '.####.'],
  '1': ['..##..', '.###..', '..##..', '..##..', '..##..', '..##..', '######'],
  '2': ['.####.', '##..##', '....##', '..###.', '.##...', '##....', '######'],
  '3': ['#####.', '....##', '....##', '.####.', '....##', '....##', '#####.'],
  '4': ['##..##', '##..##', '##..##', '######', '....##', '....##', '....##'],
  '5': ['######', '##....', '#####.', '....##', '....##', '##..##', '.####.'],
  '6': ['.####.', '##....', '##....', '#####.', '##..##', '##..##', '.####.'],
  '7': ['######', '....##', '...##.', '..##..', '.##...', '.##...', '.##...'],
  '8': ['.####.', '##..##', '##..##', '.####.', '##..##', '##..##', '.####.'],
  '9': ['.####.', '##..##', '##..##', '.#####', '....##', '....##', '.####.'],
  ' ': ['......', '......', '......', '......', '......', '......', '......'],
  '.': ['......', '......', '......', '......', '......', '..##..', '..##..'],
  ':': ['......', '..##..', '..##..', '......', '..##..', '..##..', '......'],
  '-': ['......', '......', '......', '.####.', '......', '......', '......'],
};

/** Escreve uma palavra na fonte de bitmap. Caractere sem desenho vira espaço. */
export function escrever(texto: string, vao = 1): Grade {
  const letras = texto
    .toUpperCase()
    .split('')
    .map((ch) => FONTE[ch] ?? FONTE[' '] ?? []);
  return lado(letras, vao);
}
