/**
 * Desafios de código — a competição de verdade.
 *
 * A diferença entre este arquivo e `problemas.ts` é a diferença entre
 * **decidir** e **construir**. A pergunta de decisão cobra a escolha da
 * estrutura em trinta segundos; aqui a pessoa escreve o algoritmo e ele roda
 * contra casos de teste. As duas coisas convivem numa partida porque medem
 * habilidades diferentes: uma é leitura de problema, a outra é execução.
 *
 * **Aqui mora só o que o aluno pode ver.** Os casos ocultos e a solução de
 * referência moram em `apps/api/src/CBLeague.Api/Dados/`: tudo que está neste
 * pacote vai para o bundle do navegador, e um caso oculto que viaja no bundle
 * deixa de ser oculto (PR03, ADR-018). O juiz da API é quem corrige; a solução
 * de referência chega sob demanda, pelo endpoint de gabarito.
 */

/**
 * Mora aqui porque aqui é o único lugar que atribui dificuldade a alguma coisa.
 * Antes vivia no catálogo de quizzes; o catálogo morreu junto com a "decisão
 * rápida" (SPEC-002) e a dificuldade ficou de pé, agora como propriedade do
 * desafio de código.
 */
export type Dificuldade = 'facil' | 'medio' | 'dificil';

export type Comparador = 'exato' | 'conjunto';

type Escalar = 'int' | 'double' | 'bool' | 'string';

/**
 * O tipo de um parâmetro ou do retorno, num vocabulário que as seis linguagens
 * escrevem: um escalar e até duas listas em volta dele.
 *
 * É declarado, não inferido dos casos, porque é o **contrato** entre a tela e
 * o juiz: o esqueleto que a tela gera em C, Java ou C# e o `main` que o juiz
 * monta em volta do código do aluno saem do mesmo texto. Inferir dos casos
 * visíveis daria uma assinatura e, dos ocultos, outra. O juiz guarda uma cópia
 * em `apps/api/.../Dados/` e `test/desafios-privados.test.ts` cobra que batam.
 */
export type TipoDeValor = Escalar | `${Escalar}[]` | `${Escalar}[][]`;

export interface Parametro {
  readonly nome: string;
  readonly tipo: TipoDeValor;
}

export interface CasoDeTeste {
  readonly entrada: readonly unknown[];
  readonly esperado: unknown;
  /** Caso escondido. Só existe no lado do servidor; no pacote público a marca não aparece. */
  readonly oculto?: boolean;
}

/**
 * A complexidade da melhor solução conhecida — a régua com que a avaliação por
 * IA compara a solução do aluno, como o LeetCode faz.
 *
 * Escrita à mão por quem escreveu o desafio, e não perguntada ao modelo: o
 * "deveria ser" é dado do exercício, não opinião. É pública de propósito —
 * dizer que existe solução O(n) é a mesma informação que a `dica` já dá.
 */
