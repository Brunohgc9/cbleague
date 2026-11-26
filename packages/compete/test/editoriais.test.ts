import { describe, expect, it } from 'vitest';

import { DESAFIOS } from '../src/desafios.js';
import { EDITORIAIS } from '../src/editoriais.js';

describe('editoriais', () => {
  it('todo desafio tem editorial, e nenhum editorial sobra', () => {
    expect(Object.keys(EDITORIAIS).sort()).toEqual(DESAFIOS.map((d) => d.id).sort());
  });

  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: alguma abordagem chega exatamente à complexidade ideal do desafio',
    (id, desafio) => {
      const abordagens = EDITORIAIS[id]!.abordagens;
      expect(abordagens.length).toBeGreaterThanOrEqual(2);
      expect(
        abordagens.some((a) => a.tempo === desafio.complexidadeIdeal.tempo && a.espaco === desafio.complexidadeIdeal.espaco),
      ).toBe(true);
    },
  );

  it('nenhuma abordagem traz código pronto — o código mora na aba de soluções', () => {
    for (const { abordagens } of Object.values(EDITORIAIS)) {
      for (const a of abordagens) {
        expect(`${a.ideia} ${a.passos.join(' ')}`).not.toMatch(/\bfunction\b|\breturn\b|=>|\bdef\b/);
      }
    }
  });
});
