/**
 * A prova da inferência de recursão.
 *
 * Os eventos não são escritos à mão: as funções abaixo **rodam de verdade**,
 * embrulhadas num gravador. É a mesma coisa que o runner vai fazer com o
 * código do aluno, então o que passa aqui passa lá.
 */
import { describe, expect, it } from 'vitest';

import { inferirRecursao, type EventoDePilha } from '../src/index.js';

/** Embrulha uma função para registrar entrada e saída de quadro. */
function gravador(): {
  eventos: EventoDePilha[];
  marcar: <A extends unknown[], R>(nome: string, f: (...a: A) => R) => (...a: A) => R;
} {
  const eventos: EventoDePilha[] = [];
  const marcar =
    <A extends unknown[], R>(nome: string, f: (...a: A) => R) =>
    (...a: A): R => {
      const argumentos = a.map(String).join(',');
      eventos.push({ tipo: 'entra', funcao: nome, argumentos, linha: 0 });
      try {
        return f(...a);
      } finally {
        // No `finally` de propósito: exceção no meio não pode deixar a pilha
        // do gravador desbalanceada em relação à pilha real.
        eventos.push({ tipo: 'sai', funcao: nome, argumentos, linha: 0 });
      }
    };
  return { eventos, marcar };
}

describe('sem recursão', () => {
  it('função que não se chama não é reportada como recursiva', () => {
    const { eventos, marcar } = gravador();
    const dobro = marcar('dobro', (n: number) => n * 2);
    dobro(2);
    dobro(3);
    const r = inferirRecursao(eventos);
    expect(r.classe).toBe('nenhuma');
    expect(r.totalDeChamadas).toBe(2);
  });

  it('lista de eventos vazia não estoura', () => {
    expect(inferirRecursao([]).classe).toBe('nenhuma');
  });
});

describe('recursão linear', () => {
  it('fatorial desce em linha', () => {
    const { eventos, marcar } = gravador();
    let fat: (n: number) => number;
    fat = marcar('fat', (n: number): number => (n <= 1 ? 1 : n * fat(n - 1)));
    expect(fat(5)).toBe(120);

    const r = inferirRecursao(eventos);
    expect(r.classe).toBe('linear');
    expect(r.profundidadeMaxima).toBe(5);
    expect(r.ramificacao).toBe(1);
    expect(r.porque).toContain('linha');
  });
});

describe('recursão em árvore', () => {
  it('fibonacci ramifica, e o subproblema repetido aparece sozinho', () => {
    const { eventos, marcar } = gravador();
    let fib: (n: number) => number;
    fib = marcar('fib', (n: number): number => (n < 2 ? n : fib(n - 1) + fib(n - 2)));
    expect(fib(6)).toBe(8);

    const r = inferirRecursao(eventos);
    expect(r.classe).toBe('em-arvore');
    expect(r.ramificacao).toBeGreaterThan(1);
    // A lição inteira de memoização cai dos dados: os mesmos argumentos
    // foram resolvidos de novo, e ninguém precisou dizer isso ao sistema.
    expect(r.repetidos).toBeGreaterThan(0);
  });

  it('com memo, o mesmo fibonacci para de repetir', () => {
    const { eventos, marcar } = gravador();
    const memo = new Map<number, number>();
    let fib: (n: number) => number;
    fib = marcar('fib', (n: number): number => {
      if (n < 2) return n;
      const guardado = memo.get(n);
      if (guardado !== undefined) return guardado;
      const r = fib(n - 1) + fib(n - 2);
      memo.set(n, r);
      return r;
    });
    fib(10);

    const r = inferirRecursao(eventos);
    // Ainda ramifica — mas nenhum argumento é **resolvido** duas vezes, e a
    // diferença entre as duas versões é exatamente esse número.
    expect(r.repetidos).toBe(0);
  });
});

describe('recursão mútua', () => {
  it('acha o ciclo mesmo com nenhuma função chamando a si mesma', () => {
    const { eventos, marcar } = gravador();
    let par: (n: number) => boolean;
    let impar: (n: number) => boolean;
    par = marcar('par', (n: number): boolean => (n === 0 ? true : impar(n - 1)));
    impar = marcar('impar', (n: number): boolean => (n === 0 ? false : par(n - 1)));
    expect(par(6)).toBe(true);

    const r = inferirRecursao(eventos);
    expect(r.classe).toBe('mutua');
    expect([...r.ciclo].sort()).toEqual(['impar', 'par']);
    expect(r.porque).toContain('→');
  });
});

describe('honestidade', () => {
  it('profundidade 2 não é evidência forte', () => {
    const { eventos, marcar } = gravador();
    let f: (n: number) => number;
    f = marcar('f', (n: number): number => (n === 0 ? 0 : f(n - 1)));
    f(1);
    expect(inferirRecursao(eventos).confianca).toBeLessThan(0.9);
  });

  it('a partir de três quadros a pilha já mostra o padrão', () => {
    const { eventos, marcar } = gravador();
    let f: (n: number) => number;
    f = marcar('f', (n: number): number => (n === 0 ? 0 : f(n - 1)));
    f(5);
    expect(inferirRecursao(eventos).confianca).toBeGreaterThan(0.9);
  });

  it('saída sem entrada correspondente não derruba a análise', () => {
    // Acontece quando o código do aluno lança no meio: o traço fica parcial,
    // e traço parcial ainda ensina alguma coisa.
    const r = inferirRecursao([{ tipo: 'sai', funcao: 'f', argumentos: '', linha: 0 }]);
    expect(r.classe).toBe('nenhuma');
  });
});
