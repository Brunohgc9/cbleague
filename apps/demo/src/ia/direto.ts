/**
 * Os três serviços de IA rodando **no navegador**, para o site estático
 * (GitHub Pages) funcionar sem `apps/servidor`.
 *
 * Não há uma segunda implementação: é o mesmo código do servidor
 * (`apps/servidor/src/avaliacao.ts`, `duvidas.ts`, `imagens.ts`) — instruções,
 * esquema da resposta, escopo, tratamento de erro —, só que chamado daqui,
 * com o SDK da Anthropic em modo navegador e o `fetch` do navegador para a
 * OpenAI. Mesmo pedido, mesma resposta, mesmas mensagens de falha.
 *
 * A chave é de quem está usando e já mora nesta aba (`chaves.ts`); daqui ela
 * vai direto para a Anthropic ou a OpenAI, sem passar por servidor nenhum.
 *
 * Este módulo é carregado sob demanda (`import()` em `servidor.ts`): o SDK
 * só pesa para quem clica num botão de IA.
 */
import { criarAvaliador, lerPedido } from '../../../servidor/src/avaliacao.js';
import { criarRespondedorDeDuvida, lerPedidoDeDuvida } from '../../../servidor/src/duvidas.js';
import { ErroDaIa, fabricaDoClaudeNoNavegador, type Chaves } from '../../../servidor/src/ia.js';
import { criarIlustrador } from '../../../servidor/src/imagens.js';
import { criarClienteOpenAi } from '../../../servidor/src/openai.js';
import { lerChaves } from './chaves.js';

const openai = criarClienteOpenAi();
const avaliar = criarAvaliador(fabricaDoClaudeNoNavegador);
const responderDuvida = criarRespondedorDeDuvida(openai, fabricaDoClaudeNoNavegador);
const ilustrar = criarIlustrador(openai, fabricaDoClaudeNoNavegador);

function chavesDaAba(): Chaves {
  const { anthropic, openai: daOpenAi, groq, gemini } = lerChaves();
  return { anthropic: anthropic || undefined, openai: daOpenAi || undefined, groq: groq || undefined, gemini: gemini || undefined };
}

/** O que o servidor faria na rota, feito aqui. Falha vira `Error` com a mensagem de sempre. */
export async function executarNoNavegador<T>(rota: string, corpo: unknown): Promise<T> {
  const pedido = (corpo ?? {}) as Record<string, unknown>;
  const chaves = chavesDaAba();
  try {
    if (rota === '/avaliacoes') return (await avaliar(lerPedido(pedido), chaves)) as T;
    if (rota === '/duvidas') return (await responderDuvida(lerPedidoDeDuvida(pedido), chaves)) as T;
    if (rota === '/imagens') return (await ilustrar(lerPedido(pedido), chaves)) as T;
  } catch (erro) {
    if (erro instanceof ErroDaIa) throw new Error(erro.message);
    throw new Error('a IA falhou de um jeito inesperado; tente de novo');
  }
  throw new Error(`serviço de IA desconhecido: ${rota}`);
}
