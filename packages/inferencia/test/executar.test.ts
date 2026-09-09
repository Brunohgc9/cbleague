/**
 * A prova de ponta a ponta.
 *
 * Aqui não há objeto montado à mão: cada teste é **código como o aluno
 * escreveria**, em texto, passando pelo instrumentador e rodando. O que se
 * verifica é a única coisa que interessa — se o sistema descobre sozinho o que
 * aquele código construiu.
 */
import { describe, expect, it } from 'vitest';

import { executar, inferir } from '../src/index.js';

/** A classe inferida no último instante da execução. */
function classeFinal(fonte: string, entrada?: string, args: unknown[] = []): string {
  const r = executar(fonte, entrada === undefined ? {} : { entrada, argumentos: args });
  expect(r.erro, `erro inesperado: ${r.erro?.mensagem}`).toBeUndefined();
  const ultimo = r.instantes[r.instantes.length - 1];
  expect(ultimo, 'nenhum instante gravado').toBeDefined();
  return inferir(ultimo!.heap).classe;
}

describe('descobre a estrutura sem ninguém dizer', () => {
  it('grafo por adjacência, do jeito que se escreve numa prova', () => {
    const codigo = `
      const g = {};
      function ligar(a, b) {
        if (!g[a]) g[a] = [];
        if (!g[b]) g[b] = [];
        g[a].push(b);
        g[b].push(a);
      }
      ligar('sp', 'rj');
      ligar('rj', 'bh');
      ligar('bh', 'sp');
    `;
    expect(classeFinal(codigo)).toBe('grafo');
  });

  it('árvore binária montada com objetos', () => {
    const codigo = `
      function no(v) { return { v: v, esq: null, dir: null }; }
      const raiz = no(8);
      raiz.esq = no(3);
      raiz.dir = no(10);
      raiz.esq.dir = no(6);
    `;
    expect(classeFinal(codigo)).toBe('arvore-binaria');
  });

  it('a mesma árvore com um filho compartilhado vira DAG', () => {
    // O código é quase igual ao de cima. A diferença só existe na memória.
    const codigo = `
      function no(v) { return { v: v, esq: null, dir: null }; }
      const comum = no(9);
      const raiz = no(1);
      raiz.esq = no(2);
      raiz.dir = no(3);
      raiz.esq.esq = comum;
      raiz.dir.esq = comum;
    `;
    expect(classeFinal(codigo)).toBe('dag');
  });

  it('lista ligada com nomes que ninguém combinou', () => {
    const codigo = `
      let cabeca = null;
      for (let i = 3; i >= 1; i--) {
        cabeca = { carga: i, seguinte: cabeca };
      }
    `;
    expect(classeFinal(codigo)).toBe('lista');
  });

  it('vizinhos numa coleção é grafo, mesmo quando o desenho é um ciclo', () => {
    // Três nós, um ponteiro de saída cada, e o último volta ao primeiro: pela
    // contagem de grau é idêntico a uma lista circular. O que separa é que as
    // arestas saíram de uma **coleção** — ninguém guarda o único sucessor de
    // uma lista dentro de um array.
    const codigo = `
      function criar(id) { return { id: id, liga: [] }; }
      const a = criar('a'), b = criar('b'), c = criar('c');
      a.liga.push(b); b.liga.push(c); c.liga.push(a);
    `;
    expect(classeFinal(codigo)).toBe('grafo');
  });

  it('e a lista circular de verdade continua sendo lista circular', () => {
    const codigo = `
      const a = { v: 1, prox: null }, b = { v: 2, prox: null }, c = { v: 3, prox: null };
      a.prox = b; b.prox = c; c.prox = a;
    `;
    expect(classeFinal(codigo)).toBe('lista-circular');
  });

  it('matriz de programação dinâmica', () => {
    const codigo = `
      const dp = [];
      for (let i = 0; i < 4; i++) {
        const linha = [];
        for (let j = 0; j < 4; j++) linha.push(0);
        dp.push(linha);
      }
    `;
    expect(classeFinal(codigo)).toBe('matriz');
  });
});

