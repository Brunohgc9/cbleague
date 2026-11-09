/**
 * @vitest-environment happy-dom
 */
/**
 * A arena é função do placar: a vida de um lado é o que o outro ainda não passou.
 */
import { cleanup, render, screen } from '@testing-library/react';
import type { EstadoDoCompetidor } from '@cbleague/compete';
import { afterEach, describe, expect, it } from 'vitest';

import { ArenaDeDuelo, danoPorGolpe, vidaRestante } from './ArenaDeDuelo.js';

afterEach(cleanup);

function competidor(nome: string, casosPassados: number, totalDeCasos = 5): EstadoDoCompetidor {
  return {
    perfil: { id: nome, nome, rating: 1500, ehBot: false },
    casosPassados,
    totalDeCasos,
    tentativas: 0,
    estrutura: null,
    vivo: true,
    resolvidoEm: null,
  } as unknown as EstadoDoCompetidor;
}

describe('vida', () => {
  it('cheia quando o rival não passou nada, vazia quando passou tudo', () => {
    expect(vidaRestante({ casosPassados: 0, totalDeCasos: 5 })).toBe(1);
    expect(vidaRestante({ casosPassados: 2, totalDeCasos: 5 })).toBeCloseTo(0.6);
    expect(vidaRestante({ casosPassados: 5, totalDeCasos: 5 })).toBe(0);
  });

  it('nunca fica negativa nem quebra com total zero', () => {
    expect(vidaRestante({ casosPassados: 9, totalDeCasos: 5 })).toBe(0);
    expect(vidaRestante({ casosPassados: 0, totalDeCasos: 0 })).toBe(1);
  });

  it('cada golpe tira 100 / total pontos', () => {
    expect(danoPorGolpe({ totalDeCasos: 4 })).toBe(25);
    expect(danoPorGolpe({ totalDeCasos: 0 })).toBe(0);
  });
});

describe('montada', () => {
  it('mostra a vida de cada lado vinda do placar do outro', () => {
    render(<ArenaDeDuelo eu={competidor('Ana', 3)} rival={competidor('Bia', 1)} />);

    expect(screen.getByLabelText('vida de Ana').getAttribute('aria-valuenow')).toBe('80');
    expect(screen.getByLabelText('vida de Bia').getAttribute('aria-valuenow')).toBe('40');
  });

  it('o campeão derrotado fica marcado', () => {
    const { container } = render(<ArenaDeDuelo eu={competidor('Ana', 5)} rival={competidor('Bia', 0)} />);

    expect(container.querySelector('.lutador[data-lado="rival"]')?.getAttribute('data-caiu')).toBe('sim');
  });
});
