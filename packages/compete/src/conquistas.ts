/**
 * Conquistas.
 *
 * Duas regras que decidem se um sistema de conquistas vale alguma coisa:
 *
 * 1. **Toda conquista é derivada, nunca atribuída.** O critério é uma função
 *    pura sobre o perfil — então ninguém "ganha" uma medalha por fora, e a
 *    mesma conta pode ser refeita e auditada. Medalha distribuída à mão é
 *    decoração; medalha derivada é informação.
 * 2. **Conquista fácil não é conquista.** Se todo mundo tem, ela deixa de
 *    dizer qualquer coisa sobre quem tem. Por isso a raridade é declarada e a
 *    tela mostra quantos jogadores da base alcançaram cada uma.
 */
import { rankDoRating } from './rank.js';
import type { PerfilDeJogador } from './jogadores.js';

export type Raridade = 'comum' | 'incomum' | 'rara' | 'lendaria';

export interface Conquista {
  readonly id: string;
  readonly nome: string;
  readonly descricao: string;
  /** Glifo geométrico — nada de adesivo colorido. */
  readonly glifo: string;
  readonly raridade: Raridade;
  /** Papel visual, resolvido em token pela UI. */
  readonly cor: 'compare' | 'swap' | 'read' | 'sorted' | 'visited' | 'write' | 'graphite';
  readonly criterio: (perfil: PerfilDeJogador) => boolean;
}

const partidas = (perfil: PerfilDeJogador): number => perfil.vitorias + perfil.derrotas;

const aproveitamento = (perfil: PerfilDeJogador): number =>
  partidas(perfil) === 0 ? 0 : perfil.vitorias / partidas(perfil);

export const CONQUISTAS: readonly Conquista[] = [
  {
    id: 'fundador',
    nome: 'Fundador',
    descricao: 'Estava aqui antes de existir ranking.',
    glifo: '◈',
    raridade: 'lendaria',
    cor: 'compare',
    criterio: (perfil) => perfil.admin === true,
  },
  {
    id: 'desafiante',
    nome: 'Desafiante',
    descricao: 'Chegou à faixa mais alta da plataforma.',
    glifo: '▲',
    raridade: 'lendaria',
    cor: 'sorted',
    criterio: (perfil) => rankDoRating(perfil.rating.rating).faixa.id === 'desafiante',
  },
  {
    id: 'mil-partidas',
    nome: 'Veterano',
    descricao: 'Mais de 500 partidas disputadas.',
    glifo: '≡',
    raridade: 'rara',
    cor: 'visited',
    criterio: (perfil) => partidas(perfil) >= 500,
  },
  {
    id: 'dominante',
    nome: 'Dominante',
    descricao: 'Vence mais de 70% das partidas.',
    glifo: '◤',
    raridade: 'rara',
    cor: 'swap',
    criterio: (perfil) => partidas(perfil) >= 50 && aproveitamento(perfil) >= 0.7,
  },
  {
    id: 'demolidor',
    nome: 'Demolidor',
    descricao: 'Derrubou 100 torres no Trick Towers.',
    glifo: '⛏',
    raridade: 'rara',
    cor: 'swap',
    criterio: (perfil) => (perfil.torresDerrubadas ?? 0) >= 100,
  },
  {
    id: 'combo-dez',
    nome: 'Sequência de dez',
    descricao: 'Dez acertos seguidos numa mesma partida.',
    glifo: '⚡',
    raridade: 'incomum',
    cor: 'write',
    criterio: (perfil) => (perfil.maiorCombo ?? 0) >= 10,
  },
  {
    id: 'mil-problemas',
    nome: 'Mil problemas',
    descricao: 'Resolveu mil problemas na plataforma.',
    glifo: '∑',
    raridade: 'incomum',
    cor: 'read',
    criterio: (perfil) => (perfil.resolvidos ?? 0) >= 1000,
  },
  {
    id: 'poliglota',
    nome: 'Poliglota',
    descricao: 'Submeteu solução em quatro linguagens diferentes.',
    glifo: '⌘',
    raridade: 'incomum',
    cor: 'visited',
    criterio: (perfil) => (perfil.linguagens?.length ?? 0) >= 4,
  },
  {
    id: 'primeira-vitoria',
    nome: 'Primeira vitória',
    descricao: 'Venceu a primeira partida ranqueada.',
    glifo: '✦',
    raridade: 'comum',
    cor: 'graphite',
    criterio: (perfil) => perfil.vitorias >= 1,
  },
  {
    id: 'persistente',
    nome: 'Persistente',
    descricao: 'Voltou depois de dez derrotas.',
    glifo: '↻',
    raridade: 'comum',
    cor: 'graphite',
    criterio: (perfil) => perfil.derrotas >= 10 && perfil.vitorias >= 1,
  },
];

/** As conquistas de um perfil, das mais raras para as mais comuns. */
export function conquistasDe(perfil: PerfilDeJogador): readonly Conquista[] {
  const ordem: Record<Raridade, number> = { lendaria: 0, rara: 1, incomum: 2, comum: 3 };
  return CONQUISTAS.filter((conquista) => conquista.criterio(perfil)).sort(
    (a, b) => ordem[a.raridade] - ordem[b.raridade],
  );
}

/**
 * Quantos jogadores da base têm a conquista. É o número que dá sentido à
 * medalha: "3 de 24" diz algo; um ícone dourado sozinho não diz nada.
 */
export function quantosTem(conquista: Conquista, base: readonly PerfilDeJogador[]): number {
  return base.filter((perfil) => conquista.criterio(perfil)).length;
}
