/**
 * Ordenações — a família onde se aprende a ler comparação e troca.
 *
 * Duas escolhas pedagógicas visíveis no código:
 *
 * - **dois contadores**, comparações e trocas. Um contador só esconde o que
 *   diferencia os algoritmos: selection compara muito e troca pouco, bubble faz
 *   as duas coisas, insertion troca em cadeia. Com dois contadores a pessoa vê;
 *   com um, decora.
 * - a predição fica **em todo ponto de decisão** — a comparação que decide a
 *   troca e a passada que decide se o laço continua. Quem cuida de a quinta
 *   comparação idêntica não virar pergunta é o `Roteiro`, com orçamento por
 *   tipo; o algoritmo não escolhe a dedo em qual iteração perguntar.
 */
import { Tracer } from '@cbleague/core';
import { Roteiro, porqueBinario } from './roteiro.js';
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

const BUBBLE_JS = `
function bubbleSort(a) {
  for (let i = 0; i < a.length - 1; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - 1 - i; j++) {
      if (a[j] > a[j+1]) { [a[j], a[j+1]] = [a[j+1], a[j]]; swapped = true; }
    }
    if (!swapped) break;
  }
}`.trim();

const BUBBLE_CS = `
void BubbleSort(int[] a) {
  for (int i = 0; i < a.Length - 1; i++) {
    bool swapped = false;
    for (int j = 0; j < a.Length - 1 - i; j++) {
      if (a[j] > a[j+1]) { (a[j], a[j+1]) = (a[j+1], a[j]); swapped = true; }
    }
    if (!swapped) break;
  }
}`.trim();

const BUBBLE_C = `
void bubbleSort(int a[], int n) {
  for (int i = 0; i < n - 1; i++) {
    int swapped = 0;
    for (int j = 0; j < n - 1 - i; j++) {
      if (a[j] > a[j+1]) { int t = a[j]; a[j] = a[j+1]; a[j+1] = t; swapped = 1; }
    }
    if (!swapped) break;
  }
}`.trim();

const BUBBLE_CPP = `
void bubbleSort(vector<int>& a) {
  for (size_t i = 0; i < a.size() - 1; i++) {
    bool swapped = false;
    for (size_t j = 0; j < a.size() - 1 - i; j++) {
      if (a[j] > a[j+1]) { swap(a[j], a[j+1]); swapped = true; }
    }
    if (!swapped) break;
  }
}`.trim();

const BUBBLE_JAVA = `
void bubbleSort(int[] a) {
  for (int i = 0; i < a.length - 1; i++) {
    boolean swapped = false;
    for (int j = 0; j < a.length - 1 - i; j++) {
      if (a[j] > a[j+1]) { int t = a[j]; a[j] = a[j+1]; a[j+1] = t; swapped = true; }
    }
    if (!swapped) break;
  }
}`.trim();

const BUBBLE_PY = `
def bubble_sort(a):
  for i in range(len(a) - 1):
    swapped = False
    for j in range(len(a) - 1 - i):
      if a[j] > a[j+1]:
        a[j], a[j+1] = a[j+1], a[j]; swapped = True
    if not swapped:
      break
`.trim();


/**
 * As três respostas plausíveis para "quantas comparações nesta passada?".
 *
 * A certa é `n-1-i`; os enganos são "todas, sempre" e "uma a menos por engano
 * de fronteira" — os dois erros que de fato aparecem em prova. Se os números
 * colidirem (array curto), devolve `undefined` e a pergunta não é feita: uma
 * pergunta com duas opções iguais não mede nada.
 */
function comparacoesPossiveis(
  n: number,
  i: number,
): { readonly opcoes: readonly string[]; readonly certa: number } | undefined {
  const certa = n - 1 - i;
  const candidatos = [certa, n - 1, certa - 1].filter((v) => v >= 0);
  const distintos = [...new Set(candidatos)].sort((x, y) => x - y);
  if (distintos.length < 2) return undefined;
  return { opcoes: distintos.map(String), certa: distintos.indexOf(certa) };
}

