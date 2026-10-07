/**
 * Rating, ranks, pareamento e o catálogo de eventos.
 *
 * A partida em si mudou de casa: ela é testada em `src/partida.test.ts`, com
 * relógio falso. Aqui ficou o que não depende de uma partida rodando — e é por
 * isso que este arquivo encolheu quando o quiz foi cortado (SPEC-002).
 */
import { describe, expect, it } from 'vitest';

import {
  EVENTOS,
  JOGADORES,
  MODOS,
  RATING_INICIAL,
  VOCE,
  atualizarRating,
  chanceDeAcerto,
  chanceDeVitoria,
  compararRanks,
  criarSorte,
  janelaDeBusca,
  orcamentoDoModo,
  procurarOponentes,
  rankDoRating,
  sortearEvento,
} from '../src/index.js';

describe('rating Glicko-2', () => {
  it('reproduz o exemplo canônico de Glickman', () => {
    // Glickman (2013): jogador 1500/200 contra 1400/30 (vitória), 1550/100
    // (derrota) e 1700/300 (derrota) → rating ≈ 1464,06 e RD ≈ 151,52.
    const depois = atualizarRating(
      { rating: 1500, rd: 200, volatilidade: 0.06 },
      [
        { oponente: { rating: 1400, rd: 30, volatilidade: 0.06 }, placar: 1 },
        { oponente: { rating: 1550, rd: 100, volatilidade: 0.06 }, placar: 0 },
        { oponente: { rating: 1700, rd: 300, volatilidade: 0.06 }, placar: 0 },
      ],
    );

    expect(depois.rating).toBeCloseTo(1464.06, 0);
    expect(depois.rd).toBeCloseTo(151.52, 0);
    expect(depois.volatilidade).toBeCloseTo(0.05999, 3);
  });

  it('vencer sobe e perder desce', () => {
    const oponente = { rating: 1500, rd: 80, volatilidade: 0.06 };
    const ganhou = atualizarRating(RATING_INICIAL, [{ oponente, placar: 1 }]);
    const perdeu = atualizarRating(RATING_INICIAL, [{ oponente, placar: 0 }]);

    expect(ganhou.rating).toBeGreaterThan(RATING_INICIAL.rating);
    expect(perdeu.rating).toBeLessThan(RATING_INICIAL.rating);
  });

  it('quem tem RD alto se move mais do que quem já está estabelecido', () => {
    const oponente = { rating: 1600, rd: 60, volatilidade: 0.06 };
    const novato = atualizarRating({ rating: 1500, rd: 320, volatilidade: 0.06 }, [
      { oponente, placar: 1 },
    ]);
    const veterano = atualizarRating({ rating: 1500, rd: 45, volatilidade: 0.06 }, [
      { oponente, placar: 1 },
    ]);

    expect(novato.rating - 1500).toBeGreaterThan(veterano.rating - 1500);
  });

  it('a incerteza diminui conforme se joga', () => {
    let estado = RATING_INICIAL;
    const oponente = { rating: 1500, rd: 70, volatilidade: 0.06 };
    for (let i = 0; i < 12; i++) {
      estado = atualizarRating(estado, [{ oponente, placar: i % 2 === 0 ? 1 : 0 }]);
    }
    expect(estado.rd).toBeLessThan(RATING_INICIAL.rd / 2);
  });

  it('sem jogar, a incerteza volta a crescer', () => {
    const parado = atualizarRating({ rating: 1800, rd: 50, volatilidade: 0.06 }, []);
    expect(parado.rd).toBeGreaterThan(50);
    expect(parado.rating).toBe(1800);
  });

  it('a chance de vitória é simétrica e favorece quem tem mais rating', () => {
    const forte = { rating: 2000, rd: 60, volatilidade: 0.06 };
    const fraco = { rating: 1400, rd: 60, volatilidade: 0.06 };

    expect(chanceDeVitoria(forte, fraco)).toBeGreaterThan(0.8);
    expect(chanceDeVitoria(forte, fraco) + chanceDeVitoria(fraco, forte)).toBeCloseTo(1, 5);
  });
});

