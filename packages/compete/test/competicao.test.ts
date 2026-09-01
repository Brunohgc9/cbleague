import { describe, expect, it } from 'vitest';

import {
  EVENTOS,
  JOGADORES,
  MODOS,
  Partida,
  PROBLEMAS,
  RATING_INICIAL,
  VOCE,
  atualizarRating,
  chanceDeAcerto,
  chanceDeVitoria,
  compararRanks,
  criarPartida,
  criarSorte,
  janelaDeBusca,
  orcamentoDoModo,
  procurarOponentes,
  rankDoRating,
  sortearEvento,
  type Modo,
} from '../src/index.js';

/** Roda a partida até o fim, respondendo sempre certo — o teto do jogador. */
function jogarPerfeito(partida: Partida, passo = 1): void {
  for (let i = 0; i < 5000 && !partida.terminada; i++) {
    if (partida.problemaAtual === null) {
      const problema = partida.sortearProblema();
      partida.responder(problema.pergunta.resposta);
    }
    partida.avancar(passo);
  }
}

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

  it('bot erra e acerta ao longo de uma partida', () => {
    const partida = criarPartida('maratona', VOCE, JOGADORES.slice(4, 11), 99);
    for (let i = 0; i < MODOS.maratona.duracao; i++) partida.avancar(1);

    const bots = partida.competidores.slice(1);
    expect(bots.some((b) => b.resolvidos > 0)).toBe(true);
    expect(bots.some((b) => b.erros > 0)).toBe(true);
  });
});

describe('eventos aleatórios', () => {
  it('respeita o orçamento de impacto da partida', () => {
    const sorte = criarSorte(42);
    const orcamento = orcamentoDoModo('rapida');
    const sairam: string[] = [];

    for (let i = 0; i < 40; i++) {
      const evento = sortearEvento('rapida', orcamento, sairam, sorte);
      if (evento === null) break;
      sairam.push(evento.id);
    }

    expect(orcamento.gasto).toBeLessThanOrEqual(orcamento.teto);
    expect(sortearEvento('rapida', orcamento, sairam, sorte)).toBeNull();
  });

  it('só sorteia evento compatível com o modo', () => {
    const sorte = criarSorte(5);
    const orcamento = { teto: 99, gasto: 0 };
    for (let i = 0; i < 30; i++) {
      const evento = sortearEvento('rapida', orcamento, [], sorte);
      expect(evento?.modos).toContain('rapida');
    }
  });

  it('nenhum evento é decorativo: todos têm efeito e impacto declarados', () => {
    for (const evento of EVENTOS) {
      expect(evento.impacto).toBeGreaterThanOrEqual(1);
      expect(evento.impacto).toBeLessThanOrEqual(3);
      expect(evento.descricao.length).toBeGreaterThan(10);
    }
  });

  it('não dispara evento novo nos 20 segundos finais', () => {
    const partida = criarPartida('rapida', VOCE, [JOGADORES[10]!], 123);
    partida.avancar(MODOS.rapida.duracao - 15);
    const antes = partida.log.filter((l) => l.tipo === 'evento').length;
    for (let i = 0; i < 14; i++) partida.avancar(1);
    expect(partida.log.filter((l) => l.tipo === 'evento').length).toBe(antes);
  });
});

describe('determinismo', () => {
  it.each(['rapida', 'maratona', 'torres'] as const)(
    '%s: mesma semente, mesma partida',
    (modo: Modo) => {
      const rodar = (): string => {
        const partida = criarPartida(modo, VOCE, JOGADORES.slice(3, 10), 20260819);
        jogarPerfeito(partida);
        return JSON.stringify({
          log: partida.log,
          placar: partida.classificacao.map((c) => [c.perfil.id, c.pontos, c.blocos]),
        });
      };
      expect(rodar()).toBe(rodar());
    },
  );

  it('sementes diferentes produzem partidas diferentes', () => {
    const uma = criarPartida('torres', VOCE, JOGADORES.slice(0, 3), 1);
    const outra = criarPartida('torres', VOCE, JOGADORES.slice(0, 3), 2);
    jogarPerfeito(uma);
    jogarPerfeito(outra);
    expect(JSON.stringify(uma.log)).not.toBe(JSON.stringify(outra.log));
  });
});

