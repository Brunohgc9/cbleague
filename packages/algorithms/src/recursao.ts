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
import { Roteiro, porqueBinario } from './roteiro.js';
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

const SUB_JS = `
function subsets(nums) {
  const resultado = [];
  function backtrack(inicio, atual) {
    resultado.push([...atual]);
    for (let i = inicio; i < nums.length; i++) {
      atual.push(nums[i]);
      backtrack(i + 1, atual);
      atual.pop();
    }
  }
  return resultado;
}
`.trim();

const SUB_CS = `
List<int[]> Subsets(List<int> nums) {
  var resultado = new List<int[]>();
  Backtrack(nums, 0, new List<int>(), resultado);
  return resultado;
}

void Backtrack(List<int> nums, int inicio, List<int> atual, List<int[]> resultado) {
  resultado.Add(atual.ToArray());
  for (int i = inicio; i < nums.Count; i++) {
    atual.Add(nums[i]);
    Backtrack(nums, i + 1, atual, resultado);
    atual.RemoveAt(atual.Count - 1);
  }
}
`.trim();

const SUB_C = `
void subsets(int* nums, int n) {
  int resultado[1<<n][n], sizes[1<<n];
  void backtrack(int inicio, int* atual, int sz) {
    memcpy(resultado[sizes[0]++], atual, sz * sizeof(int));
    for (int i = inicio; i < n; i++) {
      atual[sz] = nums[i];
      backtrack(i + 1, atual, sz + 1);
    }
  }
  int atual[16];
  backtrack(0, atual, 0);
}
`.trim();

const SUB_CPP = `
vector<vector<int>> subsets(vector<int> nums) {
  vector<vector<int>> resultado;
  backtrack(nums, 0, {}, resultado);
  return resultado;
}

void backtrack(vector<int> nums, int inicio, vector<int> atual, vector<vector<int>>& resultado) {
  resultado.push_back(atual);
  for (int i = inicio; i < nums.size(); i++) {
    atual.push_back(nums[i]);
    backtrack(nums, i + 1, atual, resultado);
    atual.pop_back();
  }
}
`.trim();

const SUB_JAVA = `
List<List<Integer>> subsets(List<Integer> nums) {
  List<List<Integer>> resultado = new ArrayList<>();
  backtrack(nums, 0, new ArrayList<>(), resultado);
  return resultado;
}

void backtrack(List<Integer> nums, int inicio, List<Integer> atual, List<List<Integer>> resultado) {
  resultado.add(new ArrayList<>(atual));
  for (int i = inicio; i < nums.size(); i++) {
    atual.add(nums.get(i));
    backtrack(nums, i + 1, atual, resultado);
    atual.remove(atual.size() - 1);
  }
}
`.trim();

const SUB_PY = `
def subsets(nums):
  result = []
  def backtrack(inicio, atual):
    result.append(list(atual))
    for i in range(inicio, len(nums)):
      atual.append(nums[i])
      backtrack(i + 1, atual)
      atual.pop()
  backtrack(0, [])
  return result
`.trim();

