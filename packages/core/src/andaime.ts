/**
 * O andaime — e a regra de que ele tem que morrer.
 *
 * Duas coisas moram aqui, e elas são a mesma coisa vista de dois ângulos:
 *
 * - **a cadência** — quantos passos a reprodução anda sozinha antes de exigir
 *   uma ação de quem está assistindo. É o P1 escrito em número: quatro.
 * - **o intervalo de pergunta** — de quantas em quantas predições do trace uma
 *   vira pergunta de fato.
 *
 * ── Por que os dois andam juntos ───────────────────────────────────────────
 * Se só o intervalo afrouxasse, quem já sabe receberia menos pergunta e a mesma
 * quantidade de paradas mudas — trocaria a coisa que ensina pela coisa que só
 * atrapalha. Se só a cadência afrouxasse, a pessoa competente continuaria
 * respondendo a mesma pergunta pela décima vez. O andaime é um só; ele afrouxa
 * inteiro ou não afrouxa.
 *
 * ── Por que sobe devagar e desce rápido ────────────────────────────────────
 * Três acertos seguidos promovem; **um** erro rebaixa. Não é punição — o erro
 * abre a explicação e a lição segue. É calibração: acertar três vezes seguidas
 * é evidência razoável de que o apoio virou ruído; errar uma vez é evidência
 * imediata de que ele ainda não virou. Um esquema simétrico (um acerto sobe, um
 * erro desce) oscila em volta do meio e nunca chega ao fim.
 *
 * ── Por que ninguém configura isto ─────────────────────────────────────────
 * P4: "o usuário nunca configura isso manualmente". Quem está aprendendo é a
 * pessoa menos capaz de julgar quanto apoio ainda precisa — pedir a ela que
 * escolha o nível é terceirizar exatamente o diagnóstico que o produto deveria
 * estar fazendo.
 */

/** Quantos acertos seguidos promovem um nível. */
export const ACERTOS_PARA_SUBIR = 3;

/**
 * A escada, do apoio inteiro ao apoio morto.
 *
 * O último degrau é o ponto: `Infinity` em cadência significa que a reprodução
 * corre até o fim sem parar, e `Infinity` em intervalo significa que nenhuma
 * predição vira pergunta. O andaime não fica pequeno — ele some.
 */
export const DEGRAUS: readonly { readonly cadencia: number; readonly intervalo: number }[] = [
  { cadencia: 4, intervalo: 1 },
  { cadencia: 8, intervalo: 2 },
  { cadencia: 12, intervalo: 3 },
  { cadencia: 20, intervalo: 4 },
  { cadencia: Number.POSITIVE_INFINITY, intervalo: Number.POSITIVE_INFINITY },
];

export const NIVEL_MAXIMO = DEGRAUS.length - 1;

/** O que precisa sobreviver entre uma lição e a próxima. */
export interface EstadoDoAndaime {
  readonly nivel: number;
  readonly acertosSeguidos: number;
}

export const ANDAIME_INICIAL: EstadoDoAndaime = { nivel: 0, acertosSeguidos: 0 };

function limitar(nivel: number): number {
  if (!Number.isFinite(nivel)) return 0;
  return Math.max(0, Math.min(NIVEL_MAXIMO, Math.trunc(nivel)));
}

/** Normaliza qualquer coisa que tenha vindo do armazenamento local. */
export function lerAndaime(bruto: unknown): EstadoDoAndaime {
  if (typeof bruto !== 'object' || bruto === null) return ANDAIME_INICIAL;
  const registro = bruto as Record<string, unknown>;
  const nivel = limitar(Number(registro['nivel']));
  const acertos = Number(registro['acertosSeguidos']);
  return {
    nivel,
    acertosSeguidos: Number.isFinite(acertos) ? Math.max(0, Math.trunc(acertos)) : 0,
  };
}

/** Passos que a reprodução pode andar sozinha neste nível. */
export function cadenciaDo(estado: EstadoDoAndaime): number {
  return (DEGRAUS[limitar(estado.nivel)] as { cadencia: number }).cadencia;
}

/** De quantas em quantas predições do trace uma vira pergunta. */
export function intervaloDo(estado: EstadoDoAndaime): number {
  return (DEGRAUS[limitar(estado.nivel)] as { intervalo: number }).intervalo;
}

/**
 * A n-ésima predição do trace vira pergunta?
 *
 * Recebe o **ordinal dentro do trace**, e não uma contagem interna, de
 * propósito: rebobinar e reproduzir de novo tem que perguntar as mesmas coisas.
 * Um contador mutável faria a mesma lição pedir perguntas diferentes a cada
 * passada, e aí a pessoa não conseguiria voltar para conferir o que errou.
 */
export function perguntaEsta(estado: EstadoDoAndaime, ordinal: number): boolean {
  const intervalo = intervaloDo(estado);
  if (!Number.isFinite(intervalo)) return false;
  return ordinal % intervalo === 0;
}

/** Registra uma resposta e devolve o andaime já ajustado. */
export function registrarResposta(
  estado: EstadoDoAndaime,
  correta: boolean,
): EstadoDoAndaime {
  const nivel = limitar(estado.nivel);

  if (!correta) {
    // Errar não pune a pontuação; devolve apoio. É a única reação sensata a
    // "esta pessoa ainda não está pronta para andar sozinha aqui".
    return { nivel: Math.max(0, nivel - 1), acertosSeguidos: 0 };
  }

  const acertos = estado.acertosSeguidos + 1;
  if (acertos < ACERTOS_PARA_SUBIR || nivel >= NIVEL_MAXIMO) {
    return { nivel, acertosSeguidos: acertos };
  }
  return { nivel: nivel + 1, acertosSeguidos: 0 };
}

/** Frase curta para a tela dizer em que degrau a pessoa está. Nunca um número solto. */
export function descreverAndaime(estado: EstadoDoAndaime): string {
  const nivel = limitar(estado.nivel);
  if (nivel >= NIVEL_MAXIMO) return 'sem apoio — a lição corre inteira';
  if (nivel === 0) return 'apoio inteiro — pergunta a cada decisão';
  return `apoio ${nivel} de ${NIVEL_MAXIMO} — pergunta a cada ${intervaloDo(estado)} decisões`;
}
