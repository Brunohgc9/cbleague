/**
 * A avaliação por IA sem chamar a IA: o cliente da Anthropic é um duplo, e o
 * que se prova é o que está do nosso lado — o que vai ao modelo (e o que nunca
 * vai), como a resposta volta e como cada falha vira mensagem.
 */
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';

import type Anthropic from '@anthropic-ai/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DESAFIOS } from '@cbleague/compete';

import {
  ErroDaAvaliacao,
  MODELO,
  criarAvaliador,
  lerPedido,
  montarMensagem,
  type Avaliacao,
  type AvaliacaoDoModelo,
} from './avaliacao.js';
import { criarServidor } from './http.js';
import type { Sala } from './sala.js';

const desafio = DESAFIOS.find((d) => d.id === 'melhor-lucro')!;

const corpoValido = {
  desafioId: 'melhor-lucro',
  linguagem: 'python',
  codigo: 'def melhorLucro(precos):\n    return 0\n',
  resultado: {
    veredito: 'resposta-errada',
    aprovados: 1,
    total: 3,
    casos: [
      { oculto: false, passou: false, entrada: '[[7,1,5,3,6,4]]', esperado: '5', obtido: '0' },
      { oculto: false, passou: true, entrada: '[[7,6,4,3,1]]', esperado: '0', obtido: '0' },
      // Um cliente adulterado mandando a entrada de um oculto: não pode chegar ao modelo.
      { oculto: true, passou: false, entrada: '[[424242]]', esperado: '999', obtido: '777' },
    ],
  },
};

const saidaDoModelo: AvaliacaoDoModelo = {
  nota: 3,
  resumo: 'A função sempre devolve 0.',
  complexidade: {
    tempo: 'O(1)',
    espaco: 'O(1)',
    tempoOtimo: true,
    espacoOtimo: true,
    explicacao: 'O retorno fixo não percorre nada.',
    comoMelhorar: '',
  },
  observacoes: [{ tipo: 'problema', linha: 2, texto: 'O retorno fixo ignora os preços.' }],
  proximoPasso: 'Percorra os preços guardando o menor visto até agora.',
};

/** Um cliente falso com só o que o avaliador usa: `beta.messages.parse`. */
function clienteQueResponde(resposta: Record<string, unknown>) {
  const parse = vi.fn().mockResolvedValue(resposta);
  return { cliente: { beta: { messages: { parse } } } as unknown as Anthropic, parse };
}

describe('lerPedido', () => {
  it('aceita um pedido válido e busca o desafio no lado público', () => {
    const pedido = lerPedido(corpoValido);
    expect(pedido.desafio.id).toBe('melhor-lucro');
    expect(pedido.linguagem).toBe('python');
  });

  it.each([
    [{ ...corpoValido, desafioId: 'nao-existe' }, 'desafio desconhecido'],
    [{ ...corpoValido, linguagem: 'cobol' }, 'linguagem desconhecida'],
    [{ ...corpoValido, codigo: '   ' }, 'envie o código'],
    [{ ...corpoValido, codigo: 'x'.repeat(40_000) }, 'código grande demais para avaliar'],
  ])('recusa pedido inválido com 400', (corpo, mensagem) => {
    expect(() => lerPedido(corpo)).toThrow(mensagem);
  });
});

describe('montarMensagem', () => {
  const mensagem = montarMensagem(lerPedido(corpoValido));

  it('leva o enunciado, a assinatura e o código numerado por linha', () => {
    expect(mensagem).toContain(desafio.enunciado);
    expect(mensagem).toContain('melhorLucro(precos: int[]) → int');
    expect(mensagem).toContain('  2 |     return 0');
  });

  it('leva o resultado do juiz dos casos visíveis', () => {
    expect(mensagem).toContain('Passou em 1 de 3 casos');
    expect(mensagem).toContain('esperado 5, obtido 0');
  });

  it('leva a complexidade ideal do desafio como referência', () => {
    expect(mensagem).toContain('<complexidade_ideal>');
    expect(mensagem).toContain(`Tempo: ${desafio.complexidadeIdeal.tempo}`);
    expect(mensagem).toContain(`Espaço extra: ${desafio.complexidadeIdeal.espaco}`);
  });

  it('do caso oculto leva só passou/falhou, mesmo que o corpo traga mais', () => {
    expect(mensagem).toContain('Caso 3 (oculto): falhou.');
    expect(mensagem).not.toContain('424242');
    expect(mensagem).not.toContain('999');
    expect(mensagem).not.toContain('777');
  });

  it('sem resultado, diz que o código não foi executado', () => {
    const { resultado: _, ...semResultado } = corpoValido;
    expect(montarMensagem(lerPedido(semResultado))).toContain('ainda não rodou os testes');
  });
});

const CHAVES = { anthropic: 'sk-teste' };

