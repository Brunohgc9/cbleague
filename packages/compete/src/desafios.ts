/**
 * Desafios de código — a competição de verdade.
 *
 * A diferença entre este arquivo e `problemas.ts` é a diferença entre
 * **decidir** e **construir**. A pergunta de decisão cobra a escolha da
 * estrutura em trinta segundos; aqui a pessoa escreve o algoritmo e ele roda
 * contra casos de teste. As duas coisas convivem numa partida porque medem
 * habilidades diferentes: uma é leitura de problema, a outra é execução.
 *
 * Cada desafio carrega a **solução de referência**. Ela serve para duas coisas:
 * validar os próprios casos de teste no CI, e alimentar o piloto automático —
 * que digita a solução na tela para demonstrar a mecânica sem depender de
 * alguém codar ao vivo na frente de uma sala.
 */

/**
 * Mora aqui porque aqui é o único lugar que atribui dificuldade a alguma coisa.
 * Antes vivia no catálogo de quizzes; o catálogo morreu junto com a "decisão
 * rápida" (SPEC-002) e a dificuldade ficou de pé, agora como propriedade do
 * desafio de código.
 */
export type Dificuldade = 'facil' | 'medio' | 'dificil';

export type Comparador = 'exato' | 'conjunto';

export interface CasoDeTeste {
  readonly entrada: readonly unknown[];
  readonly esperado: unknown;
  /** Caso escondido: aparece só depois da submissão, como num juiz de verdade. */
  readonly oculto?: boolean;
}

export interface DesafioDeCodigo {
  readonly id: string;
  readonly numero: number;
  readonly titulo: string;
  readonly dificuldade: Dificuldade;
  readonly tags: readonly string[];
  readonly enunciado: string;
  /** Nome da função que os casos de teste chamam. */
  readonly funcao: string;
  /** O que já vem escrito no editor. */
  readonly assinatura: string;
  readonly casos: readonly CasoDeTeste[];
  /**
   * `exato` compara com igualdade profunda; `conjunto` ignora a ordem — usado
   * quando o problema aceita qualquer ordem de saída, e cobrar ordem seria
   * reprovar uma resposta certa.
   */
  readonly comparador: Comparador;
  /** Solução de referência. Alimenta o piloto automático e valida os casos. */
  readonly solucao: string;
  readonly dica: string;
  /**
   * O que a inferência lê da **solução de referência** rodando no primeiro caso
   * visível. É o que o adversário bot aparece construindo numa partida.
   *
   * Não é escrito à mão: é **medido**, e `test/estruturas-de-referencia.test.ts`
   * roda a inferência de verdade e falha se o declarado divergir. Um rótulo
   * inventado seria a tela afirmando algo sobre uma execução que nunca
   * aconteceu — exatamente o que o produto existe para não fazer.
   *
   * Por isso alguns surpreendem: `duas-somas` lê **sequência**, não mapa. O
   * `Map` existe no código, mas com a entrada daquele caso ele nunca passa de
   * duas chaves antes do retorno — e a inferência relata a execução, não a
   * intenção. É informação verdadeira, e é a mais útil: naquele tamanho de
   * entrada, o mapa realmente não é o que está acontecendo.
   */
  readonly estruturaDaSolucao: { readonly classe: string; readonly confianca: number };
}

