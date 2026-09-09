/**
 * O arnês dos desafios.
 *
 * Todo desafio carrega uma solução de referência e uma lista de casos. Nada
 * garantia que os dois combinassem — um caso com o resultado errado só apareceria
 * quando um aluno passasse meia hora convencido de que o código dele estava
 * errado. Enquanto este arquivo não existiu, **cada desafio novo era uma aposta.**
 *
 * Então aqui a solução de referência roda de verdade contra os próprios casos.
 * Se um desafio mente, a build cai antes de chegar em alguém.
 *
 * ── Por que não usar o executor do produto ─────────────────────────────────
 * Ele mora em Worker e o Worker não existe no Node. Aqui a solução é avaliada
 * direto: é código nosso, escrito por nós, e o risco que o Worker existe para
 * conter — laço infinito do aluno — não se aplica. O tempo limite do vitest
 * segura o caso de a **nossa** solução ter um laço que não termina, que também
 * é um defeito que vale a build cair.
 */
import { describe, expect, it } from 'vitest';

import { DESAFIOS } from '../src/desafios.js';
import type { DesafioDeCodigo } from '../src/desafios.js';

/** Avalia a solução de referência e devolve a função que os casos chamam. */
function carregar(desafio: DesafioDeCodigo): (...args: unknown[]) => unknown {
  const criar = new Function(`${desafio.solucao}\n;return ${desafio.funcao};`) as () => unknown;
  const fn = criar();
  if (typeof fn !== 'function') {
    throw new Error(`a solução de "${desafio.id}" não define \`${desafio.funcao}\``);
  }
  return fn as (...args: unknown[]) => unknown;
}

/** Compara conforme o desafio declarou: exato ou ignorando ordem. */
function bate(obtido: unknown, esperado: unknown, comparador: string): boolean {
  if (comparador === 'conjunto') {
    // Ordem não importa nem no nível de fora nem dentro de cada grupo: é o modo
    // usado por problemas como "agrupar anagramas", onde cobrar ordem seria
    // reprovar uma resposta certa.
    const normalizar = (v: unknown): string =>
      JSON.stringify(
        (Array.isArray(v) ? v : [v])
          .map((item) => (Array.isArray(item) ? [...item].sort() : item))
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      );
    return normalizar(obtido) === normalizar(esperado);
  }
  return JSON.stringify(obtido) === JSON.stringify(esperado);
}

describe('todo desafio é consistente consigo mesmo', () => {
  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: a solução de referência passa nos próprios casos',
    (_id, desafio) => {
      const fn = carregar(desafio);
      for (const [i, caso] of desafio.casos.entries()) {
        const obtido = fn(...caso.entrada);
        expect(
          bate(obtido, caso.esperado, desafio.comparador),
          `caso ${i} de "${desafio.id}": entrada ${JSON.stringify(caso.entrada)} ` +
            `esperava ${JSON.stringify(caso.esperado)} e obteve ${JSON.stringify(obtido)}`,
        ).toBe(true);
      }
    },
  );

  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: o esqueleto do editor cita a função que os casos chamam',
    (_id, desafio) => {
      // Sem isso o aluno abre o problema, escreve dentro do esqueleto e recebe
      // "não achei a função" — culpando o código dele por um erro nosso.
      expect(desafio.assinatura).toContain(desafio.funcao);
    },
  );
});

describe('o catálogo tem forma de catálogo', () => {
  it('nenhum id repetido — id é rota, e rota repetida abre o desafio errado', () => {
    const ids = DESAFIOS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('nenhum número repetido', () => {
    const numeros = DESAFIOS.map((d) => d.numero);
    expect(new Set(numeros).size).toBe(numeros.length);
  });

  it('todo desafio tem pelo menos um caso visível e um oculto', () => {
    // Visível ensina o formato; oculto impede resolver decorando a saída.
    for (const d of DESAFIOS) {
      expect(d.casos.some((c) => c.oculto !== true), `${d.id} sem caso visível`).toBe(true);
      expect(d.casos.some((c) => c.oculto === true), `${d.id} sem caso oculto`).toBe(true);
    }
  });

  it('todo desafio tem enunciado, dica e ao menos uma etiqueta', () => {
    for (const d of DESAFIOS) {
      expect(d.enunciado.length, `${d.id}: enunciado curto demais`).toBeGreaterThan(20);
      expect(d.dica.length, `${d.id}: sem dica`).toBeGreaterThan(10);
      expect(d.tags.length, `${d.id}: sem etiqueta`).toBeGreaterThan(0);
    }
  });

  it('as três dificuldades existem', () => {
    const niveis = new Set(DESAFIOS.map((d) => d.dificuldade));
    expect([...niveis].sort()).toEqual(['dificil', 'facil', 'medio']);
  });
});
