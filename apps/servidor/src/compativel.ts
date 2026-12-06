/**
 * Groq e Gemini: as alternativas **grátis** ao Claude para a parte de texto
 * (avaliar, explicar a dúvida, roteirizar a imagem).
 *
 * Os dois falam o formato de chat da OpenAI (`/chat/completions`), então um
 * cliente só atende os dois, por `fetch`, sem SDK. O que muda é a URL, os
 * modelos e o nome nas mensagens de erro.
 *
 * ── Saída estruturada sem `parse` ──────────────────────────────────────────
 * O Claude valida o esquema do lado dele. Aqui o pedido vai em modo JSON, o
 * esquema vai escrito nas instruções (JSON Schema gerado do mesmo `zod`), e a
 * resposta é validada **deste lado** com o mesmo esquema: se o modelo inventar
 * um campo ou esquecer outro, vira erro claro, não uma tela quebrada.
 *
 * ── Modelos em fila ────────────────────────────────────────────────────────
 * Planos grátis aposentam modelos sem aviso. Se o primeiro da lista não
 * existir mais (404), tenta o próximo, na mesma chamada.
 *
 * Roda no servidor e no navegador (IA no front): só `fetch`.
 */
import { z } from 'zod';

import { ErroDaIa } from './ia.js';
import type { PerguntaAoClaude } from './ia.js';

export interface ProvedorCompativel {
  readonly nome: string;
  readonly base: string;
  /** Do preferido ao reserva. */
  readonly modelos: readonly string[];
}

export const GROQ: ProvedorCompativel = {
  nome: 'Groq',
  base: 'https://api.groq.com/openai/v1',
  modelos: ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b'],
};

export const GEMINI: ProvedorCompativel = {
  nome: 'Gemini',
  base: 'https://generativelanguage.googleapis.com/v1beta/openai',
  modelos: ['gemini-2.5-flash', 'gemini-flash-latest'],
};

type Falha = { message?: string; code?: string | number; status?: string };

/** OpenAI e Groq devolvem `{ error }`; o Gemini às vezes devolve `[{ error }]`. */
function lerFalha(dados: unknown): Falha | undefined {
  const objeto = Array.isArray(dados) ? dados[0] : dados;
  return (objeto as { error?: Falha } | null)?.error;
}

function traduzir(nome: string, status: number, falha: Falha | undefined, oQue: string): ErroDaIa {
  const detalhe = (falha?.message ?? '').slice(0, 240);
  // O Gemini responde 400 "API key not valid" para chave errada.
  if (status === 401 || status === 403 || /api key/i.test(detalhe)) {
    return new ErroDaIa(401, `a chave do ${nome} foi recusada; confira a chave no botão "chaves de IA"`);
  }
  if (status === 429) return new ErroDaIa(429, `limite de uso do plano grátis do ${nome} atingido; espere um minuto e tente de novo`);
  if (status === 400) return new ErroDaIa(422, `o ${nome} não aceitou o pedido (${oQue}): ${detalhe}`);
  return new ErroDaIa(502, `a API do ${nome} falhou (${oQue}, status ${status})`);
}

export async function perguntarCompativel<S extends z.ZodType>(
  provedor: ProvedorCompativel,
  chave: string,
  { instrucoes, mensagem, esquema, oQue }: PerguntaAoClaude<S>,
  buscar: typeof fetch = globalThis.fetch.bind(globalThis),
): Promise<{ readonly saida: z.infer<S>; readonly modelo: string }> {
  const sistema = [
    instrucoes,
    'Responda SOMENTE com um objeto JSON válido, sem texto antes ou depois, que siga exatamente este JSON Schema:',
    JSON.stringify(z.toJSONSchema(esquema)),
  ].join('\n\n');

  for (const [i, modelo] of provedor.modelos.entries()) {
    let resposta: Response;
    try {
      resposta = await buscar(`${provedor.base}/chat/completions`, {
        method: 'POST',
        headers: { authorization: `Bearer ${chave}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          model: modelo,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sistema },
            { role: 'user', content: mensagem },
          ],
        }),
      });
    } catch {
      throw new ErroDaIa(502, `não foi possível falar com a API do ${provedor.nome}`);
    }

    const dados = (await resposta.json().catch(() => null)) as unknown;
    if (!resposta.ok) {
      const falha = lerFalha(dados);
      const modeloSumiu = resposta.status === 404 || /model.*(not found|decommissioned|does not exist)/i.test(falha?.message ?? '');
      if (modeloSumiu && i < provedor.modelos.length - 1) continue;
      throw traduzir(provedor.nome, resposta.status, falha, oQue);
    }

    const escolha = (dados as { choices?: { finish_reason?: string; message?: { content?: string | null } }[] }).choices?.[0];
    if (escolha?.finish_reason === 'length') throw new ErroDaIa(502, 'a resposta do modelo veio incompleta; tente de novo');
    let json: unknown;
    try {
      json = JSON.parse(escolha?.message?.content ?? '');
    } catch {
      throw new ErroDaIa(502, `o ${provedor.nome} respondeu fora do formato esperado; tente de novo`);
    }
    const lido = esquema.safeParse(json);
    if (!lido.success) throw new ErroDaIa(502, `o ${provedor.nome} respondeu fora do formato esperado; tente de novo`);
    return { saida: lido.data, modelo: `${modelo} (${provedor.nome})` };
  }
  throw new ErroDaIa(502, `nenhum modelo do ${provedor.nome} respondeu`);
}
