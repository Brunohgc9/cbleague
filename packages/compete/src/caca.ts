/**
 * Caça ao bug — o código já vem escrito, com um defeito, e **não dá para rodar**.
 *
 * ══ Por que este modo existe ══════════════════════════════════════════════
 *
 * Lopez et al. (2008) mediram a hierarquia: **rastrear** → **explicar** →
 * escrever. Rastrear e explicar juntos respondem por **46% da variância** na
 * capacidade de escrever código. O produto inteiro exercitava o terceiro degrau
 * e pulava os dois primeiros — a pessoa escrevia, rodava, e o computador dizia
 * se estava certo. Quem nunca é obrigado a prever o que o código faz aprende a
 * consultar o resultado em vez de a ler o programa.
 *
 * Aqui o botão de rodar **não existe**. A única forma de responder é ler.
 *
 * ══ As quatro etapas, nesta ordem ═════════════════════════════════════════
 *
 * 1. **Qual linha** tem o defeito — isto é rastrear.
 * 2. **Qual caso** ele quebra — isto é rastrear com uma entrada concreta na
 *    cabeça, que é mais difícil e mais útil.
 * 3. **Por quê** — isto é explicar, o degrau que a literatura aponta como o que
 *    mais prevê a capacidade de escrever.
 * 4. **Conserte** — isto é escrever, o terceiro degrau. Apontar o defeito e não
 *    saber arrumá-lo é meio diagnóstico; a hierarquia do Lopez termina aqui, e
 *    parar na causa deixaria o modo a um passo de fechar o ciclo.
 *
 * Cada etapa vale um degrau. Três códigos por partida dão doze degraus, que é o
 * que mantém o placar andando — o mesmo motivo que fez o duelo passar a pontuar
 * por caso de teste.
 *
 * ══ "Sem compilar" continua valendo, e é na etapa 4 que isso fica delicado ══
 *
 * Conferir uma correção exige **executá-la**. A regra que importa segue de pé:
 * **não há botão de rodar enquanto se procura**. A execução acontece uma vez
 * só, na submissão da correção, depois de a pessoa já ter se comprometido com
 * um diagnóstico — então ela não serve para varrer hipóteses, que era o que o
 * modo existe para impedir. Correção que ainda falha custa a mesma espera
 * crescente de qualquer palpite errado.
 *
 * E o código corrigido **não roda aqui**: este pacote é TypeScript puro e o
 * `CLAUDE.md` exige Worker para código de usuário. A máquina recebe só quantos
 * casos passaram, exatamente como no duelo.
 *
 * ══ Por que o chute custa ═════════════════════════════════════════════════
 *
 * Sem penalidade, clicar em todas as linhas ganha a partida, e o modo mede
 * velocidade de clique em vez de leitura. A espera cresce — 10 s, 20 s, 40 s —
 * e **zera a cada código novo**: a penalidade é para desencorajar varredura
 * dentro de um problema, não para punir quem travou num e seguiu em frente.
 *
 * Errar continua não tirando ponto (P1). O custo é tempo, e tempo é o recurso
 * que a partida já disputa.
 *
 * ══ De onde vêm os desafios ═══════════════════════════════════════════════
 *
 * De `desafios.ts`: pega-se a solução de referência e planta-se **um** defeito.
 * O arnês (`test/caca-validos.test.ts`) prova duas coisas de graça — que o
 * código quebrado falha **exatamente** nos casos declarados, e que o `correto`
 * passa em todos. Desafio de caça que mente não entra na build.
 */
import type { CasoDeTeste, Comparador, Dificuldade } from './desafios.js';

/**
 * Hoje só `javascript`.
 *
 * Não porque o modo dependa de executar — ninguém compila aqui, e jogar em C#
 * funcionaria amanhã. É porque o **arnês** só consegue provar o defeito na
 * linguagem que ele roda. Desafio não verificado é desafio que mente quando
 * alguém estiver jogando, que é o pior momento possível para descobrir. As
 * outras cinco entram quando o juiz da SPEC-001 estiver de pé: o campo já está
 * aqui e o carregador já o lê.
 */
export type LinguagemDeCaca = 'javascript';

export interface DesafioDeCaca {
  readonly id: string;
  /** O desafio de código de onde este defeito foi plantado. */
  readonly origem: string;
  readonly titulo: string;
  readonly dificuldade: Dificuldade;
  readonly linguagem: LinguagemDeCaca;
  readonly funcao: string;
  readonly comparador: Comparador;
  /** O código com o defeito. É o que aparece na tela. */
  readonly codigo: string;
  /** Linha do defeito, **1-indexada**, contando a primeira linha do `codigo`. */
  readonly linhaDoDefeito: number;
  /** Índices dos casos que o defeito quebra. Mais de um é mais difícil. */
  readonly casosQuebrados: readonly number[];
  /** Todos os casos, com o esperado visível — é o que substitui rodar. */
  readonly casos: readonly CasoDeTeste[];
  /** Quatro causas plausíveis; uma certa. É o degrau "explicar". */
  readonly causas: readonly string[];
  readonly causaCerta: number;
  /** O mesmo código sem o defeito. Vira o rastro mostrado no fim. */
  readonly correto: string;
}

