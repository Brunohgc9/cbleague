/**
 * Ranks, divisões e pontos de liga.
 *
 * Duas regras que separam um ranking em que se confia de um que se ignora:
 *
 * 1. **O rating é a verdade; o rank é a tradução.** Glicko-2 decide, a faixa
 *    só traduz o número para algo que dá para dizer em voz alta ("subi para
 *    Ouro II"). Nunca o contrário.
 * 2. **Nada é secreto.** Cada partida devolve quanto mudou e por quê. Um
 *    jogador precisa conseguir auditar a própria pontuação — se ele não
 *    consegue explicar por que caiu, ele vai acreditar que o sistema é injusto,
 *    e nesse ponto ele já está certo.
 */

export type Faixa =
  | 'ferro'
  | 'bronze'
  | 'prata'
  | 'ouro'
  | 'platina'
  | 'diamante'
  | 'mestre'
  | 'grao-mestre'
  | 'desafiante';

export interface DefinicaoDeFaixa {
  readonly id: Faixa;
  readonly nome: string;
  /** Rating mínimo para entrar na faixa. */
  readonly minimo: number;
  /** Faixas altas não têm divisão: em Mestre para cima é só rating. */
  readonly divisoes: number;
  /** Cor semântica, resolvida em token pela UI. */
  readonly cor: 'idle' | 'bronze' | 'prata' | 'ouro' | 'read' | 'visited' | 'swap' | 'compare';
}

export const FAIXAS: readonly DefinicaoDeFaixa[] = [
  { id: 'ferro', nome: 'Ferro', minimo: 0, divisoes: 3, cor: 'idle' },
  { id: 'bronze', nome: 'Bronze', minimo: 900, divisoes: 3, cor: 'bronze' },
  { id: 'prata', nome: 'Prata', minimo: 1150, divisoes: 3, cor: 'prata' },
  { id: 'ouro', nome: 'Ouro', minimo: 1400, divisoes: 3, cor: 'ouro' },
  { id: 'platina', nome: 'Platina', minimo: 1650, divisoes: 3, cor: 'read' },
  { id: 'diamante', nome: 'Diamante', minimo: 1900, divisoes: 3, cor: 'visited' },
  { id: 'mestre', nome: 'Mestre', minimo: 2150, divisoes: 1, cor: 'swap' },
  { id: 'grao-mestre', nome: 'Grão-mestre', minimo: 2350, divisoes: 1, cor: 'swap' },
  { id: 'desafiante', nome: 'Desafiante', minimo: 2550, divisoes: 1, cor: 'compare' },
];

export interface Rank {
  readonly faixa: DefinicaoDeFaixa;
  /** 1 é a divisão mais alta da faixa (Ouro I é melhor que Ouro III). */
  readonly divisao: number;
  /** Progresso dentro da divisão, 0 a 100. */
  readonly pontos: number;
  /** Rótulo pronto: "Ouro II" ou "Mestre". */
  readonly rotulo: string;
}

/**
 * Traduz rating em rank. Puro e sem estado: dois clientes que recebam o mesmo
 * rating mostram exatamente o mesmo rótulo, sem precisar sincronizar nada.
 */
export function rankDoRating(rating: number): Rank {
  const faixa =
    [...FAIXAS].reverse().find((f) => rating >= f.minimo) ?? (FAIXAS[0] as DefinicaoDeFaixa);
  const indice = FAIXAS.indexOf(faixa);
  const proxima = FAIXAS[indice + 1];
  const teto = proxima?.minimo ?? faixa.minimo + 250;

  const progresso = Math.min(0.999, Math.max(0, (rating - faixa.minimo) / (teto - faixa.minimo)));

  if (faixa.divisoes === 1) {
    return {
      faixa,
      divisao: 1,
      pontos: Math.round(progresso * 100),
      rotulo: faixa.nome,
    };
  }

  const fatia = 1 / faixa.divisoes;
  const dentro = Math.floor(progresso / fatia);
  const divisao = faixa.divisoes - dentro; // III é o começo da faixa, I o topo

  return {
    faixa,
    divisao,
    pontos: Math.round(((progresso - dentro * fatia) / fatia) * 100),
    rotulo: `${faixa.nome} ${'I'.repeat(divisao)}`,
  };
}

/** Diferença entre dois ranks, para anunciar promoção e rebaixamento. */
export interface MudancaDeRank {
  readonly subiu: boolean;
  readonly desceu: boolean;
  readonly de: Rank;
  readonly para: Rank;
}

export function compararRanks(ratingAntes: number, ratingDepois: number): MudancaDeRank {
  const de = rankDoRating(ratingAntes);
  const para = rankDoRating(ratingDepois);

  const posicao = (r: Rank): number => FAIXAS.indexOf(r.faixa) * 10 + (10 - r.divisao);

  return {
    de,
    para,
    subiu: posicao(para) > posicao(de),
    desceu: posicao(para) < posicao(de),
  };
}
