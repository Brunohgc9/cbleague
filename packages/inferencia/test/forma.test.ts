/**
 * A prova de que dá para responder sem perguntar.
 *
 * Cada teste aqui é uma maneira **diferente** de um aluno escrever a mesma
 * ideia. Se o classificador só acertasse com os nomes que eu escolhi, ele não
 * serviria para nada — então metade destes testes existe só para trocar os
 * nomes dos campos e exigir a mesma resposta.
 */
import { describe, expect, it } from 'vitest';

import { fotografar, inferir } from '../src/index.js';

const classeDe = (v: unknown): string => inferir(fotografar(v)).classe;

describe('lista ligada', () => {
  it('reconhece a cadeia com um ponteiro por nó', () => {
    const c = { valor: 3, prox: null as unknown };
    const b = { valor: 2, prox: c };
    const a = { valor: 1, prox: b };
    expect(classeDe(a)).toBe('lista');
  });

  it('não muda de opinião quando o campo se chama outra coisa', () => {
    // O mesmo desenho com `next`, com `p` e com `seguinte`. Um classificador
    // que casa nome de campo acerta um e erra dois.
    const comNext = { v: 1, next: { v: 2, next: { v: 3, next: null } } };
    const comP = { v: 1, p: { v: 2, p: { v: 3, p: null } } };
    const emIngles = { v: 1, seguinte: { v: 2, seguinte: { v: 3, seguinte: null } } };
    expect([classeDe(comNext), classeDe(comP), classeDe(emIngles)]).toEqual([
      'lista',
      'lista',
      'lista',
    ]);
  });

  it('separa ligação dupla de ciclo', () => {
    type No = { v: number; prox: No | null; ant: No | null };
    const a: No = { v: 1, prox: null, ant: null };
    const b: No = { v: 2, prox: null, ant: null };
    const c: No = { v: 3, prox: null, ant: null };
    a.prox = b;
    b.ant = a;
    b.prox = c;
    c.ant = b;
    expect(classeDe(a)).toBe('lista-dupla');
  });

  it('reconhece a lista circular', () => {
    type No = { v: number; prox: No | null };
    const a: No = { v: 1, prox: null };
    const b: No = { v: 2, prox: null };
    const c: No = { v: 3, prox: null };
    a.prox = b;
    b.prox = c;
    c.prox = a;
    expect(classeDe(a)).toBe('lista-circular');
  });
});

describe('árvore, DAG e grafo — a distinção que só a memória responde', () => {
  const folha = (v: number) => ({ v, esq: null as unknown, dir: null as unknown });

  it('dois filhos, um pai: árvore binária', () => {
    const raiz = { v: 1, esq: folha(2) as unknown, dir: folha(3) as unknown };
    expect(classeDe(raiz)).toBe('arvore-binaria');
  });

  it('o mesmo código com nomes curtos dá a mesma resposta', () => {
    const raiz = { v: 1, l: { v: 2, l: null, r: null }, r: { v: 3, l: null, r: null } };
    expect(classeDe(raiz)).toBe('arvore-binaria');
  });

  it('um filho compartilhado deixa de ser árvore e vira DAG', () => {
    // Este é o teste que justifica o pacote inteiro: o **código** é idêntico
    // ao da árvore. Só a memória sabe que o nó tem dois pais.
    const compartilhado = folha(9);
    const raiz = {
      v: 1,
      esq: { v: 2, esq: compartilhado as unknown, dir: null as unknown },
      dir: { v: 3, esq: compartilhado as unknown, dir: null as unknown },
    };
    const r = inferir(fotografar(raiz));
    expect(r.classe).toBe('dag');
    expect(r.metricas.maxGrauDeEntrada).toBe(2);
    expect(r.porque).toContain('2');
  });

  it('uma volta para o ancestral vira grafo', () => {
    type No = { v: number; esq: No | null; dir: No | null };
    const raiz: No = { v: 1, esq: null, dir: null };
    const filho: No = { v: 2, esq: null, dir: null };
    raiz.esq = filho;
    filho.dir = raiz;
    expect(classeDe(raiz)).toBe('grafo');
  });
});

