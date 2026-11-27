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

  'contem-duplicado': {
    abordagens: [
      {
        titulo: 'Força bruta: comparar todos os pares',
        ideia: 'Para cada elemento, procure um igual entre os que vêm depois. Funciona, mas compara cada par uma vez.',
        passos: ['Para cada i, para cada j > i: se nums[i] = nums[j], a resposta é true.', 'Se nenhum par bateu, a resposta é false.'],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Ordenar e olhar os vizinhos',
        ideia: 'Depois de ordenar, valores iguais ficam lado a lado. Basta uma passada comparando cada elemento com o seguinte.',
        passos: ['Ordene uma cópia do vetor.', 'Se algum elemento é igual ao seguinte, a resposta é true; senão, false.'],
        tempo: 'O(n log n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Conjunto dos já vistos',
        ideia: 'A pergunta é "já vi este número antes?" — exatamente o que um hash set responde em O(1). Dá para parar no primeiro repetido.',
        passos: ['Percorra nums uma vez.', 'Se o número já está no conjunto, a resposta é true.', 'Senão, adicione e siga. No fim, false.'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
    ],
  },

  'busca-binaria': {
    abordagens: [
      {
        titulo: 'Busca linear',
        ideia: 'Percorrer o vetor até achar o alvo. Ignora a informação mais importante do enunciado: o vetor está ordenado.',
        passos: ['Para cada i: se nums[i] = alvo, a resposta é i.', 'Se terminou sem achar, a resposta é -1.'],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Busca binária',
        ideia: 'Como o vetor está ordenado, comparar o alvo com o elemento do meio elimina metade do vetor de uma vez. Metade de metade de metade… chega a um elemento em log₂ n passos.',
        passos: [
          'inicio = 0, fim = n − 1.',
          'Enquanto inicio <= fim: meio = (inicio + fim) / 2.',
          'Se nums[meio] = alvo, achou. Se é menor, inicio = meio + 1; se é maior, fim = meio − 1.',
          'Se o intervalo esvaziou, a resposta é -1.',
        ],
        tempo: 'O(log n)',
        espaco: 'O(1)',
      },
    ],
  },

  escadas: {
    abordagens: [
      {
        titulo: 'Recursão direta',
        ideia: 'Para chegar ao degrau n, o último passo saiu do n − 1 ou do n − 2, então maneiras(n) = maneiras(n − 1) + maneiras(n − 2). Escrito assim, cada chamada abre duas — e as mesmas contas se repetem um número exponencial de vezes.',
        passos: ['maneiras(1) = 1 e maneiras(2) = 2.', 'maneiras(n) = maneiras(n − 1) + maneiras(n − 2).'],
        tempo: 'O(2ⁿ)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Recursão com memória',
        ideia: 'Guardando o resultado de cada degrau já calculado, cada um é calculado uma vez só.',
        passos: ['Antes de calcular maneiras(k), veja se já está guardado.', 'Depois de calcular, guarde.'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'De baixo para cima, com duas variáveis',
        ideia: 'Cada resposta só depende das duas anteriores — é a sequência de Fibonacci. Subindo do degrau 1 até n, basta lembrar as duas últimas.',
        passos: ['anterior = 1, atual = 1.', 'Para i de 2 até n: proximo = anterior + atual; anterior = atual; atual = proximo.', 'A resposta é atual.'],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'maior-soma': {
    abordagens: [
      {
        titulo: 'Força bruta: todo começo, todo fim',
        ideia: 'Para cada começo, estenda o subvetor até o fim somando aos poucos, e guarde a maior soma vista.',
        passos: ['Para cada i: soma = 0.', 'Para cada j >= i: soma += nums[j]; melhor = max(melhor, soma).'],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Kadane',
        ideia: 'A melhor soma de um subvetor que termina na posição i ou continua o melhor que terminava em i − 1, ou começa do zero em i — se o que vinha antes era negativo, carregar só atrapalha.',
        passos: [
          'atual = melhor = nums[0].',
          'Para cada i a partir de 1: atual = max(nums[i], atual + nums[i]); melhor = max(melhor, atual).',
          'A resposta é melhor.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Divisão e conquista',
        ideia: 'O melhor subvetor está inteiro na metade da esquerda, inteiro na da direita, ou cruza o meio. Os dois primeiros casos são o mesmo problema menor; o que cruza o meio se calcula numa passada para cada lado.',
        passos: [
          'Resolva cada metade recursivamente.',
          'Calcule a melhor soma que termina no meio (indo para a esquerda) mais a melhor que começa logo depois (indo para a direita).',
          'A resposta é o maior dos três.',
        ],
        tempo: 'O(n log n)',
        espaco: 'O(log n)',
      },
    ],
  },

  'produto-exceto-si': {
    abordagens: [
      {
        titulo: 'Força bruta',
        ideia: 'Para cada posição, multiplique todos os outros elementos.',
        passos: ['Para cada i: produto = 1; para cada j ≠ i, produto *= nums[j].'],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Vetores de prefixo e de sufixo',
        ideia: 'O produto exceto nums[i] é (tudo à esquerda de i) × (tudo à direita de i). Um vetor guarda os produtos à esquerda, outro os à direita.',
        passos: [
          'esquerda[0] = 1 e esquerda[i] = esquerda[i − 1] · nums[i − 1].',
          'direita[n − 1] = 1 e direita[i] = direita[i + 1] · nums[i + 1].',
          'resposta[i] = esquerda[i] · direita[i].',
        ],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Prefixo na ida, sufixo na volta, no próprio vetor de resposta',
        ideia: 'Os produtos à esquerda podem ir direto para o vetor de resposta; na volta, um único número acumula o produto à direita e multiplica cada posição. O único vetor criado é o da resposta.',
        passos: [
          'Na ida: resposta[i] = prefixo; depois prefixo *= nums[i].',
          'Na volta: resposta[i] *= sufixo; depois sufixo *= nums[i].',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'mesclar-intervalos': {
    abordagens: [
      {
        titulo: 'Mesclar até não mudar mais',
        ideia: 'Procure qualquer par de intervalos que se sobreponha, troque os dois pela união, e repita até não haver mais pares. Simples, mas cada rodada olha todos os pares.',
        passos: ['Enquanto existir um par sobreposto, substitua-o pela união.', 'Ordene o resultado pelo início.'],
        tempo: 'O(n³)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Ordenar pelo início e varrer',
        ideia: 'Ordenando pelo início, um intervalo só pode se sobrepor ao último que já foi mesclado — nunca a um anterior a ele. Então basta uma varredura estendendo o último.',
        passos: [
          'Ordene os intervalos pelo início.',
          'Para cada intervalo: se ele começa antes ou no fim do último mesclado, estenda o fim do último até o maior dos dois fins.',
          'Senão, ele inicia um intervalo novo na resposta.',
        ],
        tempo: 'O(n log n)',
        espaco: 'O(n)',
      },
    ],
  },

  'palindromo-valido': {
    abordagens: [
      {
        titulo: 'Limpar e comparar com o inverso',
        ideia: 'Monte uma string nova só com letras e dígitos, em minúsculas, e compare com ela mesma invertida. Simples, mas cria duas cópias da entrada.',
        passos: ['Filtre os caracteres que são letra ou dígito, em minúsculas.', 'Compare a string filtrada com a mesma string invertida.'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Dois ponteiros nas pontas',
        ideia: 'Não é preciso montar nada: um ponteiro no começo e outro no fim andam para o meio, pulando o que não é letra nem dígito e comparando o resto sem diferenciar maiúsculas.',
        passos: [
          'i = 0, j = n − 1.',
          'Enquanto i < j: pule i ou j se o caractere não for letra nem dígito.',
          'Se os dois caracteres, em minúsculas, forem diferentes, não é palíndromo; senão, aproxime i e j.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'anagrama-valido': {
    abordagens: [
      {
        titulo: 'Ordenar as duas',
        ideia: 'Anagramas têm as mesmas letras, então ordenadas as duas strings ficam iguais.',
        passos: ['Ordene os caracteres de s e de t.', 'Compare as duas strings ordenadas.'],
        tempo: 'O(n log n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Contar as letras',
        ideia: 'Some uma unidade para cada letra de s e tire uma para cada letra de t. Se algum contador ficar negativo, t tem uma letra a mais. Como o alfabeto é fixo, os contadores ocupam espaço constante.',
        passos: [
          'Se os tamanhos forem diferentes, não é anagrama.',
          'Para cada letra de s, contagem[letra] += 1.',
          'Para cada letra de t, contagem[letra] −= 1; se ficou negativa, não é anagrama.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'mover-zeros': {
    abordagens: [
      {
        titulo: 'Vetor auxiliar',
        ideia: 'Copie os não nulos, em ordem, para um vetor novo e complete com zeros. Correto, mas usa outro vetor do tamanho da entrada — o enunciado pede no próprio vetor.',
        passos: ['Copie para um vetor novo os elementos diferentes de zero.', 'Complete com zeros até o tamanho original.'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Ponteiro de escrita',
        ideia: 'Um índice marca onde vai o próximo não nulo. Cada não nulo é copiado para lá, na ordem em que aparece; no fim, tudo depois do índice vira zero.',
        passos: [
          'escrita = 0.',
          'Para cada i: se nums[i] ≠ 0, nums[escrita] = nums[i] e escrita avança.',
          'De escrita até o fim, coloque 0.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'elemento-majoritario': {
    abordagens: [
      {
        titulo: 'Contar com um hash map',
        ideia: 'Conte quantas vezes cada valor aparece e devolva o que passa de n / 2.',
        passos: ['Para cada número, incremente sua contagem no mapa.', 'Devolva o que tiver contagem maior que n / 2.'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Ordenar e pegar o do meio',
        ideia: 'Se um valor ocupa mais da metade do vetor, depois de ordenar ele necessariamente ocupa a posição do meio.',
        passos: ['Ordene nums.', 'Devolva nums[n / 2].'],
        tempo: 'O(n log n)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Votação de Boyer-Moore',
        ideia: 'Pareie cada voto no candidato com um voto contra e cancele os dois. Como a maioria tem mais da metade dos votos, ela é a única que sobra depois de todos os cancelamentos.',
        passos: [
          'votos = 0.',
          'Para cada número: se votos = 0, ele vira o candidato.',
          'Se é igual ao candidato, votos += 1; senão, votos −= 1.',
          'O candidato final é a resposta.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'mais-agua': {
    abordagens: [
      {
        titulo: 'Força bruta: todos os pares de linhas',
        ideia: 'Calcule a área para cada par de linhas e guarde a maior.',
        passos: ['Para cada i < j: área = min(alturas[i], alturas[j]) · (j − i).', 'Devolva a maior.'],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Dois ponteiros nas pontas',
        ideia: 'Comece com a maior largura possível. Para melhorar, a largura diminui, então só vale a pena se a altura aumentar — e a altura é limitada pela linha mais baixa. Mover a mais alta nunca ajuda; mova a mais baixa.',
        passos: [
          'i = 0, j = n − 1, melhor = 0.',
          'Enquanto i < j: melhor = max(melhor, min(alturas[i], alturas[j]) · (j − i)).',
          'Avance o ponteiro da linha mais baixa.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'soma-de-tres': {
    abordagens: [
      {
        titulo: 'Força bruta: todos os trios',
        ideia: 'Teste todo trio de índices e guarde, sem repetição, os que somam zero.',
        passos: ['Para cada i < j < k: se a soma é 0, guarde o trio ordenado num conjunto.', 'Devolva o conjunto.'],
        tempo: 'O(n³)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Ordenar e usar dois ponteiros',
        ideia: 'Com o vetor ordenado, fixar o primeiro número reduz o problema a achar dois números que somam o oposto dele — o que dois ponteiros, um em cada ponta do resto, fazem numa passada. Pular valores repetidos evita trios iguais.',
        passos: [
          'Ordene nums.',
          'Para cada i (pulando valores iguais ao anterior): j = i + 1, k = n − 1.',
          'Se a soma é menor que 0, avance j; se é maior, recue k; se é 0, guarde o trio e pule repetidos.',
        ],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
    ],
  },

  'roubo-de-casas': {
    abordagens: [
      {
        titulo: 'Recursão: roubar ou pular cada casa',
        ideia: 'Para cada casa, ou você a rouba e pula a próxima, ou não a rouba. Escrito direto, as mesmas escolhas são recalculadas um número exponencial de vezes.',
        passos: ['melhor(i) = max(casas[i] + melhor(i + 2), melhor(i + 1)).', 'melhor(i) = 0 quando i passa do fim.'],
        tempo: 'O(2ⁿ)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Programação dinâmica com tabela',
        ideia: 'O melhor até a casa i depende só do melhor até i − 1 e até i − 2. Uma tabela guarda cada um uma vez.',
        passos: ['dp[i] = max(dp[i − 1], dp[i − 2] + casas[i]).', 'A resposta é dp[n − 1].'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Duas variáveis',
        ideia: 'A tabela só é consultada nas duas últimas posições, então duas variáveis bastam.',
        passos: [
          'semAnterior = 0, comAnterior = 0.',
          'Para cada casa: melhor = max(comAnterior, semAnterior + valor); semAnterior = comAnterior; comAnterior = melhor.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'busca-rotacionada': {
    abordagens: [
      {
        titulo: 'Busca linear',
        ideia: 'Percorrer o vetor até achar o alvo. Funciona, mas ignora que o vetor é quase ordenado — e o enunciado pede O(log n).',
        passos: ['Para cada i: se nums[i] = alvo, a resposta é i.', 'Se não achou, −1.'],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Busca binária sabendo qual metade está ordenada',
        ideia: 'Cortando ao meio, pelo menos uma das duas metades está em ordem crescente (a rotação só quebra uma delas). Se o alvo está no intervalo da metade ordenada, ele só pode estar lá; senão, está na outra.',
        passos: [
          'Enquanto inicio <= fim: meio = (inicio + fim) / 2; se nums[meio] = alvo, achou.',
          'Se nums[inicio] <= nums[meio], a esquerda está ordenada: o alvo está nela se nums[inicio] <= alvo < nums[meio].',
          'Senão, a direita está ordenada: o alvo está nela se nums[meio] < alvo <= nums[fim].',
          'Descarte a metade em que ele não pode estar.',
        ],
        tempo: 'O(log n)',
        espaco: 'O(1)',
      },
    ],
  },

  'agua-da-chuva': {
    abordagens: [
      {
        titulo: 'Para cada barra, procurar os maiores dos dois lados',
        ideia: 'A água sobre uma barra é min(maior à esquerda, maior à direita) − altura dela. Procurar esses máximos para cada barra custa uma volta inteira por barra.',
        passos: ['Para cada i: ache o maior à esquerda e o maior à direita.', 'Some min(esquerda, direita) − alturas[i].'],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Máximos pré-calculados',
        ideia: 'Os maiores à esquerda de cada posição saem numa passada da esquerda para a direita; os à direita, na volta. Com os dois vetores, cada barra é uma conta.',
        passos: [
          'esquerda[i] = max(esquerda[i − 1], alturas[i]).',
          'direita[i] = max(direita[i + 1], alturas[i]).',
          'Some min(esquerda[i], direita[i]) − alturas[i].',
        ],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Dois ponteiros',
        ideia: 'Se o maior visto à esquerda é menor que o maior visto à direita, a água da barra da esquerda já está decidida pelo lado esquerdo — não importa o que há no meio. Então dá para avançar sempre pelo lado de menor máximo, sem guardar vetor nenhum.',
        passos: [
          'i = 0, j = n − 1, maxEsquerda = maxDireita = 0.',
          'Se alturas[i] < alturas[j]: atualize maxEsquerda, some maxEsquerda − alturas[i] e avance i.',
          'Senão: atualize maxDireita, some maxDireita − alturas[j] e recue j.',
        ],
        tempo: 'O(n)',
        espaco: 'O(1)',
      },
    ],
  },

  'distancia-de-edicao': {
    abordagens: [
      {
        titulo: 'Recursão sobre os prefixos',
        ideia: 'Olhe os últimos caracteres. Se são iguais, eles não custam nada. Se não, a última operação foi inserir, remover ou trocar — tente as três. Sem memória, os mesmos pares de prefixos aparecem um número exponencial de vezes.',
        passos: [
          'd(i, 0) = i e d(0, j) = j.',
          'Se palavra1[i − 1] = palavra2[j − 1], d(i, j) = d(i − 1, j − 1).',
          'Senão, d(i, j) = 1 + min(d(i − 1, j), d(i, j − 1), d(i − 1, j − 1)).',
        ],
        tempo: 'O(3^(m+n))',
        espaco: 'O(m + n)',
      },
      {
        titulo: 'Tabela de programação dinâmica',
        ideia: 'Só existem (m + 1)·(n + 1) pares de prefixos. Preenchendo uma tabela com cada um, de cima para baixo, cada d(i, j) é calculado uma vez.',
        passos: ['Preencha a primeira linha e a primeira coluna com 0, 1, 2…', 'Preencha o resto com a mesma regra da recursão.', 'A resposta é a célula (m, n).'],
        tempo: 'O(m·n)',
        espaco: 'O(m·n)',
      },
      {
        titulo: 'Só a linha anterior',
        ideia: 'Cada linha da tabela só consulta a linha de cima. Guardar só ela — usando a palavra menor como colunas — reduz o espaço ao tamanho da menor palavra.',
        passos: ['anterior = [0, 1, …, n].', 'Para cada i, monte a linha atual a partir de anterior e dela mesma.', 'No fim, anterior[n] é a resposta.'],
        tempo: 'O(m·n)',
        espaco: 'O(min(m, n))',
      },
    ],
  },

  'prefixo-comum': {
    abordagens: [
      {
        titulo: 'Encolher a partir da primeira palavra',
        ideia: 'O prefixo comum cabe dentro da primeira palavra. Comece com ela inteira e, para cada outra palavra, corte o último caractere até ela começar com o prefixo.',
        passos: ['prefixo = palavras[0].', 'Para cada palavra: enquanto ela não começar com prefixo, tire o último caractere de prefixo.', 'Devolva prefixo.'],
        tempo: 'O(S)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Coluna por coluna',
        ideia: 'Compare a letra i de todas as palavras ao mesmo tempo. Na primeira coluna em que alguma diverge, ou em que alguma palavra acabou, o prefixo termina ali.',
        passos: ['Para i = 0, 1, 2…: pegue c = palavras[0][i].', 'Se alguma palavra tem tamanho i ou palavra[i] ≠ c, devolva palavras[0][0..i).', 'Se a primeira palavra acabar, ela inteira é o prefixo.'],
        tempo: 'O(S)',
        espaco: 'O(1)',
      },
    ],
  },

  'sequencia-consecutiva': {
    abordagens: [
      {
        titulo: 'Ordenar',
        ideia: 'Depois de ordenar, consecutivos ficam lado a lado. Uma passada conta a maior corrida, ignorando repetidos.',
        passos: ['Ordene nums.', 'Se nums[i] = nums[i − 1] + 1, a corrida cresce; se é igual, ignore; senão, recomeça em 1.', 'Guarde a maior corrida.'],
        tempo: 'O(n log n)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Conjunto e início de sequência',
        ideia: 'Coloque todos num conjunto. Um número x só é começo de sequência se x − 1 não está no conjunto — e só a partir dos começos vale contar. Assim cada número é visitado no máximo duas vezes.',
        passos: ['vistos = conjunto(nums).', 'Para cada x sem x − 1 em vistos: conte quantos x + 1, x + 2… existem.', 'Devolva a maior contagem.'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
    ],
  },

  'subarray-soma-k': {
    abordagens: [
      {
        titulo: 'Todos os pares de pontas',
        ideia: 'Fixe o começo i e vá estendendo o fim j, acumulando a soma. Cada vez que ela vale k, conte.',
        passos: ['Para cada i: soma = 0.', 'Para cada j ≥ i: soma += nums[j]; se soma = k, conte.'],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Soma de prefixos com mapa',
        ideia: 'Um subarray que termina em j soma k quando prefixo(j) − prefixo(i) = k, ou seja, quando um prefixo anterior vale prefixo(j) − k. Contar quantas vezes cada prefixo já apareceu responde isso em O(1). Como há negativos, janela deslizante não funciona aqui.',
        passos: ['vezes = {0: 1}, soma = 0, total = 0.', 'Para cada n: soma += n; total += vezes[soma − k].', 'vezes[soma] += 1.'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
    ],
  },

  'temperaturas-diarias': {
    abordagens: [
      {
        titulo: 'Procurar para a frente',
        ideia: 'Para cada dia, ande para a frente até achar um mais quente. Simples, mas uma sequência decrescente faz cada dia andar até o fim.',
        passos: ['Para cada i: procure o primeiro j > i com temperaturas[j] > temperaturas[i].', 'resposta[i] = j − i, ou 0 se não houver.'],
        tempo: 'O(n²)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Pilha monotônica',
        ideia: 'Os dias que ainda esperam resposta ficam numa pilha, do mais quente (fundo) ao mais frio (topo). Um dia novo mais quente que o topo é a resposta dele — desempilhe e repita. Cada índice entra e sai uma vez só.',
        passos: ['Para cada i: enquanto o topo for mais frio que temperaturas[i], desempilhe j e faça resposta[j] = i − j.', 'Empilhe i.', 'Quem sobrar na pilha fica com 0.'],
        tempo: 'O(n)',
        espaco: 'O(n)',
      },
    ],
  },

  'janela-maxima': {
    abordagens: [
      {
        titulo: 'Recalcular cada janela',
        ideia: 'Para cada uma das n − k + 1 janelas, percorra os k elementos e pegue o maior.',
        passos: ['Para cada i de 0 a n − k: resposta.push(max(nums[i..i+k))).'],
        tempo: 'O(n·k)',
        espaco: 'O(1)',
      },
      {
        titulo: 'Heap de máximo',
        ideia: 'Guarde (valor, índice) num heap. O topo é o máximo — mas pode ter saído da janela; nesse caso, descarte-o e olhe o próximo.',
        passos: ['Insira cada (nums[i], i) no heap.', 'Enquanto o índice do topo ≤ i − k, remova.', 'A partir de i = k − 1, o topo é o máximo da janela.'],
        tempo: 'O(n log n)',
        espaco: 'O(n)',
      },
      {
        titulo: 'Fila dupla monotônica',
        ideia: 'Se um número chega e é maior que outros ainda na janela, esses outros nunca mais serão máximo: saem pelo fim. A fila fica decrescente, e o máximo é sempre a frente — que sai quando escapa da janela.',
        passos: ['Ao chegar i: tire do fim todo índice com valor ≤ nums[i]; ponha i no fim.', 'Se a frente ≤ i − k, tire da frente.', 'A partir de i = k − 1, nums[frente] é o máximo.'],
        tempo: 'O(n)',
        espaco: 'O(k)',
      },
    ],
  },
};
