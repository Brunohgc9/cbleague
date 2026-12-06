/**
 * Os dois serviços da OpenAI: transcrever áudio e gerar imagem.
 *
 * A Anthropic não tem nenhum dos dois, e por isso eles vêm de outro provedor.
 * Chamados por HTTP puro (`fetch` do Node), sem SDK: são duas rotas, e uma
 * dependência nova pediria ADR para economizar trinta linhas.
 *
 * A chave chega por parâmetro, a cada chamada (ver `ia.ts`).
 */
import { ErroDaIa } from './ia.js';


/** Os modelos. Trocáveis por ambiente, caso a conta não tenha acesso a um deles. */
// Este módulo roda no servidor e também no navegador (apps/demo, IA no front),
// onde não existe `process`.
const ambiente = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
export const MODELO_DE_TRANSCRICAO = ambiente.OPENAI_MODELO_TRANSCRICAO ?? 'gpt-4o-transcribe';
export const MODELO_DE_IMAGEM = ambiente.OPENAI_MODELO_IMAGEM ?? 'gpt-image-1';

export interface ClienteOpenAi {
  /** O texto falado no áudio. */
  readonly transcrever: (audio: Uint8Array, mime: string, chave: string) => Promise<string>;
  /** A imagem, como PNG em base64. */
  readonly gerarImagem: (prompt: string, chave: string) => Promise<string>;
}

/** Quem atende: a OpenAI, ou o Groq, que tem a mesma rota de transcrição (Whisper, grátis). */
export interface ConfigDoCliente {
  readonly nome: string;
  readonly base: string;
  readonly modeloDeTranscricao: string;
}

export const OPENAI: ConfigDoCliente = { nome: 'OpenAI', base: 'https://api.openai.com/v1', modeloDeTranscricao: MODELO_DE_TRANSCRICAO };
export const WHISPER_DO_GROQ: ConfigDoCliente = {
  nome: 'Groq',
  base: 'https://api.groq.com/openai/v1',
  modeloDeTranscricao: 'whisper-large-v3-turbo',
};

const EXTENSAO: Readonly<Record<string, string>> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'mp4',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
};

export const TIPOS_DE_AUDIO = Object.keys(EXTENSAO);

export function criarClienteOpenAi(
  buscar: typeof fetch = globalThis.fetch.bind(globalThis),
  { nome, base, modeloDeTranscricao }: ConfigDoCliente = OPENAI,
): ClienteOpenAi {
  async function chamar(caminho: string, chave: string, corpo: FormData | string, json: boolean, servico: string): Promise<unknown> {
    let resposta: Response;
    try {
      resposta = await buscar(`${base}${caminho}`, {
        method: 'POST',
        headers: { authorization: `Bearer ${chave}`, ...(json ? { 'content-type': 'application/json' } : {}) },
        body: corpo,
      });
    } catch {
      throw new ErroDaIa(502, `não foi possível falar com a API ${nome === 'Groq' ? 'do' : 'da'} ${nome} (${servico})`);
    }
    const dados = (await resposta.json().catch(() => null)) as { error?: { message?: string; code?: string } } | null;
    if (!resposta.ok) throw traduzirErro(nome, resposta.status, dados?.error, servico);
    return dados;
  }

  return {
    async transcrever(audio, mime, chave) {
      const formulario = new FormData();
      const tipo = mime.split(';')[0] ?? mime;
      formulario.append('file', new Blob([new Uint8Array(audio)], { type: tipo }), `duvida.${EXTENSAO[tipo] ?? 'webm'}`);
      formulario.append('model', modeloDeTranscricao);
      formulario.append('language', 'pt');
      formulario.append('response_format', 'json');
      const dados = (await chamar('/audio/transcriptions', chave, formulario, false, 'transcrição')) as { text?: string };
      return (dados.text ?? '').trim();
    },

    async gerarImagem(prompt, chave) {
      const corpo = JSON.stringify({ model: MODELO_DE_IMAGEM, prompt, size: '1024x1024', quality: 'medium', n: 1 });
      const dados = (await chamar('/images/generations', chave, corpo, true, 'imagem')) as {
        data?: { b64_json?: string }[];
      };
      const imagem = dados.data?.[0]?.b64_json;
      if (imagem === undefined) throw new ErroDaIa(502, 'a OpenAI respondeu sem imagem; tente de novo');
      return imagem;
    },
  };
}

function traduzirErro(nome: string, status: number, erro: { message?: string; code?: string } | undefined, servico: string): ErroDaIa {
  const detalhe = erro?.message?.slice(0, 240) ?? '';
  if (status === 401) return new ErroDaIa(401, `a chave ${nome === 'Groq' ? 'do' : 'da'} ${nome} foi recusada; confira a chave no botão "chaves de IA"`);
  if (status === 429) return new ErroDaIa(429, `${nome === 'Groq' ? 'o' : 'a'} ${nome} recusou por limite de uso ou falta de saldo (${servico}); ${detalhe}`);
  if (erro?.code === 'moderation_blocked' || erro?.code === 'content_policy_violation') {
    return new ErroDaIa(422, `${nome} recusou o pedido pela política de conteúdo (${servico})`);
  }
  if (status === 403) return new ErroDaIa(403, `a conta ${nome === 'Groq' ? 'do' : 'da'} ${nome} não tem acesso a este modelo (${servico}): ${detalhe}`);
  if (status === 400) return new ErroDaIa(422, `${nome} não aceitou o pedido (${servico}): ${detalhe}`);
  return new ErroDaIa(502, `a API ${nome === 'Groq' ? 'do' : 'da'} ${nome} falhou (${servico}, status ${status})`);
}
