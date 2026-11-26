/**
 * @vitest-environment happy-dom
 */
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DESAFIOS } from '@cbleague/compete';

import { criarPedirAvaliacao, doJuiz, useAvaliacao, type AvaliacaoDaIa } from './avaliacaoDaIa.js';
import type { ResultadoDaSubmissao } from './juiz.js';
import { PainelDaAvaliacao } from './PainelDaAvaliacao.js';

afterEach(cleanup);

const desafio = DESAFIOS[0]!;

const avaliacao: AvaliacaoDaIa = {
  nota: 8,
  resumo: 'Correta e linear.',
  complexidade: {
    tempo: 'O(n²)',
    espaco: 'O(1)',
    tempoOtimo: false,
    espacoOtimo: true,
    explicacao: 'Os dois laços das linhas 2 e 3 comparam todos os pares.',
    comoMelhorar: 'Guarde os vistos num hash map.',
    ideal: { tempo: 'O(n)', espaco: 'O(n)', variaveis: 'n = tamanho de nums', abordagem: 'hash map' },
  },
  observacoes: [{ tipo: 'sugestao', linha: 3, texto: 'O nome `m` diz pouco.' }],
  proximoPasso: 'Tente o problema das anagramas.',
  modelo: 'claude-opus-5-5',
};

describe('doJuiz', () => {
  it('do caso oculto só sai passou/falhou', () => {
    const resultado: ResultadoDaSubmissao = {
      desafioId: desafio.id,
      linguagem: 'c',
      versao: '10.2.0',
      veredito: 'resposta-errada',
      aprovados: 1,
      total: 2,
      tempoMsTotal: 10,
      casos: [
        { indice: 0, oculto: false, veredito: 'aceito', tempoMs: 1, memoriaKb: null, entrada: '[1]', esperado: '1', obtido: '1', detalhe: null },
        { indice: 1, oculto: true, veredito: 'resposta-errada', tempoMs: 1, memoriaKb: null, entrada: null, esperado: null, obtido: null, detalhe: 'x' },
      ],
    };

    expect(doJuiz(resultado).casos).toEqual([
      { oculto: false, passou: true, entrada: '[1]', esperado: '1', obtido: '1' },
      { oculto: true, passou: false },
    ]);
  });
});

describe('criarPedirAvaliacao', () => {
  it('manda o pedido para /avaliacoes e devolve o erro do servidor como mensagem', async () => {
    const buscar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ erro: 'defina ANTHROPIC_API_KEY' }), { status: 503 }));
    const pedir = criarPedirAvaliacao('http://srv/', buscar);

    await expect(pedir({ desafioId: 'duas-somas', linguagem: 'c', codigo: 'x' })).rejects.toThrow('defina ANTHROPIC_API_KEY');
    expect(buscar.mock.calls[0]?.[0]).toBe('http://srv/avaliacoes');
  });
});

describe('useAvaliacao', () => {
  it('vai de carregando a pronto com o id do desafio no pedido', async () => {
    const pedir = vi.fn().mockResolvedValue(avaliacao);
    const { result } = renderHook(() => useAvaliacao(desafio, pedir));

    act(() => result.current.avaliar({ linguagem: 'python', codigo: 'def f(): pass' }));
    expect(result.current.estado.fase).toBe('carregando');

    await waitFor(() => expect(result.current.estado.fase).toBe('pronto'));
    expect(pedir).toHaveBeenCalledWith({ desafioId: desafio.id, linguagem: 'python', codigo: 'def f(): pass' });
  });

  it('falha vira erro com a mensagem', async () => {
    const pedir = vi.fn().mockRejectedValue(new Error('limite de uso da API atingido'));
    const { result } = renderHook(() => useAvaliacao(desafio, pedir));

    act(() => result.current.avaliar({ linguagem: 'c', codigo: 'x' }));
    await waitFor(() => expect(result.current.estado).toEqual({ fase: 'erro', mensagem: 'limite de uso da API atingido' }));
  });
});

describe('PainelDaAvaliacao', () => {
  it('ocioso não ocupa espaço', () => {
    const { container } = render(<PainelDaAvaliacao estado={{ fase: 'ocioso' }} />);
    expect(container.innerHTML).toBe('');
  });

  it('mostra nota, linha da observação e quem respondeu', () => {
    render(<PainelDaAvaliacao estado={{ fase: 'pronto', avaliacao }} />);
    expect(screen.getByLabelText('nota 8 de 10')).toBeTruthy();
    expect(screen.getByText('linha 3')).toBeTruthy();
    expect(screen.getByText(/opinião de claude-opus-5-5/)).toBeTruthy();
  });

  it('compara a complexidade da solução com a ideal, como o LeetCode', () => {
    render(<PainelDaAvaliacao estado={{ fase: 'pronto', avaliacao }} />);
    const tempo = screen.getByRole('row', { name: /tempo/ });
    expect(tempo.textContent).toContain('O(n²)');
    expect(tempo.textContent).toContain('dá para melhorar');
    expect(tempo.textContent).toContain('O(n)');
    expect(screen.getByRole('row', { name: /espaço/ }).textContent).toContain('ótimo');
    expect(screen.getByText(/Guarde os vistos num hash map/)).toBeTruthy();
  });

  it('erro aparece como alerta', () => {
    render(<PainelDaAvaliacao estado={{ fase: 'erro', mensagem: 'sem chave' }} />);
    expect(screen.getByRole('alert').textContent).toContain('sem chave');
  });
});
