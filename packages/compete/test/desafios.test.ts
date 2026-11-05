import { describe, expect, it } from 'vitest';

import type { CasoDeTeste, Comparador } from '../src/index.js';
import { DESAFIOS_COMPLETOS as DESAFIOS } from './privado.js';

/**
 * Roda a solução de referência contra os casos, do mesmo jeito que o Worker do
 * browser faz. Se este teste passar, o piloto automático **não falha na frente
 * da sala** — que é a única garantia que importa para um botão de demonstração.
 */
function rodar(codigo: string, funcao: string, caso: CasoDeTeste): unknown {
  const fabricar = new Function(`${codigo}\nreturn ${funcao};`) as () => (
    ...args: unknown[]
  ) => unknown;
  const alvo = fabricar();
  return alvo(...structuredClone(caso.entrada));
}

function canonico(valor: unknown): unknown {
  if (!Array.isArray(valor)) return valor;
  return valor
    .map(canonico)
    .map((item) => JSON.stringify(item))
    .sort()
    .map((texto) => JSON.parse(texto) as unknown);
}

function iguais(obtido: unknown, esperado: unknown, comparador: Comparador): boolean {
  return comparador === 'conjunto'
    ? JSON.stringify(canonico(obtido)) === JSON.stringify(canonico(esperado))
    : JSON.stringify(obtido) === JSON.stringify(esperado);
}

describe('desafios de código', () => {
  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: a solução de referência passa em todos os casos',
    (_id, desafio) => {
      for (const caso of desafio.casos) {
        const obtido = rodar(desafio.solucao, desafio.funcao, caso);
        expect({
          entrada: caso.entrada,
          obtido,
        }).toEqual({
          entrada: caso.entrada,
          obtido: iguais(obtido, caso.esperado, desafio.comparador) ? obtido : caso.esperado,
        });
      }
    },
  );

  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: a assinatura entregue ao jogador NÃO resolve sozinha',
    (_id, desafio) => {
      // Se o esqueleto já passasse, a submissão viraria um clique — e o modo
      // código deixaria de medir qualquer coisa.
      const passouTudo = desafio.casos.every((caso) => {
        try {
          return iguais(
            rodar(desafio.assinatura, desafio.funcao, caso),
            caso.esperado,
            desafio.comparador,
          );
        } catch {
          return false;
        }
      });
      expect(passouTudo).toBe(false);
    },
  );

  it('todo desafio tem caso visível e caso oculto', () => {
    for (const desafio of DESAFIOS) {
      expect(desafio.casos.some((caso) => caso.oculto !== true)).toBe(true);
      expect(desafio.casos.some((caso) => caso.oculto === true)).toBe(true);
      expect(desafio.casos.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('a assinatura declara a função que os casos chamam', () => {
    for (const desafio of DESAFIOS) {
      expect(desafio.assinatura).toContain(`function ${desafio.funcao}`);
      expect(desafio.solucao).toContain(`function ${desafio.funcao}`);
      expect(desafio.dica.length).toBeGreaterThan(20);
    }
  });

  it('cobre as três dificuldades', () => {
    expect([...new Set(DESAFIOS.map((d) => d.dificuldade))].sort()).toEqual([
      'dificil',
      'facil',
      'medio',
    ]);
  });
});
