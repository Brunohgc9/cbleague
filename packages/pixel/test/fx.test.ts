import { describe, expect, it } from 'vitest';

import { clearFrame, composite, createFrame, createFx } from '../src/fx/index.js';
import { GOLPES, type NomeDoGolpe } from '../src/golpe.js';

/** Roda o efeito inteiro a 30 quadros por segundo e devolve o pico de pixels pintados e o último quadro. */
function rodar(nome: NomeDoGolpe, semente: number) {
  const modulo = GOLPES[nome];
  const [w, h] = modulo.meta.size;
  const [ox, oy] = modulo.meta.origin;
  const quadro = createFrame(w, h);
  const efeito = createFx(modulo, { x: ox, y: oy, seed: semente });
  let pico = 0;
  const saida = new Uint8ClampedArray(w * h * 4);
  const soma: number[] = [];
  for (let t = 0; t < modulo.meta.duration; t += 1 / 30) {
    efeito.update(1 / 30);
    clearFrame(quadro);
    efeito.draw(quadro, 'back');
    efeito.draw(quadro, 'front');
    composite(quadro, saida);
    pico = Math.max(pico, quadro.color.reduce((n, c) => n + (c === 0 ? 0 : 1), 0));
    soma.push(saida.reduce((s, v) => (s + v) % 1_000_003, 0));
  }
  return { pico, assinatura: soma.join(','), terminou: efeito.done() };
}

describe('golpes vendorizados do pixelfx (ADR-019)', () => {
  for (const nome of Object.keys(GOLPES) as NomeDoGolpe[]) {
    it(`${nome}: pinta pixels, termina e é determinístico por semente`, () => {
      const a = rodar(nome, 7);
      const b = rodar(nome, 7);
      expect(a.pico).toBeGreaterThan(50);
      expect(a.terminou).toBe(true);
      expect(a.assinatura).toBe(b.assinatura);
    });
  }

  it('sementes diferentes dão golpes diferentes (o que o servidor sorteia aparece na tela)', () => {
    expect(rodar('critico', 1).assinatura).not.toBe(rodar('critico', 2).assinatura);
  });
});
