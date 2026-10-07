/**
 * As contas da partida.
 *
 * `CLAUDE.md` pede **100%** de cobertura em pontuação e rating, e é o único
 * lugar do produto com essa exigência: um erro aqui não aparece na tela, ele
 * aparece três semanas depois como "o rating está estranho", quando ninguém
 * mais lembra o que mudou.
 */
import { describe, expect, it } from 'vitest';

import { JOGADORES, VOCE, type PerfilDeJogador } from './jogadores.js';
import type { EstadoDoCompetidor, FimDePartida } from './partida.js';
import { classificar, contasDaPartida, vencedorDe } from './resultado.js';

const competidor = (
  perfil: PerfilDeJogador,
  casosPassados: number,
  tentativas = 1,
): EstadoDoCompetidor => ({
  perfil,
  casosPassados,
  totalDeCasos: 7,
  tentativas,
  estrutura: null,
  vivo: true,
  resolvidoEm: casosPassados === 7 ? 10 : null,
});

const eu = (casos: number, tentativas = 1) => competidor(VOCE, casos, tentativas);
const rival = (casos: number, tentativas = 1) =>
  competidor({ ...(JOGADORES[8] as PerfilDeJogador), id: 'rival' }, casos, tentativas);
const terceiro = (casos: number, tentativas = 1) =>
  competidor({ ...(JOGADORES[9] as PerfilDeJogador), id: 'terceiro' }, casos, tentativas);

describe('classificação', () => {
  it('mais casos vem antes', () => {
    expect(classificar([eu(3), rival(6)]).map((c) => c.perfil.id)).toEqual(['rival', VOCE.id]);
  });

  it('empate em casos desempata por menos tentativas', () => {
    expect(classificar([eu(4, 5), rival(4, 2)]).map((c) => c.perfil.id)).toEqual([
      'rival',
      VOCE.id,
    ]);
  });

  it('não mexe no array que recebeu', () => {
    const placar = [eu(1), rival(6)];
    classificar(placar);

    expect(placar[0]?.perfil.id).toBe(VOCE.id);
  });
});

describe('quem venceu', () => {
  it('resolvido aponta quem resolveu', () => {
    const fim: FimDePartida = { tipo: 'resolvido', vencedor: 'rival', em: 90 };

    expect(vencedorDe(fim, [eu(5), rival(7)])?.perfil.id).toBe('rival');
  });

  it('torre aponta quem ficou de pé', () => {
    const fim: FimDePartida = { tipo: 'torre', vencedor: VOCE.id, em: 120 };

    expect(vencedorDe(fim, [eu(4), rival(2)])?.perfil.id).toBe(VOCE.id);
  });

  it('tempo aponta quem lidera', () => {
    const placar = [eu(5), rival(3)];
    const fim: FimDePartida = { tipo: 'tempo', placar };

    expect(vencedorDe(fim, placar)?.perfil.id).toBe(VOCE.id);
  });

  it('empate total não tem vencedor — inventar um faria o rating mentir', () => {
    const placar = [eu(4, 2), rival(4, 2)];
    const fim: FimDePartida = { tipo: 'tempo', placar };

    expect(vencedorDe(fim, placar)).toBeNull();
  });

  it('mesmo número de casos com menos tentativas vence', () => {
    const placar = [eu(4, 1), rival(4, 3)];
    const fim: FimDePartida = { tipo: 'tempo', placar };

    expect(vencedorDe(fim, placar)?.perfil.id).toBe(VOCE.id);
  });

  it('placar vazio no fim por tempo não quebra', () => {
    expect(vencedorDe({ tipo: 'tempo', placar: [] }, [])).toBeNull();
  });

  it('desistência entrega a partida para quem ficou', () => {
    const fim: FimDePartida = { tipo: 'desistencia', quem: VOCE.id };

    expect(vencedorDe(fim, [eu(6), rival(1)])?.perfil.id).toBe('rival');
  });

  it('id desconhecido devolve nulo em vez de um competidor errado', () => {
    const fim: FimDePartida = { tipo: 'resolvido', vencedor: 'ninguem', em: 1 };

    expect(vencedorDe(fim, [eu(1), rival(1)])).toBeNull();
  });

  it('desistência de todo mundo não tem quem coroar', () => {
    expect(vencedorDe({ tipo: 'desistencia', quem: VOCE.id }, [eu(1)])).toBeNull();
  });
});

