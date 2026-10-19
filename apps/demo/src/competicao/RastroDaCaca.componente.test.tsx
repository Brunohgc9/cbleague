/**
 * @vitest-environment happy-dom
 */
/**
 * O rastro da caça, montado.
 *
 * Dois comportamentos que só aparecem com dado de verdade, e o segundo eu só
 * descobri jogando: quando o conserto é **outro algoritmo**, o par
 * "estava / era" põe lado a lado dois trechos que não têm relação, com a
 * aparência de que um virou o outro.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { CACAS, type DesafioDeCaca } from '@cbleague/compete';

import { RastroDaCaca } from './RastroDaCaca.js';

afterEach(cleanup);

const por = (id: string): DesafioDeCaca =>
  CACAS.find((c) => c.id === id) as DesafioDeCaca;

/** Conserto de uma linha: `return true` → `return pilha.length === 0`. */
const local = por('caca-balanceado');
/** Conserto que troca guloso por programação dinâmica. */
const reescrito = por('caca-moedas');

describe('só aparece quando há o que mostrar', () => {
  it('escada vazia não renderiza nada', () => {
    const { container } = render(<RastroDaCaca desafios={[]} />);

    expect(container.innerHTML).toBe('');
  });

  it('diz que é a execução que não dava para rodar durante a partida', () => {
    render(<RastroDaCaca desafios={[local]} />);

    expect(screen.getByText(/não dava para rodar durante a caça/i)).toBeTruthy();
  });
});

describe('conserto de uma linha: o par estava/era', () => {
  it('mostra a linha quebrada e a corrigida', () => {
    render(<RastroDaCaca desafios={[local]} />);

    expect(screen.getByText('estava')).toBeTruthy();
    expect(screen.getByText('return true;')).toBeTruthy();
    expect(screen.getByText('return pilha.length === 0;')).toBeTruthy();
  });

  it('diz qual era a linha', () => {
    render(<RastroDaCaca desafios={[local]} />);

    expect(screen.getByText(`linha ${local.linhaDoDefeito}`)).toBeTruthy();
  });

  it('a causa certa vira a explicação', () => {
    render(<RastroDaCaca desafios={[local]} />);

    expect(screen.getByText(local.causas[local.causaCerta] as string)).toBeTruthy();
  });
});

describe('conserto que é outro algoritmo', () => {
  it('não finge um diff de uma linha', () => {
    // Era o defeito: `while (resto >= moeda) {` aparecia contra
    // `dp[valor] = Math.min(...)` como se um virasse o outro.
    render(<RastroDaCaca desafios={[reescrito]} />);

    expect(screen.queryByText('estava')).toBeNull();
    expect(screen.getByText(/o conserto não é uma linha/i)).toBeTruthy();
  });

  it('mostra o código correto inteiro', () => {
    const { container } = render(<RastroDaCaca desafios={[reescrito]} />);

    expect(container.querySelector('.rastro-codigo')?.textContent).toBe(reescrito.correto);
  });
});

describe('a escada inteira', () => {
  it('um bloco por código, na ordem', () => {
    render(<RastroDaCaca desafios={[local, reescrito]} />);

    const titulos = screen.getAllByText(/^(Parênteses balanceados|Troco mínimo)$/);
    expect(titulos.map((t) => t.textContent)).toEqual(['Parênteses balanceados', 'Troco mínimo']);
  });

  it('a estrutura que o código certo constrói aparece', () => {
    // É o visualizador do produto, usado no único momento em que a caça pode
    // mostrar execução: depois que o relógio parou.
    const { container } = render(<RastroDaCaca desafios={[reescrito]} />);

    expect(container.querySelector('.rastro-estrutura')).toBeTruthy();
  });
});
