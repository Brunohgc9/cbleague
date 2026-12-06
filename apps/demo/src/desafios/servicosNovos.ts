/**
 * Os dois serviços novos de IA vistos daqui: os tipos que voltam e o pedido.
 *
 * - **Dúvida por áudio** (`/duvidas`): o áudio gravado vai em base64 com o
 *   código do editor; volta a transcrição e a explicação.
 * - **Imagem explicativa** (`/imagens`): vai o código; volta a imagem e a
 *   legenda que a explica.
 *
 * As chaves vão no cabeçalho (`ia/servidor.ts`).
 */
import type { DadoSensivel } from '@cbleague/compete';

import { criarPostDeIa, type Buscar } from '../ia/servidor.js';
import type { IdDeLinguagem } from './juiz.js';

export interface ExplicacaoDaDuvida {
  readonly transcricao: string;
  readonly dentroDoEscopo: boolean;
  readonly resposta: string;
  readonly passos: readonly string[];
  readonly conceitos: readonly string[];
  readonly dadosSensiveis: readonly DadoSensivel[];
  readonly modelo: string;
  readonly modeloDeTranscricao: string;
}

export interface ImagemExplicativa {
  readonly titulo: string;
  readonly legenda: string;
  readonly passos: readonly string[];
  readonly imagem: string;
  readonly modelo: string;
  readonly modeloDeImagem: string;
}

export interface PedidoDeCodigo {
  readonly desafioId: string;
  readonly linguagem: IdDeLinguagem;
  readonly codigo: string;
}

export interface PedidoDeDuvida extends PedidoDeCodigo {
  readonly audio: Blob;
}

/** Blob → base64 sem o prefixo `data:…;base64,`. */
async function emBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

export function criarPedirDuvida(baseUrl?: string, buscar?: Buscar): (pedido: PedidoDeDuvida) => Promise<ExplicacaoDaDuvida> {
  const postar = criarPostDeIa(baseUrl, buscar);
  return async ({ audio, ...resto }) =>
    postar<ExplicacaoDaDuvida>('/duvidas', { ...resto, audio: await emBase64(audio), mime: audio.type || 'audio/webm' }, 'dúvida por áudio');
}

export function criarPedirImagem(baseUrl?: string, buscar?: Buscar): (pedido: PedidoDeCodigo) => Promise<ImagemExplicativa> {
  const postar = criarPostDeIa(baseUrl, buscar);
  return (pedido) => postar<ImagemExplicativa>('/imagens', pedido, 'imagem explicativa');
}
