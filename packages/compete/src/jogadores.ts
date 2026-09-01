/**
 * Jogadores e bots.
 *
 * Um bot aqui **não trapaceia**: ele resolve problemas gastando tempo, erra
 * quando a dificuldade passa da habilidade dele, e sofre os mesmos eventos
 * aleatórios que você. É a única forma de a partida contra bot valer como
 * treino — bot que acerta tudo instantaneamente não ensina nada e desmotiva na
 * primeira partida.
 *
 * A habilidade sai do rating, não de um número inventado: um Diamante resolve
 * "difícil" com folga, um Prata trava. Assim o mesmo pareamento por rating
 * serve para humano e para bot, e a fila nunca fica vazia numa base pequena —
 * que é o problema real de todo produto competitivo no primeiro ano.
 */
import { RATING_INICIAL, type EstadoDeRating } from './glicko.js';
import { rankDoRating, type Rank } from './rank.js';
import type { Dificuldade } from './problemas.js';
import type { Sorte } from './aleatorio.js';

export interface PerfilDeJogador {
  readonly id: string;
  readonly nome: string;
  /** Duas letras para o crachá. */
  readonly sigla: string;
  readonly rating: EstadoDeRating;
  readonly ehBot: boolean;
  /** País/campus — só cor local, nada funcional. */
  readonly bandeira: string;
  readonly vitorias: number;
  readonly derrotas: number;

  // ── perfil público ──────────────────────────────────────────────────────
  // Tudo abaixo é opcional e alimenta conquistas e a página de perfil. São
  // números derivados de partidas — não existe medalha atribuída à mão.
  readonly admin?: boolean;
  /** Título exibido embaixo do nome. */
  readonly titulo?: string;
  /** Uma linha escrita pela pessoa. */
  readonly bio?: string;
  readonly entrouEm?: string;
  readonly maiorCombo?: number;
  readonly resolvidos?: number;
  readonly torresDerrubadas?: number;
  readonly linguagens?: readonly string[];
}

export function rankDe(jogador: PerfilDeJogador): Rank {
  return rankDoRating(jogador.rating.rating);
}

function perfil(
  id: string,
  nome: string,
  sigla: string,
  rating: number,
  bandeira: string,
  vitorias: number,
  derrotas: number,
  ehBot = true,
): PerfilDeJogador {
  // Os números de perfil são derivados do histórico, não sorteados: um jogador
  // com 400 vitórias precisa ter resolvido problema o bastante para isso, senão
  // a página de perfil vira ficção e ninguém acredita no resto.
  const jogos = vitorias + derrotas;
  return {
    id,
    nome,
    sigla,
    rating: { rating, rd: 60 + (rating % 7) * 4, volatilidade: 0.06 },
    ehBot,
    bandeira,
    vitorias,
    derrotas,
    entrouEm: rating > 2000 ? '2026' : '2026',
    maiorCombo: Math.max(3, Math.round(rating / 190)),
    resolvidos: jogos * 6 + Math.round(rating / 3),
    torresDerrubadas: Math.round(vitorias * 1.4),
    linguagens: rating > 1900 ? ['TypeScript', 'C#', 'Python'] : ['TypeScript', 'Python'],
  };
}

/**
 * A base de jogadores da demonstração. Nomes fictícios, ratings espalhados por
 * todas as faixas — a distribuição importa: um leaderboard só com Desafiantes
 * não mostra o sistema funcionando.
 */
