/**
 * O caminho grátis: Groq e Gemini no texto, Whisper do Groq no áudio e
 * Pollinations na imagem. Nenhuma rede: o `fetch` é um duplo.
 */
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { criarAvaliador, lerPedido } from './avaliacao.js';
import { GEMINI, GROQ, perguntarCompativel } from './compativel.js';
import { criarRespondedorDeDuvida, lerPedidoDeDuvida } from './duvidas.js';
import { ErroDaIa } from './ia.js';
import { criarDesenhistaGemini } from './imagemDoGemini.js';
import { criarIlustrador } from './imagens.js';
import type { ClienteOpenAi } from './openai.js';
import { escolherTexto } from './texto.js';

const corpo = { desafioId: 'duas-somas', linguagem: 'javascript', codigo: 'function duasSomas(nums, alvo) {}' };
const Esquema = z.object({ resposta: z.string() });
const pergunta = { instrucoes: 'responda', mensagem: 'oi', esquema: Esquema, oQue: 'responder' };

const json = (status: number, dados: unknown): Response => new Response(JSON.stringify(dados), { status });
const chat = (conteudo: unknown, finish = 'stop') => json(200, { choices: [{ finish_reason: finish, message: { content: JSON.stringify(conteudo) } }] });

describe('Groq e Gemini (formato da OpenAI)', () => {
  it('manda a chave, pede JSON com o esquema e valida a resposta', async () => {
    const buscar = vi.fn(async () => chat({ resposta: 'ok' }));
    const r = await perguntarCompativel(GROQ, 'gsk_teste', pergunta, buscar);
    expect(r).toEqual({ saida: { resposta: 'ok' }, modelo: `${GROQ.modelos[0]} (Groq)` });
    const [url, init] = buscar.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer gsk_teste');
    const enviado = JSON.parse(init.body as string);
    expect(enviado.response_format).toEqual({ type: 'json_object' });
    expect(enviado.messages[0].content).toContain('"resposta"');
  });

  it('modelo aposentado (404) passa para o próximo da fila', async () => {
    const buscar = vi.fn().mockResolvedValueOnce(json(404, { error: { message: 'model not found' } })).mockResolvedValueOnce(chat({ resposta: 'ok' }));
    const r = await perguntarCompativel(GROQ, 'k', pergunta, buscar);
    expect(r.modelo).toBe(`${GROQ.modelos[1]} (Groq)`);
  });

  it('resposta fora do esquema vira 502, não tela quebrada', async () => {
    const buscar = vi.fn(async () => chat({ outra: 1 }));
    await expect(perguntarCompativel(GROQ, 'k', pergunta, buscar)).rejects.toMatchObject({ status: 502 });
  });

  it('chave errada do Gemini (400 "API key not valid") vira 401', async () => {
    const buscar = vi.fn(async () => json(400, [{ error: { message: 'API key not valid. Please pass a valid API key.' } }]));
    await expect(perguntarCompativel(GEMINI, 'AIza-errada', pergunta, buscar)).rejects.toMatchObject({ status: 401 });
  });

  it('limite do plano grátis vira 429', async () => {
    const buscar = vi.fn(async () => json(429, { error: { message: 'rate limit' } }));
    await expect(perguntarCompativel(GROQ, 'k', pergunta, buscar)).rejects.toMatchObject({ status: 429 });
  });
});

describe('quem responde o texto', () => {
  it('Claude primeiro; sem ele, Groq; sem os dois, Gemini; sem nenhum, 401', async () => {
    const buscar = vi.fn(async (_url: string) => chat({ resposta: 'ok' }));
    const fabrica = vi.fn();
    await escolherTexto({ groq: 'g', gemini: 'm' }, fabrica, buscar as unknown as typeof fetch)(pergunta);
    expect(buscar.mock.calls[0]?.[0]).toContain('groq.com');
    await escolherTexto({ gemini: 'm' }, fabrica, buscar as unknown as typeof fetch)(pergunta);
    expect(buscar.mock.calls[1]?.[0]).toContain('generativelanguage.googleapis.com');
    expect(() => escolherTexto({ openai: 'o' }, fabrica, buscar as unknown as typeof fetch)).toThrow(/Groq ou do Gemini/);
    expect(fabrica).not.toHaveBeenCalled();
  });

  it('a avaliação funciona só com a chave do Groq', async () => {
    const avaliacao = {
      nota: 8,
      resumo: 'bom',
      complexidade: { tempo: 'O(n)', espaco: 'O(n)', tempoOtimo: true, espacoOtimo: true, explicacao: 'um laço', comoMelhorar: '' },
      observacoes: [],
      proximoPasso: 'estude dois ponteiros',
    };
    const r = await criarAvaliador(vi.fn(), vi.fn(async () => chat(avaliacao)))(lerPedido(corpo), { groq: 'gsk' });
    expect(r.nota).toBe(8);
    expect(r.modelo).toContain('Groq');
  });
});

