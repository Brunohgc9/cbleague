/**
 * @cbleague/algorithms — o catálogo.
 *
 * Cada algoritmo custou ~60 linhas e **zero** linhas de renderização. Esse é o
 * número que decide se um catálogo cresce ou trava no décimo item.
 */
export * from './tipos.js';
export { Roteiro, porqueBinario, ORCAMENTO_PADRAO } from './roteiro.js';
export type { Pergunta } from './roteiro.js';
export { bubbleSort, insertionSort } from './ordenacao.js';
export { subsets, fibMemo } from './recursao.js';
export { bstInsert, dfs, reverseList, twoSum, lcs } from './estruturas.js';

import { bubbleSort, insertionSort } from './ordenacao.js';
import { subsets, fibMemo } from './recursao.js';
import { bstInsert, dfs, reverseList, twoSum, lcs } from './estruturas.js';
import type { Algoritmo } from './tipos.js';

/** Ordem de apresentação: da estrutura mais simples para a mais abstrata. */
export const CATALOGO: readonly Algoritmo[] = [
  bubbleSort,
  insertionSort,
  reverseList,
  bstInsert,
  dfs,
  subsets,
  fibMemo,
  twoSum,
  lcs,
];
