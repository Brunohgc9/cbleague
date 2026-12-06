/**
 * O roteador, ida e volta.
 *
 * Existiu um defeito aqui que nenhum teste pegava porque nenhum teste existia:
 * `escreverRota` escrevia `#/aprender/array/insertion-sort` e `lerRota` lia só
 * dois segmentos. A tela mostrava o hash certo e a lição errada — e quem
 * compartilha um link de lição é justamente quem recarrega a página.
 *
 * O teste que importa é o de **ida e volta**: tudo que o produto escreve, o
 * produto precisa conseguir ler de volta idêntico.
 */
import { describe, expect, it } from 'vitest';

import { escreverRota, INICIO, lerRota, type Rota } from './rota.js';

const ROTAS: readonly Rota[] = [
  { nome: 'inicio' },
  { nome: 'competir' },
  { nome: 'historico' },
  { nome: 'desafios' },
  { nome: 'desafio', id: 'duas-somas' },
  { nome: 'aprender' },
  { nome: 'aprender', estrutura: 'array', algoritmo: 'insertion-sort' },
  { nome: 'aprender', estrutura: 'árvore', algoritmo: 'bst-insert' },
];

describe('ida e volta', () => {
  it.each(ROTAS.map((r) => [escreverRota(r), r] as const))(
    '%s volta idêntica',
    (hash, rota) => {
      expect(lerRota(hash)).toEqual(rota);
    },
  );

  it('a lição profunda guarda os dois segmentos', () => {
    // O defeito original: o algoritmo se perdia e a lição padrão aparecia.
    expect(lerRota('#/aprender/array/insertion-sort')).toEqual({
      nome: 'aprender',
      estrutura: 'array',
      algoritmo: 'insertion-sort',
    });
  });

  it('estrutura com acento sobrevive ao encode', () => {
    const rota: Rota = { nome: 'aprender', estrutura: 'árvore', algoritmo: 'bst-insert' };

    expect(lerRota(escreverRota(rota))).toEqual(rota);
  });
});

describe('entrada que vem de fora', () => {
  it('hash vazio e desconhecido caem no início', () => {
    expect(lerRota('')).toEqual(INICIO);
    expect(lerRota('#')).toEqual(INICIO);
    expect(lerRota('#/nao-existe')).toEqual(INICIO);
  });

  it('percentual malformado não lança — era tela branca', () => {
    // `decodeURIComponent('%')` lança URIError, e `lerRota` roda durante o
    // render: uma exceção aqui é a tela inteira.
    expect(() => lerRota('#/desafios/%')).not.toThrow();
    expect(() => lerRota('#/aprender/%E0%A4%A/x')).not.toThrow();
  });

  it('percentual malformado devolve o texto cru, não some', () => {
    expect(lerRota('#/desafios/100%')).toEqual({ nome: 'desafio', id: '100%' });
  });

  it('barra no final não cria rota fantasma', () => {
    expect(lerRota('#/desafios/')).toEqual({ nome: 'desafios' });
    expect(lerRota('#/aprender/')).toEqual({ nome: 'aprender' });
  });

  it('só a estrutura, sem algoritmo, ainda é uma rota de aprender', () => {
    expect(lerRota('#/aprender/array')).toEqual({ nome: 'aprender', estrutura: 'array' });
  });
});
