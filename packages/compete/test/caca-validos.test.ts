/**
 * O arnês da caça ao bug.
 *
 * Um desafio de caça afirma três coisas que ninguém consegue conferir de
 * cabeça: que o código tem mesmo um defeito, que ele quebra **exatamente** os
 * casos declarados, e que o `correto` é mesmo correto. Errar qualquer uma delas
 * produz uma partida em que a resposta certa é marcada como errada — e a pessoa
 * passa vinte minutos convencida de que não sabe ler código.
 *
 * Então aqui os dois programas rodam de verdade, caso a caso, e a build cai
 * antes de chegar em alguém.
 *
 * ── Por que não usar o executor do produto ─────────────────────────────────
 * Ele mora em Worker, e Worker não existe no Node. Aqui o código é avaliado
 * direto: é código **nosso**, e o risco que o Worker contém — laço infinito do
 * aluno — não se aplica. Se a nossa própria solução não terminar, o tempo
 * limite do vitest derruba a build, que é o que se quer.
 */
import { describe, expect, it } from 'vitest';

import { ACHADOS_POR_CODIGO, CODIGOS_POR_PARTIDA, type DesafioDeCaca } from '../src/caca.js';
import { CACAS_COMPLETAS as CACAS } from './privado.js';
import { MINIMO_DE_CASOS } from '../src/partida.js';
import type { CasoDeTeste, Comparador } from '../src/desafios.js';

function carregar(codigo: string, funcao: string): (...args: unknown[]) => unknown {
  const fabricar = new Function(`${codigo}\nreturn ${funcao};`) as () => (
    ...args: unknown[]
  ) => unknown;
  return fabricar();
}

function canonico(valor: unknown): unknown {
  if (!Array.isArray(valor)) return valor;
  return valor
    .map(canonico)
    .map((item) => JSON.stringify(item))
    .sort()
    .map((texto) => JSON.parse(texto) as unknown);
}

function iguais(obtido: unknown, esperado: unknown, comparador: Comparador): boolean {
  return comparador === 'conjunto'
    ? JSON.stringify(canonico(obtido)) === JSON.stringify(canonico(esperado))
    : JSON.stringify(obtido) === JSON.stringify(esperado);
}

/**
 * Quais casos este código quebra.
 *
 * Exceção conta como quebra: código que estoura também está errado, e um
 * defeito que derruba o programa é tão legítimo de caçar quanto um que devolve
 * o número errado.
 */
function quebrados(codigo: string, desafio: DesafioDeCaca): number[] {
  const alvo = carregar(codigo, desafio.funcao);
  const falhas: number[] = [];

  desafio.casos.forEach((caso: CasoDeTeste, i) => {
    let obtido: unknown;
    try {
      obtido = alvo(...structuredClone(caso.entrada));
    } catch {
      falhas.push(i);
      return;
    }
    if (!iguais(obtido, caso.esperado, desafio.comparador)) falhas.push(i);
  });

  return falhas;
}

const todos = CACAS.map((c) => [c.id, c] as const);

describe('o defeito plantado é real', () => {
  it.each(todos)('%s: quebra exatamente os casos declarados', (_id, desafio) => {
    expect(quebrados(desafio.codigo, desafio)).toEqual([...desafio.casosQuebrados]);
  });

  it.each(todos)('%s: quebra pelo menos um caso — senão não há o que caçar', (_id, desafio) => {
    expect(desafio.casosQuebrados.length).toBeGreaterThan(0);
  });

  it.each(todos)('%s: o `correto` passa em todos os casos', (_id, desafio) => {
    expect(quebrados(desafio.correto, desafio)).toEqual([]);
  });

  it.each(todos)('%s: sobra caso que o defeito **não** quebra', (_id, desafio) => {
    // Defeito que quebra tudo se acha rodando o primeiro caso, e aí a partida
    // não exige leitura. O que ensina é o defeito que passa na maioria.
    expect(desafio.casosQuebrados.length).toBeLessThan(desafio.casos.length);
  });
});

describe('a linha apontada é a linha certa', () => {
  it.each(todos)('%s: está dentro do código', (_id, desafio) => {
    const linhas = desafio.codigo.split('\n');
    expect(desafio.linhaDoDefeito).toBeGreaterThanOrEqual(1);
    expect(desafio.linhaDoDefeito).toBeLessThanOrEqual(linhas.length);
  });

  it.each(todos)('%s: no `correto`, a linha de mesmo número é outra', (_id, desafio) => {
    // A prova de que o número apontado é mesmo o do defeito. Sem isto, um erro
    // de digitação marcaria a resposta certa como errada em partida.
    //
    // A régua compara **o mesmo índice**, não a presença do texto no arquivo
    // inteiro: um defeito pode ser uma linha **movida** — foi o caso do
    // `visto.set` em duas somas, que existe nas duas versões em posições
    // diferentes. Procurar o texto no arquivo todo reprovava esse desafio.
    const quebrado = desafio.codigo.split('\n');
    const bom = desafio.correto.split('\n');
    const i = desafio.linhaDoDefeito - 1;

    expect(quebrado[i]?.trim()).toBeDefined();
    expect(quebrado[i]?.trim()).not.toBe(bom[i]?.trim());
  });

  it.each(todos)('%s: a linha não é vazia nem só uma chave', (_id, desafio) => {
    const texto = desafio.codigo.split('\n')[desafio.linhaDoDefeito - 1]?.trim() ?? '';
    expect(texto.length).toBeGreaterThan(2);
  });
});

describe('as causas servem de pergunta', () => {
  it.each(todos)('%s: são quatro, e a certa é uma delas', (_id, desafio) => {
    expect(desafio.causas).toHaveLength(4);
    expect(desafio.causaCerta).toBeGreaterThanOrEqual(0);
    expect(desafio.causaCerta).toBeLessThan(4);
  });

  it.each(todos)('%s: nenhuma causa se repete', (_id, desafio) => {
    expect(new Set(desafio.causas).size).toBe(4);
  });

  it.each(todos)('%s: nenhuma causa é curta demais para ser plausível', (_id, desafio) => {
    // Alternativa de três palavras ao lado de uma de trinta se descarta pelo
    // tamanho, sem ler. Aí a pergunta não mede nada.
    for (const causa of desafio.causas) expect(causa.length).toBeGreaterThan(40);
  });
});

describe('o catálogo dá partida', () => {
  it('tem códigos suficientes para uma escada sem repetir', () => {
    expect(CACAS.length).toBeGreaterThanOrEqual(CODIGOS_POR_PARTIDA);
  });

  it('a escada produz pelo menos tantos degraus quanto o duelo exige', () => {
    // A régua dos 6 degraus vale para a caça também: foi ela que tirou o duelo
    // do tudo-ou-nada, e não há motivo para este modo ficar de fora.
    expect(CODIGOS_POR_PARTIDA * ACHADOS_POR_CODIGO).toBeGreaterThanOrEqual(MINIMO_DE_CASOS);
  });

  it('todo id é único', () => {
    expect(new Set(CACAS.map((c) => c.id)).size).toBe(CACAS.length);
  });

  it('todo desafio tem casos suficientes para o palpite do caso ser difícil', () => {
    for (const desafio of CACAS) expect(desafio.casos.length).toBeGreaterThanOrEqual(4);
  });

  it('as três dificuldades aparecem', () => {
    expect(new Set(CACAS.map((c) => c.dificuldade)).size).toBe(3);
  });
});