describe('o rating sai do confronto, não da produtividade', () => {
  it('passar mais casos que o adversário conta como vitória', () => {
    const placar = [eu(5), rival(3)];
    const contas = contasDaPartida({ tipo: 'tempo', placar }, placar, VOCE.id);

    expect(contas.voceVenceu).toBe(true);
    expect(contas.rating.delta).toBeGreaterThan(0);
  });

  it('passar quase tudo e perder o confronto é derrota', () => {
    // 6 de 7 é quase tudo. Contra alguém que fez 7, é derrota — e o rating
    // precisa dizer isso, senão ele mede esforço em vez de resultado.
    const placar = [eu(6), rival(7)];
    const contas = contasDaPartida({ tipo: 'resolvido', vencedor: 'rival', em: 80 }, placar, VOCE.id);

    expect(contas.voceVenceu).toBe(false);
    expect(contas.rating.delta).toBeLessThan(0);
  });

  it('empate puro quase não move o rating', () => {
    const placar = [eu(4, 2), rival(4, 2)];
    const contas = contasDaPartida({ tipo: 'tempo', placar }, placar, VOCE.id);

    expect(Math.abs(contas.rating.delta)).toBeLessThan(
      Math.abs(contasDaPartida({ tipo: 'tempo', placar: [eu(7), rival(0)] }, [eu(7), rival(0)], VOCE.id).rating.delta),
    );
    expect(contas.voceVenceu).toBe(false);
  });

  it('numa partida de quatro, cada adversário é um confronto', () => {
    // Glickman (2013) espera vários confrontos por período de avaliação. Um
    // número agregado só não daria a mesma informação ao sistema.
    const placar = [eu(5), rival(3), terceiro(6)];
    const contas = contasDaPartida({ tipo: 'tempo', placar }, placar, VOCE.id);

    expect(contas.posicao).toBe(2);
    expect(contas.classificacao.map((c) => c.perfil.id)).toEqual(['terceiro', VOCE.id, 'rival']);
  });

  it('desistir conta como derrota contra todos, mesmo liderando', () => {
    // Senão sair na frente seria estratégia — e aí o modo acaba.
    const placar = [eu(6), rival(1), terceiro(0)];
    const fim: FimDePartida = { tipo: 'desistencia', quem: VOCE.id };

    const contas = contasDaPartida(fim, placar, VOCE.id);

    expect(contas.voceVenceu).toBe(false);
    expect(contas.rating.delta).toBeLessThan(0);
  });

  it('quem desistiu vai para o fim da classificação, por mais casos que tenha', () => {
    const placar = [eu(6), rival(1)];
    const contas = contasDaPartida({ tipo: 'desistencia', quem: VOCE.id }, placar, VOCE.id);

    expect(contas.classificacao.map((c) => c.perfil.id)).toEqual(['rival', VOCE.id]);
    expect(contas.posicao).toBe(2);
  });

  it('quem ficou quando o outro desistiu ganha a partida', () => {
    const placar = [eu(6), rival(1)];
    const contas = contasDaPartida({ tipo: 'desistencia', quem: VOCE.id }, placar, 'rival');

    expect(contas.voceVenceu).toBe(true);
  });

  it('a torre que sobrou vence, independentemente dos casos', () => {
    const placar = [eu(2), rival(5)];
    const contas = contasDaPartida({ tipo: 'torre', vencedor: VOCE.id, em: 200 }, placar, VOCE.id);

    expect(contas.voceVenceu).toBe(true);
  });

  it('o resumo traz antes, depois e confiança', () => {
    const placar = [eu(7), rival(2)];
    const contas = contasDaPartida({ tipo: 'resolvido', vencedor: VOCE.id, em: 60 }, placar, VOCE.id);

    expect(contas.rating.antes).toEqual(VOCE.rating);
    expect(contas.rating.depois.rating).toBeGreaterThan(VOCE.rating.rating);
    expect(contas.rating.confianca).toBeGreaterThan(0);
  });

  it('pedir contas de quem não jogou é erro, não zero silencioso', () => {
    const placar = [eu(1), rival(1)];

    expect(() => contasDaPartida({ tipo: 'tempo', placar }, placar, 'fantasma')).toThrow(
      /não está nesta partida/,
    );
  });
});
