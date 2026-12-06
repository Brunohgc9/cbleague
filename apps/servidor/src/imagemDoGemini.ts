/**
 * O desenho da imagem explicativa pelo modelo de imagem do Gemini.
 *
 * Bem melhor que o Pollinations no que importa aqui: diagramas, números
 * dentro das casas e texto legível. Usa a API nativa do Gemini
 * (`generateContent` com `responseModalities: IMAGE`), por `fetch`, sem SDK —
 * roda no servidor e no navegador.
 *
 * Modelos em fila, como no texto (`compativel.ts`): se o primeiro não existir
 * mais (404), tenta o próximo.
 */
import { ErroDaIa } from './ia.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
export const MODELOS_DE_IMAGEM_DO_GEMINI = ['gemini-2.5-flash-image', 'gemini-2.5-flash-image-preview'] as const;

export interface DesenhoDoGemini {
  /** `data:image/...;base64,...` */
  readonly imagem: string;
  readonly modelo: string;
}

export type DesenhistaGemini = (descricao: string, chave: string) => Promise<DesenhoDoGemini>;

type Parte = { text?: string; inlineData?: { mimeType?: string; data?: string } };
type Falha = { message?: string; status?: string };

function traduzir(status: number, falha: Falha | undefined): ErroDaIa {
  const detalhe = (falha?.message ?? '').slice(0, 200);
  if (status === 401 || status === 403 || /api key/i.test(detalhe)) {
    return new ErroDaIa(401, 'a chave do Gemini foi recusada para gerar imagem');
  }
  // No plano grátis, modelo de imagem sem cota aparece como 429 RESOURCE_EXHAUSTED.
  if (status === 429) return new ErroDaIa(429, 'o plano grátis do Gemini não liberou a geração de imagem agora (cota ou limite)');
  if (status === 400) return new ErroDaIa(422, `o Gemini não aceitou o pedido de imagem: ${detalhe}`);
  return new ErroDaIa(502, `a API de imagem do Gemini falhou (status ${status})`);
}

export function criarDesenhistaGemini(buscar: typeof fetch = globalThis.fetch.bind(globalThis)): DesenhistaGemini {
  return async (descricao, chave) => {
    for (const [i, modelo] of MODELOS_DE_IMAGEM_DO_GEMINI.entries()) {
      let resposta: Response;
      try {
        resposta = await buscar(`${BASE}/${modelo}:generateContent`, {
          method: 'POST',
          headers: { 'x-goog-api-key': chave, 'content-type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: descricao }] }],
            generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
          }),
        });
      } catch {
        throw new ErroDaIa(502, 'não foi possível falar com a API de imagem do Gemini');
      }

      const dados = (await resposta.json().catch(() => null)) as {
        error?: Falha;
        candidates?: { content?: { parts?: Parte[] } }[];
        promptFeedback?: { blockReason?: string };
      } | null;
      if (!resposta.ok) {
        if (resposta.status === 404 && i < MODELOS_DE_IMAGEM_DO_GEMINI.length - 1) continue;
        throw traduzir(resposta.status, dados?.error);
      }
      if (dados?.promptFeedback?.blockReason !== undefined) {
        throw new ErroDaIa(422, 'o Gemini recusou desenhar esta imagem pela política de conteúdo dele');
      }
      const parte = dados?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data !== undefined);
      if (parte?.inlineData?.data === undefined) throw new ErroDaIa(502, 'o Gemini respondeu sem imagem; tente de novo');
      return { imagem: `data:${parte.inlineData.mimeType ?? 'image/png'};base64,${parte.inlineData.data}`, modelo: `${modelo} (Gemini)` };
    }
    throw new ErroDaIa(502, 'nenhum modelo de imagem do Gemini respondeu');
  };
}