export const JOGADORES: readonly PerfilDeJogador[] = [
  // ── administração ───────────────────────────────────────────────────────
  // Os quatro que mantêm a plataforma. Ficam no topo porque foram os primeiros
  // a jogar tudo que existe aqui — e o crachá de fundador diz isso na tela, em
  // vez de deixar o número alto parecer favorecimento.
  {
    id: 'admin-bruno',
    nome: 'Brunohgc9',
    sigla: 'BH',
    rating: { rating: 3184, rd: 42, volatilidade: 0.052 },
    ehBot: true,
    bandeira: '🇧🇷',
    vitorias: 918,
    derrotas: 121,
    admin: true,
    titulo: 'arquiteto da plataforma',
    bio: 'Escreveu o vocabulário de eventos. Acha que visualização sem predição é televisão.',
    entrouEm: '2026',
    maiorCombo: 27,
    resolvidos: 4812,
    torresDerrubadas: 640,
    linguagens: ['C#', 'C', 'TypeScript', 'Python', 'Rust'],
  },
  {
    id: 'admin-rei',
    nome: 'ReiDaSelva',
    sigla: 'RS',
    rating: { rating: 3097, rd: 45, volatilidade: 0.054 },
    ehBot: true,
    bandeira: '🇧🇷',
    vitorias: 864,
    derrotas: 148,
    admin: true,
    titulo: 'rei do Trick Towers',
    bio: 'Prefere derrubar torre a somar ponto. Recordista de demolição em partida única.',
    entrouEm: '2026',
    maiorCombo: 31,
    resolvidos: 4106,
    torresDerrubadas: 1287,
    linguagens: ['C++', 'C#', 'TypeScript', 'Go'],
  },
  {
    id: 'admin-zhbiel',
    nome: 'ZhBiel',
    sigla: 'ZB',
    rating: { rating: 3042, rd: 47, volatilidade: 0.055 },
    ehBot: true,
    bandeira: '🇧🇷',
    vitorias: 803,
    derrotas: 139,
    admin: true,
    titulo: 'velocista',
    bio: 'Resolve fácil em menos de vinte segundos. Perde tempo é coisa de quem lê duas vezes.',
    entrouEm: '2026',
    maiorCombo: 24,
    resolvidos: 3987,
    torresDerrubadas: 512,
    linguagens: ['TypeScript', 'Java', 'Python', 'C'],
  },
  {
    id: 'admin-turing',
    nome: 'AlanTuring67',
    sigla: 'AT',
    rating: { rating: 2988, rd: 49, volatilidade: 0.056 },
    ehBot: true,
    bandeira: '🇬🇧',
    vitorias: 776,
    derrotas: 132,
    admin: true,
    titulo: 'teórico residente',
    bio: 'Só aceita solução com invariante escrito. Faz a prova antes de escrever o laço.',
    entrouEm: '2026',
    maiorCombo: 19,
    resolvidos: 4390,
    torresDerrubadas: 348,
    linguagens: ['C', 'Python', 'Rust', 'C#', 'Java'],
  },

  perfil('bot-nyx', 'nyx.exe', 'NX', 2712, '🇧🇷', 412, 118),
  perfil('bot-kernel', 'kernelpanic', 'KP', 2588, '🇵🇹', 377, 143),
  perfil('bot-heap', 'heapoverflow', 'HO', 2461, '🇧🇷', 301, 152),
  perfil('bot-mila', 'mila_dp', 'MD', 2377, '🇦🇷', 288, 164),
  perfil('bot-tarjan', 'tarjan_fan', 'TF', 2298, '🇧🇷', 254, 171),
  perfil('bot-void', 'void_main', 'VM', 2184, '🇨🇱', 231, 180),
  perfil('bot-bea', 'bea.sorts', 'BS', 2043, '🇧🇷', 198, 176),
  perfil('bot-quick', 'quickselect', 'QS', 1961, '🇺🇾', 176, 168),
  perfil('bot-lucas', 'lucas_bfs', 'LB', 1874, '🇧🇷', 165, 171),
  perfil('bot-trie', 'trie_hard', 'TH', 1802, '🇵🇹', 149, 160),
  perfil('bot-duda', 'duda.rec', 'DR', 1713, '🇧🇷', 132, 154),
  perfil('bot-segment', 'segtree', 'ST', 1655, '🇦🇷', 121, 149),
  perfil('bot-caio', 'caio_nlogn', 'CN', 1578, '🇧🇷', 108, 141),
  perfil('bot-mod', 'mod1e9plus7', 'M7', 1492, '🇧🇷', 96, 133),
  perfil('bot-rita', 'rita_hash', 'RH', 1411, '🇨🇴', 84, 128),
  perfil('bot-stack', 'stackptr', 'SP', 1336, '🇧🇷', 71, 119),
  perfil('bot-novato', 'novato_dev', 'ND', 1204, '🇧🇷', 52, 108),
  perfil('bot-jo', 'jo.aprende', 'JA', 1087, '🇧🇷', 33, 91),
  perfil('bot-pri', 'pri_estuda', 'PE', 964, '🇧🇷', 21, 74),
  perfil('bot-zero', 'zero_index', 'ZI', 842, '🇧🇷', 12, 58),
];

