import { describe, expect, it } from 'vitest';

import {
  DESAFIOS,
  JOGADORES,
  VOCE,
  assistente,
  criarPartida,
  type DesafioDeCodigo,
} from '../src/index.js';

const duasSomas = DESAFIOS.find((d) => d.id === 'duas-somas') as DesafioDeCodigo;
const anagramas = DESAFIOS.find((d) => d.id === 'anagramas') as DesafioDeCodigo;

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

  it('a partida alimenta o plano com o que aconteceu de verdade', () => {
    const partida = criarPartida('rapida', VOCE, [JOGADORES[13]!], 2026);

    const problema = partida.sortearProblema();
    const errada = (problema.pergunta.resposta + 1) % problema.pergunta.opcoes.length;
    partida.responder(errada);

    expect(partida.desempenhoPorPadrao.size).toBeGreaterThan(0);
    const plano = assistente.recomendarEstudo(VOCE, partida.desempenhoPorPadrao);
    expect(plano.length).toBeGreaterThan(0);
    expect(problema.tags).toContain(plano[0]?.padrao);
  });
});

describe('narração', () => {
  it('avisa quando a torre está prestes a cair', () => {
    const partida = criarPartida('torres', VOCE, JOGADORES.slice(0, 3), 7);
    partida.voce.blocos = 2;

    const fala = assistente.narrar(partida.competidores, partida.log, partida.tempo);
    expect(fala).toContain('2 bloco');
  });

  it('comenta o combo de quem está embalado', () => {
    const partida = criarPartida('rapida', VOCE, [JOGADORES[10]!], 8);
    partida.voce.combo = 4;

    expect(assistente.narrar(partida.competidores, partida.log, partida.tempo)).toContain('4 acertos');
  });

  it('nunca devolve texto vazio', () => {
    const partida = criarPartida('maratona', VOCE, JOGADORES.slice(0, 7), 3);
    for (let i = 0; i < 300; i += 10) {
      partida.avancar(10);
      expect(assistente.narrar(partida.competidores, partida.log, partida.tempo).length).toBeGreaterThan(10);
    }
  });
});