describe('áudio e imagem sem pagar nada', () => {
  const ouvinte = (texto: string): ClienteOpenAi & { transcrever: ReturnType<typeof vi.fn> } => ({
    transcrever: vi.fn().mockResolvedValue(texto),
    gerarImagem: vi.fn(),
  });

  it('sem OpenAI, o Whisper do Groq transcreve e o Groq explica', async () => {
    const openai = ouvinte('nunca');
    const groq = ouvinte('por que hash map?');
    const buscar = vi.fn(async () => chat({ dentroDoEscopo: true, resposta: 'busca O(1)', passos: [], conceitos: [] }));
    const pedido = lerPedidoDeDuvida({ ...corpo, audio: Buffer.from('som').toString('base64'), mime: 'audio/webm' });
    const r = await criarRespondedorDeDuvida(openai, vi.fn(), groq, buscar)(pedido, { groq: 'gsk' });
    expect(openai.transcrever).not.toHaveBeenCalled();
    expect(groq.transcrever).toHaveBeenCalledWith(expect.any(Uint8Array), 'audio/webm', 'gsk');
    expect(r).toMatchObject({ transcricao: 'por que hash map?', resposta: 'busca O(1)' });
    expect(r.modeloDeTranscricao).toContain('Groq');
  });

  it('só Gemini não ouve áudio: diz que falta Groq ou OpenAI', async () => {
    const pedido = lerPedidoDeDuvida({ ...corpo, audio: Buffer.from('som').toString('base64'), mime: 'audio/webm' });
    await expect(criarRespondedorDeDuvida(ouvinte('x'), vi.fn(), ouvinte('x'))(pedido, { gemini: 'm' })).rejects.toThrow(/Groq \(grátis\) ou a da OpenAI/);
  });

  it('sem OpenAI, a imagem sai do Pollinations com o roteiro escrito pelo modelo', async () => {
    const roteiro = { dentroDoEscopo: true, titulo: 'T', legenda: 'L', passos: [], descricaoVisual: 'two pointers on an array' };
    const openai = ouvinte('');
    const r = await criarIlustrador(openai, vi.fn(), vi.fn(async () => chat(roteiro)))(lerPedido(corpo), { groq: 'gsk' });
    expect(openai.gerarImagem).not.toHaveBeenCalled();
    expect(r.imagem).toBe('https://image.pollinations.ai/prompt/two%20pointers%20on%20an%20array?width=1024&height=1024&nologo=true');
    expect(r.modeloDeImagem).toContain('Pollinations');
  });
});

describe('imagem pelo Gemini', () => {
  const roteiro = { dentroDoEscopo: true, titulo: 'T', legenda: 'L', passos: [], descricaoVisual: 'array 2 7 11 15, i and j at box 0' };
  const texto = () => vi.fn(async () => chat(roteiro));

  it('com chave do Gemini e sem OpenAI, o Gemini desenha', async () => {
    const gemini = vi.fn(async () => ({ imagem: 'data:image/png;base64,QUJD', modelo: 'gemini-2.5-flash-image (Gemini)' }));
    const r = await criarIlustrador(ouvinteVazio(), vi.fn(), texto(), gemini)(lerPedido(corpo), { gemini: 'AIza' });
    expect(gemini).toHaveBeenCalledWith(roteiro.descricaoVisual, 'AIza');
    expect(r.imagem).toBe('data:image/png;base64,QUJD');
  });

  it('se o plano grátis recusar (429), cai no Pollinations dizendo o porquê', async () => {
    const gemini = vi.fn(async () => {
      throw new ErroDaIa(429, 'o plano grátis do Gemini não liberou a geração de imagem agora (cota ou limite)');
    });
    const r = await criarIlustrador(ouvinteVazio(), vi.fn(), texto(), gemini)(lerPedido(corpo), { gemini: 'AIza' });
    expect(r.imagem).toContain('pollinations.ai');
    expect(r.modeloDeImagem).toMatch(/Pollinations.*plano grátis do Gemini/);
  });

  it('o cliente lê a imagem da resposta nativa do Gemini', async () => {
    const buscar = vi.fn(async () =>
      json(200, { candidates: [{ content: { parts: [{ text: 'aqui' }, { inlineData: { mimeType: 'image/png', data: 'QUJD' } }] } }] }),
    );
    const r = await criarDesenhistaGemini(buscar)('desenhe', 'AIza');
    expect(r.imagem).toBe('data:image/png;base64,QUJD');
    const [url, init] = buscar.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain(':generateContent');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('AIza');
  });

  it('chave errada vira 401; cota vira 429', async () => {
    const recusada = vi.fn(async () => json(400, { error: { message: 'API key not valid' } }));
    await expect(criarDesenhistaGemini(recusada)('x', 'k')).rejects.toMatchObject({ status: 401 });
    const semCota = vi.fn(async () => json(429, { error: { message: 'quota', status: 'RESOURCE_EXHAUSTED' } }));
    await expect(criarDesenhistaGemini(semCota)('x', 'k')).rejects.toMatchObject({ status: 429 });
  });
});

function ouvinteVazio(): ClienteOpenAi {
  return { transcrever: vi.fn(), gerarImagem: vi.fn() };
}