describe('duelo rápido', () => {
  it('termina no tempo e devolve resultado auditável', () => {
    const partida = criarPartida('rapida', VOCE, [JOGADORES[13]!], 77);
    jogarPerfeito(partida);

    expect(partida.terminada).toBe(true);
    expect(partida.resultado).not.toBeNull();
    expect(partida.resultado?.classificacao).toHaveLength(2);
    expect(partida.resultado?.rating.antes.rating).toBe(VOCE.rating.rating);
    expect(Number.isFinite(partida.resultado?.rating.delta ?? Number.NaN)).toBe(true);
  });

  it('acertar tudo rende mais pontos do que não jogar', () => {
    const jogando = criarPartida('rapida', VOCE, [JOGADORES[13]!], 5);
    jogarPerfeito(jogando);

    const parado = criarPartida('rapida', VOCE, [JOGADORES[13]!], 5);
    for (let i = 0; i < MODOS.rapida.duracao; i++) parado.avancar(1);

    expect(jogando.voce.pontos).toBeGreaterThan(parado.voce.pontos);
    expect(parado.voce.pontos).toBe(0);
  });

  it('errar zera o combo mas não elimina ninguém', () => {
    const partida = criarPartida('rapida', VOCE, [JOGADORES[13]!], 9);
    const problema = partida.sortearProblema();
    partida.responder(problema.pergunta.resposta);
    expect(partida.voce.combo).toBe(1);

    const outro = partida.sortearProblema();
    const errada = (outro.pergunta.resposta + 1) % outro.pergunta.opcoes.length;
    const resultado = partida.responder(errada);

    expect(resultado.correta).toBe(false);
    expect(resultado.explicacao.length).toBeGreaterThan(10);
    expect(partida.voce.combo).toBe(0);
    expect(partida.voce.vivo).toBe(true);
  });

  it('o combo aumenta o valor de cada acerto', () => {
    const partida = criarPartida('rapida', VOCE, [JOGADORES[13]!], 31);
    const pontos: number[] = [];
    for (let i = 0; i < 5; i++) {
      const problema = partida.sortearProblema();
      pontos.push(partida.responder(problema.pergunta.resposta).pontos);
    }
    expect(Math.max(...pontos)).toBeGreaterThan(Math.min(...pontos));
  });
});

describe('Trick Towers', () => {
  it('acerto derruba bloco do adversário', () => {
    const partida = criarPartida('torres', VOCE, JOGADORES.slice(0, 3), 4242);
    const inicial = partida.competidores[1]!.blocos;

    const problema = partida.sortearProblema();
    const resultado = partida.responder(problema.pergunta.resposta);

    expect(resultado.dano).toBeGreaterThan(0);
    expect(partida.competidores[1]!.blocos).toBeLessThan(inicial);
  });

  it('torre zerada elimina, e o último de pé vence', () => {
    const partida = criarPartida('torres', VOCE, [JOGADORES[19]!], 8);
    jogarPerfeito(partida);

    expect(partida.terminada).toBe(true);
    const vencedor = partida.resultado?.vencedor;
    expect(vencedor?.blocos).toBeGreaterThan(0);
    expect(partida.competidores.filter((c) => !c.vivo).length).toBeGreaterThanOrEqual(1);
  });

  it('a torre nunca fica negativa', () => {
    const partida = criarPartida('torres', VOCE, JOGADORES.slice(0, 3), 15);
    jogarPerfeito(partida);
    for (const quem of partida.competidores) expect(quem.blocos).toBeGreaterThanOrEqual(0);
  });
});

describe('maratona', () => {
  it('sobe a dificuldade conforme o tempo passa', () => {
    const partida = criarPartida('maratona', VOCE, JOGADORES.slice(0, 7), 2024);

    const cedo = [...Array(6)].map(() => partida.sortearProblema().dificuldade);
    partida.avancar(MODOS.maratona.duracao * 0.85);
    const tarde = [...Array(6)].map(() => partida.sortearProblema().dificuldade);

    const peso = (d: string): number => (d === 'facil' ? 0 : d === 'medio' ? 1 : 2);
    const media = (lista: string[]): number => lista.reduce((s, d) => s + peso(d), 0) / lista.length;

    expect(media(tarde)).toBeGreaterThan(media(cedo));
  });

  it('classifica oito competidores e dá posição a quem jogou', () => {
    const partida = criarPartida('maratona', VOCE, JOGADORES.slice(0, 7), 55);
    jogarPerfeito(partida);

    expect(partida.resultado?.classificacao).toHaveLength(8);
    expect(partida.resultado?.posicao).toBeGreaterThanOrEqual(1);
    expect(partida.resultado?.posicao).toBeLessThanOrEqual(8);
  });
});

describe('banco de problemas', () => {
  it('toda pergunta tem resposta válida e explicação', () => {
    for (const problema of PROBLEMAS) {
      expect(problema.pergunta.opcoes.length).toBeGreaterThanOrEqual(2);
      expect(problema.pergunta.resposta).toBeGreaterThanOrEqual(0);
      expect(problema.pergunta.resposta).toBeLessThan(problema.pergunta.opcoes.length);
      expect(problema.pergunta.explicacao.length).toBeGreaterThan(20);
      expect(problema.tempoTipico).toBeGreaterThan(30);
    }
  });

  it('cobre as três dificuldades', () => {
    const dificuldades = new Set(PROBLEMAS.map((p) => p.dificuldade));
    expect([...dificuldades].sort()).toEqual(['dificil', 'facil', 'medio']);
  });
});
