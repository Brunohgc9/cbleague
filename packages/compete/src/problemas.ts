/**
 * O banco de problemas — mockado, mas com o formato real.
 *
 * Cada problema traz uma **pergunta de decisão** junto do enunciado. Isso não é
 * enfeite de demo: numa competição de algoritmos o que separa quem resolve de
 * quem trava não é digitar rápido, é escolher a estrutura certa nos primeiros
 * trinta segundos. A pergunta cobra exatamente essa escolha, e é ela que a
 * pontuação recompensa.
 *
 * Quando o juiz de verdade entrar, este arquivo vira uma consulta ao catálogo e
 * `submeter` passa a mandar código. Nada do resto do módulo muda.
 */

export type Dificuldade = 'facil' | 'medio' | 'dificil';

export interface PerguntaDoProblema {
  readonly q: string;
  readonly opcoes: readonly string[];
  readonly resposta: number;
  /** Sai na tela depois da resposta, certa ou errada. Errar ensina. */
  readonly explicacao: string;
}

export interface Problema {
  readonly id: string;
  /** Número no LeetCode, para quem quiser abrir o original. */
  readonly numero: number;
  readonly titulo: string;
  readonly dificuldade: Dificuldade;
  readonly tags: readonly string[];
  readonly enunciado: string;
  readonly pergunta: PerguntaDoProblema;
  /** Tempo típico de resolução, em segundos. Calibra os bots. */
  readonly tempoTipico: number;
}

export const PONTOS_POR_DIFICULDADE: Record<Dificuldade, number> = {
  facil: 100,
  medio: 250,
  dificil: 500,
};

/** Quantos blocos uma solução derruba no Trick Towers. */
export const DANO_POR_DIFICULDADE: Record<Dificuldade, number> = {
  facil: 1,
  medio: 2,
  dificil: 4,
};