describe('grafo por referência, com lista de vizinhos', () => {
  it('enxerga arestas que moram dentro de um array', () => {
    type No = { nome: string; vizinhos: No[] };
    const a: No = { nome: 'a', vizinhos: [] };
    const b: No = { nome: 'b', vizinhos: [] };
    const c: No = { nome: 'c', vizinhos: [] };
    a.vizinhos.push(b, c);
    b.vizinhos.push(c);
    const r = inferir(fotografar(a));
    expect(r.familia).toBe('referencia');
    expect(r.metricas.arestas).toBe(3);
    expect(r.classe).toBe('dag'); // c é apontado por a e por b
  });

  it('triângulo não dirigido é grafo, não lista dupla', () => {
    // Toda aresta tem volta, igual à lista duplamente ligada. O que decide é
    // a contagem: três nós e três ligações não formam um caminho.
    type No = { nome: string; vizinhos: No[] };
    const a: No = { nome: 'a', vizinhos: [] };
    const b: No = { nome: 'b', vizinhos: [] };
    const c: No = { nome: 'c', vizinhos: [] };
    a.vizinhos.push(b, c);
    b.vizinhos.push(a, c);
    c.vizinhos.push(a, b);
    expect(classeDe(a)).toBe('grafo');
  });
});

describe('grafo por adjacência — como se escreve numa prova', () => {
  it('objeto de listas com ciclo é grafo', () => {
    const g = { a: ['b'], b: ['c'], c: ['a'] };
    const r = inferir(fotografar(g));
    expect(r.familia).toBe('adjacencia');
    expect(r.classe).toBe('grafo');
  });

  it('objeto de listas sem ciclo e sem pai repetido é árvore', () => {
    const g = { a: ['b', 'c'], b: [], c: [] };
    expect(classeDe(g)).toBe('arvore');
  });

  it('o diamante é DAG', () => {
    const g = { a: ['b', 'c'], b: ['d'], c: ['d'], d: [] };
    const r = inferir(fotografar(g));
    expect(r.classe).toBe('dag');
    expect(r.metricas.temCiclo).toBe(false);
  });

  it('funciona igual com Map, que é como muita gente escreve', () => {
    const g = new Map<string, string[]>([
      ['a', ['b']],
      ['b', ['a']],
    ]);
    expect(classeDe(g)).toBe('grafo');
  });

  it('não confunde um dicionário qualquer com grafo', () => {
    // Nenhum destino é também uma chave: é uma lista de compras, não um grafo.
    const compras = { frutas: ['maçã', 'pera'], limpeza: ['sabão'] };
    expect(classeDe(compras)).not.toBe('grafo');
  });
});

describe('formas planas', () => {
  it('array de números é sequência', () => {
    expect(classeDe([5, 2, 9, 1])).toBe('sequencia');
  });

  it('array de arrays do mesmo tamanho é matriz', () => {
    const r = inferir(fotografar([[1, 2, 3], [4, 5, 6]]));
    expect(r.classe).toBe('matriz');
    expect(r.porque).toContain('3 colunas');
  });

  it('linhas de tamanhos diferentes não são matriz', () => {
    expect(classeDe([[1, 2], [3, 4, 5]])).not.toBe('matriz');
  });

  it('dicionário de primitivos é mapa', () => {
    expect(classeDe({ ana: 10, bia: 7 })).toBe('mapa');
  });
});

describe('honestidade', () => {
  it('objeto vazio não vira estrutura nenhuma', () => {
    const r = inferir(fotografar({}));
    expect(r.classe).toBe('indeterminada');
    expect(r.confianca).toBeLessThan(0.5);
  });

  it('dois nós ligados existem, mas a confiança é baixa demais para afirmar', () => {
    // Duas caixas e uma seta são compatíveis com quase tudo. A tela mostra o
    // desenho e cala a boca sobre o nome.
    const r = inferir(fotografar({ v: 1, prox: { v: 2, prox: null } }));
    expect(r.confianca).toBeLessThan(0.5);
  });

  it('a confiança sobe quando a forma exclui alternativas', () => {
    const g = { a: ['b', 'c'], b: ['d'], c: ['d'], d: [] };
    expect(inferir(fotografar(g)).confianca).toBeGreaterThanOrEqual(0.9);
  });

  it('nunca estoura, mesmo com estrutura circular gigante', () => {
    type No = { i: number; prox: No | null };
    const primeiro: No = { i: 0, prox: null };
    let atual = primeiro;
    for (let i = 1; i < 5000; i += 1) {
      const proximo: No = { i, prox: null };
      atual.prox = proximo;
      atual = proximo;
    }
    atual.prox = primeiro;
    expect(() => inferir(fotografar(primeiro))).not.toThrow();
    expect(fotografar(primeiro).truncado).toBe(true);
  });
});
