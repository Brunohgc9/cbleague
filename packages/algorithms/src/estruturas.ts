/**
 * Árvore, grafo, lista ligada, hash map e matriz — as outras cinco famílias.
 *
 * O ponto destes cinco não é o algoritmo: é **a prova de que o motor não tem
 * caso especial**. Nenhum deles tocou uma linha de renderização. Inserir numa
 * BST usa os mesmos `node` e `link` que a lista ligada usa; o DFS usa o mesmo
 * `mark` que o bubble sort. Se um deles tivesse exigido código novo no
 * desenho, o vocabulário estaria errado.
 */
import { Tracer } from '@cbleague/core';
import { Roteiro, porqueBinario } from './roteiro.js';
import type { Algoritmo } from './tipos.js';

// ── árvore binária de busca ────────────────────────────────────────────────

const FONTE_BST = `
função inserir(raiz, valor):
  se raiz é nula: return novo No(valor)
  se valor < raiz.valor:
    raiz.esq = inserir(raiz.esq, valor)
  senão:
    raiz.dir = inserir(raiz.dir, valor)
  return raiz
`.trim();

const BST_JS = `
function insert(root, value) {
  if (root === null) return new Node(value);
  if (value < root.value)
    root.left = insert(root.left, value);
  else
    root.right = insert(root.right, value);
  return root; }
`.trim();

const BST_CS = `
Node Insert(Node root, int value) {
  if (root == null) return new Node(value);
  if (value < root.value)
    root.left = Insert(root.left, value);
  else
    root.right = Insert(root.right, value);
  return root; }
`.trim();

const BST_C = `
Node* Insert(Node* root, int value) {
  if (root == NULL) return newNode(value);
  if (value < root->value)
    root->left = Insert(root->left, value);
  else
    root->right = Insert(root->right, value);
  return root; }
`.trim();

const BST_CPP = `
Node* Insert(Node* root, int value) {
  if (root == nullptr) return new Node(value);
  if (value < root->value)
    root->left = Insert(root->left, value);
  else
    root->right = Insert(root->right, value);
  return root; }
`.trim();

const BST_JAVA = `
Node Insert(Node root, int value) {
  if (root == null) return new Node(value);
  if (value < root.value)
    root.left = Insert(root.left, value);
  else
    root.right = Insert(root.right, value);
  return root; }
`.trim();

const BST_PY = `
def insert(root, value):
  if root is None: return Node(value)
  if value < root.value:
    root.left = insert(root.left, value)
  else:
    root.right = insert(root.right, value)
  return root
`.trim();

