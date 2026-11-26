/**
 * @vitest-environment happy-dom
 */
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DESAFIOS } from '@cbleague/compete';

import type { ResultadoDaSubmissao } from './juiz.js';
import type { ClienteDoMural, SolucaoDoMural } from './mural.js';
import { PainelDoProblema } from './PainelDoProblema.js';
import { lerSubmissoes, novaSubmissao, useSubmissoes, type MinhaSubmissao } from './submissoes.js';

afterEach(cleanup);

// O happy-dom deste projeto não expõe `localStorage`; um armazenamento em
// memória basta para provar o que o histórico grava e lê.
beforeEach(() => {
  const dados = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
    removeItem: (k: string) => void dados.delete(k),
    clear: () => dados.clear(),
  });
});
afterEach(() => vi.unstubAllGlobals());

const desafio = DESAFIOS.find((d) => d.id === 'melhor-lucro')!;

const daPessoa: SolucaoDoMural = {
  id: 'a', desafioId: desafio.id, autor: 'ana', linguagem: 'python', codigo: 'def melhorLucro(p): ...', quando: new Date().toISOString(), referencia: false,
};
const deReferencia: SolucaoDoMural = { ...daPessoa, id: 'r', autor: 'referência do CBLeague', linguagem: 'c', codigo: 'int melhorLucro();', referencia: true };

function cliente(): ClienteDoMural & { publicar: ReturnType<typeof vi.fn> } {
  return {
    listar: vi.fn().mockResolvedValue([daPessoa, deReferencia]),
    publicar: vi.fn().mockResolvedValue(daPessoa),
  };
}

const aceita: MinhaSubmissao = {
  id: 's1', quando: new Date().toISOString(), linguagem: 'c', veredito: 'aceito', aprovados: 7, total: 7, tempoMs: 300, codigo: 'int melhorLucro(){}',
};

describe('PainelDoProblema', () => {
  it('abre no enunciado, com as quatro abas', () => {
    render(<PainelDoProblema desafio={desafio} submissoes={[]} autor="diogo" onAbrirNoEditor={vi.fn()} cliente={cliente()} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['enunciado', 'editorial', 'soluções', 'submissões']);
    expect(screen.getByText('Exemplo 1:')).toBeTruthy();
    expect(screen.getByText('Restrições:')).toBeTruthy();
    // Entrada com o nome do parâmetro, como no LeetCode.
    expect(screen.getByLabelText('entrada do exemplo 1').textContent).toBe('precos = [7,1,5,3,6,4]');
  });

  it('editorial marca a abordagem ideal', () => {
    render(<PainelDoProblema desafio={desafio} submissoes={[]} autor="diogo" onAbrirNoEditor={vi.fn()} cliente={cliente()} />);
    fireEvent.click(screen.getByRole('tab', { name: 'editorial' }));
    expect(screen.getByText('Uma passada guardando o menor preço').closest('article')?.getAttribute('data-ideal')).toBe('sim');
  });

  it('soluções carregam só quando a aba abre, separam a referência e abrem no editor', async () => {
    const c = cliente();
    const abrir = vi.fn();
    render(<PainelDoProblema desafio={desafio} submissoes={[]} autor="diogo" onAbrirNoEditor={abrir} cliente={c} />);
    expect(c.listar).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('tab', { name: 'soluções' }));
    await waitFor(() => expect(screen.getByText('ana')).toBeTruthy());
    expect(screen.getByText('referência')).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: 'abrir no editor' })[0]!);
    expect(abrir).toHaveBeenCalledWith('python', daPessoa.codigo);
  });

  it('submissão aceita pode ser publicada no mural com o nome da conta', async () => {
    const c = cliente();
    render(<PainelDoProblema desafio={desafio} submissoes={[aceita]} autor="diogo" onAbrirNoEditor={vi.fn()} cliente={c} />);

    fireEvent.click(screen.getByRole('tab', { name: /submissões/ }));
    fireEvent.click(screen.getByRole('button', { name: 'publicar no mural' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'publicada no mural' })).toBeTruthy());
    expect(c.publicar).toHaveBeenCalledWith(desafio.id, { autor: 'diogo', linguagem: 'c', codigo: aceita.codigo });
  });

  it('sem conta, publicar fica desligado', () => {
    render(<PainelDoProblema desafio={desafio} submissoes={[aceita]} autor={undefined} onAbrirNoEditor={vi.fn()} cliente={cliente()} />);
    fireEvent.click(screen.getByRole('tab', { name: /submissões/ }));
    expect((screen.getByRole('button', { name: 'publicar no mural' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('useSubmissoes', () => {
  it('registra a mais recente primeiro e lembra entre visitas', () => {
    const resultado = { linguagem: 'c', veredito: 'aceito', aprovados: 7, total: 7, tempoMsTotal: 20 } as ResultadoDaSubmissao;
    const { result } = renderHook(() => useSubmissoes('melhor-lucro'));

    act(() => result.current.registrar(novaSubmissao(resultado, 'v1', new Date(1000))));
    act(() => result.current.registrar(novaSubmissao(resultado, 'v2', new Date(2000))));

    expect(result.current.lista.map((s) => s.codigo)).toEqual(['v2', 'v1']);
    expect(lerSubmissoes('melhor-lucro').map((s) => s.codigo)).toEqual(['v2', 'v1']);
    expect(lerSubmissoes('duas-somas')).toEqual([]);
  });
});
