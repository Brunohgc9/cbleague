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
import type { Modo } from './partida.js';

/**
 * Dois efeitos saíram quando o placar passou a contar casos: "pontuação
 * dobrada" e "problema-relâmpago". Ambos multiplicavam **pontos**, e pontos
 * deixaram de existir — o placar agora é quantos casos passaram, e dobrar isso
 * seria inventar casos que o código não passou. Evento que promete o que o
 * placar não tem é pior do que evento nenhum.
 */
export type TipoDeEfeito =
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
    id: 'nevoeiro',
    nome: 'Nevoeiro',
    descricao: 'O placar do adversário some. Você joga no escuro.',
    glifo: '▓▓',
    efeito: 'nevoeiro',
    duracaoSegundos: 40,
    impacto: 1,
    modos: ['duelo', 'torres'],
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
    descricao: 'Cada caso que você passa derruba dois blocos, não um.',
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
    descricao: 'Os adversários param de submeter por alguns segundos.',
    glifo: '❄',
    efeito: 'congelamento',
    duracaoSegundos: 12,
    impacto: 3,
    modos: ['duelo', 'torres'],
    cor: 'read',
  },
  {
    id: 'caca-ao-lider',
    nome: 'Caça ao líder',
    descricao: 'Quem tem mais casos passados perde o dobro de blocos.',
    glifo: '◎',
    efeito: 'caca-ao-lider',
    duracaoSegundos: 60,
    impacto: 2,
    modos: ['torres'],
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

/** Orçamento por modo: a torre aguenta mais interferência que o duelo. */
export function orcamentoDoModo(modo: Modo): OrcamentoDeEventos {
  const teto = modo === 'torres' ? 7 : 4;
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
  const base = modo === 'torres' ? 45 : 60;
  return base + sorte.inteiro(-12, 25);
}
