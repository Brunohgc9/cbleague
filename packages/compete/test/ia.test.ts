import { describe, expect, it } from 'vitest';

import {
  JOGADORES,
  VOCE,
  assistente,
  criarPartida,
} from '../src/index.js';
import { DESAFIOS_COMPLETOS as DESAFIOS, type DesafioCompleto } from './privado.js';

const duasSomas = DESAFIOS.find((d) => d.id === 'duas-somas') as DesafioCompleto;
const anagramas = DESAFIOS.find((d) => d.id === 'anagramas') as DesafioCompleto;

describe('revisão de código', () => {
  it('reconhece a solução ótima como dentro do alvo', () => {
    const revisao = assistente.revisarCodigo(duasSomas.solucao, duasSomas);

    expect(revisao.complexidadeEstimada).toBe('O(n)');
    expect(revisao.dentroDoAlvo).toBe(true);
    expect(revisao.observacoes.some((o) => o.tipo === 'elogio')).toBe(true);
  });

  it('acusa a solução de força bruta e diz onde ela custa', () => {
    const forcaBruta = `function duasSomas(nums, alvo) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] + nums[j] === alvo) return [i, j];
    }
  }
  return [];
}`;

    const revisao = assistente.revisarCodigo(forcaBruta, duasSomas);

    expect(revisao.complexidadeEstimada).toBe('O(n²)');
    expect(revisao.dentroDoAlvo).toBe(false);
    expect(revisao.veredito).toContain('O(n)');

    const alerta = revisao.observacoes.find((o) => o.tipo === 'alerta');
    expect(alerta?.texto).toContain('aninhados');
    // Apontar a linha é o que separa "seu código está lento" de ensino.
    expect(alerta?.linha).toBeGreaterThan(1);
  });

  it('avisa quando recursão não tem memo', () => {
    const semMemo = `function moedas(moedas, alvo) {
  if (alvo === 0) return 0;
  let melhor = Infinity;
  for (const moeda of moedas) {
    if (moeda <= alvo) melhor = Math.min(melhor, moedas(moedas, alvo - moeda) + 1);
  }
  return melhor;
}`;

    const revisao = assistente.revisarCodigo(semMemo, DESAFIOS.find((d) => d.id === 'moedas')!);
    expect(revisao.observacoes.some((o) => o.texto.includes('memo'))).toBe(true);
  });

  it('sempre declara de onde veio a análise', () => {
    for (const desafio of DESAFIOS) {
      const revisao = assistente.revisarCodigo(desafio.solucao, desafio);
      expect(revisao.origem).toBe('heurística local');
      expect(revisao.observacoes.length).toBeGreaterThan(0);
    }
  });

  it('não confunde ordenação legítima com desperdício', () => {
    // Agrupar anagramas ordena de propósito: o alvo já é O(n log n).
    const revisao = assistente.revisarCodigo(anagramas.solucao, anagramas);
    expect(revisao.dentroDoAlvo).toBe(true);
  });
});

describe('plano de estudo', () => {
  it('aponta o padrão em que a pessoa errou mais', () => {
    const desempenho = new Map([
      ['hash map', { acertos: 1, erros: 4 }],
      ['pilha', { acertos: 5, erros: 0 }],
    ]);

    const plano = assistente.recomendarEstudo(VOCE, desempenho);

    expect(plano[0]?.padrao).toBe('hash map');
    expect(plano[0]?.motivo).toContain('4 erro');
    expect(plano.some((r) => r.padrao === 'pilha')).toBe(false);
  });

  it('quando nada travou, sugere o próximo degrau pelo rating', () => {
    const plano = assistente.recomendarEstudo(VOCE, new Map([['pilha', { acertos: 3, erros: 0 }]]));
    expect(plano).toHaveLength(1);
    expect(plano[0]?.acao.length).toBeGreaterThan(20);
  });

  it('o desempenho por padrão alimenta o plano', () => {
    // O motor novo não guarda desempenho por padrão — isso virou
    // responsabilidade de quem acumula partidas, não da partida em curso. O
    // contrato do assistente é só o mapa.
    const plano = assistente.recomendarEstudo(
      VOCE,
      new Map([
        ['grafo', { acertos: 0, erros: 4 }],
        ['pilha', { acertos: 5, erros: 0 }],
      ]),
    );

    expect(plano.length).toBeGreaterThan(0);
    expect(plano[0]?.padrao).toBe('grafo');
  });
});

describe('narração', () => {
  const emPartida = (modo: 'duelo' | 'torres', torre?: number) =>
    criarPartida({
      modo,
      semente: 7,
      competidores: [VOCE, JOGADORES[0]!],
      totalDeCasos: 7,
      duracaoMaxima: 480,
      ...(torre !== undefined ? { alturaDaTorre: torre } : {}),
      cronogramas: [[]],
    });

  const falar = (partida: ReturnType<typeof emPartida>) =>
    assistente.narrar(partida.placar, partida.registro, partida.agora);

  it('avisa quando a torre está prestes a cair', () => {
    const partida = emPartida('torres', 2);

    expect(falar(partida)).toContain('2 bloco');
  });

  it('comenta o caso que acabou de passar, com o quanto falta', () => {
    const partida = emPartida('duelo');
    partida.submeter(3);

    expect(falar(partida)).toContain('caso 3 de 7');
  });

  it('a submissão que não avançou é narrada sem repreender', () => {
    // O P1 diz que errar abre a explicação, não que pune. A narração é o que a
    // pessoa está lendo no momento em que erra.
    const partida = emPartida('duelo');
    partida.submeter(0);

    const fala = falar(partida);
    expect(fala).toContain('o placar não cai');
    expect(fala.toLowerCase()).not.toMatch(/errou|falhou|perdeu/);
  });

  it('nunca devolve texto vazio ao longo da partida', () => {
    const partida = criarPartida({
      modo: 'duelo',
      semente: 3,
      competidores: [VOCE, JOGADORES[6]!],
      totalDeCasos: 7,
      duracaoMaxima: 480,
    });

    for (let i = 0; i < 400 && !partida.terminou; i += 10) {
      partida.avancar(i);
      expect(falar(partida).length).toBeGreaterThan(10);
    }
  });
});