export const bstInsert: Algoritmo<number[]> = {
  id: 'bst-insert',
  titulo: 'Inserção em árvore binária de busca',
  padroes: ['árvore', 'busca binária', 'recursão'],
  complexidade: 'O(h) por inserção',
  estruturas: ['árvore', 'recursão'],
  fonte: FONTE_BST,
  fontes: { javascript: BST_JS, csharp: BST_CS, c: BST_C, cpp: BST_CPP, java: BST_JAVA, python: BST_PY },
  entradaPadrao: [50, 30, 70, 20, 40, 60, 80, 35],

  executar(entrada = [50, 30, 70, 20, 40, 60, 80, 35]) {
    const t = new Tracer({ algo: 'bst-insert', title: 'Inserção em BST', source: FONTE_BST, input: entrada });
    const r = new Roteiro(t);
    t.group('arvore', 'tree', 'árvore');

    interface No {
      readonly id: string;
      readonly valor: number;
      esq?: No;
      dir?: No;
    }
    let raiz: No | undefined;

    t.say('Cada valor desce comparando: menor vai para a esquerda, maior para a direita.', 2);
    t.say('menor à esquerda, maior à direita', 1);
    t.inv('todo nó à esquerda é menor que o pai; à direita, maior');

    entrada.forEach((valor, ordem) => {
      const id = `no${ordem}`;
      t.node(id, { group: 'arvore', value: valor });
      t.mark(id, 'candidate');
      t.say(`inserindo ${valor}`, 1);

      if (raiz === undefined) {
        t.line(2);
        raiz = { id, valor };
        t.unmark(id, 'candidate');
        return;
      }

      let atual = raiz;
      for (;;) {
        t.line(3);
        t.point('atual', atual.id);
        t.mark(atual.id, 'active');
        t.cost('comparações', 1);

        // A pergunta vem **antes** do `branch`. O `branch` é o evento que
        // revela o caminho escolhido; perguntar depois dele seria pedir para a
        // pessoa adivinhar uma coisa que a tela já contou.
        const desceEsquerda = valor < atual.valor;
        r.perguntar('lado', {
          q: `${valor} vai para a esquerda ou para a direita de ${atual.valor}?`,
          options: ['esquerda', 'direita'],
          answer: desceEsquerda ? 0 : 1,
          whyWrong: porqueBinario(
            desceEsquerda ? 0 : 1,
            desceEsquerda
              ? `${valor} é menor que ${atual.valor}, e menor sempre desce pela esquerda`
              : `${valor} é maior que ${atual.valor}, e maior desce pela direita`,
          ),
        });

        const menor = t.branch(`${valor} < ${atual.valor}`, desceEsquerda);
        t.unmark(atual.id, 'active');

        if (menor) {
          t.line(4);
          if (atual.esq === undefined) {
            atual.esq = { id, valor };
            t.link(atual.id, id, 'left');
            break;
          }
          atual = atual.esq;
        } else {
          t.line(6);
          if (atual.dir === undefined) {
            atual.dir = { id, valor };
            t.link(atual.id, id, 'right');
            break;
          }
          atual = atual.dir;
        }
      }

      t.unmark(id, 'candidate');
      t.point('atual', null);
      t.cost('inserções', 1);
    });

    return t.build();
  },
};

// ── grafo: DFS ─────────────────────────────────────────────────────────────

const FONTE_DFS = `
função dfs(v):
  marca v como visitado
  para cada vizinho w de v:
    se w não foi visitado:
      dfs(w)
`.trim();

export interface EntradaDeGrafo {
  readonly nos: readonly string[];
  readonly arestas: readonly (readonly [string, string])[];
  readonly inicio: string;
  [k: string]: unknown;
}

const GRAFO_PADRAO: EntradaDeGrafo = {
  nos: ['A', 'B', 'C', 'D', 'E', 'F'],
  arestas: [
    ['A', 'B'],
    ['A', 'C'],
    ['B', 'D'],
    ['C', 'D'],
    ['C', 'E'],
    ['D', 'F'],
    ['E', 'F'],
  ],
  inicio: 'A',
};

const DFS_JS = `
function dfs(v) {
  visitados.add(v);
  for (const w of grafo[v]) if (!visitados.has(w)) dfs(w);
}
`.trim();

const DFS_CS = `
void dfs(int v) {
  visitados.add(v);
  for (int w : grafo[v]) if (!visitados.count(w)) dfs(w);
}
`.trim();

const DFS_C = `
void dfs(int v) {
  visitados.add(v);
  for (int i = 0; i < n; i++) if (!visitados.has(grafo[v][i])) dfs(grafo[v][i]);
}
`.trim();

const DFS_CPP = `
void dfs(int v) {
  visitados.insert(v);
  for (int w : grafo[v]) if (!visitados.count(w)) dfs(w);
}
`.trim();

const DFS_JAVA = `
void dfs(int v) {
  visitados.add(v);
  for (int w : grafo[v]) if (!visitados.contains(w)) dfs(w);
}
`.trim();

const DFS_PY = `
def dfs(v):
  visitados.add(v)
  for w in grafo.get(v, []):
    if w not in visitados: dfs(w)
`.trim();