export const bubbleSort: Algoritmo<number[]> = {
  id: 'bubble-sort',
  titulo: 'Bubble sort',
  padroes: ['ordenação', 'laço aninhado', 'troca adjacente'],
  complexidade: 'O(n²)',
  estruturas: ['array'],
  fonte: FONTE_BUBBLE,
  fontes: { javascript: BUBBLE_JS, csharp: BUBBLE_CS, c: BUBBLE_C, cpp: BUBBLE_CPP, java: BUBBLE_JAVA, python: BUBBLE_PY },
  entradaPadrao: [5, 2, 9, 1, 7, 3],

  executar(entrada = [5, 2, 9, 1, 7, 3]) {
    const t = new Tracer({
      algo: 'bubble-sort',
      title: 'Bubble sort',
      source: FONTE_BUBBLE,
      input: entrada,
    });
    const r = new Roteiro(t);
    const a = t.array('a', entrada, 'a');
    const n = a.length;

    t.say('Cada passada empurra o maior valor restante para o fim.', 2);
    t.say('O maior sobe para o fim a cada passada.', 1);

    for (let i = 0; i < n - 1; i++) {
      t.line(2);
      t.inv(i === 0 ? 'ainda não há nada garantido no fim' : `os ${i} maiores já estão no fim`);

      // O segundo ponto de decisão: o laço interno encolhe a cada passada, e é
      // disso que sai o n²/2. Perguntar o tamanho da passada é perguntar a
      // complexidade sem usar a palavra complexidade.
      if (i >= 1) {
        const alternativas = comparacoesPossiveis(n, i);
        if (alternativas !== undefined) {
          r.perguntar('tamanho-da-passada', {
            q: `quantas comparações esta passada vai fazer?`,
            options: alternativas.opcoes,
            answer: alternativas.certa,
            whyWrong: alternativas.opcoes.map((_, k) =>
              k === alternativas.certa
                ? ''
                : `o fim já tem ${i} valor(es) no lugar: a passada só percorre até ali, ${n - 1 - i} comparações`,
            ),
          });
        }
      }

      let trocou = false;

      for (let j = 0; j < n - 1 - i; j++) {
        t.line(4);
        a.point('j', j);
        const c = a.cmp(j, j + 1);
        t.cost('comparações');

        // O ponto de decisão do bubble sort é este e só este: os dois valores
        // estão na tela e a regra decide sozinha. Perguntar aqui é perguntar
        // exatamente o que o algoritmo está prestes a fazer.
        r.perguntar('troca', {
          q: `${a.peek(j)} e ${a.peek(j + 1)} vão trocar?`,
          options: ['sim', 'não'],
          answer: c > 0 ? 0 : 1,
          whyWrong: porqueBinario(
            c > 0 ? 0 : 1,
            c > 0
              ? 'o da esquerda é MAIOR, e bubble sempre troca quando isso acontece'
              : 'bubble só troca quando o da esquerda é MAIOR que o da direita',
          ),
        });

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

const INS_JS = `
function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    let key = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
  }
}
`.trim();

const INS_CS = `
void InsertionSort(int[] a) {
  for (int i = 1; i < a.Length; i++) {
    int key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
  }
}
`.trim();

const INS_C = `
void insertionSort(int a[], int n) {
  for (int i = 1; i < n; i++) {
    int key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
  }
}
`.trim();

const INS_CPP = `
void insertionSort(vector<int>& a) {
  for (size_t i = 1; i < a.size(); i++) {
    int key = a[i];
    size_t j = i;
    while (j > 0 && a[j - 1] > key) {
      a[j] = a[j - 1];
      j--;
    }
    a[j] = key;
  }
}
`.trim();

const INS_JAVA = `
void insertionSort(int[] a) {
  for (int i = 1; i < a.length; i++) {
    int key = a[i];
    int j = i - 1;
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
  }
}
`.trim();

const INS_PY = `
def insertion_sort(a):
  for i in range(1, len(a)):
    key = a[i]
    j = i - 1
    while j >= 0 and a[j] > key:
      a[j + 1] = a[j]
      j -= 1
    a[j + 1] = key
`.trim();

export const insertionSort: Algoritmo<number[]> = {
  id: 'insertion-sort',
  titulo: 'Insertion sort',
  padroes: ['ordenação', 'inserção', 'prefixo ordenado'],
  complexidade: 'O(n²)',
  estruturas: ['array'],
  fonte: FONTE_INSERTION,
  fontes: { javascript: INS_JS, csharp: INS_CS, c: INS_C, cpp: INS_CPP, java: INS_JAVA, python: INS_PY },
  entradaPadrao: [5, 2, 9, 1, 7, 3],

  executar(entrada = [5, 2, 9, 1, 7, 3]) {
    const t = new Tracer({
      algo: 'insertion-sort',
      title: 'Insertion sort',
      source: FONTE_INSERTION,
      input: entrada,
    });
    const r = new Roteiro(t);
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

        // O ponto de decisão do insertion sort: a chave continua descendo ou
        // já achou o lugar? É a pergunta que separa "empurra" de "insere".
        r.perguntar('desloca', {
          q: `chave ${chave} contra ${a.peek(j)}: desloca mais um, ou a chave para aqui?`,
          options: ['desloca mais um', 'a chave para aqui'],
          answer: maior ? 0 : 1,
          whyWrong: porqueBinario(
            maior ? 0 : 1,
            maior
              ? `${a.peek(j)} ainda é maior que ${chave}, então ele anda uma casa para a direita`
              : `${a.peek(j)} já não é maior que ${chave} — o prefixo ordenado acabou aqui`,
          ),
        });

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
