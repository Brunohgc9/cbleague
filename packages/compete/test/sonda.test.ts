/**
 * A sonda: a inferência funciona nos desafios de verdade?
 *
 * O arnês vizinho prova que cada desafio é consistente consigo mesmo. Este
 * prova a outra metade: que a solução de referência, passando pelo runner e
 * pelo classificador, **produz alguma coisa** — sem estourar, sem erro, e com
 * uma linha do tempo para a régua da tela percorrer.
 *
 * ── O que este teste deliberadamente não faz ───────────────────────────────
 * Não afirma qual classe cada desafio deve dar. A classificação é inferência,
 * e cravar "Duas somas é sequência" transformaria uma heurística que deve
 * evoluir num contrato congelado — o teste passaria a impedir a melhoria que
 * ele deveria proteger.
 *
 * O que ele **trava** é o que não pode regredir: nenhum desafio quebra o
 * runner, e nenhum vira `indeterminada`. Uma tela que não sabe dizer nada
 * sobre a solução de referência não saberia dizer nada sobre a do aluno.
 */
import { describe, expect, it } from 'vitest';
import { executar, melhorForma } from '@cbleague/inferencia';

import { DESAFIOS } from '../src/desafios.js';
import type { DesafioDeCodigo } from '../src/desafios.js';

/** Monta o programa completo: a solução mais uma chamada com o caso visível. */
function programa(desafio: DesafioDeCodigo): string {
  const caso = desafio.casos.find((c) => c.oculto !== true) ?? desafio.casos[0];
  const args = (caso?.entrada ?? []).map((e) => JSON.stringify(e)).join(', ');
  return `${desafio.solucao}\n${desafio.funcao}(${args});`;
}

describe('a inferência atravessa todos os desafios', () => {
  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: roda sem erro e grava linha do tempo',
    (_id, desafio) => {
      const r = executar(programa(desafio));

      expect(r.erro?.mensagem, `${desafio.id} quebrou o runner`).toBeUndefined();
      expect(r.instantes.length, `${desafio.id} não gravou nenhum instante`).toBeGreaterThan(0);
    },
  );

  it.each(DESAFIOS.map((d) => [d.id, d] as const))(
    '%s: o classificador sabe dizer alguma coisa',
    (_id, desafio) => {
      const melhor = melhorForma(executar(programa(desafio)));

      expect(melhor, `${desafio.id} não produziu forma nenhuma`).not.toBeNull();
      expect(
        melhor?.inferencia.classe,
        `${desafio.id}: se nem a solução de referência tem forma, a do aluno também não terá`,
      ).not.toBe('indeterminada');
    },
  );

  it('nenhum desafio vira grafo por coincidência', () => {
    /**
     * A regressão que motivou este arquivo.
     *
     * "Agrupar anagramas" era classificado como grafo: o dicionário vai da
     * palavra ordenada para a lista de palavras, e basta uma palavra que já
     * esteja em ordem — `"los"`, `"amor"` — para ela coincidir com a própria
     * chave. O classificador via duas coincidências em seis e anunciava um
     * grafo que não existe.
     *
     * A régua passou a ser proporção alta: num grafo de verdade quase todo
     * destino é vértice.
     */
    const anagramas = DESAFIOS.find((d) => d.id === 'anagramas');
    expect(anagramas, 'sumiu o desafio de anagramas').toBeDefined();

    const melhor = melhorForma(executar(programa(anagramas as DesafioDeCodigo)));
    expect(melhor?.inferencia.classe).not.toBe('grafo');
    expect(melhor?.inferencia.classe).not.toBe('dag');
  });
});
