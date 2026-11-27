/**
 * @vitest-environment happy-dom
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DESAFIOS } from '@cbleague/compete';

import { FILTRO_VAZIO, contarTags, filtrar, ordenar } from './filtroDeDesafios.js';
import { ListaDeDesafios } from './ListaDeDesafios.js';

afterEach(cleanup);

describe('filtroDeDesafios', () => {
  const nenhum = new Set<string>();

  it('busca por título sem acento, por número e por tag', () => {
    const buscar = (busca: string) => filtrar(DESAFIOS, { ...FILTRO_VAZIO, busca }, nenhum).map((d) => d.id);
    expect(buscar('palindromo valido')).toEqual(['palindromo-valido']);
    expect(buscar('#121')).toEqual(['melhor-lucro']);
    // Pela tag: todo desafio marcado com "intervalos", e só eles.
    expect(buscar('intervalos')).toEqual(DESAFIOS.filter((d) => d.tags.includes('intervalos')).map((d) => d.id));
  });

  it('várias tags estreitam: o desafio precisa ter todas', () => {
    const umaTag = filtrar(DESAFIOS, { ...FILTRO_VAZIO, tags: new Set(['array']) }, nenhum);
    const duas = filtrar(DESAFIOS, { ...FILTRO_VAZIO, tags: new Set(['array', 'hash map']) }, nenhum);
    expect(duas.length).toBeLessThan(umaTag.length);
    expect(duas.every((d) => d.tags.includes('array') && d.tags.includes('hash map'))).toBe(true);
  });

  it('filtra por dificuldade e por situação', () => {
    const dificeis = filtrar(DESAFIOS, { ...FILTRO_VAZIO, dificuldades: new Set(['dificil'] as const) }, nenhum);
    expect(dificeis.every((d) => d.dificuldade === 'dificil')).toBe(true);

    const resolvidos = new Set(['duas-somas']);
    expect(filtrar(DESAFIOS, { ...FILTRO_VAZIO, situacao: 'resolvidas' }, resolvidos).map((d) => d.id)).toEqual(['duas-somas']);
    expect(filtrar(DESAFIOS, { ...FILTRO_VAZIO, situacao: 'pendentes' }, resolvidos)).toHaveLength(DESAFIOS.length - 1);
  });

  it('ordena por número e por dificuldade, sem perder ninguém', () => {
    const porNumero = ordenar(DESAFIOS, 'numero').map((d) => d.numero);
    expect(porNumero).toEqual([...porNumero].sort((a, b) => a - b));
    const crescente = ordenar(DESAFIOS, 'dificuldade-crescente');
    expect(crescente[0]?.dificuldade).toBe('facil');
    expect(crescente.at(-1)?.dificuldade).toBe('dificil');
    expect(ordenar(DESAFIOS, 'titulo')).toHaveLength(DESAFIOS.length);
  });

  it('a nuvem conta quantos desafios usam cada tag, das mais usadas para as menos', () => {
    const tags = contarTags(DESAFIOS);
    const array = tags.find((t) => t.tag === 'array');
    expect(array?.quantos).toBe(DESAFIOS.filter((d) => d.tags.includes('array')).length);
    expect(tags.map((t) => t.quantos)).toEqual([...tags.map((t) => t.quantos)].sort((a, b) => b - a));
  });
});

describe('ListaDeDesafios', () => {
  beforeEach(() => {
    const dados = new Map<string, string>([
      ['cbleague:submissoes:duas-somas', JSON.stringify([{ veredito: 'aceito' }])],
    ]);
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => dados.get(k) ?? null,
      setItem: (k: string, v: string) => void dados.set(k, v),
      removeItem: (k: string) => void dados.delete(k),
      clear: () => dados.clear(),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  const linhas = () => screen.getAllByRole('listitem');

  it('mostra quantos foram resolvidos e marca o resolvido com ✓', () => {
    render(<ListaDeDesafios desafios={DESAFIOS} onAbrir={vi.fn()} />);
    expect(screen.getByText(`1/${DESAFIOS.length} resolvidos`)).toBeTruthy();
    expect(within(linhas()[0]!).getByLabelText('resolvido')).toBeTruthy();
  });

  it('clicar numa tag filtra; clicar de novo desfaz', () => {
    render(<ListaDeDesafios desafios={DESAFIOS} onAbrir={vi.fn()} />);
    const tag = screen.getByRole('button', { name: /^pilha \d+$/ });

    fireEvent.click(tag);
    expect(tag.getAttribute('aria-pressed')).toBe('true');
    expect(linhas()).toHaveLength(DESAFIOS.filter((d) => d.tags.includes('pilha')).length);

    fireEvent.click(tag);
    expect(linhas()).toHaveLength(DESAFIOS.length);
  });

  it('sem resultado, oferece limpar os filtros', () => {
    render(<ListaDeDesafios desafios={DESAFIOS} onAbrir={vi.fn()} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'não existe nada assim' } });

    fireEvent.click(screen.getByRole('button', { name: 'limpar filtros' }));
    expect(linhas()).toHaveLength(DESAFIOS.length);
  });

  it('o menu de filtrar abre, filtra por dificuldade e fecha com Esc sem o Esc escapar', () => {
    const noWindow = vi.fn();
    window.addEventListener('keydown', noWindow);
    render(<ListaDeDesafios desafios={DESAFIOS} onAbrir={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'filtrar' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'difícil' }));
    expect(linhas().every((l) => l.textContent?.includes('dificil'))).toBe(true);

    fireEvent.keyDown(screen.getByRole('checkbox', { name: 'difícil' }), { key: 'Escape' });
    expect(screen.queryByRole('checkbox', { name: 'difícil' })).toBeNull();
    expect(noWindow).not.toHaveBeenCalled();
    window.removeEventListener('keydown', noWindow);
  });
});
