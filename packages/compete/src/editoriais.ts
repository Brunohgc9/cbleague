/**
 * O editorial de cada desafio: as resoluções comuns, da mais ingênua à ideal.
 *
 * Como o editorial do LeetCode, ele ensina o **caminho** — por que a primeira
 * ideia custa caro e o que muda para chegar à melhor —, não só a resposta. Por
 * isso cada abordagem traz a ideia, os passos e a complexidade, e nenhuma traz
 * código pronto: o código de quem resolveu mora na aba de soluções.
 *
 * Alguma abordagem de cada desafio tem exatamente a `complexidadeIdeal`
 * (`desafios.ts`); `test/editoriais.test.ts` cobra isso, para o editorial e a
 * avaliação por IA nunca discordarem sobre o que é ótimo.
 */

export interface Abordagem {
  readonly titulo: string;
  readonly ideia: string;
  readonly passos: readonly string[];
  readonly tempo: string;
  readonly espaco: string;
}

export interface Editorial {
  readonly abordagens: readonly Abordagem[];
}

export const EDITORIAIS: Readonly<Record<string, Editorial>> = {
  'duas-somas': {
    abordagens: [
      {
        titulo: 'Força bruta: testar todos os pares',
        ideia:
          'Para cada número, procure em todos os que vêm depois um que complete o alvo. É a primeira ideia de quase todo mundo, e funciona — mas compara cada par uma vez.',
        passos: [
          'Para cada i de 0 até n − 1:',
          'para cada j de i + 1 até n − 1, se nums[i] + nums[j] = alvo, devolva [i, j].',
        ],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Hash map numa passada',
        ideia:
          'A pergunta "existe um número que completa o alvo?" é uma consulta. Guardando cada número já visto num hash map (valor → índice), essa consulta custa O(1) em vez de uma volta inteira no vetor.',
        passos: [
          'Percorra nums uma vez, com o índice i.',
          'Calcule falta = alvo − nums[i].',
          'Se falta já está no mapa, devolva [mapa[falta], i].',
          'Senão, guarde nums[i] → i no mapa e siga.',
        ],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
    ],
  },

  balanceado: {
    abordagens: [
      {
        titulo: 'Remover pares até não sobrar nada',
        ideia:
          'Uma string balanceada sempre tem um par vizinho "()", "[]" ou "{}". Apagar esses pares repetidamente até não haver mais nenhum: se sobrou string vazia, estava balanceada.',
        passos: ['Enquanto a string contém "()", "[]" ou "{}", apague as ocorrências.', 'Devolva se a string ficou vazia.'],
        tempo: 'O(n²)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Pilha das aberturas',
        ideia:
          'O último colchete aberto é o primeiro que precisa fechar — exatamente a ordem de uma pilha. Cada abertura entra; cada fechamento tem que bater com o topo.',
        passos: [
          'Percorra os caracteres.',
          'Abertura: empilhe.',
          'Fechamento: se a pilha está vazia ou o topo não é o par certo, devolva false; senão desempilhe.',
          'No fim, devolva se a pilha ficou vazia.',
        ],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
    ],
  },

  'melhor-lucro': {
    abordagens: [
      {
        titulo: 'Força bruta: todo dia de compra contra todo dia de venda',
        ideia: 'Experimente comprar em cada dia e vender em cada dia posterior, guardando a maior diferença.',
        passos: ['Para cada i, para cada j > i: lucro = precos[j] − precos[i].', 'Devolva o maior lucro, ou 0.'],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Uma passada guardando o menor preço',
        ideia:
          'Para vender no dia j, o melhor dia de compra é o mais barato antes dele. Então basta lembrar o menor preço visto até agora — não é preciso olhar para trás.',
        passos: [
          'menor = +∞, lucro = 0.',
          'Para cada preço: menor = min(menor, preço); lucro = max(lucro, preço − menor).',
          'Devolva lucro.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'maior-substring': {
    abordagens: [
      {
        titulo: 'Força bruta: todas as substrings',
        ideia: 'Para cada começo, estenda a substring até repetir um caractere, usando um conjunto para saber o que já apareceu.',
        passos: [
          'Para cada início i: crie um conjunto vazio.',
          'Avance j a partir de i enquanto s[j] não está no conjunto; adicione s[j].',
          'Guarde o maior j − i.',
        ],
        tempo: 'O(n²)',
        espaco: 'O(min(n, k))',
      },
      {
        titulo: 'Janela deslizante',
        ideia:
          'Quando um caractere repete, não é preciso recomeçar do zero: basta mover o começo da janela para logo depois da ocorrência anterior dele. Cada caractere entra e sai da janela no máximo uma vez.',
        passos: [
          'Guarde num mapa a última posição de cada caractere; inicio = 0.',
          'Para cada j: se s[j] apareceu dentro da janela (posição ≥ inicio), mova inicio para essa posição + 1.',
          'Atualize a última posição de s[j] e o maior j − inicio + 1.',
        ],
        tempo: 'O(n)',
        espaco: 'O(min(n, k))',
      },
    ],
  },

  anagramas: {
    abordagens: [
      {
        titulo: 'Comparar cada palavra com cada grupo',
        ideia:
          'Para cada palavra, procure um grupo existente cujas palavras sejam anagramas dela (comparando as letras ordenadas); se não achar, abra um grupo novo.',
        passos: ['Para cada palavra, ordene as letras.', 'Compare com a chave de cada grupo existente; entre no que bater ou crie um.'],
        tempo: 'O(n²·k)',
        espaco: 'O(n·k)',
      },
      {
        titulo: 'Hash map pela chave canônica',
        ideia:
          'Anagramas têm as mesmas letras, então ordená-las dá a mesma string para todos — uma chave canônica. Com ela num hash map, achar o grupo de uma palavra é uma consulta.',
        passos: [
          'Para cada palavra, calcule a chave = letras ordenadas.',
          'Acrescente a palavra à lista mapa[chave].',
          'Devolva as listas do mapa.',
        ],
        tempo: 'O(n·k log k)',
        espaco: 'O(n·k)',
      },
    ],
  },

  moedas: {
    abordagens: [
      {
        titulo: 'Guloso: sempre a maior moeda (errado)',
        ideia:
          'Pegar a maior moeda que cabe parece certo e funciona com moedas de real — mas não em geral. Com [1, 3, 4] e alvo 6, o guloso faz 4 + 1 + 1 (3 moedas) e a resposta é 3 + 3 (2 moedas). Vale conhecer para entender por que precisa de outra coisa.',
        passos: ['Ordene as moedas da maior para a menor.', 'Use cada uma enquanto couber no que falta.'],
        tempo: 'O(m log m + a)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Recursão: tentar cada moeda',
        ideia:
          'O mínimo para o valor v é 1 + o mínimo para v − moeda, para a melhor moeda. Escrito direto como recursão, ele recalcula os mesmos valores um número exponencial de vezes.',
        passos: ['min(v) = 0 se v = 0.', 'min(v) = 1 + menor min(v − c) entre as moedas c ≤ v.'],
        tempo: 'O(m^a)',
        espaco: 'O(a)',
      },
      {
        titulo: 'Programação dinâmica de baixo para cima',
        ideia:
          'Os subproblemas são só os valores de 0 até o alvo. Calculando cada um uma vez, do menor para o maior, a recursão vira uma tabela.',
        passos: [
          'dp[0] = 0; dp[v] = ∞ para v > 0.',
          'Para v de 1 até a: para cada moeda c ≤ v, dp[v] = min(dp[v], dp[v − c] + 1).',
          'Devolva dp[a], ou −1 se ficou ∞.',
        ],
        tempo: 'O(m·a)',
        espaco: 'O(a)',
      },
    ],
  },

  ilhas: {
    abordagens: [
      {
        titulo: 'Busca afundando cada ilha (DFS ou BFS)',
        ideia:
          'Percorra a grade; cada terra ainda não visitada é uma ilha nova. A partir dela, visite (ou "afunde", trocando 1 por 0) toda a terra ligada na horizontal e na vertical, para não contar a mesma ilha de novo.',
        passos: [
          'Para cada célula (i, j) com 1: ilhas += 1 e rode uma DFS/BFS a partir dela.',
          'A busca marca a célula e segue para os quatro vizinhos que são terra.',
          'Devolva ilhas.',
        ],
        tempo: 'O(l·c)',
        espaco: 'O(l·c)',
      },
      {
        titulo: 'Union-find (conjuntos disjuntos)',
        ideia:
          'Trate cada terra como um conjunto e una vizinhos. O número de ilhas é o número de conjuntos no fim. Mesma complexidade na prática; útil quando a grade muda e é preciso responder várias vezes.',
        passos: [
          'Cada terra começa como seu próprio conjunto; conte quantas são.',
          'Para cada par de terras vizinhas, una os conjuntos; cada união bem-sucedida diminui a contagem.',
        ],
        tempo: 'O(l·c·α(l·c))',
        espaco: 'O(l·c)',
      },
    ],
  },
};
