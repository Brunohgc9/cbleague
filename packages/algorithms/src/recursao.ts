/**
 * Recursão — o motivo de a biblioteca existir do jeito que existe.
 *
 * Os dois exemplos aqui são problemas de LeetCode de verdade, não brinquedos:
 * **78. Subsets** (backtracking) e **509. Fibonacci** com memo. Em ambos, o que
 * a pessoa vê é o que ela não consegue ver na cabeça:
 *
 * - a **árvore inteira**, com os ramos já fechados ainda na tela;
 * - o **valor voltando** de cada chamada (`↩`), que é onde quase todo mundo se
 *   perde ao estudar recursão;
 * - a **pilha viva** ao lado, para ligar "o que está acontecendo agora" com
 *   "quanto de memória isso custa".
 *
 * Nada disso exigiu código de visualização: são `push` e `pop` com o valor de
 * retorno. Qualquer linguagem que emita esses dois eventos ganha as três vistas.
 */
import { Tracer } from '@cbleague/core';
import type { Algoritmo } from './tipos.js';

const FONTE_SUBSETS = `
função subsets(nums):
  resultado = []
  backtrack(inicio=0, atual=[])
  return resultado

função backtrack(inicio, atual):
  resultado.adiciona(copia(atual))
  para i de inicio até n-1:
    atual.adiciona(nums[i])      // escolhe
    backtrack(i + 1, atual)      // explora
    atual.remove_ultimo()        // desfaz
`.trim();

export const subsets: Algoritmo<number[]> = {
  id: 'lc78-subsets',
  titulo: '78. Subsets — backtracking',
  padroes: ['backtracking', 'recursão', 'escolhe-explora-desfaz'],
  complexidade: 'O(n · 2ⁿ)',
  estruturas: ['array', 'recursão', 'pilha de chamadas'],
  fonte: FONTE_SUBSETS,
  entradaPadrao: [1, 2, 3],

  executar(entrada = [1, 2, 3]) {
    const t = new Tracer({
      algo: 'lc78-subsets',
      title: '78. Subsets',
      source: FONTE_SUBSETS,
      input: entrada,
    });

    const nums = t.array('nums', entrada, 'nums');
    t.group('atual', 'stack', 'atual (o caminho)');
    t.group('saida', 'array', 'resultado');

    let proximoDaSaida = 0;
    const caminho: number[] = [];

    t.say('Cada chamada escolhe um número, desce, e depois desfaz a escolha.', 2);
    t.say('Escolhe · explora · desfaz.', 1);
    t.inv('`atual` sempre contém as escolhas do caminho até aqui');

    const registrarSaida = (valores: readonly number[]): void => {
      const id = `saida/${proximoDaSaida}`;
      t.node(id, {
        group: 'saida',
        slot: String(proximoDaSaida),
        value: `[${valores.join(',')}]`,
      });
      t.mark(id, 'sorted');
      proximoDaSaida++;
    };

    const backtrack = (inicio: number, profundidade: number): number => {
      const frame = t.push('backtrack', [inicio, `[${caminho.join(',')}]`], 6);

      t.line(7);
      registrarSaida(caminho);
      t.cost('subconjuntos', 1);

      if (profundidade === 1 && inicio === 1) {
        t.predict({
          q: 'quantos subconjuntos esta chamada ainda vai gerar abaixo dela?',
          options: ['1', '2', '4'],
          answer: 1,
          whyWrong: [
            'ela já gerou o próprio caminho; ainda faltam os ramos que descem dela',
            '',
            'cada elemento restante dobra, mas só restam elementos depois de `inicio`',
          ],
        });
      }

      for (let i = inicio; i < nums.length; i++) {
        t.line(8);
        nums.point('i', i);

        t.line(9);
        const valor = nums.get(i);
        caminho.push(valor);
        nums.mark(i, 'path');
        t.node(`atual/${caminho.length - 1}`, {
          group: 'atual',
          slot: String(caminho.length - 1),
          value: valor,
        });
        t.say(`escolhe ${valor}: o caminho vira [${caminho.join(',')}]`, 2);

        t.line(10);
        backtrack(i + 1, profundidade + 1);

        t.line(11);
        t.drop(`atual/${caminho.length - 1}`);
        caminho.pop();
        nums.unmark(i, 'path');
        t.cost('desfazer', 1);
        t.say(`desfaz ${valor}: volta para [${caminho.join(',')}]`, 2);
      }

      // O valor que volta é o que a pessoa precisa ver subindo pela árvore.
      t.pop(frame, proximoDaSaida);
      return proximoDaSaida;
    };

    backtrack(0, 0);

    nums.point('i', null);
    t.inv(`${proximoDaSaida} subconjuntos — 2^${entrada.length}`);
    t.say(`Foram ${proximoDaSaida} subconjuntos: 2 elevado a ${entrada.length}.`, 2);
    return t.build();
  },
};

const FONTE_FIB = `
memo = {}

função fib(n):
  se n <= 1: return n
  se n está em memo: return memo[n]
  resultado = fib(n-1) + fib(n-2)
  memo[n] = resultado
  return resultado
`.trim();

export const fibMemo: Algoritmo<number> = {
  id: 'fib-memo',
  titulo: 'Fibonacci com memo — subproblemas que se repetem',
  padroes: ['recursão', 'memoização', 'programação dinâmica'],
  complexidade: 'O(n) com memo · O(2ⁿ) sem',
  estruturas: ['recursão', 'hash map', 'pilha de chamadas'],
  fonte: FONTE_FIB,
  entradaPadrao: 6,

  executar(entrada = 6) {
    const t = new Tracer({ algo: 'fib-memo', title: 'Fibonacci com memo', source: FONTE_FIB, input: entrada });
    t.group('memo', 'hashmap', 'memo');

    const memo = new Map<number, number>();

    t.say('Guardar o resultado de cada n faz a árvore parar de se repetir.', 2);
    t.say('Cada n é calculado uma vez só.', 1);
    t.inv('memo[k] guarda fib(k) já calculado');

    const fib = (n: number): number => {
      const frame = t.push('fib', [n], 4);

      t.line(4);
      if (t.branch('n <= 1', n <= 1)) {
        t.say(`fib(${n}) é caso base: devolve ${n}.`, 2);
        t.cost('chamadas', 1);
        t.pop(frame, n);
        return n;
      }

      t.line(5);
      const guardado = memo.get(n);
      if (t.branch('n está em memo', guardado !== undefined)) {
        t.mark(`memo/${n}`, 'sorted');
        t.cost('acertos do memo', 1);
        t.say(`fib(${n}) já estava no memo: devolve ${guardado} sem descer de novo.`, 2);
        t.pop(frame, guardado as number);
        return guardado as number;
      }

      if (n === entrada - 1) {
        t.predict({
          q: `quando fib(${n}) for pedido de novo, o que acontece?`,
          options: ['a árvore desce tudo outra vez', 'volta do memo, sem descer'],
          answer: 1,
          whyWrong: [
            'é justamente isso que o memo evita — o segundo pedido não desce',
            '',
          ],
        });
      }

      t.line(6);
      t.cost('chamadas', 1);
      const resultado = fib(n - 1) + fib(n - 2);

      t.line(7);
      t.node(`memo/${n}`, { group: 'memo', slot: `${n % 5}:${n}`, value: resultado, label: `fib(${n})` });
      memo.set(n, resultado);
      t.say(`guarda fib(${n}) = ${resultado} no memo`, 2);

      t.pop(frame, resultado);
      return resultado;
    };

    const resposta = fib(entrada);
    t.inv(`fib(${entrada}) = ${resposta}`);
    return t.build();
  },
};
