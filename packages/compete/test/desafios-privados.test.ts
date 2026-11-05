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
