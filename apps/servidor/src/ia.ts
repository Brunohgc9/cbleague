/**
 * O que os três serviços de IA têm em comum: a chave, o erro e a chamada ao
 * Claude.
 *
 * ── A chave vem de quem está testando, a cada pedido ───────────────────────
 * Nenhuma chave mora no código nem no servidor. A pessoa cola a sua no botão
 * "chaves de IA" da tela; o browser a guarda só naquela aba e a manda em
 * cabeçalho (`x-chave-anthropic`, `x-chave-openai`) junto de cada pedido. O
 * servidor usa a chave naquele pedido e não grava em lugar nenhum — nem em
 * log, nem em arquivo, nem em memória entre pedidos.
 *
 * Por que passar pelo servidor, se a chave vem do browser: os casos ocultos e
 * o enunciado canônico moram aqui, e o que vai ao modelo é montado aqui. O
 * browser manda o id do desafio, não o prompt.
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';

/** O modelo e o esforço. Esforço `medium` responde em segundos; `high` pensa mais e demora mais. */
export const MODELO = 'claude-opus-5-5';

export class ErroDaIa extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'ErroDaIa';
  }
}

export interface Chaves {
  readonly anthropic?: string | undefined;
  readonly openai?: string | undefined;
  /** Grátis: texto (Llama) e transcrição (Whisper). */
  readonly groq?: string | undefined;
  /** Grátis: texto. */
  readonly gemini?: string | undefined;
}

const cabecalho = (valor: string | string[] | undefined): string | undefined => {
  const texto = (Array.isArray(valor) ? valor[0] : valor)?.trim();
  return texto === undefined || texto === '' ? undefined : texto;
};

export function lerChaves(cabecalhos: Readonly<Record<string, string | string[] | undefined>>): Chaves {
  return {
    anthropic: cabecalho(cabecalhos['x-chave-anthropic']),
    openai: cabecalho(cabecalhos['x-chave-openai']),
    groq: cabecalho(cabecalhos['x-chave-groq']),
    gemini: cabecalho(cabecalhos['x-chave-gemini']),
  };
}

const NOME_DO_PROVEDOR = { anthropic: 'Anthropic', openai: 'OpenAI', groq: 'Groq', gemini: 'Gemini' } as const;

/** A chave daquele provedor, ou o erro que diz onde colá-la. */
export function exigirChave(chaves: Chaves, provedor: keyof Chaves): string {
  const chave = chaves[provedor];
  if (chave === undefined) {
    throw new ErroDaIa(401, `falta a chave da ${NOME_DO_PROVEDOR[provedor]}: cole-a no botão "chaves de IA", no topo da página`);
  }
  return chave;
}

/* ── Claude ──────────────────────────────────────────────────────────────── */

/** Um cliente por pedido, com a chave daquele pedido. Os testes trocam a fábrica por um duplo. */
export type FabricaDoClaude = (chave: string) => Anthropic;
export const fabricaDoClaude: FabricaDoClaude = (apiKey) => new Anthropic({ apiKey });

/**
 * No navegador (IA no front, para o site estático): a chave é de quem está
 * usando, colada por ela, então ir direto à API não expõe segredo de ninguém.
 * O SDK só aceita rodar no navegador com esta opção explícita.
 */
export const fabricaDoClaudeNoNavegador: FabricaDoClaude = (apiKey) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

export interface PerguntaAoClaude<S extends z.ZodType> {
  readonly instrucoes: string;
  readonly mensagem: string;
  readonly esquema: S;
  readonly esforco?: 'low' | 'medium' | 'high';
  /** O que dizer quando o modelo recusa: "o modelo se recusou a …". */
  readonly oQue: string;
}

/** Uma pergunta com saída estruturada. Devolve a saída já validada e o modelo que respondeu. */
export async function perguntarAoClaude<S extends z.ZodType>(
  cliente: Anthropic,
  { instrucoes, mensagem, esquema, esforco = 'medium', oQue }: PerguntaAoClaude<S>,
): Promise<{ readonly saida: z.infer<S>; readonly modelo: string }> {
  let resposta;
  try {
    resposta = await cliente.beta.messages.parse({
      model: MODELO,
      max_tokens: 16000,
      system: instrucoes,
      output_config: { effort: esforco, format: betaZodOutputFormat(esquema) },
      // Se o modelo principal recusar, a API tenta o fallback recomendado na mesma chamada.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: mensagem }],
    });
  } catch (erro) {
    throw traduzirErroDoClaude(erro);
  }

  if (resposta.stop_reason === 'refusal') throw new ErroDaIa(422, `o modelo se recusou a ${oQue}`);
  if (resposta.stop_reason === 'max_tokens' || resposta.parsed_output == null) {
    throw new ErroDaIa(502, 'a resposta do modelo veio incompleta; tente de novo');
  }
  return { saida: resposta.parsed_output as z.infer<S>, modelo: resposta.model };
}

export function traduzirErroDoClaude(erro: unknown): ErroDaIa {
  if (erro instanceof ErroDaIa) return erro;
  if (erro instanceof Anthropic.AuthenticationError || erro instanceof Anthropic.PermissionDeniedError) {
    return new ErroDaIa(401, 'a chave da Anthropic foi recusada; confira a chave no botão "chaves de IA"');
  }
  if (erro instanceof Anthropic.RateLimitError) {
    return new ErroDaIa(429, 'limite de uso da API da Anthropic atingido; espere um pouco e tente de novo');
  }
  if (erro instanceof Anthropic.BadRequestError) {
    return new ErroDaIa(502, `a API da Anthropic recusou o pedido: ${erro.message}`);
  }
  if (erro instanceof Anthropic.APIConnectionError) {
    return new ErroDaIa(502, 'não foi possível falar com a API da Anthropic');
  }
  if (erro instanceof Anthropic.APIError) {
    return new ErroDaIa(502, `a API da Anthropic falhou (${erro.status ?? 'sem status'})`);
  }
  return new ErroDaIa(500, 'a chamada à IA falhou de um jeito não previsto');
}

/** O código com o número de cada linha, para a IA poder apontar "linha 7". */
export function numerarLinhas(codigo: string): string {
  return codigo
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((linha, i) => `${String(i + 1).padStart(3, ' ')} | ${linha}`)
    .join('\n');
}
