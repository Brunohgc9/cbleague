/**
 * A trava de deriva entre o lado público e o privado.
 *
 * Os desafios existem em dois lugares por causa da PR03: o que o aluno vê mora
 * em `src/` (vai para o bundle), o que o juiz guarda mora em
 * `apps/api/.../Dados/`. Duas cópias divergem em silêncio — este arquivo é o
 * que impede isso, e é também o que prova que nada secreto vazou para o lado
 * público.
 */
import { describe, expect, it } from 'vitest';

import { CACAS } from '../src/caca.js';
import { DESAFIOS } from '../src/desafios.js';
import { CACAS_PRIVADAS, DESAFIOS_PRIVADOS } from './privado.js';

describe('desafios: lado público x lado privado', () => {
  it('têm os mesmos ids, na mesma ordem', () => {
    expect(DESAFIOS_PRIVADOS.map((d) => d.id)).toEqual(DESAFIOS.map((d) => d.id));
  });

  it.each(DESAFIOS.map((d) => [d.id, d] as const))('%s: função e comparador batem', (id, publico) => {
    const privado = DESAFIOS_PRIVADOS.find((p) => p.id === id)!;
    expect(privado.funcao).toBe(publico.funcao);
    expect(privado.comparador).toBe(publico.comparador);
  });

  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: o público tem exatamente os casos visíveis do privado, e o total fecha',
    (id, publico) => {
      const privado = DESAFIOS_PRIVADOS.find((p) => p.id === id)!;
      const visiveis = privado.casos.filter((c) => c.oculto !== true);

      expect(publico.casos).toEqual(visiveis.map((c) => ({ entrada: c.entrada, esperado: c.esperado })));
      expect(publico.totalDeCasos).toBe(privado.casos.length);
      expect(privado.casos.some((c) => c.oculto === true)).toBe(true);
    },
  );

  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: a assinatura declarada é a mesma dos dois lados — é o contrato do esqueleto com o juiz',
    (id, publico) => {
      const privado = DESAFIOS_PRIVADOS.find((p) => p.id === id)!;
      expect(privado.parametros).toEqual(publico.parametros);
      expect(privado.retorno).toBe(publico.retorno);
    },
  );

  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: os nomes dos parâmetros são os da assinatura em JavaScript, na ordem',
    (_id, publico) => {
      const nomes = /\(([^)]*)\)/.exec(publico.assinatura)?.[1]?.split(',').map((n) => n.trim());
      expect(nomes).toEqual(publico.parametros.map((p) => p.nome));
    },
  );

  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: todo caso, oculto inclusive, cabe nos tipos declarados',
    (id, publico) => {
      const privado = DESAFIOS_PRIVADOS.find((p) => p.id === id)!;
      for (const caso of privado.casos) {
        expect(caso.entrada).toHaveLength(publico.parametros.length);
        publico.parametros.forEach((p, i) => expect(cabe(caso.entrada[i], p.tipo)).toBe(true));
        expect(cabe(caso.esperado, publico.retorno)).toBe(true);
      }
    },
  );

  it('nenhum desafio público carrega solução nem caso oculto', () => {
    for (const desafio of DESAFIOS) {
      expect(Object.keys(desafio)).not.toContain('solucao');
      expect(desafio.casos.some((c) => c.oculto === true)).toBe(false);
    }
  });
});

describe('caças: lado público x lado privado', () => {
  it('têm os mesmos ids, na mesma ordem', () => {
    expect(CACAS_PRIVADAS.map((c) => c.id)).toEqual(CACAS.map((c) => c.id));
  });

  it.each(CACAS.map((c) => [c.id, c] as const))(
    '%s: os casos são os mesmos (na caça todos são públicos) e o código correto não está no público',
    (id, publica) => {
      const privada = CACAS_PRIVADAS.find((p) => p.id === id)!;

      expect(privada.funcao).toBe(publica.funcao);
      expect(privada.comparador).toBe(publica.comparador);
      expect(publica.casos.map((c) => [c.entrada, c.esperado])).toEqual(
        privada.casos.map((c) => [c.entrada, c.esperado]),
      );
      expect(Object.keys(publica)).not.toContain('correto');
    },
  );
});

/** Espelha `TipoDeValor.Aceita` da API: o mesmo dado é conferido nos dois lados. */
function cabe(valor: unknown, tipo: string): boolean {
  if (tipo.endsWith('[]')) {
    return Array.isArray(valor) && valor.every((item) => cabe(item, tipo.slice(0, -2)));
  }
  if (tipo === 'int') return Number.isInteger(valor);
  if (tipo === 'double') return typeof valor === 'number';
  if (tipo === 'bool') return typeof valor === 'boolean';
  return typeof valor === 'string';
}