export const dfs: Algoritmo = {
  id: 'dfs',
  titulo: 'DFS — busca em profundidade',
  padroes: ['grafo', 'busca', 'recursão'],
  complexidade: 'O(V + E)',
  estruturas: ['grafo', 'recursão', 'pilha de chamadas'],
  fonte: FONTE_DFS,
  fontes: { javascript: DFS_JS, csharp: DFS_CS, c: DFS_C, cpp: DFS_CPP, java: DFS_JAVA, python: DFS_PY },
  entradaPadrao: GRAFO_PADRAO as unknown as Record<string, never>,

  executar(entrada) {
    const g = ((entrada as unknown as EntradaDeGrafo) ?? GRAFO_PADRAO) as EntradaDeGrafo;
    const t = new Tracer({ algo: 'dfs', title: 'DFS', source: FONTE_DFS, input: g as never });
    const r = new Roteiro(t);

    t.group('g', 'graph', 'grafo');
    for (const no of g.nos) t.node(`g/${no}`, { group: 'g', label: no, value: no });
    for (const [de, para] of g.arestas) {
      t.link(`g/${de}`, `g/${para}`, `${de}-${para}`);
      t.link(`g/${para}`, `g/${de}`, `${para}-${de}`);
    }

    const vizinhos = new Map<string, string[]>();
    for (const [de, para] of g.arestas) {
      vizinhos.set(de, [...(vizinhos.get(de) ?? []), para]);
      vizinhos.set(para, [...(vizinhos.get(para) ?? []), de]);
    }

    const visitados = new Set<string>();
    t.say('A busca desce o mais fundo que consegue antes de voltar.', 2);
    t.say('desce até o fim, depois volta', 1);
    t.inv('todo nó escuro já foi visitado e nunca será visitado de novo');

    const visitar = (v: string): number => {
      const frame = t.push('dfs', [v], 2);
      t.line(2);
      visitados.add(v);
      t.mark(`g/${v}`, 'visited');
      t.cost('nós visitados', 1);

      for (const w of vizinhos.get(v) ?? []) {
        t.line(3);
        t.point('olhando', `g/${w}`);
        t.cost('arestas percorridas', 1);

        t.line(4);

        // O ponto de decisão do DFS: a busca desce por esta aresta ou ignora?
        // É onde mora a diferença entre percorrer um grafo e girar em círculo.
        const inedito = !visitados.has(w);
        r.perguntar('desce', {
          q: `a busca desce para ${w} agora?`,
          options: ['desce', 'ignora'],
          answer: inedito ? 0 : 1,
          whyWrong: porqueBinario(
            inedito ? 0 : 1,
            inedito
              ? `${w} ainda não está escuro: nunca foi visitado, então a busca desce`
              : `${w} já está escuro — visitar de novo faria a busca girar em círculo`,
          ),
        });

        const novo = t.branch(`${w} não visitado`, inedito);
        if (novo) {
          t.mark(`g/${w}`, 'frontier');
          t.line(5);
          visitar(w);
        }
      }

      t.point('olhando', null);
      t.pop(frame, visitados.size);
      return visitados.size;
    };

    visitar(g.inicio);
    t.say(`${visitados.size} nós alcançados a partir de ${g.inicio}.`, 2);
    return t.build();
  },
};

// ── lista ligada: reversão ────────────────────────────────────────────────

const FONTE_REVERSE = `
função reverte(cabeca):
  anterior = nulo
  atual = cabeca
  enquanto atual != nulo:
    proximo = atual.next
    atual.next = anterior
    anterior = atual
    atual = proximo
  return anterior
`.trim();

const REV_JS = `
function reverse(head) {
  let prev = null, cur = head;
  while (cur != null) {
    let next = cur.next;
    cur.next = prev;
    prev = cur;
    cur = next;
  }
  return prev; }
`.trim();

const REV_CS = `
Node Reverse(Node head) {
  Node prev = null, cur = head;
  while (cur != null) {
    Node next = cur.next;
    cur.next = prev;
    prev = cur;
    cur = next;
  }
  return prev; }
`.trim();

