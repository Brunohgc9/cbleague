/**
 * @vitest-environment happy-dom
 */
/**
 * `submeter` na página de desafio vai ao juiz da API — nunca roda local.
 *
 * O bundle não tem os casos ocultos (PR03); um "submeter" local seria um rodar
 * com outro nome e o rótulo "com os ocultos" mentiria. Estes testes seguram as
 * duas pontas: o veredito do juiz chega à tela, e o juiz fora do ar vira um
 * aviso — não um 0/N que parece reprovação.
 */
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DESAFIOS } from '@cbleague/compete';

import type { ResultadoDaSubmissao } from './juiz.js';
import { PainelDeTestes } from './PainelDeTestes.js';
import { useTestes } from './useTestes.js';

afterEach(cleanup);

const desafio = DESAFIOS[0]!;

const resposta = (aprovados: number): ResultadoDaSubmissao => ({
  desafioId: desafio.id,
  linguagem: 'javascript',
  versao: '20',
  veredito: aprovados === 3 ? 'aceito' : 'resposta-errada',
  aprovados,
  total: 3,
  tempoMsTotal: 12,
  casos: [0, 1, 2].map((indice) => ({
    indice,
    oculto: indice === 2,
    veredito: indice < aprovados ? 'aceito' : 'resposta-errada',
    tempoMs: 4,
    memoriaKb: null,
    entrada: indice === 2 ? null : '[1,2]',
    esperado: indice === 2 ? null : '[0,1]',
    obtido: indice === 2 ? null : 'null',
    detalhe: null,
  })),
});

describe('useTestes: submeter', () => {
  it('manda o código ao juiz e guarda o veredito, sem rodar nada local', async () => {
    const submeter = vi.fn().mockResolvedValue(resposta(3));
    const { result } = renderHook(() => useTestes(desafio, submeter));

    act(() => result.current.disparar('codigo', 'todos'));
    expect(result.current.rodando).toBe(true);

    await waitFor(() => expect(result.current.rodando).toBe(false));
    expect(submeter).toHaveBeenCalledWith(desafio.id, 'codigo', 'javascript', 'todos');
    expect(result.current.veredito?.aprovados).toBe(3);
    expect(result.current.resultado).toBeNull();
    expect(result.current.falha).toBeNull();
  });

  it('fora do JavaScript, rodar também vai ao juiz — com a linguagem e só os visíveis', async () => {
    const submeter = vi.fn().mockResolvedValue(resposta(2));
    const { result } = renderHook(() => useTestes(desafio, submeter));

    act(() => result.current.disparar('int f();', 'visiveis', 'c'));
    await waitFor(() => expect(result.current.rodando).toBe(false));

    expect(submeter).toHaveBeenCalledWith(desafio.id, 'int f();', 'c', 'visiveis');
    expect(result.current.veredito?.aprovados).toBe(2);
    expect(result.current.alcance).toBe('visiveis');
  });

  it('juiz fora do ar vira falha, não veredito', async () => {
    const submeter = vi.fn().mockRejectedValue(new Error('não foi possível falar com o juiz'));
    const { result } = renderHook(() => useTestes(desafio, submeter));

    act(() => result.current.disparar('codigo', 'todos'));
    await waitFor(() => expect(result.current.rodando).toBe(false));

    expect(result.current.falha).toBe('não foi possível falar com o juiz');
    expect(result.current.veredito).toBeNull();
  });

  it('resposta atrasada não escreve por cima de um novo disparo', async () => {
    let soltar!: (r: ResultadoDaSubmissao) => void;
    const submeter = vi
      .fn()
      .mockImplementationOnce(() => new Promise<ResultadoDaSubmissao>((ok) => (soltar = ok)))
      .mockResolvedValueOnce(resposta(1));
    const { result } = renderHook(() => useTestes(desafio, submeter));

    act(() => result.current.disparar('a', 'todos'));
    act(() => result.current.disparar('b', 'todos'));
    await waitFor(() => expect(result.current.veredito?.aprovados).toBe(1));

    await act(async () => soltar(resposta(3)));
    expect(result.current.veredito?.aprovados).toBe(1);
  });
});

describe('PainelDeTestes: juiz', () => {
  const base = { resultado: null, veredito: null, falha: null, alcance: 'todos', rodando: false, desligado: false } as const;

  it('mostra a falha como alerta e diz que nada foi submetido', () => {
    render(<PainelDeTestes {...base} falha="não foi possível falar com o juiz" />);
    expect(screen.getByRole('alert').textContent).toContain('Nada foi submetido');
  });

  it('mostra o veredito e esconde a entrada do caso oculto', () => {
    render(<PainelDeTestes {...base} veredito={resposta(2)} />);
    expect(screen.getByText('2/3 casos')).toBeTruthy();
    expect(screen.getByText('caso oculto')).toBeTruthy();
  });
});