export const subsets: Algoritmo<number[]> = {
  id: 'lc78-subsets',
  titulo: '78. Subsets — backtracking',
  padroes: ['backtracking', 'recursão', 'escolhe-explora-desfaz'],
  complexidade: 'O(n · 2ⁿ)',
  estruturas: ['array', 'recursão', 'pilha de chamadas'],
  fonte: FONTE_SUBSETS,
  fontes: { javascript: SUB_JS, csharp: SUB_CS, c: SUB_C, cpp: SUB_CPP, java: SUB_JAVA, python: SUB_PY },
  entradaPadrao: [1, 2, 3],

  executar(entrada = [1, 2, 3]) {
    const t = new Tracer({
      algo: 'lc78-subsets',
      title: '78. Subsets',
      source: FONTE_SUBSETS,
      input: entrada,
    });

    const r = new Roteiro(t);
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

      // Primeiro ponto de decisão: esta chamada ainda desce, ou é folha? É a
      // condição do laço, e é o que separa quem enxerga a árvore de quem só vê
      // uma função se chamando.
      const eFolha = inicio >= nums.length;
      r.perguntar('folha', {
        q: 'esta chamada ainda desce, ou já é folha?',
        options: ['ainda desce', 'é folha'],
        answer: eFolha ? 1 : 0,
        whyWrong: porqueBinario(
          eFolha ? 1 : 0,
          eFolha
            ? '`inicio` já passou do fim de `nums`: não sobrou elemento para escolher'
            : `ainda há ${nums.length - inicio} elemento(s) depois de \`inicio\`, e cada um abre um ramo`,
        ),
      });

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

        // Segundo ponto de decisão — e o único que é a assinatura do
        // backtracking. Todo mundo entende "escolhe" e "explora"; é o
        // **desfazer** que some da cabeça de quem está aprendendo.
        r.perguntar('desfaz', {
          q: `a chamada voltou. O caminho [${caminho.join(',')}] fica como está?`,
          options: ['fica', `desfaz e volta a [${caminho.slice(0, -1).join(',')}]`],
          answer: 1,
          whyWrong: [
            'se o caminho ficasse, o próximo ramo herdaria uma escolha que não é dele',
            '',
          ],
        });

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

const FIB_JS = `
const memo = new Map();
function fib(n) {
  if (n <= 1) return n;
  if (memo.has(n)) return memo.get(n);
  const result = fib(n - 1) + fib(n - 2);
  memo.set(n, result);
  return result;
}
`.trim();

const FIB_CS = `
static Dictionary<int,int> memo = new();
int Fib(int n) {
  if (n <= 1) return n;
  if (memo.ContainsKey(n)) return memo[n];
  int result = Fib(n - 1) + Fib(n - 2);
  memo[n] = result;
  return result;
}
`.trim();

const FIB_C = `
int* memo;
int fib(int n) {
  if (n <= 1) return n;
  if (memo[n] != 0) return memo[n];
  int result = fib(n - 1) + fib(n - 2);
  memo[n] = result;
  return result;
}
`.trim();

const FIB_CPP = `
unordered_map<int,int> memo;
int fib(int n) {
  if (n <= 1) return n;
  if (memo.count(n)) return memo[n];
  int result = fib(n - 1) + fib(n - 2);
  memo[n] = result;
  return result;
}
`.trim();

const FIB_JAVA = `
Map<Integer,Integer> memo = new HashMap<>();
int fib(int n) {
  if (n <= 1) return n;
  if (memo.containsKey(n)) return memo.get(n);
  int result = fib(n - 1) + fib(n - 2);
  memo.put(n, result);
  return result;
}
`.trim();

const FIB_PY = `
memo = {}
def fib(n):
  if n <= 1: return n
  if n in memo: return memo[n]
  result = fib(n - 1) + fib(n - 2)
  memo[n] = result
  return result
`.trim();

export const fibMemo: Algoritmo<number> = {
  id: 'fib-memo',
  titulo: 'Fibonacci com memo — subproblemas que se repetem',
  padroes: ['recursão', 'memoização', 'programação dinâmica'],
  complexidade: 'O(n) com memo · O(2ⁿ) sem',
  estruturas: ['recursão', 'hash map', 'pilha de chamadas'],
  fonte: FONTE_FIB,
  fontes: { javascript: FIB_JS, csharp: FIB_CS, c: FIB_C, cpp: FIB_CPP, java: FIB_JAVA, python: FIB_PY },
  entradaPadrao: 6,

  executar(entrada = 6) {
    const t = new Tracer({ algo: 'fib-memo', title: 'Fibonacci com memo', source: FONTE_FIB, input: entrada });
    const r = new Roteiro(t);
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

      // O ponto de decisão da memoização: desce a árvore de novo, ou o memo
      // devolve na hora? É a diferença entre O(2ⁿ) e O(n), e ela é visível na
      // tela — os nós já guardados estão no mapa ao lado.
      r.perguntar('memo', {
        q: `fib(${n}): desce a árvore ou o memo já responde?`,
        options: ['desce a árvore', 'o memo responde'],
        answer: guardado !== undefined ? 1 : 0,
        whyWrong: porqueBinario(
          guardado !== undefined ? 1 : 0,
          guardado !== undefined
            ? `fib(${n}) já está no mapa: descer de novo seria refazer trabalho pronto`
            : `fib(${n}) ainda não foi calculado — não há o que o memo devolva`,
        ),
      });

      if (t.branch('n está em memo', guardado !== undefined)) {
        t.mark(`memo/${n}`, 'sorted');
        t.cost('acertos do memo', 1);
        t.say(`fib(${n}) já estava no memo: devolve ${guardado} sem descer de novo.`, 2);
        t.pop(frame, guardado as number);
        return guardado as number;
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