const REV_C = `
Node* reverse(Node* head) {
  Node* prev = NULL, *cur = head;
  while (cur != NULL) {
    Node* next = cur->next;
    cur->next = prev;
    prev = cur;
    cur = next;
  }
  return prev; }
`.trim();

const REV_CPP = `
Node* reverse(Node* head) {
  Node* prev = nullptr, *cur = head;
  while (cur != nullptr) {
    Node* next = cur->next;
    cur->next = prev;
    prev = cur;
    cur = next;
  }
  return prev; }
`.trim();

const REV_JAVA = `
Node reverse(Node head) {
  Node prev = null, cur = head;
  while (cur != null) {
    Node next = cur.next;
    cur.next = prev;
    prev = cur;
    cur = next;
  }
  return prev; }
`.trim();

const REV_PY = `
def reverse(head):
  prev, cur = None, head
  while cur is not None:
    nxt = cur.next
    cur.next = prev
    prev = cur
    cur = nxt
  return prev
`.trim();

export const reverseList: Algoritmo<number[]> = {
  id: 'lc206-reverse-list',
  titulo: '206. Reverse Linked List',
  padroes: ['lista ligada', 'três ponteiros'],
  complexidade: 'O(n)',
  estruturas: ['lista ligada'],
  fonte: FONTE_REVERSE,
  fontes: { javascript: REV_JS, csharp: REV_CS, c: REV_C, cpp: REV_CPP, java: REV_JAVA, python: REV_PY },
  entradaPadrao: [1, 2, 3, 4, 5],

  executar(entrada = [1, 2, 3, 4, 5]) {
    const t = new Tracer({ algo: 'lc206-reverse-list', title: 'Reverse Linked List', source: FONTE_REVERSE, input: entrada });
    const r = new Roteiro(t);
    t.group('lista', 'list', 'lista');

    entrada.forEach((valor, i) => {
      t.node(`n${i}`, { group: 'lista', slot: String(i), value: valor });
      if (i > 0) t.link(`n${i - 1}`, `n${i}`, 'next');
    });

    t.say('Três ponteiros bastam: anterior, atual e próximo.', 2);
    t.say('anterior · atual · próximo', 1);
    t.inv('tudo antes de `atual` já aponta para trás');

    let anterior: number | null = null;
    let atual: number | null = 0;

    t.line(2);
    t.point('anterior', null);

    while (atual !== null && atual < entrada.length) {
      t.line(4);
      t.point('atual', `n${atual}`);
      t.mark(`n${atual}`, 'active');

      const proximo: number | null = atual + 1 < entrada.length ? atual + 1 : null;
      t.line(5);
      t.point('proximo', proximo === null ? null : `n${proximo}`);

      // O ponto de decisão da reversão não é um `if`: é para onde a seta de
      // `atual` vai apontar. Errar aqui é perder a lista inteira, e é o erro
      // clássico — por isso a pergunta vem antes do religamento, não depois.
      r.perguntar('religa', {
        q: `a seta de ${entrada[atual]} vai passar a apontar para onde?`,
        options: ['para trás, o anterior', 'para a frente, o próximo'],
        answer: 0,
        whyWrong: [
          '',
          'apontar para a frente é o que a lista já fazia — reverter é justamente virar essa seta',
        ],
      });

      t.line(6);
      t.unlink(`n${atual}`, 'next');
      if (anterior !== null) t.link(`n${atual}`, `n${anterior}`, 'next');
      t.cost('ponteiros religados', 1);

      t.unmark(`n${atual}`, 'active');
      t.mark(`n${atual}`, 'sorted');
      t.line(7);
      anterior = atual;

      // O segundo ponto de decisão é a condição do laço. Ela parece óbvia até
      // a pessoa reparar que quem manda parar é `atual`, e não `anterior`.
      r.perguntar('continua', {
        q: 'o laço faz mais uma volta?',
        options: ['faz', 'para aqui'],
        answer: proximo === null ? 1 : 0,
        whyWrong: porqueBinario(
          proximo === null ? 1 : 0,
          proximo === null
            ? '`proximo` é nulo: não sobrou nó nenhum à frente, e o laço para'
            : 'ainda existe um nó guardado em `proximo` — o laço vai até `atual` ser nulo',
        ),
      });

      t.line(8);
      atual = proximo;
    }

    t.point('atual', null);
    t.point('proximo', null);
    t.point('cabeca', anterior === null ? null : `n${anterior}`);
    t.inv('a lista inteira aponta para trás');
    return t.build();
  },
};