export interface ComplexidadeIdeal {
  readonly tempo: string;
  readonly espaco: string;
  /** O que cada letra significa, porque "O(m·a)" sozinho não diz nada. */
  readonly variaveis: string;
  /** A ideia que chega lá, em uma frase — nunca o código. */
  readonly abordagem: string;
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
  readonly parametros: readonly Parametro[];
  readonly retorno: TipoDeValor;
  /** O que já vem escrito no editor. */
  readonly assinatura: string;
  /** Só os casos visíveis. Os ocultos moram no servidor. */
  readonly casos: readonly CasoDeTeste[];
  /**
   * Quantos casos o juiz roda, visíveis e ocultos. É o que a partida pontua:
   * a conta de casos não pode depender de ter os ocultos em mãos.
   * `test/desafios-privados.test.ts` prova que bate com o dado privado.
   */
  readonly totalDeCasos: number;
  /**
   * `exato` compara com igualdade profunda; `conjunto` ignora a ordem — usado
   * quando o problema aceita qualquer ordem de saída, e cobrar ordem seria
   * reprovar uma resposta certa.
   */
  readonly comparador: Comparador;
  readonly dica: string;
  readonly complexidadeIdeal: ComplexidadeIdeal;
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
    parametros: [{ nome: 'nums', tipo: 'int[]' }, { nome: 'alvo', tipo: 'int' }],
    retorno: 'int[]',
    assinatura: `function duasSomas(nums, alvo) {
  // devolva [i, j] com nums[i] + nums[j] === alvo
}`,
    casos: [
      { entrada: [[2, 7, 11, 15], 9], esperado: [0, 1] },
      { entrada: [[3, 2, 4], 6], esperado: [1, 2] },
      { entrada: [[3, 3], 6], esperado: [0, 1] },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: 'Guarde o que já passou num Map: o complemento vira consulta O(1).',
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(n)',
      variaveis: 'n = tamanho de nums',
      abordagem: 'uma passada guardando num hash map o índice de cada número já visto',
    },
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
    parametros: [{ nome: 's', tipo: 'string' }],
    retorno: 'bool',
    assinatura: `function estaBalanceado(s) {
  // devolva true ou false
}`,
    casos: [
      { entrada: ['()'], esperado: true },
      { entrada: ['()[]{}'], esperado: true },
      { entrada: ['(]'], esperado: false },
      { entrada: ['([)]'], esperado: false },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: 'O último que abriu é o primeiro que fecha — isso é uma pilha.',
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(n)',
      variaveis: 'n = tamanho de s',
      abordagem: 'uma pilha com as aberturas ainda sem fechamento',
    },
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
    parametros: [{ nome: 'precos', tipo: 'int[]' }],
    retorno: 'int',
    assinatura: `function melhorLucro(precos) {
  // devolva o maior lucro, ou 0
}`,
    casos: [
      { entrada: [[7, 1, 5, 3, 6, 4]], esperado: 5 },
      { entrada: [[7, 6, 4, 3, 1]], esperado: 0 },
      { entrada: [[2, 4, 1]], esperado: 2 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: 'Guarde o menor preço até aqui: cada dia responde "e se eu vendesse hoje?".',
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: 'n = número de dias',
      abordagem: 'uma passada guardando o menor preço visto até agora',
    },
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
    parametros: [{ nome: 's', tipo: 'string' }],
    retorno: 'int',
    assinatura: `function maiorSubstring(s) {
  // devolva o tamanho da maior janela sem repetição
}`,
    casos: [
      { entrada: ['abcabcbb'], esperado: 3 },
      { entrada: ['bbbbb'], esperado: 1 },
      { entrada: ['pwwkew'], esperado: 3 },
    ],
    totalDeCasos: 6,
    comparador: 'exato',
    dica: 'A esquerda da janela pula para depois da ocorrência anterior — nunca volta.',
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(min(n, k))',
      variaveis: 'n = tamanho de s, k = tamanho do alfabeto',
      abordagem: 'janela deslizante com a última posição de cada caractere',
    },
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
    parametros: [{ nome: 'palavras', tipo: 'string[]' }],
    retorno: 'string[][]',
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
    ],
    totalDeCasos: 7,
    comparador: 'conjunto',
    dica: 'Anagramas têm as mesmas letras: a palavra ordenada é a chave do grupo.',
    complexidadeIdeal: {
      tempo: 'O(n·k log k)',
      espaco: 'O(n·k)',
      variaveis: 'n = número de palavras, k = tamanho da maior palavra',
      abordagem: 'agrupar num hash map pela chave canônica (as letras ordenadas)',
    },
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
    parametros: [{ nome: 'moedas', tipo: 'int[]' }, { nome: 'alvo', tipo: 'int' }],
    retorno: 'int',
    assinatura: `function moedas(moedas, alvo) {
  // devolva o menor número de moedas, ou -1
}`,
    casos: [
      { entrada: [[1, 3, 4], 6], esperado: 2 },
      { entrada: [[1, 2, 5], 11], esperado: 3 },
      { entrada: [[2], 3], esperado: -1 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: 'Guloso falha: com {1,3,4} e alvo 6, pegar 4 primeiro dá 3 moedas em vez de 2.',
    complexidadeIdeal: {
      tempo: 'O(m·a)',
      espaco: 'O(a)',
      variaveis: 'm = número de moedas, a = alvo',
      abordagem: 'programação dinâmica de baixo para cima: o mínimo de moedas para cada valor de 0 até o alvo',
    },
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
    parametros: [{ nome: 'grade', tipo: 'int[][]' }],
    retorno: 'int',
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
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: 'Ao achar terra nova, afunde a ilha inteira: o contador sobe uma vez por componente.',
    complexidadeIdeal: {
      tempo: 'O(l·c)',
      espaco: 'O(l·c)',
      variaveis: 'l = linhas, c = colunas da grade',
      abordagem: 'percorrer a grade e, a cada terra nova, afundar a ilha inteira com DFS ou BFS',
    },
    estruturaDaSolucao: { classe: 'matriz', confianca: 0.95 },
  },
];

export function desafiosPorDificuldade(dificuldade: Dificuldade): readonly DesafioDeCodigo[] {
  return DESAFIOS.filter((d) => d.dificuldade === dificuldade);
}