export const PROBLEMAS: readonly Problema[] = [
  {
    id: 'two-sum',
    numero: 1,
    titulo: 'Two Sum',
    dificuldade: 'facil',
    tags: ['hash map', 'array'],
    enunciado: 'Dado um array e um alvo, devolva os índices de dois números que somam o alvo.',
    pergunta: {
      q: 'Qual estrutura tira isto de O(n²) para O(n)?',
      opcoes: ['ordenar antes', 'hash map do que já passou', 'dois ponteiros'],
      resposta: 1,
      explicacao:
        'Guardando cada número visto num hash, o complemento vira uma consulta O(1). Ordenar custa O(n log n) e perde os índices originais.',
    },
    tempoTipico: 90,
  },
  {
    id: 'valid-parentheses',
    numero: 20,
    titulo: 'Valid Parentheses',
    dificuldade: 'facil',
    tags: ['pilha'],
    enunciado: 'Verifique se uma string de colchetes está balanceada.',
    pergunta: {
      q: 'Qual estrutura casa abertura com fechamento?',
      opcoes: ['fila', 'pilha', 'heap'],
      resposta: 1,
      explicacao: 'O último que abriu é o primeiro que precisa fechar — isso é a definição de pilha.',
    },
    tempoTipico: 100,
  },
  {
    id: 'merge-sorted',
    numero: 21,
    titulo: 'Merge Two Sorted Lists',
    dificuldade: 'facil',
    tags: ['lista ligada', 'dois ponteiros'],
    enunciado: 'Junte duas listas ligadas ordenadas em uma só, ordenada.',
    pergunta: {
      q: 'Qual é a complexidade da junção com dois ponteiros?',
      opcoes: ['O(n log n)', 'O(n + m)', 'O(n · m)'],
      resposta: 1,
      explicacao: 'Cada nó é visitado uma vez só: o custo é a soma dos tamanhos.',
    },
    tempoTipico: 120,
  },
  {
    id: 'best-time-stock',
    numero: 121,
    titulo: 'Best Time to Buy and Sell Stock',
    dificuldade: 'facil',
    tags: ['uma passada', 'mínimo corrente'],
    enunciado: 'Encontre o maior lucro comprando num dia e vendendo depois.',
    pergunta: {
      q: 'O que basta guardar enquanto percorre?',
      opcoes: ['o menor preço até aqui', 'todos os preços', 'a média móvel'],
      resposta: 0,
      explicacao: 'Com o mínimo até aqui, cada dia responde "quanto eu lucraria vendendo hoje?" em O(1).',
    },
    tempoTipico: 110,
  },
  {
    id: 'invert-tree',
    numero: 226,
    titulo: 'Invert Binary Tree',
    dificuldade: 'facil',
    tags: ['árvore', 'recursão'],
    enunciado: 'Espelhe uma árvore binária.',
    pergunta: {
      q: 'O que a recursão faz em cada nó?',
      opcoes: ['troca os filhos e desce', 'ordena os filhos', 'reconstrói a árvore'],
      resposta: 0,
      explicacao: 'Trocar esquerda com direita e recursar nos dois lados basta — o resto sai por indução.',
    },
    tempoTipico: 80,
  },
  {
    id: 'longest-substring',
    numero: 3,
    titulo: 'Longest Substring Without Repeating',
    dificuldade: 'medio',
    tags: ['janela deslizante', 'hash map'],
    enunciado: 'Maior substring sem caractere repetido.',
    pergunta: {
      q: 'Quando a janela da esquerda avança?',
      opcoes: ['a cada passo', 'quando aparece repetido', 'quando a janela passa de k'],
      resposta: 1,
      explicacao: 'A esquerda só pula para depois da ocorrência anterior do caractere repetido — cada índice entra e sai uma vez, então é O(n).',
    },
    tempoTipico: 240,
  },
  {
    id: 'group-anagrams',
    numero: 49,
    titulo: 'Group Anagrams',
    dificuldade: 'medio',
    tags: ['hash map', 'chave canônica'],
    enunciado: 'Agrupe palavras que são anagramas entre si.',
    pergunta: {
      q: 'Qual chave agrupa anagramas?',
      opcoes: ['a palavra ordenada', 'o tamanho', 'a primeira letra'],
      resposta: 0,
      explicacao: 'Anagramas compartilham a mesma multiplicidade de letras; ordenar (ou contar) devolve a mesma chave para todos eles.',
    },
    tempoTipico: 220,
  },
  {
    id: 'coin-change',
    numero: 322,
    titulo: 'Coin Change',
    dificuldade: 'medio',
    tags: ['programação dinâmica'],
    enunciado: 'Menor número de moedas para formar um valor.',
    pergunta: {
      q: 'Por que guloso falha aqui?',
      opcoes: [
        'porque as moedas podem se repetir',
        'porque pegar sempre a maior moeda pode impedir a solução ótima',
        'porque o valor pode ser zero',
      ],
      resposta: 1,
      explicacao: 'Com moedas {1,3,4} e alvo 6, o guloso faz 4+1+1 = 3 moedas; a resposta é 3+3 = 2.',
    },
    tempoTipico: 300,
  },
  {
    id: 'number-islands',
    numero: 200,
    titulo: 'Number of Islands',
    dificuldade: 'medio',
    tags: ['grafo', 'busca'],
    enunciado: 'Conte as ilhas numa grade de água e terra.',
    pergunta: {
      q: 'O que a busca faz ao encontrar terra?',
      opcoes: ['soma a área', 'afunda a ilha inteira e conta 1', 'marca só a célula'],
      resposta: 1,
      explicacao: 'Cada busca consome uma componente conexa inteira, então o contador sobe uma vez por ilha.',
    },
    tempoTipico: 280,
  },
  {
    id: 'lru-cache',
    numero: 146,
    titulo: 'LRU Cache',
    dificuldade: 'medio',
    tags: ['hash map', 'lista duplamente ligada'],
    enunciado: 'Implemente um cache com despejo do menos usado recentemente, em O(1).',
    pergunta: {
      q: 'Que par de estruturas dá O(1) nas duas operações?',
      opcoes: [
        'hash + lista duplamente ligada',
        'árvore balanceada',
        'heap por tempo de acesso',
      ],
      resposta: 0,
      explicacao: 'O hash acha o nó em O(1); a lista duplamente ligada move e remove em O(1). Heap seria O(log n).',
    },
    tempoTipico: 380,
  },
  {
    id: 'course-schedule',
    numero: 207,
    titulo: 'Course Schedule',
    dificuldade: 'medio',
    tags: ['grafo', 'ordenação topológica'],
    enunciado: 'Dado pré-requisitos, decida se dá para concluir todos os cursos.',
    pergunta: {
      q: 'O que impede a conclusão?',
      opcoes: ['um ciclo no grafo', 'um nó isolado', 'grau de entrada alto'],
      resposta: 0,
      explicacao: 'Se A depende de B e B depende de A, nenhuma ordem existe. É detecção de ciclo, nada além disso.',
    },
    tempoTipico: 300,
  },
  {
    id: 'kth-largest',
    numero: 215,
    titulo: 'Kth Largest Element',
    dificuldade: 'medio',
    tags: ['heap', 'seleção'],
    enunciado: 'Encontre o k-ésimo maior elemento de um array.',
    pergunta: {
      q: 'Qual heap de tamanho k resolve?',
      opcoes: ['heap de máximo com n elementos', 'heap de mínimo com k elementos', 'nenhuma, precisa ordenar'],
      resposta: 1,
      explicacao: 'Um min-heap de tamanho k mantém os k maiores; o topo é a resposta, em O(n log k).',
    },
    tempoTipico: 260,
  },
  {
    id: 'word-break',
    numero: 139,
    titulo: 'Word Break',
    dificuldade: 'medio',
    tags: ['programação dinâmica', 'string'],
    enunciado: 'Diga se a string pode ser quebrada em palavras do dicionário.',
    pergunta: {
      q: 'O que dp[i] significa?',
      opcoes: [
        'a palavra que termina em i',
        'se o prefixo de tamanho i é quebrável',
        'quantas quebras existem até i',
      ],
      resposta: 1,
      explicacao: 'Com dp[i] booleano sobre prefixos, cada posição só olha para trás — e o problema vira O(n²).',
    },
    tempoTipico: 320,
  },
  {
    id: 'rotate-image',
    numero: 48,
    titulo: 'Rotate Image',
    dificuldade: 'medio',
    tags: ['matriz', 'no lugar'],
    enunciado: 'Gire uma matriz n×n em 90° sem alocar outra.',
    pergunta: {
      q: 'Qual par de operações gira no lugar?',
      opcoes: ['transpor e inverter cada linha', 'inverter linhas e colunas', 'só transpor'],
      resposta: 0,
      explicacao: 'Transposição espelha na diagonal; inverter as linhas completa os 90°.',
    },
    tempoTipico: 240,
  },
  {
    id: 'trapping-rain',
    numero: 42,
    titulo: 'Trapping Rain Water',
    dificuldade: 'dificil',
    tags: ['dois ponteiros', 'máximos'],
    enunciado: 'Quanta água fica presa entre as barras.',
    pergunta: {
      q: 'O que decide a água em cada posição?',
      opcoes: [
        'o menor entre o maior à esquerda e o maior à direita',
        'a barra mais alta do array',
        'a média das vizinhas',
      ],
      resposta: 0,
      explicacao: 'A água em i é min(maiorEsq, maiorDir) − altura[i]. É esse mínimo que permite os dois ponteiros.',
    },
    tempoTipico: 420,
  },
  {
    id: 'median-two-sorted',
    numero: 4,
    titulo: 'Median of Two Sorted Arrays',
    dificuldade: 'dificil',
    tags: ['busca binária', 'partição'],
    enunciado: 'Mediana de dois arrays ordenados, em tempo logarítmico.',
    pergunta: {
      q: 'Sobre o que a busca binária acontece?',
      opcoes: ['sobre os valores', 'sobre o ponto de corte do array menor', 'sobre os índices dos dois'],
      resposta: 1,
      explicacao: 'Busca-se a partição do array menor; a do maior sai por diferença. Daí o O(log min(n,m)).',
    },
    tempoTipico: 520,
  },
  {
    id: 'word-ladder',
    numero: 127,
    titulo: 'Word Ladder',
    dificuldade: 'dificil',
    tags: ['grafo', 'BFS'],
    enunciado: 'Menor transformação de uma palavra em outra, uma letra por vez.',
    pergunta: {
      q: 'Por que BFS e não DFS?',
      opcoes: [
        'porque BFS acha o caminho mais curto primeiro',
        'porque DFS não visita tudo',
        'porque o grafo é dirigido',
      ],
      resposta: 0,
      explicacao: 'Arestas de peso 1: a primeira vez que a BFS toca o destino já é o mínimo. DFS acharia um caminho qualquer.',
    },
    tempoTipico: 480,
  },
  {
    id: 'edit-distance',
    numero: 72,
    titulo: 'Edit Distance',
    dificuldade: 'dificil',
    tags: ['programação dinâmica', 'matriz'],
    enunciado: 'Menor número de edições para transformar uma palavra em outra.',
    pergunta: {
      q: 'Quantas vizinhas cada célula consulta?',
      opcoes: ['uma', 'três: diagonal, cima e esquerda', 'a linha inteira'],
      resposta: 1,
      explicacao: 'Substituir vem da diagonal, remover de cima, inserir da esquerda — as três operações, uma vizinha cada.',
    },
    tempoTipico: 460,
  },
];

export function problemasPorDificuldade(dificuldade: Dificuldade): readonly Problema[] {
  return PROBLEMAS.filter((p) => p.dificuldade === dificuldade);
}
