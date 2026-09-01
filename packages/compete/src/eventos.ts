/**
 * Eventos aleatórios.
 *
 * Três travas que separam "evento que dá sal à partida" de "evento que rouba a
 * partida":
 *
 * 1. **Orçamento de impacto.** Cada partida tem um teto de impacto acumulado.
 *    Sem isso, uma sequência infeliz de sorteios decide o jogo sozinha e o
 *    jogador aprende que esforço não importa.
 * 2. **Aviso antes.** Todo evento anuncia antes de valer. Surpresa que muda a
 *    regra no meio de uma submissão não é dificuldade, é armadilha.
 * 3. **Auditoria.** Semente, gatilho e efeito vão para o log. A partida inteira
 *    é reproduzível — e uma derrota estranha pode ser mostrada quadro a quadro.
 */
import type { Sorte } from './aleatorio.js';

export type Modo = 'rapida' | 'maratona' | 'torres';

export type TipoDeEfeito =
  | 'pontos-dobrados'
  | 'relampago'
  | 'nevoeiro'
  | 'escudo'
  | 'dano-dobrado'
  | 'congelamento'
  | 'caca-ao-lider'
  | 'terremoto';

export interface EventoAleatorio {
  readonly id: string;
  readonly nome: string;
  /** Uma linha, na voz de quem narra a partida. */
  readonly descricao: string;
  /** Glifo geométrico — nada de ícone fofo; isto é um placar, não um adesivo. */
  readonly glifo: string;
  readonly efeito: TipoDeEfeito;
  readonly duracaoSegundos: number;
  /** 1 = tempero, 3 = vira o jogo. Alimenta o orçamento. */
  readonly impacto: 1 | 2 | 3;
  readonly modos: readonly Modo[];
  /** Papel visual, resolvido em token pela UI. */
  readonly cor: 'compare' | 'swap' | 'read' | 'sorted' | 'visited' | 'write';
}

export const EVENTOS: readonly EventoAleatorio[] = [
  {
    id: 'pontos-dobrados',
    nome: 'Pontuação dobrada',
    descricao: 'Todo acerto vale o dobro enquanto durar.',
    glifo: '××',
    efeito: 'pontos-dobrados',
    duracaoSegundos: 45,
    impacto: 2,
    modos: ['rapida', 'maratona', 'torres'],
    cor: 'compare',
  },
  {
    id: 'relampago',
    nome: 'Problema-relâmpago',
    descricao: 'O próximo problema vale +50%, mas o tempo corre pela metade.',
    glifo: '⚡',
    efeito: 'relampago',
    duracaoSegundos: 30,
    impacto: 2,
    modos: ['rapida', 'maratona', 'torres'],
    cor: 'write',
  },
  {
    id: 'nevoeiro',
    nome: 'Nevoeiro',
    descricao: 'O placar do adversário some. Você joga no escuro.',
    glifo: '▓▓',
    efeito: 'nevoeiro',
    duracaoSegundos: 40,
    impacto: 1,
    modos: ['rapida', 'maratona', 'torres'],
    cor: 'visited',
  },
  {
    id: 'escudo',
    nome: 'Escudo',
    descricao: 'O próximo ataque recebido não derruba nada.',
    glifo: '◫',
    efeito: 'escudo',
    duracaoSegundos: 50,
    impacto: 1,
    modos: ['torres'],
    cor: 'read',
  },
  {
    id: 'dano-dobrado',
    nome: 'Demolição',
    descricao: 'Cada acerto derruba o dobro de blocos.',
    glifo: '⛏',
    efeito: 'dano-dobrado',
    duracaoSegundos: 35,
    impacto: 3,
    modos: ['torres'],
    cor: 'swap',
  },
  {
    id: 'congelamento',
    nome: 'Congelamento',
    descricao: 'Os adversários ficam parados por alguns segundos.',
    glifo: '❄',
    efeito: 'congelamento',
    duracaoSegundos: 12,
    impacto: 3,
    modos: ['rapida', 'torres'],
    cor: 'read',
  },
  {
    id: 'caca-ao-lider',
    nome: 'Caça ao líder',
    descricao: 'Quem está na frente sofre o dobro de dano e ganha metade dos pontos.',
    glifo: '◎',
    efeito: 'caca-ao-lider',
    duracaoSegundos: 60,
    impacto: 2,
    modos: ['maratona', 'torres'],
    cor: 'sorted',
  },
  {
    id: 'terremoto',
    nome: 'Terremoto',
    descricao: 'Todas as torres perdem um bloco. Ninguém escapa.',
    glifo: '≋',
    efeito: 'terremoto',
    duracaoSegundos: 1,
    impacto: 2,
    modos: ['torres'],
    cor: 'swap',
  },
];

export interface EventoAtivo {
  readonly evento: EventoAleatorio;
  /** Segundo da partida em que começou. */
  readonly desde: number;
  readonly ate: number;
  /** Quem se beneficia. `null` = vale para todo mundo. */
  readonly alvo: string | null;
}

export interface OrcamentoDeEventos {
  /** Teto de impacto acumulado na partida inteira. */
  readonly teto: number;
  gasto: number;
}

/** Orçamento por modo: partida curta aguenta menos interferência que maratona. */
export function orcamentoDoModo(modo: Modo): OrcamentoDeEventos {
  const teto = modo === 'rapida' ? 4 : modo === 'torres' ? 7 : 10;
  return { teto, gasto: 0 };
}

/**
 * Sorteia o próximo evento, respeitando modo, orçamento e o que já saiu.
 * Devolve `null` quando o orçamento acabou — e aí a partida termina no mérito.
 */
export function sortearEvento(
  modo: Modo,
  orcamento: OrcamentoDeEventos,
  jaSairam: readonly string[],
  sorte: Sorte,
): EventoAleatorio | null {
  const disponiveis = EVENTOS.filter(
    (evento) =>
      evento.modos.includes(modo) && orcamento.gasto + evento.impacto <= orcamento.teto,
  );
  if (disponiveis.length === 0) return null;

  // Repetir o mesmo evento cansa: quem já saiu pesa um terço.
  const escolhido = sorte.ponderado(disponiveis, (evento) =>
    jaSairam.includes(evento.id) ? 1 : 3,
  );

  orcamento.gasto += escolhido.impacto;
  return escolhido;
}

/** Intervalo até o próximo evento, em segundos. Nunca nos 20s finais. */
export function proximoIntervalo(modo: Modo, sorte: Sorte): number {
  const base = modo === 'rapida' ? 55 : modo === 'torres' ? 45 : 80;
  return base + sorte.inteiro(-12, 25);
}
