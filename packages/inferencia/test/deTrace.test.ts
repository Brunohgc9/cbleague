/**
 * A prova de que a inferência não é do JavaScript — é da plataforma.
 *
 * Os traces usados aqui **não foram escritos para este teste**. Eles são a saída
 * real dos emissores que já estão no repositório: um programa C# rodado com
 * `dotnet run` e um programa C compilado com `gcc`. Nenhum JavaScript envolvido,
 * nenhum `acorn`, nenhum parser.
 *
 * Se o mesmo classificador acerta a estrutura desses arquivos, então o caminho
 * poliglota está aberto para as seis linguagens — e o atalho por instrumentação
 * volta a ser o que sempre foi: uma conveniência do browser, não a arquitetura.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseTrace } from '@cbleague/core';

import { eventosDePilhaDoTrace, inferirDoTrace, inferirRecursao } from '../src/index.js';

/**
 * Cabeçalho mínimo para os traces sintéticos abaixo.
 *
 * O parser exige um, e faz bem: sem cabeçalho não dá para saber a versão do
 * protocolo nem a linguagem de origem, e um arquivo truncado passaria por trace
 * válido. Descobri isso porque estes testes falharam por isso primeiro.
 */
const CABECALHO = '{"v":1,"algo":"sintetico"}';

/** Monta um trace a partir das linhas de evento, com o cabeçalho na frente. */
const montar = (linhas: readonly string[]) => parseTrace([CABECALHO, ...linhas].join('\n'));

const arquivo = (nome: string): string =>
  fileURLToPath(new URL(`../../../emitters/traces/${nome}`, import.meta.url));

const carregar = (nome: string) => parseTrace(readFileSync(arquivo(nome), 'utf8'));

describe('traces gerados fora do browser', () => {
  it('C#: inserção em árvore binária de busca vira árvore binária', () => {
    // Emitido por `dotnet run`. O classificador nunca viu uma linha de C#.
    const inferencia = inferirDoTrace(carregar('csharp-bst.ndjson'));
    expect(inferencia.classe).toBe('arvore-binaria');
    expect(inferencia.metricas.temCiclo).toBe(false);
    expect(inferencia.metricas.maxGrauDeEntrada).toBeLessThanOrEqual(1);
  });

  it('C#: o backtracking de Subsets é recursão em árvore', () => {
    const eventos = eventosDePilhaDoTrace(carregar('csharp-subsets.ndjson'));
    const recursao = inferirRecursao(eventos);
    expect(recursao.classe).toBe('em-arvore');
    expect(recursao.profundidadeMaxima).toBeGreaterThan(2);
  });

  it('C: o quicksort não constrói estrutura ligada, e o classificador não inventa uma', () => {
    // Ordenação em vetor não cria nó nem aresta. A resposta certa é "não há
    // estrutura ligada aqui" — inventar uma seria pior que calar.
    const inferencia = inferirDoTrace(carregar('c-quicksort.ndjson'));
    expect(inferencia.metricas.arestas).toBe(0);
    expect(inferencia.classe).toBe('indeterminada');
  });

  it('C: a recursão do quicksort aparece na pilha', () => {
    const recursao = inferirRecursao(eventosDePilhaDoTrace(carregar('c-quicksort.ndjson')));
    expect(['linear', 'em-arvore']).toContain(recursao.classe);
  });

  it('nenhum trace do repositório derruba a inferência', () => {
    for (const nome of [
      'csharp-bst.ndjson',
      'csharp-subsets.ndjson',
      'csharp-bubble-sort.ndjson',
      'c-quicksort.ndjson',
    ]) {
      const trace = carregar(nome);
      expect(() => inferirDoTrace(trace), nome).not.toThrow();
      expect(() => inferirRecursao(eventosDePilhaDoTrace(trace)), nome).not.toThrow();
    }
  });
});

describe('a régua funciona igual para trace', () => {
  it('pedir um instante anterior devolve a estrutura menor daquele ponto', () => {
    // É o que faz a linha do tempo da tela funcionar do mesmo jeito para C# e
    // para JavaScript: a estrutura se monta, não aparece pronta.
    const trace = carregar('csharp-bst.ndjson');
    const cedo = inferirDoTrace(trace, 12);
    const fim = inferirDoTrace(trace);
    expect(cedo.metricas.nos).toBeLessThanOrEqual(fim.metricas.nos);
    expect(fim.metricas.nos).toBeGreaterThan(0);
  });
});

describe('a coleção é detectada por contagem, sem ler nome', () => {
  it('duas arestas do mesmo campo na mesma origem marcam coleção', () => {
    const trace = montar([
        '{"e":"node","id":"a","label":"a"}',
        '{"e":"node","id":"b","label":"b"}',
        '{"e":"node","id":"c","label":"c"}',
        '{"e":"link","from":"a","to":"b","slot":"viz"}',
        '{"e":"link","from":"a","to":"c","slot":"viz"}',
    ]);
    expect(inferirDoTrace(trace).arestas.every((a) => a.viaColecao)).toBe(true);
  });

  it('uma aresta por campo é referência única, não coleção', () => {
    const trace = montar([
        '{"e":"node","id":"a"}',
        '{"e":"node","id":"b"}',
        '{"e":"link","from":"a","to":"b","slot":"prox"}',
    ]);
    expect(inferirDoTrace(trace).arestas.every((a) => !a.viaColecao)).toBe(true);
  });
});

describe('o trace desfaz o que fez', () => {
  it('`unlink` tira a aresta', () => {
    const trace = montar([
        '{"e":"node","id":"a"}',
        '{"e":"node","id":"b"}',
        '{"e":"link","from":"a","to":"b","slot":"p"}',
        '{"e":"unlink","from":"a","slot":"p"}',
    ]);
    expect(inferirDoTrace(trace).metricas.arestas).toBe(0);
  });

  it('`drop` tira o nó e as arestas que sobrariam apontando para o nada', () => {
    const trace = montar([
        '{"e":"node","id":"a"}',
        '{"e":"node","id":"b"}',
        '{"e":"link","from":"a","to":"b","slot":"p"}',
        '{"e":"drop","id":"b"}',
    ]);
    const r = inferirDoTrace(trace);
    expect(r.metricas.nos).toBe(1);
    expect(r.metricas.arestas).toBe(0);
  });
});
