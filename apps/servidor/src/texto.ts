/**
 * Quem responde a parte de texto dos três serviços: o primeiro provedor que
 * tiver chave, nesta ordem — Claude, Groq, Gemini.
 *
 * O Claude vem primeiro porque é o mais preciso no Big O; Groq e Gemini são
 * as opções grátis (`compativel.ts`). Com qualquer uma das três chaves, os
 * serviços funcionam; a tela diz qual modelo respondeu.
 */
import type { z } from 'zod';

import { GEMINI, GROQ, perguntarCompativel } from './compativel.js';
import { ErroDaIa, perguntarAoClaude, traduzirErroDoClaude, type Chaves, type FabricaDoClaude, type PerguntaAoClaude } from './ia.js';

export type Perguntar = <S extends z.ZodType>(
  pergunta: PerguntaAoClaude<S>,
) => Promise<{ readonly saida: z.infer<S>; readonly modelo: string }>;

export const FALTA_CHAVE_DE_TEXTO =
  'falta uma chave de IA para o texto: cole a do Groq ou do Gemini (grátis) ou a da Anthropic no botão "chaves de IA", no topo da página';

/** Escolhe o provedor pelas chaves do pedido. Sem nenhuma, 401 antes de qualquer chamada. */
export function escolherTexto(chaves: Chaves, fabrica: FabricaDoClaude, buscar?: typeof fetch): Perguntar {
  const { anthropic, groq, gemini } = chaves;
  if (anthropic !== undefined) {
    return async (pergunta) => {
      let cliente;
      try {
        cliente = fabrica(anthropic);
      } catch (erro) {
        throw traduzirErroDoClaude(erro);
      }
      return perguntarAoClaude(cliente, pergunta);
    };
  }
  if (groq !== undefined) return (pergunta) => perguntarCompativel(GROQ, groq, pergunta, buscar);
  if (gemini !== undefined) return (pergunta) => perguntarCompativel(GEMINI, gemini, pergunta, buscar);
  throw new ErroDaIa(401, FALTA_CHAVE_DE_TEXTO);
}
