/**
 * Os serviços de áudio e de imagem sem chamar IA nenhuma: OpenAI e Claude são
 * duplos. O que se prova é o nosso lado — a ordem das etapas, as chaves por
 * pedido, o escopo, o aviso de dados sensíveis e como cada falha vira status.
 */
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';

import type Anthropic from '@anthropic-ai/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { lerPedido } from './avaliacao.js';
import { criarRespondedorDeDuvida, lerPedidoDeDuvida } from './duvidas.js';
import { criarServidor } from './http.js';
import { MODELO } from './ia.js';
import { criarIlustrador } from './imagens.js';
import { criarClienteOpenAi, type ClienteOpenAi } from './openai.js';
import type { Sala } from './sala.js';

const CHAVES = { anthropic: 'sk-ant-teste', openai: 'sk-openai-teste' };
const corpo = { desafioId: 'duas-somas', linguagem: 'javascript', codigo: 'function duasSomas(nums, alvo) {}' };
const corpoComAudio = { ...corpo, audio: Buffer.from('som').toString('base64'), mime: 'audio/webm;codecs=opus' };

function claudeQueResponde(saida: unknown) {
  const parse = vi.fn().mockResolvedValue({ stop_reason: 'end_turn', parsed_output: saida, model: MODELO });
  return { cliente: { beta: { messages: { parse } } } as unknown as Anthropic, parse };
}

function openAiFalsa(transcricao = 'por que usar um hash map aqui?'): ClienteOpenAi & {
  transcrever: ReturnType<typeof vi.fn>;
  gerarImagem: ReturnType<typeof vi.fn>;
} {
  return { transcrever: vi.fn().mockResolvedValue(transcricao), gerarImagem: vi.fn().mockResolvedValue('UE5H') };
}

const explicacao = { dentroDoEscopo: true, resposta: 'Porque a busca fica O(1).', passos: ['guarde o complemento'], conceitos: ['hash map'] };
const roteiro = {
  dentroDoEscopo: true,
  titulo: 'O mapa de complementos',
  legenda: 'O código guarda cada número visto.',
  passos: ['lê 2', 'acha 7'],
  descricaoVisual: 'a flat diagram of a hash map',
};

describe('dúvida por áudio', () => {
  it('transcreve com a chave da OpenAI, responde com a da Anthropic e devolve as duas coisas', async () => {
    const openai = openAiFalsa();
    const { cliente, parse } = claudeQueResponde(explicacao);
    const fabrica = vi.fn(() => cliente);

    const r = await criarRespondedorDeDuvida(openai, fabrica)(lerPedidoDeDuvida(corpoComAudio), CHAVES);

    expect(openai.transcrever).toHaveBeenCalledWith(expect.any(Uint8Array), 'audio/webm;codecs=opus', 'sk-openai-teste');
    expect(fabrica).toHaveBeenCalledWith('sk-ant-teste');
    expect(JSON.stringify(parse.mock.calls[0]?.[0])).toContain('por que usar um hash map aqui?');
    expect(r).toMatchObject({ transcricao: 'por que usar um hash map aqui?', resposta: explicacao.resposta, dadosSensiveis: [] });
  });

  it('sem uma das chaves, não gasta nenhuma chamada', async () => {
    const openai = openAiFalsa();
    const responder = criarRespondedorDeDuvida(openai, vi.fn());
    await expect(responder(lerPedidoDeDuvida(corpoComAudio), { anthropic: 'x' })).rejects.toMatchObject({ status: 401 });
    expect(openai.transcrever).not.toHaveBeenCalled();
  });

  it('áudio sem fala vira 422 antes de perguntar ao Claude', async () => {
    const fabrica = vi.fn();
    await expect(criarRespondedorDeDuvida(openAiFalsa(''), fabrica)(lerPedidoDeDuvida(corpoComAudio), CHAVES)).rejects.toMatchObject({
      status: 422,
    });
    expect(fabrica).not.toHaveBeenCalled();
  });

  it('avisa quando a fala tinha dado pessoal', async () => {
    const { cliente } = claudeQueResponde(explicacao);
    const openai = openAiFalsa('meu email é aluno@puc.br, pode me ajudar?');
    const r = await criarRespondedorDeDuvida(openai, () => cliente)(lerPedidoDeDuvida(corpoComAudio), CHAVES);
    expect(r.dadosSensiveis.map((d) => d.tipo)).toEqual(['e-mail']);
  });

  it('recusa formato de áudio desconhecido', () => {
    expect(() => lerPedidoDeDuvida({ ...corpoComAudio, mime: 'video/mp4' })).toThrow('formato');
  });
});

