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
 *
 * O código certo não está mais no bundle (ADR-018): o rastro o busca na API.
 * Aqui a busca é injetada e responde com o JSON privado da própria API, o mesmo
 * que o juiz serve.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { CACAS, type DesafioDeCaca } from '@cbleague/compete';

import { CACAS_COMPLETAS } from '../../../../packages/compete/test/privado.js';
import { RastroDaCaca, type BuscarCorreto } from './RastroDaCaca.js';

afterEach(cleanup);

const por = (id: string): DesafioDeCaca =>
  CACAS.find((c) => c.id === id) as DesafioDeCaca;

const corretoDe = (id: string): string =>
  (CACAS_COMPLETAS.find((c) => c.id === id) as { correto: string }).correto;

/** Responde como a API: o gabarito do id pedido. */
const daApi: BuscarCorreto = async (id) => ({ id, codigo: corretoDe(id) });

/** Conserto de uma linha: `return true` → `return pilha.length === 0`. */
const local = por('caca-balanceado');
/** Conserto que troca guloso por programação dinâmica. */
const reescrito = por('caca-moedas');

describe('só aparece quando há o que mostrar', () => {
  it('escada vazia não renderiza nada', () => {
    const { container } = render(<RastroDaCaca desafios={[]} buscarCorreto={daApi} />);

    expect(container.innerHTML).toBe('');
  });

  it('diz que é a execução que não dava para rodar durante a partida', () => {
    render(<RastroDaCaca desafios={[local]} buscarCorreto={daApi} />);

    expect(screen.getByText(/não dava para rodar durante a caça/i)).toBeTruthy();
  });
});

describe('os estados da busca do código certo', () => {
  it('carregando: avisa enquanto a API não responde', () => {
    render(<RastroDaCaca desafios={[local]} buscarCorreto={() => new Promise(() => {})} />);

    expect(screen.getByRole('status').textContent).toMatch(/buscando o código certo/i);
    expect(screen.queryByText('estava')).toBeNull();
  });

  it('erro: juiz fora do ar vira aviso, e a explicação continua', async () => {
    render(
      <RastroDaCaca desafios={[local]} buscarCorreto={() => Promise.reject(new Error('fora'))} />,
    );

    expect((await screen.findByRole('alert')).textContent).toMatch(/fora do ar/i);
    expect(screen.getByText(local.causas[local.causaCerta] as string)).toBeTruthy();
  });

  it('pede o código do desafio certo', async () => {
    const pedidos: string[] = [];
    render(
      <RastroDaCaca
        desafios={[local, reescrito]}
        buscarCorreto={(id) => {
          pedidos.push(id);
          return daApi(id);
        }}
      />,
    );

    await screen.findAllByText(/^(estava|era)$/).catch(() => undefined);
    expect(pedidos).toEqual([local.id, reescrito.id]);
  });
});

describe('conserto de uma linha: o par estava/era', () => {
  it('mostra a linha quebrada e a corrigida', async () => {
    render(<RastroDaCaca desafios={[local]} buscarCorreto={daApi} />);

    expect(await screen.findByText('estava')).toBeTruthy();
    expect(screen.getByText('return true;')).toBeTruthy();
    expect(screen.getByText('return pilha.length === 0;')).toBeTruthy();
  });

  it('diz qual era a linha', () => {
    render(<RastroDaCaca desafios={[local]} buscarCorreto={daApi} />);

    expect(screen.getByText(`linha ${local.linhaDoDefeito}`)).toBeTruthy();
  });

  it('a causa certa vira a explicação', () => {
    render(<RastroDaCaca desafios={[local]} buscarCorreto={daApi} />);

    expect(screen.getByText(local.causas[local.causaCerta] as string)).toBeTruthy();
  });
});

describe('conserto que é outro algoritmo', () => {
  it('não finge um diff de uma linha', async () => {
    // Era o defeito: `while (resto >= moeda) {` aparecia contra
    // `dp[valor] = Math.min(...)` como se um virasse o outro.
    render(<RastroDaCaca desafios={[reescrito]} buscarCorreto={daApi} />);

    expect(await screen.findByText(/o conserto não é uma linha/i)).toBeTruthy();
    expect(screen.queryByText('estava')).toBeNull();
  });

  it('mostra o código correto inteiro', async () => {
    const { container } = render(<RastroDaCaca desafios={[reescrito]} buscarCorreto={daApi} />);

    await screen.findByText(/o conserto não é uma linha/i);
    expect(container.querySelector('.rastro-codigo')?.textContent).toBe(corretoDe(reescrito.id));
  });
});

describe('a escada inteira', () => {
  it('um bloco por código, na ordem', () => {
    render(<RastroDaCaca desafios={[local, reescrito]} buscarCorreto={daApi} />);

    const titulos = screen.getAllByText(/^(Parênteses balanceados|Troco mínimo)$/);
    expect(titulos.map((t) => t.textContent)).toEqual(['Parênteses balanceados', 'Troco mínimo']);
  });

  it('a estrutura que o código certo constrói aparece', async () => {
    // É o visualizador do produto, usado no único momento em que a caça pode
    // mostrar execução: depois que o relógio parou.
    const { container } = render(<RastroDaCaca desafios={[reescrito]} buscarCorreto={daApi} />);

    await screen.findByText(/o conserto não é uma linha/i);
    expect(container.querySelector('.rastro-estrutura')).toBeTruthy();
  });
});