describe('ranks', () => {
  it('traduz rating em faixa e divisão', () => {
    expect(rankDoRating(500).faixa.id).toBe('ferro');
    expect(rankDoRating(1500).faixa.id).toBe('ouro');
    expect(rankDoRating(2700).rotulo).toBe('Desafiante');
  });

  it('a divisão I é o topo da faixa', () => {
    const baixo = rankDoRating(1400); // acabou de entrar em Ouro
    const alto = rankDoRating(1640); // quase Platina
    expect(baixo.divisao).toBe(3);
    expect(alto.divisao).toBe(1);
  });

  it('detecta promoção e rebaixamento', () => {
    expect(compararRanks(1390, 1410).subiu).toBe(true);
    expect(compararRanks(1410, 1390).desceu).toBe(true);
    expect(compararRanks(1500, 1505).subiu).toBe(false);
  });

  it('todo jogador da base cai numa faixa válida', () => {
    for (const jogador of [...JOGADORES, VOCE]) {
      const rank = rankDoRating(jogador.rating.rating);
      expect(rank.rotulo.length).toBeGreaterThan(0);
      expect(rank.pontos).toBeGreaterThanOrEqual(0);
      expect(rank.pontos).toBeLessThanOrEqual(100);
    }
  });
});

describe('pareamento', () => {
  it('acha oponentes de rating próximo', () => {
    const sorte = criarSorte(7);
    const [oponente] = procurarOponentes(VOCE, 1, 0, sorte);
    expect(oponente).toBeDefined();
    expect(Math.abs((oponente?.rating.rating ?? 0) - VOCE.rating.rating)).toBeLessThan(400);
  });

  it('a janela abre com o tempo de espera', () => {
    expect(janelaDeBusca(0)).toBeLessThan(janelaDeBusca(5));
  });

  it('enche a partida de oito mesmo quando a vizinhança é rala', () => {
    const sorte = criarSorte(11);
    expect(procurarOponentes(VOCE, 7, 3, sorte)).toHaveLength(7);
  });

  it('nunca pareia alguém consigo mesmo', () => {
    const sorte = criarSorte(3);
    const oponentes = procurarOponentes(JOGADORES[0]!, 5, 10, sorte);
    expect(oponentes.some((o) => o.id === JOGADORES[0]!.id)).toBe(false);
  });
});

describe('bots jogam de verdade', () => {
  it('a habilidade acompanha o rating, e ninguém é infalível', () => {
    const forte = JOGADORES[0]!;
    const fraco = JOGADORES[JOGADORES.length - 1]!;

    expect(chanceDeAcerto(forte, 'dificil')).toBeGreaterThan(chanceDeAcerto(fraco, 'dificil'));
    expect(chanceDeAcerto(forte, 'dificil')).toBeLessThanOrEqual(0.93);
    expect(chanceDeAcerto(fraco, 'facil')).toBeGreaterThanOrEqual(0.18);
  });
});

describe('eventos aleatórios', () => {
  it('respeita o orçamento de impacto da partida', () => {
    const sorte = criarSorte(42);
    const orcamento = orcamentoDoModo('duelo');
    const sairam: string[] = [];

    for (let i = 0; i < 40; i++) {
      const evento = sortearEvento('duelo', orcamento, sairam, sorte);
      if (evento === null) break;
      sairam.push(evento.id);
    }

    expect(orcamento.gasto).toBeLessThanOrEqual(orcamento.teto);
    expect(sortearEvento('duelo', orcamento, sairam, sorte)).toBeNull();
  });

  it('só sorteia evento compatível com o modo', () => {
    const sorte = criarSorte(5);
    const orcamento = { teto: 99, gasto: 0 };
    for (let i = 0; i < 30; i++) {
      expect(sortearEvento('duelo', orcamento, [], sorte)?.modos).toContain('duelo');
    }
  });

  it('nenhum evento é decorativo: todos têm efeito e impacto declarados', () => {
    for (const evento of EVENTOS) {
      expect(evento.impacto).toBeGreaterThanOrEqual(1);
      expect(evento.impacto).toBeLessThanOrEqual(3);
      expect(evento.descricao.length).toBeGreaterThan(10);
    }
  });

  it('nenhum evento promete pontos, porque pontos não existem mais', () => {
    // O placar conta casos de teste. Evento que fala de "pontos" ou de
    // "multiplicador" descreve uma economia que o motor não tem — e promessa
    // que a tela não cumpre é pior do que evento nenhum.
    for (const evento of EVENTOS) {
      expect(`${evento.nome} ${evento.descricao}`.toLowerCase()).not.toMatch(
        /pontos|multiplicador|combo/,
      );
    }
  });

  it('todo evento vale em pelo menos um modo que existe', () => {
    for (const evento of EVENTOS) {
      expect(evento.modos.length).toBeGreaterThan(0);
      for (const modo of evento.modos) {
        expect(Object.keys(MODOS)).toContain(modo);
      }
    }
  });
});