describe('imagem explicativa', () => {
  it('o Claude escreve o roteiro e a OpenAI desenha o que ele descreveu', async () => {
    const openai = openAiFalsa();
    const { cliente } = claudeQueResponde(roteiro);
    const r = await criarIlustrador(openai, () => cliente)(lerPedido(corpo), CHAVES);

    expect(openai.gerarImagem).toHaveBeenCalledWith('a flat diagram of a hash map', 'sk-openai-teste');
    expect(r.imagem).toBe('data:image/png;base64,UE5H');
    expect(r.legenda).toBe(roteiro.legenda);
  });

  it('fora do escopo não gera imagem', async () => {
    const openai = openAiFalsa();
    const { cliente } = claudeQueResponde({ ...roteiro, dentroDoEscopo: false, legenda: 'isso não é uma solução' });
    await expect(criarIlustrador(openai, () => cliente)(lerPedido(corpo), CHAVES)).rejects.toMatchObject({ status: 422 });
    expect(openai.gerarImagem).not.toHaveBeenCalled();
  });
});

describe('cliente da OpenAI', () => {
  it('manda a chave no cabeçalho e lê o texto', async () => {
    const buscar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ text: ' oi ' }), { status: 200 }));
    expect(await criarClienteOpenAi(buscar).transcrever(Buffer.from('x'), 'audio/webm', 'sk-1')).toBe('oi');
    const [url, init] = buscar.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/audio/transcriptions');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer sk-1');
  });

  it.each([
    [401, {}, 401],
    [429, {}, 429],
    [400, { code: 'moderation_blocked' }, 422],
    [500, {}, 502],
  ])('status %i vira erro %i', async (status, erro, esperado) => {
    const buscar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: erro }), { status }));
    await expect(criarClienteOpenAi(buscar).gerarImagem('p', 'sk-1')).rejects.toMatchObject({ status: esperado });
  });
});

describe('rotas /duvidas e /imagens', () => {
  let servidor: Server | undefined;
  afterEach(() => servidor?.close());

  it('levam as chaves dos cabeçalhos até o serviço, e o CORS as permite', async () => {
    const imagens = vi.fn().mockResolvedValue({ titulo: 't' });
    servidor = criarServidor({} as Sala, ['http://app.local'], undefined, undefined, { imagens });
    await new Promise<void>((ok) => servidor!.listen(0, '127.0.0.1', ok));
    const url = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;

    const preflight = await fetch(`${url}/imagens`, { method: 'OPTIONS', headers: { origin: 'http://app.local' } });
    expect(preflight.headers.get('access-control-allow-headers')).toContain('x-chave-openai');

    const resposta = await fetch(`${url}/imagens`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-chave-anthropic': 'a', 'x-chave-openai': 'o' },
      body: JSON.stringify(corpo),
    });
    expect(resposta.status).toBe(200);
    expect(imagens.mock.calls[0]?.[1]).toEqual({ anthropic: 'a', openai: 'o' });
  });

  it('sem o serviço ligado, 503', async () => {
    servidor = criarServidor({} as Sala);
    await new Promise<void>((ok) => servidor!.listen(0, '127.0.0.1', ok));
    const url = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
    const resposta = await fetch(`${url}/duvidas`, { method: 'POST', body: JSON.stringify(corpoComAudio) });
    expect(resposta.status).toBe(503);
  });
});