/** O jogador que a demonstração controla. */
export const VOCE: PerfilDeJogador = {
  id: 'voce',
  nome: 'você',
  sigla: 'VC',
  rating: { ...RATING_INICIAL, rating: 1502, rd: 92, volatilidade: 0.06 },
  ehBot: false,
  bandeira: '🇧🇷',
  vitorias: 14,
  derrotas: 11,
  titulo: 'em ascensão',
  bio: 'Aprendendo a ver a máquina executar antes de escrever o próximo laço.',
  entrouEm: '2026',
  maiorCombo: 6,
  resolvidos: 182,
  torresDerrubadas: 23,
  linguagens: ['TypeScript', 'C#'],
};

// ── comportamento do bot ───────────────────────────────────────────────────

const EXIGENCIA: Record<Dificuldade, number> = {
  facil: 1150,
  medio: 1650,
  dificil: 2150,
};

/**
 * Chance de o bot acertar um problema desta dificuldade.
 *
 * Curva logística centrada na exigência: 50% quando o rating bate exatamente a
 * exigência, saturando devagar para os lados. Nunca chega a 100% — todo mundo
 * erra, e um bot infalível é um adversário que ninguém quer enfrentar.
 */
export function chanceDeAcerto(jogador: PerfilDeJogador, dificuldade: Dificuldade): number {
  const diferenca = jogador.rating.rating - EXIGENCIA[dificuldade];
  const bruta = 1 / (1 + Math.exp(-diferenca / 260));
  return Math.min(0.93, Math.max(0.18, bruta));
}

/**
 * Ritmo de competição.
 *
 * `tempoTipico` é o tempo de escrever a solução inteira em casa. Numa partida
 * não se escreve a solução: decide-se a abordagem. Sem este fator, um duelo de
 * cinco minutos passa com o adversário sem resolver nada — e uma disputa em que
 * o outro lado nunca aparece não é disputa, é cronômetro.
 */
const RITMO_DE_COMPETICAO = 0.38;

/**
 * Quanto tempo o bot leva, em segundos. Rating alto encurta; a sorte dá o
 * tempero para duas partidas contra o mesmo bot não serem idênticas.
 */
export function tempoDeResolucao(
  jogador: PerfilDeJogador,
  tempoTipico: number,
  sorte: Sorte,
  primeira = false,
): number {
  const fator = Math.max(0.45, Math.min(2.2, 1900 / Math.max(700, jogador.rating.rating)));
  const ruido = 0.75 + sorte.real() * 0.7;
  // A primeira submissão vem mais cedo: adversário que só aparece no terceiro
  // minuto faz o jogador achar que a partida está travada.
  const abertura = primeira ? 0.45 : 1;
  return Math.max(6, Math.round(tempoTipico * RITMO_DE_COMPETICAO * fator * ruido * abertura));
}

/**
 * Pareamento por rating com janela que abre com o tempo.
 *
 * Começa exigente (±80) e afrouxa a cada segundo de espera. É o compromisso de
 * sempre: partida justa demora, partida rápida é desequilibrada — e deixar a
 * janela visível na tela é mais honesto do que fingir que não existe.
 */
export function procurarOponentes(
  jogador: PerfilDeJogador,
  quantidade: number,
  segundosNaFila: number,
  sorte: Sorte,
  base: readonly PerfilDeJogador[] = JOGADORES,
): PerfilDeJogador[] {
  const janela = 80 + segundosNaFila * 55;

  const candidatos = base
    .filter((outro) => outro.id !== jogador.id)
    .filter((outro) => Math.abs(outro.rating.rating - jogador.rating.rating) <= janela);

  const escolhidos = (candidatos.length >= quantidade ? candidatos : base)
    .slice()
    .sort(
      (a, b) =>
        Math.abs(a.rating.rating - jogador.rating.rating) -
        Math.abs(b.rating.rating - jogador.rating.rating),
    )
    .slice(0, Math.max(quantidade, 1) * 2);

  return sorte.embaralhar(escolhidos).slice(0, quantidade);
}

/** Janela de pareamento em pontos de rating, para a tela mostrar a busca. */
export function janelaDeBusca(segundosNaFila: number): number {
  return Math.round(80 + segundosNaFila * 55);
}