/**
 * Os defeitos.
 *
 * Todos são erros que alguém **escreve de verdade** — inicializar com zero por
 * hábito, esquecer o `sort`, varrer oito vizinhos em vez de quatro. Defeito
 * inventado (uma variável trocada por outra sem motivo) ensina a procurar
 * esquisitice; defeito real ensina a ler código.
 *
 * As causas erradas também são plausíveis de propósito. Quatro alternativas em
 * que três são absurdas não é pergunta, é formalidade.
 */
export const CACAS: readonly DesafioDeCaca[] = [
  {
    id: 'caca-melhor-lucro',
    origem: 'melhor-lucro',
    titulo: 'Melhor lucro',
    dificuldade: 'facil',
    linguagem: 'javascript',
    funcao: 'melhorLucro',
    comparador: 'exato',
    // Esqueceu de **guardar o máximo**: `lucro` passa a ser a última diferença
    // calculada, não a maior. Some em toda lista decrescente, em toda lista de
    // um elemento, e em qualquer caso onde o melhor dia seja o último — por
    // isso passa em quatro dos seis casos.
    //
    // Primeira tentativa foi `menor = 0`, que quebrava cinco de seis: defeito
    // que derruba quase tudo se acha rodando o primeiro caso, e aí a partida
    // não exige leitura nenhuma. O arnês pegou.
    codigo: `function melhorLucro(precos) {
  let menor = Infinity;
  let lucro = 0;
  for (const preco of precos) {
    if (preco < menor) menor = preco;
    else lucro = preco - menor;
  }
  return lucro;
}`,
    linhaDoDefeito: 6,
    casosQuebrados: [0, 5],
    casos: [
      { entrada: [[7, 1, 5, 3, 6, 4]], esperado: 5 },
      { entrada: [[7, 6, 4, 3, 1]], esperado: 0 },
      { entrada: [[]], esperado: 0 },
      { entrada: [[2, 4, 1]], esperado: 2, oculto: true },
      { entrada: [[5]], esperado: 0, oculto: true },
      { entrada: [[3, 2, 6, 5, 0, 3]], esperado: 4, oculto: true },
    ],
    causas: [
      '`lucro` recebe a diferença de cada dia sem comparar com a melhor já encontrada — no fim ele guarda a última, não a maior.',
      'O acumulador do menor preço começa em `Infinity`, e deveria começar no primeiro preço da lista.',
      'O laço percorre os preços na ordem errada: deveria ir do fim para o começo.',
      'Lista vazia devolve 0 por acidente, e não porque o código trate o caso.',
    ],
    causaCerta: 0,
    correto: `function melhorLucro(precos) {
  let menor = Infinity;
  let lucro = 0;
  for (const preco of precos) {
    if (preco < menor) menor = preco;
    else if (preco - menor > lucro) lucro = preco - menor;
  }
  return lucro;
}`,
  },

  {
    id: 'caca-balanceado',
    origem: 'balanceado',
    titulo: 'Parênteses balanceados',
    dificuldade: 'facil',
    linguagem: 'javascript',
    funcao: 'estaBalanceado',
    comparador: 'exato',
    // Checa o fechamento e esquece que sobrou coisa aberta. Passa em tudo que
    // fecha errado e falha só no que **não fecha** — por isso é difícil de ver
    // sem pensar numa entrada concreta.
    codigo: `function estaBalanceado(s) {
  const par = { ')': '(', ']': '[', '}': '{' };
  const pilha = [];
  for (const c of s) {
    if (c === '(' || c === '[' || c === '{') pilha.push(c);
    else if (pilha.pop() !== par[c]) return false;
  }
  return true;
}`,
    linhaDoDefeito: 8,
    casosQuebrados: [3, 5],
    casos: [
      { entrada: ['()[]{}'], esperado: true },
      { entrada: ['(]'], esperado: false },
      { entrada: ['{[()]}'], esperado: true },
      { entrada: ['('], esperado: false },
      { entrada: [''], esperado: true, oculto: true },
      { entrada: ['(('], esperado: false, oculto: true },
      { entrada: [')('], esperado: false, oculto: true },
    ],
    causas: [
      'Chegar ao fim do laço não significa estar balanceado: o que sobrou aberto na pilha nunca é verificado.',
      'O mapa `par` está invertido — ele deveria mapear abertura para fechamento.',
      '`pilha.pop()` remove o elemento errado; deveria ser `pilha.shift()`.',
      'A string vazia deveria devolver `false`, e o código devolve `true`.',
    ],
    causaCerta: 0,
    correto: `function estaBalanceado(s) {
  const par = { ')': '(', ']': '[', '}': '{' };
  const pilha = [];
  for (const c of s) {
    if (c === '(' || c === '[' || c === '{') pilha.push(c);
    else if (pilha.pop() !== par[c]) return false;
  }
  return pilha.length === 0;
}`,
  },

  {
    id: 'caca-duas-somas',
    origem: 'duas-somas',
    titulo: 'Duas somas',
    dificuldade: 'facil',
    linguagem: 'javascript',
    funcao: 'duasSomas',
    comparador: 'exato',
    // Off-by-one no laço: o último elemento nunca é consultado. Some em toda
    // lista cujo par fecha antes do fim, e em toda lista sem par nenhum.
    //
    // Primeira tentativa foi gravar no mapa antes de consultar — mas aí o
    // elemento casa consigo mesmo e o defeito quebra cinco dos seis casos. O
    // arnês recusou.
    codigo: `function duasSomas(nums, alvo) {
  const visto = new Map();
  for (let i = 0; i < nums.length - 1; i++) {
    const falta = alvo - nums[i];
    if (visto.has(falta)) return [visto.get(falta), i];
    visto.set(nums[i], i);
  }
  return [];
}`,
    linhaDoDefeito: 3,
    casosQuebrados: [1, 2, 4],
    casos: [
      { entrada: [[2, 7, 11, 15], 9], esperado: [0, 1] },
      { entrada: [[3, 2, 4], 6], esperado: [1, 2] },
      { entrada: [[3, 3], 6], esperado: [0, 1] },
      { entrada: [[1, 5, 9], 2], esperado: [], oculto: true },
      { entrada: [[0, 4, 3, 0], 0], esperado: [0, 3], oculto: true },
      { entrada: [[4, 1, 6], 8], esperado: [], oculto: true },
    ],
    causas: [
      'O laço para um elemento antes do fim, então o último número nunca é consultado contra o que já passou — e é justamente ele que fecha vários pares.',
      'O elemento entra no mapa depois da consulta, e por isso o par com índices adjacentes se perde.',
      'O mapa guarda valor → índice, e deveria guardar índice → valor.',
      'Devolver `[]` para "não existe par" confunde com o par de índices 0 e 0.',
    ],
    causaCerta: 0,
    correto: `function duasSomas(nums, alvo) {
  const visto = new Map();
  for (let i = 0; i < nums.length; i++) {
    const falta = alvo - nums[i];
    if (visto.has(falta)) return [visto.get(falta), i];
    visto.set(nums[i], i);
  }
  return [];
}`,
  },

  {
    id: 'caca-anagramas',
    origem: 'anagramas',
    titulo: 'Agrupar anagramas',
    dificuldade: 'medio',
    linguagem: 'javascript',
    funcao: 'agruparAnagramas',
    comparador: 'conjunto',
    // Falta o `.sort()`. A chave vira a própria palavra, então cada anagrama
    // abre um grupo — mas palavras **idênticas** continuam agrupando, o que
    // faz o defeito passar em metade dos casos.
    codigo: `function agruparAnagramas(palavras) {
  const grupos = new Map();
  for (const palavra of palavras) {
    const chave = palavra.split('').join('');
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(palavra);
  }
  return [...grupos.values()];
}`,
    linhaDoDefeito: 4,
    casosQuebrados: [0, 3],
    casos: [
      { entrada: [['eat', 'tea', 'tan', 'ate', 'nat', 'bat']], esperado: [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']] },
      { entrada: [['']], esperado: [['']] },
      { entrada: [['a']], esperado: [['a']] },
      { entrada: [['abc', 'bca', 'cab', 'xyz']], esperado: [['abc', 'bca', 'cab'], ['xyz']], oculto: true },
      { entrada: [[]], esperado: [], oculto: true },
      { entrada: [['aa', 'aa', 'aa']], esperado: [['aa', 'aa', 'aa']], oculto: true },
    ],
    causas: [
      'A chave é a própria palavra: sem ordenar as letras, dois anagramas geram chaves diferentes e abrem grupos separados.',
      'O `Map` não aceita string como chave; deveria ser um objeto comum.',
      '`[...grupos.values()]` devolve os grupos na ordem errada.',
      'Palavras repetidas sobrescrevem o grupo em vez de entrar nele.',
    ],
    causaCerta: 0,
    correto: `function agruparAnagramas(palavras) {
  const grupos = new Map();
  for (const palavra of palavras) {
    const chave = palavra.split('').sort().join('');
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(palavra);
  }
  return [...grupos.values()];
}`,
  },

  {
    id: 'caca-moedas',
    origem: 'moedas',
    titulo: 'Troco mínimo',
    dificuldade: 'dificil',
    linguagem: 'javascript',
    funcao: 'moedas',
    comparador: 'exato',
    // Guloso no lugar de programação dinâmica. É o erro mais comum deste
    // problema e passa em todo conjunto canônico — inclusive no de moedas de
    // verdade, que é o que o torna convincente.
    codigo: `function moedas(moedas, alvo) {
  const ordenadas = [...moedas].sort((a, b) => b - a);
  let resto = alvo;
  let usadas = 0;
  for (const moeda of ordenadas) {
    while (resto >= moeda) {
      resto -= moeda;
      usadas++;
    }
  }
  return resto === 0 ? usadas : -1;
}`,
    linhaDoDefeito: 6,
    casosQuebrados: [0],
    casos: [
      { entrada: [[1, 3, 4], 6], esperado: 2 },
      { entrada: [[1, 2, 5], 11], esperado: 3 },
      { entrada: [[2], 3], esperado: -1 },
      { entrada: [[1], 0], esperado: 0, oculto: true },
      { entrada: [[2, 5, 10], 1], esperado: -1, oculto: true },
      { entrada: [[1, 5, 10, 25], 30], esperado: 2, oculto: true },
    ],
    causas: [
      'Pegar sempre a maior moeda que cabe é guloso, e guloso não é ótimo: com {1,3,4} e alvo 6, o 4 leva a 4+1+1 em vez de 3+3.',
      'A ordenação está invertida: deveria ir da menor para a maior.',
      'O `while` deveria ser um `if` — ele consome a mesma moeda vezes demais.',
      'Alvo 0 deveria devolver -1, e o código devolve 0.',
    ],
    causaCerta: 0,
    correto: `function moedas(moedas, alvo) {
  const dp = new Array(alvo + 1).fill(Infinity);
  dp[0] = 0;
  for (let valor = 1; valor <= alvo; valor++) {
    for (const moeda of moedas) {
      if (moeda <= valor) dp[valor] = Math.min(dp[valor], dp[valor - moeda] + 1);
    }
  }
  return dp[alvo] === Infinity ? -1 : dp[alvo];
}`,
  },

  {
    id: 'caca-ilhas',
    origem: 'ilhas',
    titulo: 'Número de ilhas',
    dificuldade: 'dificil',
    linguagem: 'javascript',
    funcao: 'numeroDeIlhas',
    comparador: 'exato',
    // Oito vizinhos em vez de quatro. O desafio de código já tem o caso da
    // diagonal exatamente para pegar isto — aqui ele vira a resposta.
    codigo: `function numeroDeIlhas(grade) {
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
      pilha.push([y + 1, x + 1], [y - 1, x - 1], [y + 1, x - 1], [y - 1, x + 1]);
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
    linhaDoDefeito: 15,
    // Dois casos, e o primeiro surpreende: na grade 4×4 as terras de (2,2) e
    // (3,3) se tocam **pelo canto**, então a varredura de oito vizinhos funde
    // as duas em uma. Eu tinha declarado só o caso explícito da diagonal; o
    // arnês achou o outro.
    casosQuebrados: [0, 5],
    casos: [
      { entrada: [[[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]], esperado: 3 },
      { entrada: [[[0, 0], [0, 0]]], esperado: 0 },
      { entrada: [[[1, 0, 1, 0, 1]]], esperado: 3 },
      { entrada: [[[1, 1, 1], [0, 1, 0], [1, 1, 1]]], esperado: 1, oculto: true },
      { entrada: [[[1]]], esperado: 1, oculto: true },
      { entrada: [[[1, 0], [0, 1]]], esperado: 2, oculto: true },
    ],
    causas: [
      'A busca empilha os vizinhos na diagonal: duas terras que só se tocam pelo canto passam a contar como uma ilha só.',
      'A pilha deveria ser uma fila — com `pop()` a busca visita na ordem errada.',
      'A matriz `visto` é marcada tarde demais, e a mesma célula entra na pilha duas vezes.',
      'A grade de uma linha só não é tratada, porque `colunas` lê `grade[0]`.',
    ],
    causaCerta: 0,
    correto: `function numeroDeIlhas(grade) {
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
  },
];

/** Quantos códigos uma partida de caça tem. Três × quatro achados = 12 degraus. */
export const CODIGOS_POR_PARTIDA = 3;

/** O que cada código vale: linha, caso, causa e **correção**. */
export const ACHADOS_POR_CODIGO = 4;

/** Espera, em segundos, após o 1º, 2º e 3º+ palpite errado **no mesmo código**. */
export const PENALIDADES = [10, 20, 40] as const;

export function cacaPorId(id: string): DesafioDeCaca | undefined {
  return CACAS.find((c) => c.id === id);
}