// ── hash map: two sum ──────────────────────────────────────────────────────

const FONTE_TWOSUM = `
função twoSum(nums, alvo):
  visto = {}
  para i de 0 até n-1:
    falta = alvo - nums[i]
    se falta está em visto:
      return [visto[falta], i]
    visto[nums[i]] = i
`.trim();

const TWS_JS = `
function twoSum(nums, alvo) {
  const visto = new Map();
  for (let i = 0; i < nums.length; i++) {
    const falta = alvo - nums[i];
    if (visto.has(falta)) return [visto.get(falta), i];
    visto.set(nums[i], i);
  }
}
`.trim();

const TWS_CS = `
int[] TwoSum(int[] nums, int alvo) {
  var visto = new Dictionary<int,int>();
  for (int i = 0; i < nums.Length; i++) {
    int falta = alvo - nums[i];
    if (visto.ContainsKey(falta)) return new[] { visto[falta], i };
    visto[nums[i]] = i;
  }
}
`.trim();

const TWS_C = `
int* twoSum(int nums[], int n, int alvo, int* tamanho) {
  int visto[1000] = {0};
  for (int i = 0; i < n; i++) {
    int falta = alvo - nums[i];
    if (visto[falta] != 0) { *tamanho = 2; return (int[]){visto[falta]-1, i}; }
    visto[nums[i]] = i + 1;
  }
}
`.trim();

const TWS_CPP = `
vector<int> twoSum(vector<int>& nums, int alvo) {
  unordered_map<int,int> visto;
  for (int i = 0; i < nums.size(); i++) {
    int falta = alvo - nums[i];
    if (visto.count(falta)) return {visto[falta], i};
    visto[nums[i]] = i;
  }
}
`.trim();

const TWS_JAVA = `
int[] twoSum(int[] nums, int alvo) {
  Map<Integer,Integer> visto = new HashMap<>();
  for (int i = 0; i < nums.length; i++) {
    int falta = alvo - nums[i];
    if (visto.containsKey(falta)) return new int[]{visto.get(falta), i};
    visto.put(nums[i], i);
  }
}
`.trim();

const TWS_PY = `
def two_sum(nums, alvo):
  visto = {}
  for i in range(len(nums)):
    falta = alvo - nums[i]
    if falta in visto: return [visto[falta], i]
    visto[nums[i]] = i
`.trim();

