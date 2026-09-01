import { describe, expect, it } from 'vitest';

import {
  CONQUISTAS,
  JOGADORES,
  VOCE,
  conquistasDe,
  quantosTem,
  rankDoRating,
} from '../src/index.js';

const ADMINS = ['Brunohgc9', 'ReiDaSelva', 'ZhBiel', 'AlanTuring67'];

describe('administração da plataforma', () => {
  it.each(ADMINS)('%s existe na base', (nome) => {
    expect(JOGADORES.some((jogador) => jogador.nome === nome)).toBe(true);
  });

  it('os quatro admins ocupam o topo do ranking', () => {
    const topo = [...JOGADORES]
      .sort((a, b) => b.rating.rating - a.rating.rating)
      .slice(0, 4)
      .map((jogador) => jogador.nome);

    expect(topo.sort()).toEqual([...ADMINS].sort());
  });

  it('todos estão na faixa mais alta', () => {
    for (const nome of ADMINS) {
      const jogador = JOGADORES.find((j) => j.nome === nome);
      expect(rankDoRating(jogador?.rating.rating ?? 0).faixa.id).toBe('desafiante');
    }
  });

  it('cada admin tem título, bio e histórico coerente', () => {
    for (const nome of ADMINS) {
      const jogador = JOGADORES.find((j) => j.nome === nome);
      expect(jogador?.admin).toBe(true);
      expect((jogador?.titulo ?? '').length).toBeGreaterThan(3);
      expect((jogador?.bio ?? '').length).toBeGreaterThan(20);
      expect(jogador?.vitorias ?? 0).toBeGreaterThan(jogador?.derrotas ?? 0);
      expect((jogador?.linguagens ?? []).length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('conquistas', () => {
  it('são derivadas do perfil, nunca atribuídas à mão', () => {
    // Nenhuma conquista consulta um campo do tipo "medalhas": todas calculam
    // a partir de números de partida. Se alguém adicionar uma lista fixa, este
    // teste continua passando — mas o de baixo, não.
    for (const conquista of CONQUISTAS) {
      expect(typeof conquista.criterio).toBe('function');
      expect(conquista.descricao.length).toBeGreaterThan(15);
    }
  });

  it('quem tem mais histórico tem mais conquistas', () => {
    const admin = JOGADORES.find((j) => j.nome === 'Brunohgc9');
    const novato = JOGADORES[JOGADORES.length - 1];

    expect(conquistasDe(admin!).length).toBeGreaterThan(conquistasDe(novato!).length);
  });

  it('as lendárias são raras de verdade', () => {
    const base = [...JOGADORES, VOCE];
    for (const conquista of CONQUISTAS.filter((c) => c.raridade === 'lendaria')) {
      const quantos = quantosTem(conquista, base);
      expect(quantos).toBeGreaterThan(0);
      expect(quantos / base.length).toBeLessThan(0.35);
    }
  });

  it('todo jogador da base tem pelo menos uma conquista', () => {
    for (const jogador of [...JOGADORES, VOCE]) {
      expect({ nome: jogador.nome, tem: conquistasDe(jogador).length > 0 }).toEqual({
        nome: jogador.nome,
        tem: true,
      });
    }
  });

  it('vêm ordenadas da mais rara para a mais comum', () => {
    const ordem = { lendaria: 0, rara: 1, incomum: 2, comum: 3 } as const;
    const admin = JOGADORES.find((j) => j.nome === 'ReiDaSelva');
    const raridades = conquistasDe(admin!).map((c) => ordem[c.raridade]);

    expect([...raridades].sort((a, b) => a - b)).toEqual(raridades);
  });

  it('o fundador só sai para quem é admin', () => {
    const fundador = CONQUISTAS.find((c) => c.id === 'fundador');
    expect(fundador?.criterio(VOCE)).toBe(false);
    expect(fundador?.criterio(JOGADORES.find((j) => j.nome === 'ZhBiel')!)).toBe(true);
  });
});
