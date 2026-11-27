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
  /**
   * O texto do problema, no formato do LeetCode. Marcação mínima, lida por
   * `Enunciado.tsx`: `código` entre crases, **negrito**, parágrafos separados
   * por linha em branco e linhas começando com "- " viram lista.
   */
  readonly enunciado: string;
  /**
   * Uma explicação por caso visível, na mesma ordem (`null` quando o exemplo
   * se explica sozinho) — o "Explanation" de cada exemplo do LeetCode.
   */
  readonly explicacoes: readonly (string | null)[];
  /**
   * As restrições da entrada. Valem para **todos** os casos, ocultos
   * inclusive — `test/desafios-privados.test.ts` não as confere uma a uma,
   * então quem muda um caso confere aqui.
   */
  readonly restricoes: readonly string[];
  /** O "Follow-up" do LeetCode: o desafio por cima do desafio. */
  readonly acompanhamento?: string;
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
      "Dado um vetor de inteiros `nums` e um inteiro `alvo`, devolva **os índices dos dois números** cuja soma é `alvo`.\n\nCada entrada tem **exatamente uma solução**, e o mesmo elemento não pode ser usado duas vezes. Devolva os índices em ordem crescente.",
    explicacoes: [
      "`nums[0] + nums[1] == 9`, então a resposta é `[0, 1]`.",
      "`nums[1] + nums[2] == 6`.",
      "Os dois `3` somam `6`; cada um é usado uma vez só.",
    ],
    restricoes: [
      "`2 <= nums.length <= 10⁴`",
      "`-10⁹ <= nums[i] <= 10⁹`",
      "`-10⁹ <= alvo <= 10⁹`",
      "Existe exatamente uma resposta válida.",
    ],
    acompanhamento: "Dá para chegar a uma solução com complexidade de tempo menor que `O(n²)`?",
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
      "Dada uma string `s` só com os caracteres `(`, `)`, `[`, `]`, `{` e `}`, decida se ela é **válida**.\n\nUma string é válida quando:\n- toda abertura é fechada por um colchete **do mesmo tipo**;\n- as aberturas são fechadas **na ordem certa**;\n- todo fechamento tem uma abertura correspondente do mesmo tipo.\n\nA string vazia é válida.",
    explicacoes: [
      null,
      "Cada par abre e fecha em seguida.",
      "O `(` é fechado por `]`, que é de outro tipo.",
      "Os tipos batem, mas o `[` abre depois do `(` e fecha depois dele também — a ordem está errada.",
    ],
    restricoes: [
      "`0 <= s.length <= 10⁴`",
      "`s` contém apenas `()[]{}`.",
    ],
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
      "Você recebe um vetor `precos` em que `precos[i]` é o preço de uma ação no dia `i`.\n\nVocê quer maximizar o lucro escolhendo **um único dia** para comprar a ação e **um dia diferente, no futuro**, para vendê-la.\n\nDevolva o maior lucro possível com essa transação. Se não houver como lucrar, devolva `0`.",
    explicacoes: [
      "Compre no dia 1 (preço `1`) e venda no dia 4 (preço `6`): lucro `6 - 1 = 5`. Comprar no dia 1 e vender no dia 0 não vale — a venda tem que vir depois da compra.",
      "Os preços só caem: nenhuma transação dá lucro, então a resposta é `0`.",
      "Compre no dia 0 (preço `2`) e venda no dia 1 (preço `4`).",
    ],
    restricoes: [
      "`1 <= precos.length <= 10⁵`",
      "`0 <= precos[i] <= 10⁴`",
    ],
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
      "Dada uma string `s`, devolva o tamanho da **maior substring sem caracteres repetidos**.\n\nUma substring é uma sequência **contínua** de caracteres dentro da string.",
    explicacoes: [
      "A resposta é `\"abc\"`, com tamanho `3`.",
      "A resposta é `\"b\"`, com tamanho `1`.",
      "A resposta é `\"wke\"`, com tamanho `3`. Repare que precisa ser substring: `\"pwke\"` é uma subsequência, não uma substring.",
    ],
    restricoes: [
      "`0 <= s.length <= 5 · 10⁴`",
      "`s` contém letras minúsculas.",
    ],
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
      "Dado um vetor de strings `palavras`, agrupe os **anagramas**. Você pode devolver os grupos — e as palavras dentro de cada grupo — em **qualquer ordem**.\n\nUm anagrama é uma palavra formada rearranjando todas as letras de outra, usando cada letra exatamente uma vez.",
    explicacoes: [
      "`\"ovo\"` e `\"voo\"` têm as mesmas letras; `\"sol\"` e `\"los\"` também; `\"amor\"` e `\"roma\"` também.",
      "A string vazia forma um grupo sozinha.",
      null,
    ],
    restricoes: [
      "`0 <= palavras.length <= 10⁴`",
      "`0 <= palavras[i].length <= 100`",
      "`palavras[i]` contém letras minúsculas.",
    ],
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
      "Você recebe um vetor `moedas` com os valores das moedas disponíveis e um inteiro `alvo` com o valor total a pagar.\n\nDevolva a **menor quantidade de moedas** que soma exatamente `alvo`. Se nenhuma combinação chegar a esse valor, devolva `-1`.\n\nVocê tem uma quantidade **infinita** de cada tipo de moeda.",
    explicacoes: [
      "`6 = 3 + 3`, com duas moedas. Pegar sempre a maior que cabe (`4 + 1 + 1`) usaria três.",
      "`11 = 5 + 5 + 1`.",
      "Só com moedas de `2` não dá para formar um valor ímpar.",
    ],
    restricoes: [
      "`1 <= moedas.length <= 12`",
      "`1 <= moedas[i] <= 10⁴`",
      "`0 <= alvo <= 10⁴`",
    ],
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
      "Dada uma grade `grade` de `l × c` em que `1` é terra e `0` é água, devolva o **número de ilhas**.\n\nUma ilha é cercada por água e formada ligando terras vizinhas na **horizontal ou na vertical** — diagonal não conta. Considere que as quatro bordas da grade são cercadas de água.",
    explicacoes: [
      "O bloco 2 × 2 no canto é uma ilha. As terras nas posições `(2, 2)` e `(3, 3)` só se tocam na diagonal, então são duas ilhas separadas.",
      "Só água.",
      "Três terras separadas por água.",
    ],
    restricoes: [
      "`l == grade.length`, `c == grade[i].length`",
      "`1 <= l, c <= 300`",
      "`grade[i][j]` é `0` ou `1`.",
    ],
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
  {
    id: 'contem-duplicado',
    numero: 217,
    titulo: "Contém duplicado",
    dificuldade: 'facil',
    tags: ["hash set", "array"],
    enunciado:
      "Dado um vetor de inteiros `nums`, devolva `true` se **algum valor aparece pelo menos duas vezes** no vetor, e `false` se todos os elementos são distintos.",
    explicacoes: [
      "O `1` aparece nos índices `0` e `3`.",
      "Todos os elementos são distintos.",
      null,
    ],
    restricoes: [
      "`1 <= nums.length <= 10⁵`",
      "`-10⁹ <= nums[i] <= 10⁹`",
    ],
    funcao: 'contemDuplicado',
    parametros: [{ nome: 'nums', tipo: 'int[]' }],
    retorno: 'bool',
    assinatura: `function contemDuplicado(nums) {
  // devolva true se algum valor se repete
}`,
    casos: [
      { entrada: [[1, 2, 3, 1]], esperado: true },
      { entrada: [[1, 2, 3, 4]], esperado: false },
      { entrada: [[1, 1, 1, 3, 3, 4, 3, 2, 4, 2]], esperado: true },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Um conjunto responde \"já vi este número?\" em O(1): basta parar no primeiro que já estiver lá.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(n)',
      variaveis: "n = tamanho de nums",
      abordagem: "uma passada guardando num conjunto (hash set) os números já vistos",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'busca-binaria',
    numero: 704,
    titulo: "Busca binária",
    dificuldade: 'facil',
    tags: ["busca binária", "array"],
    enunciado:
      "Dado um vetor de inteiros `nums` **ordenado em ordem crescente** e um inteiro `alvo`, devolva o índice de `alvo` em `nums`. Se ele não estiver no vetor, devolva `-1`.\n\nA solução precisa ter complexidade de tempo `O(log n)`.",
    explicacoes: [
      "O `9` está no índice `4`.",
      "O `2` não está no vetor, então a resposta é `-1`.",
      null,
    ],
    restricoes: [
      "`1 <= nums.length <= 10⁴`",
      "`-10⁴ < nums[i], alvo < 10⁴`",
      "Todos os elementos de `nums` são distintos.",
      "`nums` está ordenado em ordem crescente.",
    ],
    funcao: 'busca',
    parametros: [{ nome: 'nums', tipo: 'int[]' }, { nome: 'alvo', tipo: 'int' }],
    retorno: 'int',
    assinatura: `function busca(nums, alvo) {
  // devolva o índice de alvo, ou -1
}`,
    casos: [
      { entrada: [[-1, 0, 3, 5, 9, 12], 9], esperado: 4 },
      { entrada: [[-1, 0, 3, 5, 9, 12], 2], esperado: -1 },
      { entrada: [[5], 5], esperado: 0 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Compare com o elemento do meio: se ele é menor que o alvo, a metade da esquerda inteira pode ser descartada.",
    complexidadeIdeal: {
      tempo: 'O(log n)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de nums",
      abordagem: "dividir o intervalo de busca ao meio a cada comparação",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'escadas',
    numero: 70,
    titulo: "Subir escadas",
    dificuldade: 'facil',
    tags: ["programação dinâmica", "recursão"],
    enunciado:
      "Você está subindo uma escada de `n` degraus. A cada passo, pode subir **1 ou 2 degraus**.\n\nDe quantas **maneiras distintas** você consegue chegar ao topo?",
    explicacoes: [
      "Duas maneiras: `1 + 1` e `2`.",
      "Três maneiras: `1 + 1 + 1`, `1 + 2` e `2 + 1`.",
      "Oito maneiras. Repare que a resposta para `n` é a soma das respostas para `n - 1` e `n - 2`.",
    ],
    restricoes: [
      "`1 <= n <= 45`",
    ],
    funcao: 'subirEscada',
    parametros: [{ nome: 'n', tipo: 'int' }],
    retorno: 'int',
    assinatura: `function subirEscada(n) {
  // devolva o número de maneiras de chegar ao degrau n
}`,
    casos: [
      { entrada: [2], esperado: 2 },
      { entrada: [3], esperado: 3 },
      { entrada: [5], esperado: 8 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Para chegar ao degrau n, o último passo veio do degrau n − 1 ou do n − 2. Guardar as duas últimas respostas basta.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = número de degraus",
      abordagem: "programação dinâmica guardando só as respostas dos dois degraus anteriores",
    },
    estruturaDaSolucao: { classe: 'mapa', confianca: 0.95 },
  },
  {
    id: 'maior-soma',
    numero: 53,
    titulo: "Maior soma de subvetor",
    dificuldade: 'medio',
    tags: ["programação dinâmica", "array"],
    enunciado:
      "Dado um vetor de inteiros `nums`, encontre o **subvetor** (uma sequência contínua, não vazia) com a **maior soma** e devolva essa soma.",
    explicacoes: [
      "O subvetor `[4, -1, 2, 1]` tem a maior soma: `6`.",
      "O único subvetor é `[1]`.",
      "O vetor inteiro, `[5, 4, -1, 7, 8]`, tem soma `23`.",
    ],
    restricoes: [
      "`1 <= nums.length <= 10⁵`",
      "`-10⁴ <= nums[i] <= 10⁴`",
    ],
    acompanhamento: "Se você encontrou a solução `O(n)`, tente também a de divisão e conquista, que é mais sutil.",
    funcao: 'maiorSoma',
    parametros: [{ nome: 'nums', tipo: 'int[]' }],
    retorno: 'int',
    assinatura: `function maiorSoma(nums) {
  // devolva a maior soma de um subvetor contínuo
}`,
    casos: [
      { entrada: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], esperado: 6 },
      { entrada: [[1]], esperado: 1 },
      { entrada: [[5, 4, -1, 7, 8]], esperado: 23 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Em cada posição, ou o melhor subvetor que termina ali continua o anterior, ou começa de novo nela — o que for maior.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de nums",
      abordagem: "algoritmo de Kadane: a melhor soma terminando em cada posição, numa passada",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'produto-exceto-si',
    numero: 238,
    titulo: "Produto do vetor exceto o próprio",
    dificuldade: 'medio',
    tags: ["prefixo", "array"],
    enunciado:
      "Dado um vetor de inteiros `nums`, devolva um vetor `resposta` em que `resposta[i]` é o **produto de todos os elementos de `nums` exceto `nums[i]`**.\n\nO produto de qualquer prefixo ou sufixo de `nums` cabe num inteiro de 32 bits.\n\nResolva em `O(n)` e **sem usar divisão**.",
    explicacoes: [
      "`resposta[0] = 2 · 3 · 4 = 24`, `resposta[1] = 1 · 3 · 4 = 12`, e assim por diante.",
      "Só a posição do `0` tem produto diferente de zero: `-1 · 1 · -3 · 3 = 9`.",
      null,
    ],
    restricoes: [
      "`2 <= nums.length <= 10⁵`",
      "`-30 <= nums[i] <= 30`",
      "O produto de qualquer prefixo ou sufixo de `nums` cabe em 32 bits.",
    ],
    acompanhamento: "Dá para resolver com `O(1)` de espaço extra? (O vetor de resposta não conta.)",
    funcao: 'produtoExcetoSi',
    parametros: [{ nome: 'nums', tipo: 'int[]' }],
    retorno: 'int[]',
    assinatura: `function produtoExcetoSi(nums) {
  // devolva o vetor de produtos, sem usar divisão
}`,
    casos: [
      { entrada: [[1, 2, 3, 4]], esperado: [24, 12, 8, 6] },
      { entrada: [[-1, 1, 0, -3, 3]], esperado: [0, 0, 9, 0, 0] },
      { entrada: [[2, 3]], esperado: [3, 2] },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "O produto exceto nums[i] é (produto de tudo à esquerda) × (produto de tudo à direita). Duas passadas calculam os dois.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de nums; o vetor de resposta não conta como espaço extra",
      abordagem: "produtos de prefixo numa passada e de sufixo na volta, no próprio vetor de resposta",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'mesclar-intervalos',
    numero: 56,
    titulo: "Mesclar intervalos",
    dificuldade: 'medio',
    tags: ["ordenação", "intervalos"],
    enunciado:
      "Dado um vetor `intervalos` em que `intervalos[i] = [inicio, fim]`, **mescle todos os intervalos que se sobrepõem** e devolva o vetor dos intervalos resultantes, que cobrem exatamente os mesmos pontos.\n\nDevolva os intervalos em **ordem crescente de início**. Dois intervalos que se tocam, como `[1, 4]` e `[4, 5]`, se sobrepõem.",
    explicacoes: [
      "`[1, 3]` e `[2, 6]` se sobrepõem e viram `[1, 6]`.",
      "`[1, 4]` e `[4, 5]` se tocam no `4`.",
      "A entrada não vem ordenada: `[1, 4]` e `[4, 7]` viram `[1, 7]`.",
    ],
    restricoes: [
      "`1 <= intervalos.length <= 10⁴`",
      "`intervalos[i].length == 2`",
      "`0 <= inicio <= fim <= 10⁴`",
    ],
    funcao: 'mesclarIntervalos',
    parametros: [{ nome: 'intervalos', tipo: 'int[][]' }],
    retorno: 'int[][]',
    assinatura: `function mesclarIntervalos(intervalos) {
  // devolva os intervalos mesclados, em ordem de início
}`,
    casos: [
      { entrada: [[[1, 3], [2, 6], [8, 10], [15, 18]]], esperado: [[1, 6], [8, 10], [15, 18]] },
      { entrada: [[[1, 4], [4, 5]]], esperado: [[1, 5]] },
      { entrada: [[[4, 7], [1, 4]]], esperado: [[1, 7]] },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Ordenando pelo início, todo intervalo que se sobrepõe ao último mesclado aparece logo em seguida.",
    complexidadeIdeal: {
      tempo: 'O(n log n)',
      espaco: 'O(n)',
      variaveis: "n = número de intervalos",
      abordagem: "ordenar pelo início e varrer, estendendo o último intervalo enquanto houver sobreposição",
    },
    estruturaDaSolucao: { classe: 'matriz', confianca: 0.95 },
  },
  {
    id: 'palindromo-valido',
    numero: 125,
    titulo: "Palíndromo válido",
    dificuldade: 'facil',
    tags: ["dois ponteiros", "string"],
    enunciado:
      "Uma frase é um **palíndromo** se, depois de passar todas as letras maiúsculas para minúsculas e remover tudo o que não é letra nem dígito, ela se lê igual de trás para frente.\n\nDada uma string `s`, devolva `true` se ela é um palíndromo e `false` caso contrário.",
    explicacoes: [
      "Sem espaços e pontuação, fica `\"amanaplanacanalpanama\"`, que é um palíndromo.",
      "`\"raceacar\"` não é um palíndromo.",
      "Sem os caracteres que não são letra nem dígito, `s` vira a string vazia, que se lê igual nos dois sentidos.",
    ],
    restricoes: [
      "`1 <= s.length <= 2 · 10⁵`",
      "`s` contém apenas caracteres ASCII imprimíveis.",
    ],
    funcao: 'ehPalindromo',
    parametros: [{ nome: 's', tipo: 'string' }],
    retorno: 'bool',
    assinatura: `function ehPalindromo(s) {
  // devolva true se s é um palíndromo, ignorando o que não é letra nem dígito
}`,
    casos: [
      { entrada: ["A man, a plan, a canal: Panama"], esperado: true },
      { entrada: ["race a car"], esperado: false },
      { entrada: [" "], esperado: true },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Dois ponteiros, um em cada ponta, andando para o meio e pulando o que não é letra nem dígito: nada de montar uma string nova.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de s",
      abordagem: "dois ponteiros vindo das pontas, pulando o que não é letra nem dígito",
    },
    estruturaDaSolucao: { classe: 'mapa', confianca: 0.95 },
  },
  {
    id: 'anagrama-valido',
    numero: 242,
    titulo: "Anagrama válido",
    dificuldade: 'facil',
    tags: ["hash map", "string", "ordenação"],
    enunciado:
      "Dadas duas strings `s` e `t`, devolva `true` se `t` é um **anagrama** de `s`, e `false` caso contrário.\n\nUm anagrama é uma palavra formada rearranjando todas as letras de outra, usando cada letra exatamente uma vez.",
    explicacoes: [
      "As duas têm três `a`, um `n`, um `g`, um `r` e um `m`.",
      "`s` tem um `t` que `t` não tem.",
      "`\"roma\"` usa exatamente as letras de `\"amor\"`.",
    ],
    restricoes: [
      "`0 <= s.length, t.length <= 5 · 10⁴`",
      "`s` e `t` contêm letras minúsculas.",
    ],
    acompanhamento: "E se as entradas tivessem caracteres Unicode? Como você adaptaria a solução?",
    funcao: 'ehAnagrama',
    parametros: [{ nome: 's', tipo: 'string' }, { nome: 't', tipo: 'string' }],
    retorno: 'bool',
    assinatura: `function ehAnagrama(s, t) {
  // devolva true se t é um anagrama de s
}`,
    casos: [
      { entrada: ["anagram", "nagaram"], esperado: true },
      { entrada: ["rat", "car"], esperado: false },
      { entrada: ["amor", "roma"], esperado: true },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Conte quantas vezes cada letra aparece em s e desconte com as letras de t: se algum contador ficar negativo, não é anagrama.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de s; o alfabeto é fixo, então a contagem de letras ocupa espaço constante",
      abordagem: "contar as letras de s e descontar as de t",
    },
    estruturaDaSolucao: { classe: 'mapa', confianca: 0.95 },
  },
  {
    id: 'mover-zeros',
    numero: 283,
    titulo: "Mover zeros",
    dificuldade: 'facil',
    tags: ["dois ponteiros", "array"],
    enunciado:
      "Dado um vetor de inteiros `nums`, mova todos os `0` para o **fim**, mantendo a **ordem relativa** dos elementos diferentes de zero, e devolva o vetor.\n\nFaça isso **no próprio vetor**, sem criar uma cópia.",
    explicacoes: [
      "Os não nulos `1, 3, 12` mantêm a ordem; os dois zeros vão para o fim.",
      null,
      "Não há zeros: o vetor não muda.",
    ],
    restricoes: [
      "`1 <= nums.length <= 10⁴`",
      "`-2³¹ <= nums[i] <= 2³¹ - 1`",
    ],
    acompanhamento: "Dá para minimizar o número total de escritas no vetor?",
    funcao: 'moverZeros',
    parametros: [{ nome: 'nums', tipo: 'int[]' }],
    retorno: 'int[]',
    assinatura: `function moverZeros(nums) {
  // devolva nums com os zeros no fim, mantendo a ordem dos demais
}`,
    casos: [
      { entrada: [[0, 1, 0, 3, 12]], esperado: [1, 3, 12, 0, 0] },
      { entrada: [[0]], esperado: [0] },
      { entrada: [[1, 2, 3]], esperado: [1, 2, 3] },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Um índice de escrita: cada número diferente de zero é copiado para lá e o índice avança. Depois, o que sobrou no fim vira zero.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de nums",
      abordagem: "um ponteiro de escrita que compacta os não nulos e completa o fim com zeros",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'elemento-majoritario',
    numero: 169,
    titulo: "Elemento majoritário",
    dificuldade: 'facil',
    tags: ["contagem", "array"],
    enunciado:
      "Dado um vetor `nums` de tamanho `n`, devolva o **elemento majoritário**: o que aparece **mais de ⌊n / 2⌋ vezes**.\n\nO elemento majoritário sempre existe no vetor.",
    explicacoes: [
      "O `3` aparece 2 vezes em 3.",
      "O `2` aparece 4 vezes em 7.",
      null,
    ],
    restricoes: [
      "`n == nums.length`",
      "`1 <= n <= 5 · 10⁴`",
      "`-10⁹ <= nums[i] <= 10⁹`",
      "O elemento majoritário sempre existe.",
    ],
    acompanhamento: "Consegue resolver em tempo linear e com `O(1)` de espaço?",
    funcao: 'elementoMajoritario',
    parametros: [{ nome: 'nums', tipo: 'int[]' }],
    retorno: 'int',
    assinatura: `function elementoMajoritario(nums) {
  // devolva o elemento que aparece mais de n / 2 vezes
}`,
    casos: [
      { entrada: [[3, 2, 3]], esperado: 3 },
      { entrada: [[2, 2, 1, 1, 1, 2, 2]], esperado: 2 },
      { entrada: [[1]], esperado: 1 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Votação de Boyer-Moore: cada elemento igual ao candidato soma um voto, cada diferente tira um. A maioria sobrevive aos cancelamentos.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de nums",
      abordagem: "votação de Boyer-Moore: um candidato e um contador de votos",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'mais-agua',
    numero: 11,
    titulo: "Recipiente com mais água",
    dificuldade: 'medio',
    tags: ["dois ponteiros", "guloso", "array"],
    enunciado:
      "Você recebe um vetor `alturas` de tamanho `n`. Há `n` linhas verticais: a linha `i` vai do ponto `(i, 0)` ao ponto `(i, alturas[i])`.\n\nEscolha **duas linhas** que, junto com o eixo x, formem o recipiente que guarda **mais água**, e devolva essa quantidade.\n\nO recipiente não pode ser inclinado.",
    explicacoes: [
      "As linhas de altura `8` (índice 1) e `7` (índice 8) formam um recipiente de largura `7` e altura `min(8, 7) = 7`: área `49`.",
      null,
      "As duas pontas, de altura `4`, estão a uma distância `4`: área `16`.",
    ],
    restricoes: [
      "`n == alturas.length`",
      "`2 <= n <= 10⁵`",
      "`0 <= alturas[i] <= 10⁴`",
    ],
    funcao: 'maisAgua',
    parametros: [{ nome: 'alturas', tipo: 'int[]' }],
    retorno: 'int',
    assinatura: `function maisAgua(alturas) {
  // devolva a maior área entre duas linhas
}`,
    casos: [
      { entrada: [[1, 8, 6, 2, 5, 4, 8, 3, 7]], esperado: 49 },
      { entrada: [[1, 1]], esperado: 1 },
      { entrada: [[4, 3, 2, 1, 4]], esperado: 16 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Comece com as duas pontas (a maior largura). Mover a linha mais alta nunca ajuda: a altura continua limitada pela mais baixa. Então mova a mais baixa.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = número de linhas",
      abordagem: "dois ponteiros nas pontas, sempre movendo a linha mais baixa",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'soma-de-tres',
    numero: 15,
    titulo: "Soma de três",
    dificuldade: 'medio',
    tags: ["dois ponteiros", "ordenação", "array"],
    enunciado:
      "Dado um vetor de inteiros `nums`, devolva todos os **trios** `[nums[i], nums[j], nums[k]]` com `i`, `j` e `k` distintos e soma `0`.\n\nA resposta **não pode ter trios repetidos**. Os trios — e os números dentro de cada trio — podem vir em qualquer ordem.",
    explicacoes: [
      "`(-1) + 0 + 1 = 0` e `(-1) + (-1) + 2 = 0`. Outros índices formam os mesmos trios, que só entram uma vez.",
      "Nenhum trio soma `0`.",
      "O único trio possível soma `0`.",
    ],
    restricoes: [
      "`3 <= nums.length <= 3000`",
      "`-10⁵ <= nums[i] <= 10⁵`",
    ],
    funcao: 'somaDeTres',
    parametros: [{ nome: 'nums', tipo: 'int[]' }],
    retorno: 'int[][]',
    assinatura: `function somaDeTres(nums) {
  // devolva todos os trios distintos que somam 0
}`,
    casos: [
      { entrada: [[-1, 0, 1, 2, -1, -4]], esperado: [[-1, -1, 2], [-1, 0, 1]] },
      { entrada: [[0, 1, 1]], esperado: [] },
      { entrada: [[0, 0, 0]], esperado: [[0, 0, 0]] },
    ],
    totalDeCasos: 7,
    comparador: 'conjunto',
    dica: "Ordene. Fixando o primeiro número, achar os outros dois que completam a soma é o problema de dois ponteiros num vetor ordenado. Pule valores iguais para não repetir trios.",
    complexidadeIdeal: {
      tempo: 'O(n²)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de nums; sem contar a resposta nem a ordenação",
      abordagem: "ordenar e, para cada primeiro número, dois ponteiros no resto do vetor",
    },
    estruturaDaSolucao: { classe: 'matriz', confianca: 0.95 },
  },
  {
    id: 'roubo-de-casas',
    numero: 198,
    titulo: "Roubo de casas",
    dificuldade: 'medio',
    tags: ["programação dinâmica", "array"],
    enunciado:
      "Você vai roubar as casas de uma rua. Cada casa tem uma quantia de dinheiro, dada em `casas`. O único obstáculo: casas **vizinhas** têm alarmes ligados entre si, e roubar duas casas vizinhas na mesma noite chama a polícia.\n\nDevolva a **maior quantia** que dá para roubar sem chamar a polícia.",
    explicacoes: [
      "Roube as casas 0 e 2: `1 + 3 = 4`.",
      "Roube as casas 0, 2 e 4: `2 + 9 + 1 = 12`.",
      null,
    ],
    restricoes: [
      "`1 <= casas.length <= 100`",
      "`0 <= casas[i] <= 400`",
    ],
    funcao: 'roubar',
    parametros: [{ nome: 'casas', tipo: 'int[]' }],
    retorno: 'int',
    assinatura: `function roubar(casas) {
  // devolva a maior quantia sem roubar duas casas vizinhas
}`,
    casos: [
      { entrada: [[1, 2, 3, 1]], esperado: 4 },
      { entrada: [[2, 7, 9, 3, 1]], esperado: 12 },
      { entrada: [[5]], esperado: 5 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Para cada casa: ou você a rouba (e soma com o melhor até duas casas antes), ou pula (e fica com o melhor até a casa anterior).",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = número de casas",
      abordagem: "programação dinâmica guardando só o melhor até a casa anterior e até a de antes dela",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'busca-rotacionada',
    numero: 33,
    titulo: "Busca em vetor rotacionado",
    dificuldade: 'medio',
    tags: ["busca binária", "array"],
    enunciado:
      "Um vetor ordenado em ordem crescente, com valores **distintos**, foi **rotacionado** num ponto desconhecido: `[0, 1, 2, 4, 5, 6, 7]` pode ter virado `[4, 5, 6, 7, 0, 1, 2]`.\n\nDados esse vetor `nums` e um inteiro `alvo`, devolva o índice de `alvo` em `nums`, ou `-1` se ele não estiver no vetor.\n\nA solução precisa ter complexidade de tempo `O(log n)`.",
    explicacoes: [
      "O `0` está no índice `4`.",
      "O `3` não está no vetor.",
      null,
    ],
    restricoes: [
      "`1 <= nums.length <= 5000`",
      "`-10⁴ <= nums[i], alvo <= 10⁴`",
      "Todos os valores de `nums` são distintos.",
      "`nums` é um vetor crescente, possivelmente rotacionado.",
    ],
    funcao: 'buscaRotacionada',
    parametros: [{ nome: 'nums', tipo: 'int[]' }, { nome: 'alvo', tipo: 'int' }],
    retorno: 'int',
    assinatura: `function buscaRotacionada(nums, alvo) {
  // devolva o índice de alvo, ou -1, em O(log n)
}`,
    casos: [
      { entrada: [[4, 5, 6, 7, 0, 1, 2], 0], esperado: 4 },
      { entrada: [[4, 5, 6, 7, 0, 1, 2], 3], esperado: -1 },
      { entrada: [[1], 0], esperado: -1 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Em qualquer corte ao meio, pelo menos uma das metades está ordenada. Veja se o alvo cabe nela; se não, ele só pode estar na outra.",
    complexidadeIdeal: {
      tempo: 'O(log n)',
      espaco: 'O(1)',
      variaveis: "n = tamanho de nums",
      abordagem: "busca binária decidindo, a cada passo, qual metade está ordenada",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'agua-da-chuva',
    numero: 42,
    titulo: "Água da chuva",
    dificuldade: 'dificil',
    tags: ["dois ponteiros", "pilha", "array"],
    enunciado:
      "Você recebe `n` inteiros não negativos em `alturas`, que representam a altura de barras de largura `1` lado a lado.\n\nDevolva **quanta água da chuva** fica presa entre as barras depois que chove.",
    explicacoes: [
      "A água fica presa em seis células: entre as barras de altura `1`, `2` e `3`.",
      "Entre as barras de altura `4` e `5` cabem `2 + 4 + 1 + 2 = 9` unidades.",
      "As alturas só sobem: a água escorre toda.",
    ],
    restricoes: [
      "`n == alturas.length`",
      "`1 <= n <= 2 · 10⁴`",
      "`0 <= alturas[i] <= 10⁵`",
    ],
    funcao: 'aguaDaChuva',
    parametros: [{ nome: 'alturas', tipo: 'int[]' }],
    retorno: 'int',
    assinatura: `function aguaDaChuva(alturas) {
  // devolva quanta água fica presa entre as barras
}`,
    casos: [
      { entrada: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], esperado: 6 },
      { entrada: [[4, 2, 0, 3, 2, 5]], esperado: 9 },
      { entrada: [[1, 2, 3]], esperado: 0 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Sobre cada barra cabe min(maior à esquerda, maior à direita) − altura dela. Com dois ponteiros, o lado de menor máximo já sabe sua resposta.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(1)',
      variaveis: "n = número de barras",
      abordagem: "dois ponteiros guardando o maior de cada lado, avançando pelo lado de menor máximo",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'distancia-de-edicao',
    numero: 72,
    titulo: "Distância de edição",
    dificuldade: 'dificil',
    tags: ["programação dinâmica", "string"],
    enunciado:
      "Dadas duas strings `palavra1` e `palavra2`, devolva o **menor número de operações** para transformar `palavra1` em `palavra2`.\n\nAs operações permitidas são:\n- inserir um caractere;\n- remover um caractere;\n- substituir um caractere.",
    explicacoes: [
      "`horse` → `rorse` (troca `h` por `r`) → `rose` (remove `r`) → `ros` (remove `e`).",
      "Cinco operações: remove `t`, troca `i` por `e`, troca `n` por `x`, troca `n` por `c` e insere `u`.",
      "Três inserções.",
    ],
    restricoes: [
      "`0 <= palavra1.length, palavra2.length <= 500`",
      "`palavra1` e `palavra2` contêm letras minúsculas.",
    ],
    funcao: 'distanciaDeEdicao',
    parametros: [{ nome: 'palavra1', tipo: 'string' }, { nome: 'palavra2', tipo: 'string' }],
    retorno: 'int',
    assinatura: `function distanciaDeEdicao(palavra1, palavra2) {
  // devolva o menor número de inserções, remoções e trocas
}`,
    casos: [
      { entrada: ["horse", "ros"], esperado: 3 },
      { entrada: ["intention", "execution"], esperado: 5 },
      { entrada: ["", "abc"], esperado: 3 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "d(i, j) = distância entre os prefixos de tamanho i e j. Se os últimos caracteres são iguais, d(i, j) = d(i − 1, j − 1); senão, 1 + o menor entre inserir, remover e trocar.",
    complexidadeIdeal: {
      tempo: 'O(m·n)',
      espaco: 'O(min(m, n))',
      variaveis: "m = tamanho de palavra1, n = tamanho de palavra2",
      abordagem: "programação dinâmica sobre os prefixos, guardando só a linha anterior da tabela",
    },
    estruturaDaSolucao: { classe: 'mapa', confianca: 0.95 },
  },
  {
    id: 'prefixo-comum',
    numero: 14,
    titulo: "Maior prefixo comum",
    dificuldade: 'facil',
    tags: ["string", "array"],
    enunciado:
      "Escreva uma função que encontre o **maior prefixo comum** a todas as strings de `palavras`.\n\nSe não existir prefixo comum, devolva a string vazia `\"\"`.",
    explicacoes: [
      "As três começam com `fl`; na terceira letra, `flower` e `flow` têm `o` e `flight` tem `i`.",
      "Nenhuma letra inicial é igual em todas: `d`, `r` e `c`.",
      null,
    ],
    restricoes: [
      "`1 <= palavras.length <= 200`",
      "`0 <= palavras[i].length <= 200`",
      "`palavras[i]` contém só letras minúsculas.",
    ],
    funcao: 'prefixoComum',
    parametros: [{ nome: 'palavras', tipo: 'string[]' }],
    retorno: 'string',
    assinatura: `function prefixoComum(palavras) {
  // devolva o maior prefixo que todas as palavras compartilham
}`,
    casos: [
      { entrada: [["flower", "flow", "flight"]], esperado: "fl" },
      { entrada: [["dog", "racecar", "car"]], esperado: "" },
      { entrada: [["interspecies", "interstellar", "interstate"]], esperado: "inters" },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "O prefixo comum nunca é maior que a primeira palavra. Comece com ela inteira e vá cortando o fim até caber em cada uma das outras.",
    complexidadeIdeal: {
      tempo: 'O(S)',
      espaco: 'O(1)',
      variaveis: "S = soma dos tamanhos de todas as palavras",
      abordagem: "comparar coluna por coluna, parando no primeiro caractere que diverge ou na palavra mais curta",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'sequencia-consecutiva',
    numero: 128,
    titulo: "Maior sequência consecutiva",
    dificuldade: 'medio',
    tags: ["hash set", "array"],
    enunciado:
      "Dado um array de inteiros **não ordenado** `nums`, devolva o tamanho da **maior sequência de inteiros consecutivos** que dá para formar com os seus elementos.\n\nVocê precisa escrever um algoritmo que rode em tempo `O(n)`.",
    explicacoes: [
      "A maior sequência é `[1, 2, 3, 4]`, de tamanho 4.",
      "De `0` a `8`, todos aparecem: nove números.",
      "Repetidos não contam duas vezes: `[0, 1, 2]`.",
    ],
    restricoes: [
      "`0 <= nums.length <= 10⁵`",
      "`-10⁹ <= nums[i] <= 10⁹`",
    ],
    funcao: 'sequenciaConsecutiva',
    parametros: [{ nome: 'nums', tipo: 'int[]' }],
    retorno: 'int',
    assinatura: `function sequenciaConsecutiva(nums) {
  // devolva o tamanho da maior sequência de consecutivos
}`,
    casos: [
      { entrada: [[100, 4, 200, 1, 3, 2]], esperado: 4 },
      { entrada: [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]], esperado: 9 },
      { entrada: [[1, 0, 1, 2]], esperado: 3 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Ordenar resolve, mas custa O(n log n). Com todos os números num conjunto, só vale começar a contar a partir de um número x quando x − 1 não está lá.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(n)',
      variaveis: "n = tamanho de nums",
      abordagem: "conjunto com todos os números; só conta a partir de quem não tem antecessor",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'subarray-soma-k',
    numero: 560,
    titulo: "Subarrays com soma K",
    dificuldade: 'medio',
    tags: ["prefixo", "hash map", "array"],
    enunciado:
      "Dado um array de inteiros `nums` e um inteiro `k`, devolva **quantos subarrays** têm soma igual a `k`.\n\nUm subarray é uma sequência **contígua** e não vazia de elementos do array.",
    explicacoes: [
      "`[1, 1]` aparece duas vezes: nas posições 0–1 e 1–2.",
      "`[1, 2]` e `[3]`.",
      "`[1, -1]`, `[-1, 0]` e `[0]` — números negativos impedem usar janela deslizante.",
    ],
    restricoes: [
      "`1 <= nums.length <= 2 · 10⁴`",
      "`-1000 <= nums[i] <= 1000`",
      "`-10⁷ <= k <= 10⁷`",
    ],
    funcao: 'subarraysComSoma',
    parametros: [{ nome: 'nums', tipo: 'int[]' }, { nome: 'k', tipo: 'int' }],
    retorno: 'int',
    assinatura: `function subarraysComSoma(nums, k) {
  // devolva quantos subarrays contíguos somam k
}`,
    casos: [
      { entrada: [[1, 1, 1], 2], esperado: 2 },
      { entrada: [[1, 2, 3], 3], esperado: 2 },
      { entrada: [[1, -1, 0], 0], esperado: 3 },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "A soma de i até j é prefixo(j) − prefixo(i − 1). Então, em cada posição, a pergunta é: quantos prefixos anteriores valem prefixoAtual − k?",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(n)',
      variaveis: "n = tamanho de nums",
      abordagem: "soma de prefixos e um mapa contando quantas vezes cada prefixo já apareceu",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'temperaturas-diarias',
    numero: 739,
    titulo: "Temperaturas diárias",
    dificuldade: 'medio',
    tags: ["pilha", "pilha monotônica", "array"],
    enunciado:
      "Dado um array de inteiros `temperaturas` com a temperatura de cada dia, devolva um array `resposta` em que `resposta[i]` é **quantos dias** depois do dia `i` você precisa esperar por uma temperatura **mais quente**.\n\nSe nenhum dia seguinte for mais quente, `resposta[i] = 0`.",
    explicacoes: [
      "No dia 2 (75°), o próximo mais quente é o dia 6 (76°): quatro dias depois.",
      null,
      null,
    ],
    restricoes: [
      "`1 <= temperaturas.length <= 10⁵`",
      "`30 <= temperaturas[i] <= 100`",
    ],
    funcao: 'temperaturasDiarias',
    parametros: [{ nome: 'temperaturas', tipo: 'int[]' }],
    retorno: 'int[]',
    assinatura: `function temperaturasDiarias(temperaturas) {
  // para cada dia, quantos dias até um mais quente
}`,
    casos: [
      { entrada: [[73, 74, 75, 71, 69, 72, 76, 73]], esperado: [1, 1, 4, 2, 1, 1, 0, 0] },
      { entrada: [[30, 40, 50, 60]], esperado: [1, 1, 1, 0] },
      { entrada: [[30, 60, 90]], esperado: [1, 1, 0] },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Guarde numa pilha os dias que ainda esperam resposta. Um dia quente resolve de uma vez todos os dias mais frios que estão no topo.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(n)',
      variaveis: "n = número de dias",
      abordagem: "pilha monotônica de índices ainda sem resposta; cada dia entra e sai no máximo uma vez",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
  {
    id: 'janela-maxima',
    numero: 239,
    titulo: "Máximo da janela deslizante",
    dificuldade: 'dificil',
    tags: ["janela deslizante", "fila", "array"],
    enunciado:
      "Você recebe um array de inteiros `nums` e uma janela de tamanho `k` que desliza da esquerda para a direita, uma posição por vez. Você só enxerga os `k` números dentro da janela.\n\nDevolva um array com o **máximo de cada janela**.",
    explicacoes: [
      "Janelas: `[1 3 -1]`→3, `[3 -1 -3]`→3, `[-1 -3 5]`→5, `[-3 5 3]`→5, `[5 3 6]`→6, `[3 6 7]`→7.",
      null,
      null,
    ],
    restricoes: [
      "`1 <= nums.length <= 10⁵`",
      "`-10⁴ <= nums[i] <= 10⁴`",
      "`1 <= k <= nums.length`",
    ],
    funcao: 'janelaMaxima',
    parametros: [{ nome: 'nums', tipo: 'int[]' }, { nome: 'k', tipo: 'int' }],
    retorno: 'int[]',
    assinatura: `function janelaMaxima(nums, k) {
  // devolva o máximo de cada janela de tamanho k
}`,
    casos: [
      { entrada: [[1, 3, -1, -3, 5, 3, 6, 7], 3], esperado: [3, 3, 5, 5, 6, 7] },
      { entrada: [[1], 1], esperado: [1] },
      { entrada: [[9, 8, 7, 6], 2], esperado: [9, 8, 7] },
    ],
    totalDeCasos: 7,
    comparador: 'exato',
    dica: "Um número menor que um vizinho mais novo nunca mais vai ser o máximo. Mantenha uma fila de índices com valores decrescentes: o máximo da janela é sempre a frente dela.",
    complexidadeIdeal: {
      tempo: 'O(n)',
      espaco: 'O(k)',
      variaveis: "n = tamanho de nums, k = tamanho da janela",
      abordagem: "fila dupla monotônica de índices: tira do fim os menores, tira da frente quem saiu da janela",
    },
    estruturaDaSolucao: { classe: 'sequencia', confianca: 0.95 },
  },
];

export function desafiosPorDificuldade(dificuldade: Dificuldade): readonly DesafioDeCodigo[] {
  return DESAFIOS.filter((d) => d.dificuldade === dificuldade);
}