export const twoSum: Algoritmo<number[]> = {
  id: 'lc1-two-sum',
  titulo: '1. Two Sum — com hash map',
  padroes: ['hash map', 'complemento', 'uma passada'],
  complexidade: 'O(n)',
  estruturas: ['array', 'hash map'],
  fonte: FONTE_TWOSUM,
  fontes: { javascript: TWS_JS, csharp: TWS_CS, c: TWS_C, cpp: TWS_CPP, java: TWS_JAVA, python: TWS_PY },
  entradaPadrao: [2, 7, 11, 15, 3, 6],

  executar(entrada = [2, 7, 11, 15, 3, 6]) {
    const alvo = 9;
    const t = new Tracer({ algo: 'lc1-two-sum', title: 'Two Sum', source: FONTE_TWOSUM, input: entrada });
    const r = new Roteiro(t);
    const nums = t.array('nums', entrada, `nums (alvo = ${alvo})`);
    t.group('visto', 'hashmap', 'visto');

    t.say('Em vez de testar todos os pares, guarde o que já viu e procure o complemento.', 2);
    t.say('guarda o que viu, procura o que falta', 1);
    t.inv('`visto` tem todos os números à esquerda de i');

    const visto = new Map<number, number>();

    for (let i = 0; i < nums.length; i++) {
      t.line(3);
      nums.point('i', i);
      const valor = nums.get(i);

      t.line(4);
      const falta = alvo - valor;
      t.say(`${valor} precisa de ${falta} para chegar em ${alvo}.`, 2);

      // O ponto de decisão do two sum: a consulta ao mapa acerta ou não. É a
      // pergunta que faz a pessoa perceber que o mapa só contém o passado.
      const achou = visto.has(falta);
      r.perguntar('complemento', {
        q: `${falta} já está no mapa?`,
        options: ['sim', 'não'],
        answer: achou ? 0 : 1,
        whyWrong: porqueBinario(
          achou ? 0 : 1,
          achou
            ? 'o mapa guarda tudo que ficou para trás — e o complemento está lá'
            : 'o mapa só tem o que já passou, e esse valor ainda não apareceu',
        ),
      });

      t.line(5);
      t.cost('consultas ao mapa', 1);
      if (t.branch(`${falta} está em visto`, visto.has(falta))) {
        const j = visto.get(falta) as number;
        nums.mark([j, i], 'sorted');
        t.line(6);
        t.say(`Achou: nums[${j}] + nums[${i}] = ${alvo}.`, 2);
        t.inv(`resposta: [${j}, ${i}]`);
        return t.build();
      }

      t.line(7);
      t.node(`visto/${valor}`, { group: 'visto', slot: `${valor % 5}:${valor}`, value: i, label: String(valor) });
      visto.set(valor, i);
      t.cost('inserções no mapa', 1);
    }

    t.inv('nenhum par soma o alvo');
    return t.build();
  },
};

// ── matriz: programação dinâmica ──────────────────────────────────────────

const FONTE_LCS = `
função lcs(a, b):
  para i de 1 até |a|:
    para j de 1 até |b|:
      se a[i-1] == b[j-1]:
        dp[i][j] = dp[i-1][j-1] + 1
      senão:
        dp[i][j] = max(dp[i-1][j], dp[i][j-1])
  return dp[|a|][|b|]
`.trim();

const LCS_JS = `
function lcs(a, b) {
  const dp = Array.from({length: a.length + 1}, () => Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp[a.length][b.length];
}
`.trim();

const LCS_CS = `
int[,] LCS(string[] a, string[] b) {
  int[,] dp = new int[a.Length + 1, b.Length + 1];
  for (int i = 1; i <= a.Length; i++) {
    for (int j = 1; j <= b.Length; j++) {
      if (a[i - 1] == b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.Max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp;
}
`.trim();

const LCS_C = `
int** LCS(char** a, int n, char** b, int m) {
  int** dp = (int**)malloc((n + 1) * sizeof(int*));
  for (int i = 0; i <= n; i++) dp[i] = (int*)calloc(m + 1, sizeof(int));
  for (int i = 1; i <= n; i++) {
    for (int j = 1; j <= m; j++) {
      if (a[i - 1][0] == b[j - 1][0]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = (dp[i - 1][j] > dp[i][j - 1]) ? dp[i - 1][j] : dp[i][j - 1];
      }
    }
  }
  return dp;
}
`.trim();

const LCS_CPP = `
vector<vector<int>> LCS(const vector<string>& a, const vector<string>& b) {
  vector<vector<int>> dp(a.size() + 1, vector<int>(b.size() + 1, 0));
  for (size_t i = 1; i <= a.size(); i++) {
    for (size_t j = 1; j <= b.size(); j++) {
      if (a[i - 1] == b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp;
}
`.trim();

const LCS_JAVA = `
int[][] LCS(String[] a, String[] b) {
  int[][] dp = new int[a.length + 1][b.length + 1];
  for (int i = 1; i <= a.length; i++) {
    for (int j = 1; j <= b.length; j++) {
      if (a[i - 1].equals(b[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp;
}
`.trim();

