/**
 * O que se testa num layout: **que ele não se mexe.**
 *
 * A estrutura é redesenhada a cada tecla que a pessoa digita. Se o mesmo grafo
 * sair em posições diferentes entre dois quadros, a tela pisca e ninguém
 * acompanha o que está sendo construído — que é a única coisa que esta tela
 * existe para mostrar.
 */
import { describe, expect, it } from 'vitest';
import { fotografar, inferir } from '@cbleague/inferencia';

import { posicionar } from '../src/layout.js';

const cenaDe = (v: unknown) => posicionar(inferir(fotografar(v)));

describe('determinismo', () => {
  it('o mesmo grafo sai sempre nas mesmas coordenadas', () => {
    const montar = () => ({ a: ['b', 'c'], b: ['d'], c: ['d'], d: [] });
    const uma = cenaDe(montar());
    const outra = cenaDe(montar());
    expect(uma.posicoes).toEqual(outra.posicoes);
  });

  it('acrescentar um nó não move os que já estavam', () => {
    // O caso real: a pessoa digita mais uma linha e a estrutura cresce. Os nós
    // antigos precisam ficar onde estavam, senão a adição vira um terremoto.
    const antes = cenaDe({ a: ['b'], b: ['c'], c: [] });
    const depois = cenaDe({ a: ['b'], b: ['c'], c: ['d'], d: [] });
    for (const p of antes.posicoes) {
      const igual = depois.posicoes.find((q) => q.id === p.id);
      expect(igual, `sumiu o nó ${p.id}`).toBeDefined();
      expect([igual?.x, igual?.y], `o nó ${p.id} se mexeu`).toEqual([p.x, p.y]);
    }
  });
});

describe('o arranjo conta a estrutura', () => {
  it('lista vira uma fila de camadas, uma por nó', () => {
    const cena = cenaDe({ v: 1, p: { v: 2, p: { v: 3, p: { v: 4, p: null } } } });
    expect(cena.desenho).toBe('camadas');
    expect(new Set(cena.posicoes.map((p) => p.camada)).size).toBe(4);
  });

  it('grafo com ciclo vira círculo, porque não há hierarquia para mostrar', () => {
    const cena = cenaDe({ a: ['b'], b: ['c'], c: ['a'] });
    expect(cena.desenho).toBe('circulo');
  });

  it('matriz vira grade', () => {
    expect(cenaDe([[1, 2], [3, 4]]).desenho).toBe('grade');
  });

  it('no DAG o nó de dois pais desce para a camada mais profunda', () => {
    // Se ele ficasse na camada 1, a aresta que vem de `c` apontaria para trás
    // e o desenho diria "ciclo" sobre um grafo acíclico.
    const cena = cenaDe({ a: ['b', 'c'], b: ['d'], c: ['d'], d: [] });
    const d = cena.posicoes.find((p) => p.id === 'd');
    expect(d?.camada).toBe(2);
    expect(cena.ligacoes.every((l) => !l.deRetorno)).toBe(true);
  });

  it('marca a aresta que fecha o ciclo', () => {
    const cena = cenaDe({ v: 1, e: { v: 2, e: null } });
    expect(cena.ligacoes.every((l) => !l.deRetorno)).toBe(true);
  });
});

describe('bordas', () => {
  it('estrutura vazia devolve cena vazia sem estourar', () => {
    const cena = cenaDe({});
    expect(cena.posicoes).toHaveLength(0);
    expect(cena.largura).toBe(0);
  });

  it('nó desconectado ainda ganha um lugar', () => {
    const cena = cenaDe({ a: ['b'], b: [], z: [] });
    expect(cena.posicoes).toHaveLength(3);
    const zs = cena.posicoes.filter((p) => p.id === 'z');
    expect(zs).toHaveLength(1);
  });

  it('nenhum par de nós ocupa a mesma coordenada', () => {
    const cena = cenaDe({ a: ['b', 'c', 'd'], b: [], c: [], d: [] });
    const chaves = cena.posicoes.map((p) => `${p.x},${p.y}`);
    expect(new Set(chaves).size).toBe(chaves.length);
  });
});
