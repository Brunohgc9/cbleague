/**
 * O roteiro de perguntas de uma lição.
 *
 * Uma pergunta de predição é barata de escrever e cara de repetir. A quinta
 * comparação idêntica do bubble sort não ensina nada que a segunda já não tenha
 * ensinado — mas o *ponto de decisão* continua sendo o mesmo lugar certo para
 * perguntar. As duas coisas se resolvem com um orçamento **por tipo de
 * pergunta**, e não por lição:
 *
 * - o algoritmo pergunta em **todo** ponto de decisão, que é onde a pergunta
 *   ensina, sem o autor ter que escolher a dedo um `if (i === 0 && j === 1)`;
 * - cada *tipo* de pergunta gasta no máximo `orcamento` vezes, então a lição
 *   mostra a variedade inteira antes de repetir qualquer coisa;
 * - um orçamento por tipo, e não um total, impede que a primeira família de
 *   perguntas consuma a cota e a pessoa nunca veja a segunda.
 *
 * ── Por que isso não é "esconder a pergunta" ───────────────────────────────
 * Quem decide se uma pergunta emitida vira pergunta **feita** é o andaime, no
 * motor, olhando o histórico de acertos da pessoa. O orçamento daqui é outra
 * coisa: é sobre o material, não sobre quem estuda. Ele existe para o trace de
 * um bubble sort com 60 elementos não carregar 1.770 perguntas — o que
 * inflaria o arquivo e travaria a lição em vez de ensiná-la.
 */
import type { Tracer } from '@cbleague/core';

export interface Pergunta {
  readonly q: string;
  readonly options: readonly string[];
  readonly answer: number;
  readonly whyWrong?: readonly string[];
}

/** Quantas vezes o mesmo tipo de pergunta pode aparecer numa lição. */
export const ORCAMENTO_PADRAO = 6;

export class Roteiro {
  private readonly gastos = new Map<string, number>();

  constructor(
    private readonly t: Tracer,
    private readonly orcamento: number = ORCAMENTO_PADRAO,
  ) {}

  /**
   * Pergunta num ponto de decisão.
   *
   * `tipo` é a família da pergunta, não o texto dela: "trocam?" é um tipo,
   * "esquerda ou direita?" é outro. Duas perguntas do mesmo tipo com números
   * diferentes continuam sendo a mesma pergunta para quem responde.
   */
  perguntar(tipo: string, pergunta: Pergunta): void {
    const gasto = this.gastos.get(tipo) ?? 0;
    if (gasto >= this.orcamento) return;
    this.gastos.set(tipo, gasto + 1);
    this.t.predict(pergunta);
  }

  /** Quantas perguntas este roteiro já emitiu. Serve para teste e para ADR. */
  get total(): number {
    let soma = 0;
    for (const gasto of this.gastos.values()) soma += gasto;
    return soma;
  }
}

/**
 * Monta o `whyWrong` de uma pergunta de duas opções.
 *
 * Explicação só existe para a opção **errada** — a certa não precisa de defesa,
 * ela precisa do algoritmo seguindo em frente para a pessoa ver que acertou.
 */
export function porqueBinario(
  certa: 0 | 1,
  explicacaoDaErrada: string,
): readonly string[] {
  return certa === 0 ? ['', explicacaoDaErrada] : [explicacaoDaErrada, ''];
}