export const DESAFIOS: readonly DesafioDeCodigo[] = [
  {
    id: 'duas-somas',
    numero: 1,
    titulo: 'Duas somas',
    dificuldade: 'facil',
    tags: ['hash map', 'array'],
    enunciado:
      'Devolva os índices dos dois números de `nums` que somam `alvo`. Existe exatamente uma resposta, e o mesmo elemento não pode ser usado duas vezes.',
    funcao: 'duasSomas',
    assinatura: `function duasSomas(nums, alvo) {
  // devolva [i, j] com nums[i] + nums[j] === alvo
}`,
    casos: [
      { entrada: [[2, 7, 11, 15], 9], esperado: [0, 1] },
      { entrada: [[3, 2, 4], 6], esperado: [1, 2] },
      { entrada: [[3, 3], 6], esperado: [0, 1] },
      { entrada: [[-1, -2, -3, -4, -5], -8], esperado: [2, 4], oculto: true },
      { entrada: [[0, 4, 3, 0], 0], esperado: [0, 3], oculto: true },
      // Os dois últimos números: pega quem varre só o começo do vetor.
      { entrada: [[1, 2, 3, 4, 5], 9], esperado: [3, 4], oculto: true },
      { entrada: [[5, 75, 25], 100], esperado: [1, 2], oculto: true },
    ],
    comparador: 'exato',
    solucao: `function duasSomas(nums, alvo) {
  const visto = new Map();
  for (let i = 0; i < nums.length; i++) {
    const falta = alvo - nums[i];
    if (visto.has(falta)) return [visto.get(falta), i];
    visto.set(nums[i], i);
  }
  return [];
}`,
    dica: 'Guarde o que já passou num Map: o complemento vira consulta O(1).',
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'balanceado',
    numero: 20,
    titulo: 'Parênteses balanceados',
    dificuldade: 'facil',
    tags: ['pilha', 'string'],
    enunciado:
      'Decida se a string de colchetes `()[]{}` está balanceada: toda abertura fecha na ordem certa.',
    funcao: 'estaBalanceado',
    assinatura: `function estaBalanceado(s) {
  // devolva true ou false
}`,
    casos: [
      { entrada: ['()'], esperado: true },
      { entrada: ['()[]{}'], esperado: true },
      { entrada: ['(]'], esperado: false },
      { entrada: ['([)]'], esperado: false },
      { entrada: ['{[]}'], esperado: true, oculto: true },
      { entrada: [''], esperado: true, oculto: true },
      { entrada: ['((('], esperado: false, oculto: true },
    ],
    comparador: 'exato',
    solucao: `function estaBalanceado(s) {
  const par = { ')': '(', ']': '[', '}': '{' };
  const pilha = [];
  for (const c of s) {
    if (c === '(' || c === '[' || c === '{') pilha.push(c);
    else if (pilha.pop() !== par[c]) return false;
  }
  return pilha.length === 0;
}`,
    dica: 'O último que abriu é o primeiro que fecha — isso é uma pilha.',
    estruturaDaSolucao: { classe: 'mapa', confianca: 0.95 },
  },
  {
    id: 'melhor-lucro',
    numero: 121,
    titulo: 'Melhor lucro',
    dificuldade: 'facil',
    tags: ['uma passada', 'mínimo corrente'],
    enunciado:
      'Dado o preço por dia, devolva o maior lucro possível comprando num dia e vendendo em outro **depois**. Sem lucro possível, devolva 0.',
    funcao: 'melhorLucro',
    assinatura: `function melhorLucro(precos) {
  // devolva o maior lucro, ou 0
}`,
    casos: [
      { entrada: [[7, 1, 5, 3, 6, 4]], esperado: 5 },
      { entrada: [[7, 6, 4, 3, 1]], esperado: 0 },
      { entrada: [[2, 4, 1]], esperado: 2 },
      { entrada: [[1]], esperado: 0, oculto: true },
      { entrada: [[3, 3, 3, 3]], esperado: 0, oculto: true },
      // Vale e volta: o melhor par não é o menor com o maior do vetor.
      { entrada: [[2, 1, 2, 1, 0, 1, 2]], esperado: 2, oculto: true },
      // O maior lucro está no fim, depois de uma queda longa.
      { entrada: [[5, 4, 3, 2, 1, 10]], esperado: 9, oculto: true },
    ],
    comparador: 'exato',
    solucao: `function melhorLucro(precos) {
  let menor = Infinity;
  let lucro = 0;
  for (const preco of precos) {
    if (preco < menor) menor = preco;
    else if (preco - menor > lucro) lucro = preco - menor;
  }
  return lucro;
}`,
    dica: 'Guarde o menor preço até aqui: cada dia responde "e se eu vendesse hoje?".',
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'maior-substring',
    numero: 3,
    titulo: 'Maior substring sem repetir',
    dificuldade: 'medio',
    tags: ['janela deslizante', 'hash map'],
    enunciado:
      'Devolva o tamanho da maior substring de `s` sem nenhum caractere repetido.',
    funcao: 'maiorSubstring',
    assinatura: `function maiorSubstring(s) {
  // devolva o tamanho da maior janela sem repetição
}`,
    casos: [
      { entrada: ['abcabcbb'], esperado: 3 },
      { entrada: ['bbbbb'], esperado: 1 },
      { entrada: ['pwwkew'], esperado: 3 },
      { entrada: [''], esperado: 0, oculto: true },
      { entrada: ['abba'], esperado: 2, oculto: true },
      { entrada: ['dvdf'], esperado: 3, oculto: true },
    ],
    comparador: 'exato',
    solucao: `function maiorSubstring(s) {
  const ultimo = new Map();
  let inicio = 0;
  let maior = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (ultimo.has(c) && ultimo.get(c) >= inicio) inicio = ultimo.get(c) + 1;
    ultimo.set(c, i);
    maior = Math.max(maior, i - inicio + 1);
  }
  return maior;
}`,
    dica: 'A esquerda da janela pula para depois da ocorrência anterior — nunca volta.',
    estruturaDaSolucao: { classe: 'mapa', confianca: 0.95 },
  },
  {
    id: 'anagramas',
    numero: 49,
    titulo: 'Agrupar anagramas',
    dificuldade: 'medio',
    tags: ['hash map', 'chave canônica'],
    enunciado:
      'Agrupe as palavras que são anagramas entre si. A ordem dos grupos e das palavras dentro de cada grupo não importa.',
    funcao: 'agruparAnagramas',
    assinatura: `function agruparAnagramas(palavras) {
  // devolva uma lista de grupos, ex.: [["ovo","voo"],["sol"]]
}`,
    casos: [
      {
        entrada: [['ovo', 'voo', 'sol', 'los', 'amor', 'roma']],
        esperado: [
          ['ovo', 'voo'],
          ['sol', 'los'],
          ['amor', 'roma'],
        ],
      },
      { entrada: [['']], esperado: [['']] },
      { entrada: [['a']], esperado: [['a']] },
      {
        entrada: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']],
        esperado: [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']],
        oculto: true,
      },
      // Lista vazia: o acumulador tem que nascer vazio, não quebrar.
      { entrada: [[]], esperado: [], oculto: true },
      // Três do mesmo grupo e um sozinho, com letras que não se repetem.
      {
        entrada: [['abc', 'bca', 'cab', 'xyz']],
        esperado: [['abc', 'bca', 'cab'], ['xyz']],
        oculto: true,
      },
      // Palavras idênticas: cada uma entra no grupo, nenhuma é descartada.
      { entrada: [['aa', 'aa', 'aa']], esperado: [['aa', 'aa', 'aa']], oculto: true },
    ],
    comparador: 'conjunto',
    solucao: `function agruparAnagramas(palavras) {
  const grupos = new Map();
  for (const palavra of palavras) {
    const chave = palavra.split('').sort().join('');
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(palavra);
  }
  return [...grupos.values()];
}`,
    dica: 'Anagramas têm as mesmas letras: a palavra ordenada é a chave do grupo.',
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'moedas',
    numero: 322,
    titulo: 'Troco mínimo',
    dificuldade: 'dificil',
    tags: ['programação dinâmica'],
    enunciado:
      'Dadas as moedas disponíveis e um valor, devolva o menor número de moedas que soma exatamente esse valor. Impossível, devolva -1.',
    funcao: 'moedas',
    assinatura: `function moedas(moedas, alvo) {
  // devolva o menor número de moedas, ou -1
}`,
    casos: [
      { entrada: [[1, 3, 4], 6], esperado: 2 },
      { entrada: [[1, 2, 5], 11], esperado: 3 },
      { entrada: [[2], 3], esperado: -1 },
      { entrada: [[1], 0], esperado: 0, oculto: true },
      { entrada: [[186, 419, 83, 408], 6249], esperado: 20, oculto: true },
      // Alvo menor que a menor moeda: impossível, e não é zero.
      { entrada: [[2, 5, 10], 1], esperado: -1, oculto: true },
      // Guloso erra aqui se o conjunto não for canônico; este é canônico e
      // dá 25+5 — serve de contraste com o caso [1,3,4] lá em cima.
      { entrada: [[1, 5, 10, 25], 30], esperado: 2, oculto: true },
    ],
    comparador: 'exato',
    solucao: `function moedas(moedas, alvo) {
  const dp = new Array(alvo + 1).fill(Infinity);
  dp[0] = 0;
  for (let valor = 1; valor <= alvo; valor++) {
    for (const moeda of moedas) {
      if (moeda <= valor) dp[valor] = Math.min(dp[valor], dp[valor - moeda] + 1);
    }
  }
  return dp[alvo] === Infinity ? -1 : dp[alvo];
}`,
    dica: 'Guloso falha: com {1,3,4} e alvo 6, pegar 4 primeiro dá 3 moedas em vez de 2.',
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'ilhas',
    numero: 200,
    titulo: 'Número de ilhas',
    dificuldade: 'dificil',
    tags: ['grafo', 'busca', 'matriz'],
    enunciado:
      'Conte as ilhas numa grade de `1` (terra) e `0` (água). Uma ilha é um grupo de terras conectadas na horizontal ou vertical.',
    funcao: 'numeroDeIlhas',
    assinatura: `function numeroDeIlhas(grade) {
  // devolva quantas ilhas existem
}`,
    casos: [
      {
        entrada: [
          [
            [1, 1, 0, 0],
            [1, 1, 0, 0],
            [0, 0, 1, 0],
            [0, 0, 0, 1],
          ],
        ],
        esperado: 3,
      },
      { entrada: [[[0, 0], [0, 0]]], esperado: 0 },
      { entrada: [[[1, 0, 1, 0, 1]]], esperado: 3 },
      {
        entrada: [
          [
            [1, 1, 1],
            [0, 1, 0],
            [1, 1, 1],
          ],
        ],
        esperado: 1,
        oculto: true,
      },
      // Uma célula só, e nenhuma: as duas bordas da grade mínima.
      { entrada: [[[1]]], esperado: 1, oculto: true },
      { entrada: [[[0]]], esperado: 0, oculto: true },
      /**
       * A diagonal **não** liga.
       *
       * É o defeito clássico deste problema: quem varre os oito vizinhos em
       * vez de quatro responde 1 aqui, e passa em todos os outros casos. Sem
       * este caso, a solução errada é aprovada.
       */
      { entrada: [[[1, 0], [0, 1]]], esperado: 2, oculto: true },
    ],
    comparador: 'exato',
    solucao: `function numeroDeIlhas(grade) {
  const linhas = grade.length;
  const colunas = linhas > 0 ? grade[0].length : 0;
  const visto = grade.map((linha) => linha.map(() => false));
  let ilhas = 0;

  const afundar = (i, j) => {
    const pilha = [[i, j]];
    while (pilha.length > 0) {
      const [y, x] = pilha.pop();
      if (y < 0 || x < 0 || y >= linhas || x >= colunas) continue;
      if (visto[y][x] || grade[y][x] === 0) continue;
      visto[y][x] = true;
      pilha.push([y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]);
    }
  };

  for (let i = 0; i < linhas; i++) {
    for (let j = 0; j < colunas; j++) {
      if (grade[i][j] === 1 && !visto[i][j]) {
        ilhas++;
        afundar(i, j);
      }
    }
  }
  return ilhas;
}`,
    dica: 'Ao achar terra nova, afunde a ilha inteira: o contador sobe uma vez por componente.',
    estruturaDaSolucao: { classe: 'matriz', confianca: 0.95 },
  },
];

export function desafiosPorDificuldade(dificuldade: Dificuldade): readonly DesafioDeCodigo[] {
  return DESAFIOS.filter((d) => d.dificuldade === dificuldade);
}
