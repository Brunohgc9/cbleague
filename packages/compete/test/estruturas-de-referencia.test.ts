/**
 * O arnês da estrutura declarada.
 *
 * Cada desafio diz o que a inferência lê da sua solução de referência. Esse
 * rótulo é o que o adversário bot aparece construindo numa partida — e, se ele
 * for escrito à mão, a tela passa a afirmar algo sobre uma execução que nunca
 * aconteceu. Seria o produto fazendo exatamente o que ele existe para não fazer.
 *
 * Então aqui a inferência roda **de verdade** sobre cada solução, e a build cai
 * se o declarado divergir. Mudar a solução de referência sem mudar o rótulo
 * passa a ser um erro de build, não uma mentira silenciosa na tela.
 *
 * ── Por que roda fora do Worker ────────────────────────────────────────────
 * O Worker existe para conter laço infinito do aluno. Estas são as **nossas**
 * soluções; se uma delas não terminar, o tempo limite do vitest derruba a
 * build, que é o resultado certo.
 */
import { describe, expect, it } from 'vitest';

import { executar, melhorForma } from '@cbleague/inferencia';

import { DESAFIOS_COMPLETOS as DESAFIOS, type DesafioCompleto } from './privado.js';

/**
 * Infere como a partida infere: a solução rodando no **primeiro caso visível**.
 *
 * O caso visível, e não um oculto, porque é a entrada que a pessoa tem na
 * cabeça lendo o enunciado — e é o mesmo critério que a tela de desafio usa
 * para a execução ao vivo. Inferir de uma entrada que ninguém viu daria um
 * rótulo certo sobre uma execução que a pessoa não consegue conferir.
 */
function inferirDaReferencia(desafio: DesafioCompleto) {
  const caso = desafio.casos.find((c) => c.oculto !== true) ?? desafio.casos[0];
  const execucao = executar(desafio.solucao, {
    entrada: desafio.funcao,
    argumentos: [...(caso?.entrada ?? [])],
  });
  return { execucao, forma: melhorForma(execucao) };
}

const todos = DESAFIOS.map((d) => [d.id, d] as const);

describe('a estrutura declarada é a medida', () => {
  it.each(todos)('%s: a solução de referência executa sem erro', (_id, desafio) => {
    // Sem execução não há inferência, e um rótulo sobre execução que falhou
    // seria rótulo sobre nada.
    expect(inferirDaReferencia(desafio).execucao.erro).toBeUndefined();
  });

  it.each(todos)('%s: a classe declarada é a que a inferência devolve', (_id, desafio) => {
    const { forma } = inferirDaReferencia(desafio);

    expect(forma).not.toBeNull();
    expect(forma?.inferencia.classe).toBe(desafio.estruturaDaSolucao.classe);
  });

  it.each(todos)('%s: a confiança declarada bate com a medida', (_id, desafio) => {
    const { forma } = inferirDaReferencia(desafio);

    expect(forma?.inferencia.confianca).toBeCloseTo(desafio.estruturaDaSolucao.confianca, 2);
  });

  it.each(todos)('%s: a classe não é `indeterminada`', (_id, desafio) => {
    // `indeterminada` significa que a inferência não achou estrutura. Pode
    // acontecer com código de aluno; com a **nossa** solução de referência
    // significa que o desafio não exercita estrutura nenhuma, e aí ele não
    // serve para um modo que existe para mostrar estrutura.
    expect(desafio.estruturaDaSolucao.classe).not.toBe('indeterminada');
  });

  it.each(todos)('%s: a confiança está entre 0 e 1', (_id, desafio) => {
    expect(desafio.estruturaDaSolucao.confianca).toBeGreaterThan(0);
    expect(desafio.estruturaDaSolucao.confianca).toBeLessThanOrEqual(1);
  });
});
