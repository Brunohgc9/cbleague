/**
 * `@cbleague/visual` — a biblioteca de front do CBLeague.
 *
 * Desenha o que a inferência descobriu, sem saber o que é um grafo: recebe
 * vértices, arestas e uma classe, e a classe só decide o arranjo. Uma forma
 * nova não pede um componente novo.
 *
 * - `Estrutura` — a estrutura de dados que o código construiu.
 * - `Memoria` — variáveis de um lado, objetos do outro, referência entre eles.
 * - `Pilha` — a árvore de chamadas, com o subproblema recalculado marcado.
 *
 * O CSS vive em `@cbleague/visual/visual.css` e só usa tokens do tema.
 */
export { Estrutura } from './Estrutura.js';
export type { EstruturaProps } from './Estrutura.js';

export { Memoria } from './Memoria.js';
export type { MemoriaProps } from './Memoria.js';

export { Pilha } from './Pilha.js';
export type { PilhaProps } from './Pilha.js';

export { posicionar, PASSO_X, PASSO_Y, MARGEM } from './layout.js';
export type { Cena, Posicao, Ligacao } from './layout.js';
