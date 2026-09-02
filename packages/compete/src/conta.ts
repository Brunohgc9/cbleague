/**
 * Contas locais.
 *
 * **Não existe segurança aqui, e isso está declarado na tela.** Sem e-mail, sem
 * senha, sem servidor: o perfil mora no navegador de quem jogou. É a escolha
 * certa para o estágio atual — pedir cadastro antes de a pessoa ver o produto
 * derruba a maior parte de quem chegou, e guardar senha sem backend seria pior
 * do que não guardar nada.
 *
 * O que **não** se pode fazer é fingir que é conta de verdade. A tela diz
 * "só neste navegador", o rating some se o armazenamento for limpo, e nada
 * disso vale para ranking oficial enquanto não houver servidor autoritativo.
 *
 * A parte pura mora aqui — criar, validar e serializar — para poder ser testada
 * sem browser. O `localStorage` fica na aplicação, que é onde ele existe.
 */
import { RATING_INICIAL } from './glicko.js';
import type { PerfilDeJogador } from './jogadores.js';

export const NOME_MINIMO = 3;
export const NOME_MAXIMO = 18;

export type ValidacaoDeNome = { readonly ok: true } | { readonly ok: false; readonly motivo: string };

/**
 * Regras de nome. Curtas de propósito: cada restrição a mais é uma chance a
 * mais de a pessoa desistir na primeira tela.
 */
export function validarNome(nome: string): ValidacaoDeNome {
  const limpo = nome.trim();

  if (limpo.length < NOME_MINIMO) {
    return { ok: false, motivo: `precisa de pelo menos ${NOME_MINIMO} caracteres` };
  }
  if (limpo.length > NOME_MAXIMO) {
    return { ok: false, motivo: `no máximo ${NOME_MAXIMO} caracteres` };
  }
  if (!/^[\p{L}\p{N}._-]+$/u.test(limpo)) {
    return { ok: false, motivo: 'use letras, números, ponto, hífen ou sublinhado' };
  }
  return { ok: true };
}

/** Duas letras para o crachá, tiradas do próprio nome. */
export function siglaDe(nome: string): string {
  const partes = nome.split(/[^\p{L}\p{N}]+/u).filter((parte) => parte !== '');

  if (partes.length >= 2) {
    return `${partes[0]?.[0] ?? ''}${partes[1]?.[0] ?? ''}`.toUpperCase();
  }
  return (partes[0] ?? nome).slice(0, 2).toUpperCase();
}

/**
 * Cria a conta.
 *
 * Começa com rating 1500 e **RD alto** — o sistema declara que ainda não sabe
 * quem é a pessoa, e as primeiras partidas movem muito o rating. É o oposto de
 * chutar um valor confortável e demorar cinquenta partidas para corrigir.
 */
export function criarConta(nome: string): PerfilDeJogador {
  const limpo = nome.trim();

  return {
    id: `local:${limpo.toLowerCase()}`,
    nome: limpo,
    sigla: siglaDe(limpo),
    rating: { ...RATING_INICIAL },
    ehBot: false,
    bandeira: '🇧🇷',
    vitorias: 0,
    derrotas: 0,
    titulo: 'recém-chegado',
    entrouEm: '2026',
    maiorCombo: 0,
    resolvidos: 0,
    torresDerrubadas: 0,
    linguagens: [],
  };
}

/** Formato guardado no navegador. A versão permite migrar sem perder conta. */
export interface ContaGuardada {
  readonly versao: 1;
  readonly perfil: PerfilDeJogador;
  /** Partidas jogadas nesta conta, para a tela mostrar histórico. */
  readonly partidas: number;
}

export function serializarConta(perfil: PerfilDeJogador, partidas: number): string {
  return JSON.stringify({ versao: 1, perfil, partidas } satisfies ContaGuardada);
}

/**
 * Lê a conta guardada. **Nunca lança**: armazenamento corrompido, versão antiga
 * ou JSON pela metade devolvem `null`, e a aplicação mostra a tela de entrada
 * em vez de quebrar na inicialização.
 */
export function lerConta(texto: string | null): ContaGuardada | null {
  if (texto === null || texto === '') return null;

  try {
    const cru = JSON.parse(texto) as Partial<ContaGuardada>;
    if (cru.versao !== 1) return null;

    const perfil = cru.perfil;
    if (
      perfil === undefined ||
      typeof perfil.nome !== 'string' ||
      typeof perfil.rating?.rating !== 'number'
    ) {
      return null;
    }

    return { versao: 1, perfil, partidas: typeof cru.partidas === 'number' ? cru.partidas : 0 };
  } catch {
    return null;
  }
}

/** Aplica o resultado de uma partida ao perfil guardado. */
export function aplicarResultado(
  perfil: PerfilDeJogador,
  venceu: boolean,
  ratingNovo: PerfilDeJogador['rating'],
  extras: { maiorCombo?: number; resolvidos?: number; torresDerrubadas?: number } = {},
): PerfilDeJogador {
  return {
    ...perfil,
    rating: ratingNovo,
    vitorias: perfil.vitorias + (venceu ? 1 : 0),
    derrotas: perfil.derrotas + (venceu ? 0 : 1),
    maiorCombo: Math.max(perfil.maiorCombo ?? 0, extras.maiorCombo ?? 0),
    resolvidos: (perfil.resolvidos ?? 0) + (extras.resolvidos ?? 0),
    torresDerrubadas: (perfil.torresDerrubadas ?? 0) + (extras.torresDerrubadas ?? 0),
  };
}
