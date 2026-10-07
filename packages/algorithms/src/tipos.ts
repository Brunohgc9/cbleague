import type { Json, Trace } from '@cbleague/core';

/**
 * Um algoritmo do catálogo.
 *
 * `fonte` é o código **exibido ao lado da animação**, e os números de linha que
 * o algoritmo emite com `t.line(n)` são as linhas deste texto, 1-indexadas. Se
 * os dois saírem de sincronia, a ligação entre código e desenho aponta para a
 * linha errada — que é pior do que não ter ligação nenhuma.
 */
export type IdDeLinguagem = 'csharp' | 'c' | 'cpp' | 'java' | 'python' | 'javascript';

export type Fontes = Partial<Record<IdDeLinguagem, string>>;

export interface Algoritmo<E extends Json = Json> {
  readonly id: string;
  readonly titulo: string;
  /** Etiquetas de padrão. Servem para agrupar exercícios e para revisão espaçada. */
  readonly padroes: readonly string[];
  readonly complexidade: string;
  readonly estruturas: readonly string[];
  readonly fonte: string;           // mantém para compatibilidade (default: pt-BR)
  readonly fontes?: Fontes;         // novo: código real por linguagem
  readonly entradaPadrao: E;
  /** Roda e devolve o trace. Nunca lança: erro do algoritmo vira `fault`. */
  executar(entrada?: E): Trace;
}

/** Numera as linhas para exibição — o mesmo número que `t.line(n)` emite. */
export function linhasDe(fonte: string): string[] {
  return fonte.replace(/^\n/, '').split('\n');
}