describe('criarAvaliador', () => {
  it('chama o modelo certo com saída estruturada e devolve a avaliação com o modelo que respondeu', async () => {
    const { cliente, parse } = clienteQueResponde({ stop_reason: 'end_turn', parsed_output: saidaDoModelo, model: MODELO });

    const avaliacao = await criarAvaliador(() => cliente)(lerPedido(corpoValido), CHAVES);

    expect(avaliacao).toEqual({
      ...saidaDoModelo,
      complexidade: { ...saidaDoModelo.complexidade, ideal: desafio.complexidadeIdeal },
      modelo: MODELO,
    });
    const pedido = parse.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(pedido.model).toBe(MODELO);
    expect(pedido.fallbacks).toBe('default');
    expect(JSON.stringify(pedido.messages)).not.toContain('424242');
  });

  it('nota fora de 0–10 é trazida para a faixa', async () => {
    const { cliente } = clienteQueResponde({ stop_reason: 'end_turn', parsed_output: { ...saidaDoModelo, nota: 14 }, model: MODELO });
    const avaliacao = await criarAvaliador(() => cliente)(lerPedido(corpoValido), CHAVES);
    expect(avaliacao.nota).toBe(10);
  });

  it.each([
    [{ stop_reason: 'refusal', parsed_output: null }, 422],
    [{ stop_reason: 'max_tokens', parsed_output: null }, 502],
    [{ stop_reason: 'end_turn', parsed_output: null }, 502],
  ])('resposta inútil vira erro com status (%j)', async (resposta, status) => {
    const { cliente } = clienteQueResponde({ ...resposta, model: MODELO });
    await expect(criarAvaliador(() => cliente)(lerPedido(corpoValido), CHAVES)).rejects.toMatchObject({ status });
  });

  it('sem a chave da Anthropic no pedido, nem chama o modelo e diz onde colá-la', async () => {
    const fabrica = vi.fn();
    await expect(criarAvaliador(fabrica)(lerPedido(corpoValido), {})).rejects.toMatchObject({
      status: 401,
      message: expect.stringContaining('chaves de IA'),
    });
    expect(fabrica).not.toHaveBeenCalled();
  });

  it('usa a chave que veio no pedido, não a do ambiente', async () => {
    const { cliente } = clienteQueResponde({ stop_reason: 'end_turn', parsed_output: saidaDoModelo, model: MODELO });
    const fabrica = vi.fn(() => cliente);
    await criarAvaliador(fabrica)(lerPedido(corpoValido), { anthropic: 'sk-da-pessoa' });
    expect(fabrica).toHaveBeenCalledWith('sk-da-pessoa');
  });

  it('erro fora do SDK vira 500 sem vazar detalhe', async () => {
    const parse = vi.fn().mockRejectedValue(new Error('qualquer coisa'));
    const cliente = { beta: { messages: { parse } } } as unknown as Anthropic;
    await expect(criarAvaliador(() => cliente)(lerPedido(corpoValido), CHAVES)).rejects.toMatchObject({ status: 500 });
  });
});

describe('POST /avaliacoes', () => {
  let servidor: Server | undefined;
  afterEach(() => servidor?.close());

  async function subir(avaliador?: (p: unknown) => Promise<Avaliacao>): Promise<string> {
    servidor = criarServidor({} as Sala, [], avaliador);
    await new Promise<void>((ok) => servidor!.listen(0, '127.0.0.1', ok));
    return `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  }

  const enviar = (url: string, corpo: unknown) =>
    fetch(`${url}/avaliacoes`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });

  it('devolve a avaliação', async () => {
    const url = await subir(async () => ({
      ...saidaDoModelo,
      complexidade: { ...saidaDoModelo.complexidade, ideal: desafio.complexidadeIdeal },
      modelo: MODELO,
    }));
    const resposta = await enviar(url, corpoValido);
    expect(resposta.status).toBe(200);
    expect(((await resposta.json()) as Avaliacao).nota).toBe(3);
  });

  it('pedido inválido é 400 antes de chegar ao modelo', async () => {
    const avaliador = vi.fn();
    const url = await subir(avaliador);
    const resposta = await enviar(url, { ...corpoValido, desafioId: 'x' });
    expect(resposta.status).toBe(400);
    expect(avaliador).not.toHaveBeenCalled();
  });

  it('erro da avaliação sai com o status e a mensagem dela', async () => {
    const url = await subir(async () => {
      throw new ErroDaAvaliacao(429, 'limite de uso da API atingido');
    });
    const resposta = await enviar(url, corpoValido);
    expect(resposta.status).toBe(429);
    expect(await resposta.json()).toEqual({ erro: 'limite de uso da API atingido' });
  });

  it('servidor sem avaliador responde 503', async () => {
    const url = await subir();
    expect((await enviar(url, corpoValido)).status).toBe(503);
  });
});
