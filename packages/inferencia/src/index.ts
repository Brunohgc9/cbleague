/**
 * `@cbleague/inferencia` — descobre o que o aluno construiu, sem perguntar.
 *
 * Dois eixos, uma disciplina: a resposta vem do que o programa **fez** em
 * tempo de execução, nunca do nome que o programador deu às coisas.
 *
 * - `fotografar` + `inferir` — a forma na memória: lista, árvore, DAG, grafo.
 * - `inferirRecursao` — o percurso: linear, em árvore, mútua, com repetição.
 *
 * Quando a evidência é fraca, a confiança cai e a classe vira `indeterminada`.
 * Ver `docs/adr/ADR-010-inferencia-de-estrutura.md`.
 */
export { fotografar, comoTexto, LIMITES_PADRAO } from './heap.js';
export type { Heap, NoDoHeap, Campo, Especie, Primitivo, LimitesDaFoto } from './heap.js';

export { inferir, classificarGrafo } from './forma.js';
export type { Inferencia, Classe, Familia, Vertice, Aresta } from './forma.js';

export { inferirRecursao } from './recursao.js';

export { instrumentar } from './instrumentar.js';
export type { ResultadoDaInstrumentacao } from './instrumentar.js';

export { executar } from './executar.js';
export { melhorForma } from './melhor.js';

export { inferirDoTrace, eventosDePilhaDoTrace } from './deTrace.js';
export type { MelhorForma } from './melhor.js';
export type { Execucao, Instante, OpcoesDeExecucao } from './executar.js';
export type {
  InferenciaDeRecursao,
  ClasseDeRecursao,
  Chamada,
  EventoDePilha,
} from './recursao.js';
