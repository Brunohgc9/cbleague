/**
 * Glicko-2 — o rating.
 *
 * Por que não Elo: Elo trata igual quem jogou 3 partidas e quem jogou 300. O
 * jogador novo demora dezenas de partidas para chegar onde deveria estar, e
 * enquanto isso estraga a partida de todo mundo que cruza com ele. Glicko-2
 * carrega um **desvio (RD)** junto do rating: quem é incerto sobe e desce
 * rápido, quem já está estabelecido se mexe pouco. Volatilidade cuida do
 * jogador que muda de patamar de verdade.
 *
 * Função pura, sem I/O, sem relógio, sem aleatoriedade. É o que permite testar
 * exaustivamente e permitir que o jogador **audite a própria pontuação**.
 *
 * Implementação segue Glickman (2013), "Example of the Glicko-2 system".
 */

export interface EstadoDeRating {
  readonly rating: number;
  /** Desvio: quanto o sistema ainda desconfia deste número. */
  readonly rd: number;
  readonly volatilidade: number;
}

export const RATING_INICIAL: EstadoDeRating = {
  rating: 1500,
  rd: 350,
  volatilidade: 0.06,
};

/** Resultado do ponto de vista de quem está sendo avaliado. */
export type Placar = 1 | 0.5 | 0;

export interface Confronto {
  readonly oponente: EstadoDeRating;
  readonly placar: Placar;
}

const ESCALA = 173.7178;
const TAU = 0.5; // freio da volatilidade: menor = mais estável
const EPSILON = 0.000001;

const paraGlicko2 = (e: EstadoDeRating): { mu: number; phi: number; sigma: number } => ({
  mu: (e.rating - 1500) / ESCALA,
  phi: e.rd / ESCALA,
  sigma: e.volatilidade,
});

const g = (phi: number): number => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));

const E = (mu: number, muJ: number, phiJ: number): number =>
  1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));

/**
 * Atualiza o rating depois de um conjunto de confrontos.
 *
 * Sem confrontos, o RD **cresce**: ficar parado aumenta a incerteza, e é assim
 * que quem some por um mês volta com o rating menos travado.
 */
export function atualizarRating(
  jogador: EstadoDeRating,
  confrontos: readonly Confronto[],
): EstadoDeRating {
  const { mu, phi, sigma } = paraGlicko2(jogador);

  if (confrontos.length === 0) {
    return {
      rating: jogador.rating,
      rd: Math.min(350, Math.sqrt(phi * phi + sigma * sigma) * ESCALA),
      volatilidade: jogador.volatilidade,
    };
  }

  let variancia = 0;
  let delta = 0;

  for (const { oponente, placar } of confrontos) {
    const { mu: muJ, phi: phiJ } = paraGlicko2(oponente);
    const esperado = E(mu, muJ, phiJ);
    const peso = g(phiJ);

    variancia += peso * peso * esperado * (1 - esperado);
    delta += peso * (placar - esperado);
  }

  const v = 1 / variancia;
  const deltaEscalado = v * delta;

  // Passo 5 de Glickman: acha a nova volatilidade por bisseção regularizada.
  const a = Math.log(sigma * sigma);
  const f = (x: number): number => {
    const ex = Math.exp(x);
    const numerador = ex * (deltaEscalado * deltaEscalado - phi * phi - v - ex);
    const denominador = 2 * Math.pow(phi * phi + v + ex, 2);
    return numerador / denominador - (x - a) / (TAU * TAU);
  };

  let A = a;
  let B: number;

  if (deltaEscalado * deltaEscalado > phi * phi + v) {
    B = Math.log(deltaEscalado * deltaEscalado - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0 && k < 100) k++;
    B = a - k * TAU;
  }

  let fA = f(A);
  let fB = f(B);
  let voltas = 0;

  while (Math.abs(B - A) > EPSILON && voltas < 200) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);

    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA /= 2;
    }

    B = C;
    fB = fC;
    voltas++;
  }

  const novaSigma = Math.exp(A / 2);
  const phiEstrela = Math.sqrt(phi * phi + novaSigma * novaSigma);
  const novoPhi = 1 / Math.sqrt(1 / (phiEstrela * phiEstrela) + 1 / v);
  const novoMu = mu + novoPhi * novoPhi * delta;

  return {
    rating: Math.round((novoMu * ESCALA + 1500) * 100) / 100,
    rd: Math.round(Math.min(350, novoPhi * ESCALA) * 100) / 100,
    volatilidade: Math.round(novaSigma * 100000) / 100000,
  };
}

/**
 * Probabilidade de vitória — o número que a tela mostra antes da partida.
 * Mostrar isso antes muda a conversa depois: perder de alguém 200 pontos acima
 * deixa de parecer roubo.
 */
export function chanceDeVitoria(jogador: EstadoDeRating, oponente: EstadoDeRating): number {
  const { mu } = paraGlicko2(jogador);
  const { mu: muJ, phi: phiJ } = paraGlicko2(oponente);
  return E(mu, muJ, phiJ);
}

/**
 * O que a partida rendeu, em linguagem de tela.
 * `delta` positivo é ganho; `confianca` cai conforme o sistema aprende quem
 * você é.
 */
export interface ResumoDeRating {
  readonly antes: EstadoDeRating;
  readonly depois: EstadoDeRating;
  readonly delta: number;
  readonly confianca: number;
}

export function resumir(antes: EstadoDeRating, depois: EstadoDeRating): ResumoDeRating {
  return {
    antes,
    depois,
    delta: Math.round((depois.rating - antes.rating) * 10) / 10,
    confianca: Math.round((1 - depois.rd / 350) * 100),
  };
}
