/**
 * Do fim da partida ao rating.
 *
 * Isto mora fora de `partida.ts` de propósito. A partida sabe contar casos; ela
 * não precisa saber o que é Glicko-2, e o dia em que o rating virar
 * responsabilidade do servidor é este arquivo que muda de lado, não o motor.
 *
 * ── A decisão que dá trabalho explicar ────────────────────────────────────
 *
 * O placar é **parcial**: alguém termina 5 de 7 contra 3 de 7. Glicko-2 come
 * placar em [0, 1], e seria fácil jogar `casos/total` lá dentro — mas isso
 * mediria produtividade, não confronto. Quem passa 5 contra um adversário que
 * passou 3 **venceu**, e quem passa 5 contra alguém que passou 6 perdeu, mesmo
 * tendo passado quase tudo.
 *
 * Então o placar do rating é o do **confronto direto**: 1 quando passou mais, 0
 * quando passou menos, 0,5 quando empatou em casos **e** em tentativas. Num
 * modo de quatro pessoas isso dá três confrontos de uma partida, o que é
 * exatamente o que o Glickman (2013) espera em período de avaliação.
 */
import { atualizarRating, resumir, type Confronto, type ResumoDeRating } from './glicko.js';
import type { EstadoDoCompetidor, FimDePartida } from './partida.js';

export interface ContasDaPartida {
  readonly rating: ResumoDeRating;
  readonly voceVenceu: boolean;
  /** 1 é o primeiro lugar. */
  readonly posicao: number;
  readonly classificacao: readonly EstadoDoCompetidor[];
  /** Quem o fim da partida aponta como vencedor; `null` em empate puro. */
  readonly vencedor: EstadoDoCompetidor | null;
}

/** Ordem canônica: mais casos ganha, empate desempata por menos tentativas. */
export function classificar(
  placar: readonly EstadoDoCompetidor[],
): readonly EstadoDoCompetidor[] {
  return [...placar].sort(
    (a, b) => b.casosPassados - a.casosPassados || a.tentativas - b.tentativas,
  );
}

/** Quem o fim aponta. Em `tempo` quem lidera; em `desistencia`, quem ficou. */
export function vencedorDe(
  fim: FimDePartida,
  placar: readonly EstadoDoCompetidor[],
): EstadoDoCompetidor | null {
  const por = (id: string) => placar.find((c) => c.perfil.id === id) ?? null;

  switch (fim.tipo) {
    case 'resolvido':
    case 'torre':
      return por(fim.vencedor);
    case 'desistencia': {
      // Desistir entrega a partida: o vencedor é o próximo na classificação.
      const resto = placar.filter((c) => c.perfil.id !== fim.quem);
      return classificar(resto)[0] ?? null;
    }
    case 'tempo': {
      const ordem = classificar(fim.placar);
      const primeiro = ordem[0];
      const segundo = ordem[1];
      if (primeiro === undefined) return null;
      // Empate de verdade — mesmos casos e mesmas tentativas — não tem vencedor,
      // e inventar um faria o rating mentir sobre o que aconteceu.
      if (
        segundo !== undefined &&
        segundo.casosPassados === primeiro.casosPassados &&
        segundo.tentativas === primeiro.tentativas
      ) {
        return null;
      }
      return primeiro;
    }
  }
}

/** Placar de confronto entre dois competidores, em [0, 1]. */
function placarContra(meu: EstadoDoCompetidor, outro: EstadoDoCompetidor): 0 | 0.5 | 1 {
  if (meu.casosPassados > outro.casosPassados) return 1;
  if (meu.casosPassados < outro.casosPassados) return 0;
  if (meu.tentativas < outro.tentativas) return 1;
  if (meu.tentativas > outro.tentativas) return 0;
  return 0.5;
}

/**
 * Fecha as contas de uma partida para quem jogou (`eu`).
 *
 * `fim` é o que o motor devolveu; `placar` é o estado final de todos. O rating
 * sai de um confronto por adversário, nunca de um número agregado.
 */
export function contasDaPartida(
  fim: FimDePartida,
  placar: readonly EstadoDoCompetidor[],
  euId: string,
): ContasDaPartida {
  const eu = placar.find((c) => c.perfil.id === euId);
  if (eu === undefined) throw new Error(`competidor ${euId} não está nesta partida`);

  const confrontos: Confronto[] = placar
    .filter((outro) => outro.perfil.id !== euId)
    .map((outro) => ({ oponente: outro.perfil.rating, placar: placarContra(eu, outro) }));

  // Desistir conta como derrota contra todos, independentemente do placar
  // parcial. Senão sair na frente seria estratégia, e aí o modo acaba.
  const desistiu = fim.tipo === 'desistencia' && fim.quem === euId;
  const efetivos: Confronto[] = desistiu
    ? confrontos.map((c) => ({ ...c, placar: 0 }))
    : confrontos;

  const depois = atualizarRating(eu.perfil.rating, efetivos);
  const vencedor = vencedorDe(fim, placar);

  // Quem desistiu vai para o fim da classificação mesmo liderando em casos:
  // a tela não pode coroar quem saiu, e "1º lugar · desistiu" seria isso.
  const classificacao =
    fim.tipo === 'desistencia'
      ? [
          ...classificar(placar.filter((c) => c.perfil.id !== fim.quem)),
          ...placar.filter((c) => c.perfil.id === fim.quem),
        ]
      : classificar(placar);

  return {
    rating: resumir(eu.perfil.rating, depois),
    voceVenceu: !desistiu && vencedor?.perfil.id === euId,
    posicao: classificacao.findIndex((c) => c.perfil.id === euId) + 1,
    classificacao,
    vencedor,
  };
}