describe('descobre a recursão sem ninguém dizer', () => {
  it('DFS recursiva num grafo é recursão em árvore', () => {
    const codigo = `
      const g = { a: ['b', 'c'], b: ['d'], c: ['d'], d: [] };
      const visto = {};
      function dfs(v) {
        if (visto[v]) return;
        visto[v] = true;
        for (const p of g[v]) dfs(p);
      }
      dfs('a');
    `;
    const r = executar(codigo);
    expect(r.erro).toBeUndefined();
    expect(r.recursao.classe).toBe('em-arvore');
    expect(r.recursao.profundidadeMaxima).toBeGreaterThanOrEqual(3);
  });

  it('fibonacci ingênuo denuncia o desperdício', () => {
    const codigo = `
      function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }
      fib(7);
    `;
    const r = executar(codigo);
    expect(r.recursao.classe).toBe('em-arvore');
    expect(r.recursao.repetidos).toBeGreaterThan(0);
  });

  it('o mesmo fibonacci com memo para de desperdiçar', () => {
    const codigo = `
      const memo = {};
      function fib(n) {
        if (n < 2) return n;
        if (memo[n] !== undefined) return memo[n];
        memo[n] = fib(n - 1) + fib(n - 2);
        return memo[n];
      }
      fib(12);
    `;
    const r = executar(codigo);
    // A diferença entre as duas telas é este número, e ele saiu da execução.
    expect(r.recursao.repetidos).toBe(0);
  });

  it('não acusa desperdício quando os argumentos não são comparáveis', () => {
    // `inserir(arvoreA, 5)` e `inserir(arvoreB, 5)` são subproblemas
    // diferentes. Resumir o objeto como `{…}` faria os dois parecerem a mesma
    // chamada, e a tela apontaria memoização faltando onde não falta.
    const codigo = `
      let raiz = null;
      function inserir(t, v) {
        if (t === null) return { chave: v, e: null, d: null };
        if (v < t.chave) t.e = inserir(t.e, v); else t.d = inserir(t.d, v);
        return t;
      }
      for (const v of [8, 3, 10, 1, 6, 14]) raiz = inserir(raiz, v);
    `;
    expect(executar(codigo).recursao.repetidos).toBe(0);
  });

  it('recursão mútua, que nenhum detector por nome pega', () => {
    const codigo = `
      function par(n) { return n === 0 ? true : impar(n - 1); }
      function impar(n) { return n === 0 ? false : par(n - 1); }
      par(6);
    `;
    const r = executar(codigo);
    expect(r.recursao.classe).toBe('mutua');
    expect([...r.recursao.ciclo].sort()).toEqual(['impar', 'par']);
  });

  it('laço não é confundido com recursão', () => {
    const r = executar(`
      let s = 0;
      for (let i = 0; i < 10; i++) { s += i; }
    `);
    expect(r.recursao.classe).toBe('nenhuma');
  });
});

describe('a linha do tempo', () => {
  it('grava um instante por instrução, com a linha certa', () => {
    const r = executar('const a = 1;\nconst b = 2;\nconst c = a + b;');
    // Três instruções e mais um: a fotografia final, depois da última linha.
    // Sem ela o repouso da tela seria o estado de *antes* da última atribuição.
    expect(r.instantes.map((i) => i.linha)).toEqual([1, 2, 3, 3]);
  });

  it('a fotografia final enxerga tudo que o módulo declarou', () => {
    const r = executar('const a = 1;\nconst b = [1, 2];\nconst c = { x: 1 };');
    const fim = r.instantes[r.instantes.length - 1];
    const raiz = fim!.heap.nos.get(fim!.heap.raizes[0] as number);
    expect(raiz?.campos.map((c) => c.chave).sort()).toEqual(['a', 'b', 'c']);
  });

  it('a memória cresce ao longo dos instantes', () => {
    const r = executar(`
      const lista = [];
      lista.push(1);
      lista.push(2);
      lista.push(3);
    `);
    const tamanhos = r.instantes.map((i) => i.heap.nos.size);
    expect(tamanhos[tamanhos.length - 1]).toBeGreaterThanOrEqual(tamanhos[0] ?? 0);
  });

  it('a profundidade da pilha aparece em cada instante', () => {
    const r = executar(`
      function f(n) { const x = n; return n === 0 ? 0 : f(n - 1); }
      f(3);
    `);
    expect(Math.max(...r.instantes.map((i) => i.profundidade))).toBe(4);
  });
});

describe('o código do aluno não derruba nada', () => {
  it('sintaxe inválida vira diagnóstico com linha, não exceção', () => {
    const r = executar('const a = ;');
    expect(r.erro).toBeDefined();
    expect(r.erro?.linha).toBe(1);
    expect(r.instantes).toHaveLength(0);
  });

  it('exceção em tempo de execução guarda os instantes até ali', () => {
    const r = executar(`
      const a = 1;
      const b = null;
      b.campo.quebra;
    `);
    expect(r.erro).toBeDefined();
    expect(r.instantes.length).toBeGreaterThan(0);
  });

  it('laço infinito com corpo é cortado pelo orçamento', () => {
    const r = executar('let i = 0;\nwhile (true) { i++; }', { maxPassos: 5000 });
    expect(r.erro?.mensagem).toContain('não termina');
    expect(r.truncado).toBe(true);
  });

  it('execução longa trunca a linha do tempo mas termina', () => {
    const r = executar('let s = 0;\nfor (let i = 0; i < 3000; i++) { s += i; }', {
      maxInstantes: 50,
    });
    expect(r.erro).toBeUndefined();
    expect(r.truncado).toBe(true);
    expect(r.instantes).toHaveLength(50);
  });

  it('chama a função de entrada e devolve o resultado', () => {
    const r = executar('function soma(a, b) { return a + b; }', {
      entrada: 'soma',
      argumentos: [2, 3],
    });
    expect(r.retorno).toBe(5);
  });

  it('avisa quando a função pedida não existe', () => {
    const r = executar('const x = 1;', { entrada: 'resolver' });
    expect(r.erro?.mensagem).toContain('resolver');
  });
});