const LCS_PY = `
def lcs(a, b):
  dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
  for i in range(1, len(a) + 1):
    for j in range(1, len(b) + 1):
      if a[i - 1] == b[j - 1]:
        dp[i][j] = dp[i - 1][j - 1] + 1
      else:
        dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
  return dp[-1][-1]
`.trim();

export const lcs: Algoritmo<string[]> = {
  id: 'lcs',
  titulo: 'Maior subsequência comum — a grade que se preenche',
  padroes: ['programação dinâmica', 'matriz', 'subsequência'],
  complexidade: 'O(n·m)',
  estruturas: ['matriz'],
  fonte: FONTE_LCS,
  fontes: { javascript: LCS_JS, csharp: LCS_CS, c: LCS_C, cpp: LCS_CPP, java: LCS_JAVA, python: LCS_PY },
  entradaPadrao: ['ABCBDAB', 'BDCABA'],

  executar(entrada = ['ABCBDAB', 'BDCABA']) {
    const a = entrada[0] ?? 'ABCB';
    const b = entrada[1] ?? 'BDCA';
    const t = new Tracer({ algo: 'lcs', title: 'LCS', source: FONTE_LCS, input: entrada });
    const r = new Roteiro(t);

    t.group('dp', 'matrix', `dp — "${a}" × "${b}"`, { rows: a.length + 1, cols: b.length + 1 });
    const dp: number[][] = [];

    for (let i = 0; i <= a.length; i++) {
      dp.push(new Array<number>(b.length + 1).fill(0));
      for (let j = 0; j <= b.length; j++) {
        t.node(`dp/${i},${j}`, { group: 'dp', slot: `${i},${j}`, value: 0 });
      }
    }

    t.say('Cada célula responde: qual a maior subsequência comum até aqui?', 2);
    t.say('a célula olha três vizinhas: diagonal, cima e esquerda', 1);
    t.inv('dp[i][j] é a resposta para os prefixos de tamanho i e j');

    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        t.line(4);
        t.mark(`dp/${i},${j}`, 'active');
        const iguais = a[i - 1] === b[j - 1];
        t.cost('células preenchidas', 1);

        // O ponto de decisão da programação dinâmica: **de quais vizinhas** a
        // célula vai ler. Quem entende isso entende DP; quem só decora a
        // fórmula trava na primeira variação do problema.
        r.perguntar('vizinha', {
          q: `de onde dp[${i}][${j}] vai tirar o valor?`,
          options: ['da diagonal, mais 1', 'do maior entre cima e esquerda'],
          answer: iguais ? 0 : 1,
          whyWrong: porqueBinario(
            iguais ? 0 : 1,
            iguais
              ? `"${a[i - 1]}" e "${b[j - 1]}" são a mesma letra: ela entra na subsequência e a diagonal cresce 1`
              : `"${a[i - 1]}" e "${b[j - 1]}" são letras diferentes: nada entra, e a célula herda o melhor vizinho`,
          ),
        });

        if (t.branch(`${a[i - 1]} == ${b[j - 1]}`, iguais)) {
          t.line(5);
          t.mark(`dp/${i - 1},${j - 1}`, 'candidate');
          dp[i]![j] = dp[i - 1]![j - 1]! + 1;
          t.unmark(`dp/${i - 1},${j - 1}`, 'candidate');
        } else {
          t.line(7);
          t.mark([`dp/${i - 1},${j}`, `dp/${i},${j - 1}`], 'candidate');
          dp[i]![j] = Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
          t.unmark([`dp/${i - 1},${j}`, `dp/${i},${j - 1}`], 'candidate');
        }

        t.set(`dp/${i},${j}`, dp[i]![j]!);
        t.unmark(`dp/${i},${j}`, 'active');
      }
    }

    t.mark(`dp/${a.length},${b.length}`, 'sorted');
    t.inv(`a maior subsequência comum tem ${dp[a.length]![b.length]} letras`);
    return t.build();
  },
};
