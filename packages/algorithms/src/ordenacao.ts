/**
 * Ordenações — a família onde se aprende a ler comparação e troca.
 *
 * Duas escolhas pedagógicas visíveis no código:
 *
 * - **dois contadores**, comparações e trocas. Um contador só esconde o que
 *   diferencia os algoritmos: selection compara muito e troca pouco, bubble faz
 *   as duas coisas, insertion troca em cadeia. Com dois contadores a pessoa vê;
 *   com um, decora.
 * - a **predição fica na primeira decisão não óbvia**, nunca no primeiro passo
 *   (ninguém tem base ainda) nem numa repetição (a quinta comparação idêntica
 *   não ensina nada).
 */
import { Tracer } from '@cbleague/core';
import type { Algoritmo } from './tipos.js';

const FONTE_BUBBLE = `
função bubbleSort(a):
  para i de 0 até n-2:
    trocou = falso
    para j de 0 até n-2-i:
      se a[j] > a[j+1]:
        troca(a[j], a[j+1])
        trocou = verdadeiro
    a[n-1-i] está no lugar final
    se não trocou: já está ordenado
`.trim();

export const bubbleSort: Algoritmo<number[]> = {
  id: 'bubble-sort',
  titulo: 'Bubble sort',
  padroes: ['ordenação', 'laço aninhado', 'troca adjacente'],
  complexidade: 'O(n²)',
  estruturas: ['array'],
  fonte: FONTE_BUBBLE,
  entradaPadrao: [5, 2, 9, 1, 7, 3],

  executar(entrada = [5, 2, 9, 1, 7, 3]) {
    const t = new Tracer({
      algo: 'bubble-sort',
      title: 'Bubble sort',
      source: FONTE_BUBBLE,
      input: entrada,
    });
    const a = t.array('a', entrada, 'a');
    const n = a.length;

    t.say('Cada passada empurra o maior valor restante para o fim.', 2);
    t.say('O maior sobe para o fim a cada passada.', 1);

    for (let i = 0; i < n - 1; i++) {
      t.line(2);
      t.inv(i === 0 ? 'ainda não há nada garantido no fim' : `os ${i} maiores já estão no fim`);
      let trocou = false;

      for (let j = 0; j < n - 1 - i; j++) {
        t.line(4);
        a.point('j', j);
        const c = a.cmp(j, j + 1);
        t.cost('comparações');

        // A primeira comparação já foi vista; a segunda ainda é decidível pela
        // tela e já exige entender a regra. É onde a aposta ensina.
        if (i === 0 && j === 1) {
          t.predict({
            q: `${a.peek(j)} e ${a.peek(j + 1)} vão trocar?`,
            options: ['sim', 'não'],
            answer: c > 0 ? 0 : 1,
            whyWrong:
              c > 0
                ? ['', 'o da esquerda é MAIOR, e bubble sempre troca quando isso acontece']
                : ['bubble só troca quando o da esquerda é MAIOR que o da direita', ''],
          });
        }

        t.line(5);
        if (t.branch('a[j] > a[j+1]', c > 0)) {
          t.line(6);
          a.swap(j, j + 1);
          t.cost('trocas');
          trocou = true;
          t.say(`${a.peek(j + 1)} é maior que ${a.peek(j)}, então eles trocam.`, 2);
        }
      }

      t.line(8);
      a.mark(n - 1 - i, 'sorted');

      if (!trocou) {
        t.line(9);
        t.say('Uma passada inteira sem trocar nenhuma vez: o array já está ordenado.', 2);
        a.mark([...Array(n - 1 - i).keys()], 'sorted');
        break;
      }
    }

    t.point('j', null);
    a.mark([...Array(n).keys()], 'sorted');
    t.inv('o array inteiro está ordenado');
    return t.build();
  },
};

const FONTE_INSERTION = `
função insertionSort(a):
  para i de 1 até n-1:
    chave = a[i]
    j = i - 1
    enquanto j >= 0 e a[j] > chave:
      a[j+1] = a[j]
      j = j - 1
    a[j+1] = chave
`.trim();

export const insertionSort: Algoritmo<number[]> = {
  id: 'insertion-sort',
  titulo: 'Insertion sort',
  padroes: ['ordenação', 'inserção', 'prefixo ordenado'],
  complexidade: 'O(n²)',
  estruturas: ['array'],
  fonte: FONTE_INSERTION,
  entradaPadrao: [5, 2, 9, 1, 7, 3],

  executar(entrada = [5, 2, 9, 1, 7, 3]) {
    const t = new Tracer({
      algo: 'insertion-sort',
      title: 'Insertion sort',
      source: FONTE_INSERTION,
      input: entrada,
    });
    const a = t.array('a', entrada, 'a');

    a.mark(0, 'sorted');
    t.say('A parte da esquerda vai ficando ordenada; cada valor novo entra no lugar dele.', 2);

    for (let i = 1; i < a.length; i++) {
      t.line(2);
      t.inv(`os ${i} primeiros já estão ordenados entre si`);

      const chave = a.get(i);
      a.mark(i, 'candidate');
      t.line(3);

      let j = i - 1;
      while (j >= 0) {
        t.line(5);
        a.point('j', j);
        const maior = a.cmpValor(j, chave) > 0;
        t.cost('comparações');
        if (!t.branch('a[j] > chave', maior)) break;

        t.line(6);
        a.set(j + 1, a.peek(j));
        t.cost('trocas');
        j--;
      }

      t.line(8);
      a.set(j + 1, chave);
      a.unmark(i, 'candidate');
      a.mark([...Array(i + 1).keys()], 'sorted');
    }

    t.point('j', null);
    t.inv('o array inteiro está ordenado');
    return t.build();
  },
};
