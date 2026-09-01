/**
 * Aleatoriedade com semente.
 *
 * Nenhuma partida usa `Math.random()`. Toda sorte — qual problema cai, qual
 * evento dispara, quando o bot resolve — sai de uma semente guardada no log da
 * partida.
 *
 * Isso não é preciosismo: é o que permite **reproduzir uma partida inteira** a
 * partir do log. Quando alguém reclamar que "o evento me ferrou", dá para
 * rodar de novo, quadro a quadro, e mostrar exatamente o que aconteceu. Um
 * sistema competitivo que não consegue se explicar perde a confiança do jogador
 * na primeira derrota estranha.
 */

/** Gerador mulberry32: rápido, pequeno, e com sequência estável entre máquinas. */
export function criarAleatorio(semente: number): () => number {
  let estado = semente >>> 0;

  return function proximo(): number {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Sorte {
  /** Real em [0, 1). */
  readonly real: () => number;
  /** Inteiro em [minimo, maximo]. */
  readonly inteiro: (minimo: number, maximo: number) => number;
  /** Um item da lista. */
  readonly escolher: <T>(itens: readonly T[]) => T;
  /** `true` com probabilidade `p`. */
  readonly chance: (p: number) => boolean;
  /** Embaralha uma cópia da lista. */
  readonly embaralhar: <T>(itens: readonly T[]) => T[];
  /** Escolha ponderada: quem tem peso maior sai mais. */
  readonly ponderado: <T>(itens: readonly T[], peso: (item: T) => number) => T;
}

export function criarSorte(semente: number): Sorte {
  const proximo = criarAleatorio(semente);

  const inteiro = (minimo: number, maximo: number): number =>
    minimo + Math.floor(proximo() * (maximo - minimo + 1));

  const escolher = <T>(itens: readonly T[]): T => {
    if (itens.length === 0) throw new Error('não dá para escolher de uma lista vazia');
    return itens[inteiro(0, itens.length - 1)] as T;
  };

  const embaralhar = <T>(itens: readonly T[]): T[] => {
    const copia = [...itens];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = inteiro(0, i);
      [copia[i], copia[j]] = [copia[j] as T, copia[i] as T];
    }
    return copia;
  };

  const ponderado = <T>(itens: readonly T[], peso: (item: T) => number): T => {
    const total = itens.reduce((soma, item) => soma + Math.max(0, peso(item)), 0);
    if (total <= 0) return escolher(itens);

    let sorteado = proximo() * total;
    for (const item of itens) {
      sorteado -= Math.max(0, peso(item));
      if (sorteado <= 0) return item;
    }
    return itens[itens.length - 1] as T;
  };

  return {
    real: proximo,
    inteiro,
    escolher,
    chance: (p) => proximo() < p,
    embaralhar,
    ponderado,
  };
}

/** Semente legível, do tipo que dá para ditar por voz numa live: `7F2A-91C4`. */
export function sementeLegivel(semente: number): string {
  const texto = (semente >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `${texto.slice(0, 4)}-${texto.slice(4)}`;
}
