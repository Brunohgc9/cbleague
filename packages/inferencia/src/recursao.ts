/**
 * A inferência de recursão.
 *
 * O outro eixo: a forma diz **o que** o aluno construiu na memória; isto diz
 * **como** ele percorreu. E, de novo, sem perguntar: a evidência é a pilha de
 * chamadas real, não a presença da palavra "recursão" em algum lugar.
 *
 * ── O que dá para afirmar da pilha ─────────────────────────────────────────
 * - **Recursiva** — a mesma função aparece duas vezes na pilha ao mesmo tempo.
 * - **Mútua** — `a` chama `b` que chama `a`. É recursão que quase todo detector
 *   por nome perde, porque nenhuma das duas funções chama a si mesma.
 * - **Em árvore** — algum quadro faz mais de uma chamada recursiva. É a
 *   diferença entre percorrer uma lista e explorar um espaço de busca, e é a
 *   diferença entre O(n) e O(2ⁿ).
 * - **Subproblema repetido** — o mesmo argumento resolvido mais de uma vez. É
 *   a lição inteira de memoização, e ela aparece sozinha nos dados.
 *
 * ── O que não dá, e por isso não se afirma ─────────────────────────────────
 * Recursão de cauda não se distingue com segurança só de entrada e saída de
 * quadro — precisaria saber se a chamada é a última expressão avaliada. Então
 * ela não é reportada. Afirmar "é recursão de cauda" errado ensina errado.
 */

export interface EventoDePilha {
  readonly tipo: 'entra' | 'sai';
  /** Identidade da função. Pode ser o nome ou uma posição — não é interpretado. */
  readonly funcao: string;
  /** Assinatura dos argumentos, já em texto. Vazio quando não coletada. */
  readonly argumentos: string;
  readonly linha: number;
}

export type ClasseDeRecursao = 'nenhuma' | 'linear' | 'em-arvore' | 'mutua';

export interface Chamada {
  readonly funcao: string;
  readonly argumentos: string;
  readonly profundidade: number;
  /** Quantas chamadas este quadro fez. Zero é caso-base — ou acerto de cache. */
  readonly filhos: number;
  /** Este argumento já tinha aparecido antes. */
  readonly repetido: boolean;
  /**
   * Já tinha aparecido **e** o quadro trabalhou de novo.
   *
   * É o que separa Fibonacci ingênuo de Fibonacci com memo. Nos dois o mesmo
   * argumento reaparece; no memoizado o quadro devolve na hora, sem filhos.
   * Contar só "reapareceu" diria que o memo não mudou nada — e mudou tudo.
   */
  readonly recalculado: boolean;
}

export interface InferenciaDeRecursao {
  readonly classe: ClasseDeRecursao;
  readonly confianca: number;
  readonly porque: string;
  readonly profundidadeMaxima: number;
  readonly totalDeChamadas: number;
  /** Ramificação média dos quadros que chamaram alguém. */
  readonly ramificacao: number;
  /**
   * Quantos quadros **recalcularam** um subproblema já resolvido.
   *
   * Zero num código memoizado, alto num ingênuo. É a única métrica aqui que
   * mede desperdício em vez de forma, e é a que justifica a lição de memo.
   */
  readonly repetidos: number;
  /** As funções envolvidas no ciclo, quando é mútua. */
  readonly ciclo: readonly string[];
  readonly chamadas: readonly Chamada[];
}

const VAZIA: InferenciaDeRecursao = {
  classe: 'nenhuma',
  confianca: 0.9,
  porque: 'nenhuma função se chamou de volta',
  profundidadeMaxima: 0,
  totalDeChamadas: 0,
  ramificacao: 0,
  repetidos: 0,
  ciclo: [],
  chamadas: [],
};

interface Quadro {
  readonly funcao: string;
  readonly argumentos: string;
  readonly profundidade: number;
  /** Onde este quadro mora em `chamadas` — a contagem de filhos só fecha na saída. */
  readonly registro: number;
  filhos: number;
}

/**
 * Reconstrói a árvore de chamadas dos eventos e classifica.
 *
 * Um `sai` sem `entra` correspondente é ignorado em vez de estourar: o código
 * do aluno pode ter lançado exceção no meio, e um traço parcial continua sendo
 * um traço que ensina alguma coisa.
 */
export function inferirRecursao(eventos: readonly EventoDePilha[]): InferenciaDeRecursao {
  if (eventos.length === 0) return VAZIA;

  const pilha: Quadro[] = [];
  const chamadas: Chamada[] = [];
  const jaResolvidos = new Set<string>();
  const arestasEntreFuncoes = new Set<string>();

  let profundidadeMaxima = 0;
  let repetidos = 0;
  let recursivaDireta = false;
  let maxFilhosRecursivos = 0;

  for (const evento of eventos) {
    if (evento.tipo === 'entra') {
      const pai = pilha[pilha.length - 1];
      if (pai !== undefined) {
        pai.filhos += 1;
        arestasEntreFuncoes.add(`${pai.funcao}>${evento.funcao}`);
      }

      // A mesma função já aberta na pilha: é recursão, direta ou indireta.
      const jaNaPilha = pilha.some((q) => q.funcao === evento.funcao);
      if (jaNaPilha) recursivaDireta = true;

      const assinatura = `${evento.funcao}(${evento.argumentos})`;
      const repetido = evento.argumentos !== '' && jaResolvidos.has(assinatura);
      jaResolvidos.add(assinatura);

      const quadro: Quadro = {
        funcao: evento.funcao,
        argumentos: evento.argumentos,
        profundidade: pilha.length,
        registro: chamadas.length,
        filhos: 0,
      };
      pilha.push(quadro);
      if (pilha.length > profundidadeMaxima) profundidadeMaxima = pilha.length;

      chamadas.push({
        funcao: quadro.funcao,
        argumentos: quadro.argumentos,
        profundidade: quadro.profundidade,
        filhos: 0,
        repetido,
        recalculado: false,
      });
      continue;
    }

    const saindo = pilha.pop();
    if (saindo === undefined) continue;
    if (saindo.filhos > maxFilhosRecursivos) maxFilhosRecursivos = saindo.filhos;

    // Só na saída se sabe quantos filhos o quadro abriu — e é isso que decide
    // se ele recalculou ou apenas leu um valor já guardado.
    const antiga = chamadas[saindo.registro];
    if (antiga !== undefined) {
      const recalculado = antiga.repetido && saindo.filhos > 0;
      if (recalculado) repetidos += 1;
      chamadas[saindo.registro] = { ...antiga, filhos: saindo.filhos, recalculado };
    }
  }

  if (!recursivaDireta) {
    return { ...VAZIA, totalDeChamadas: chamadas.length, chamadas, profundidadeMaxima };
  }

  const ciclo = acharCiclo(arestasEntreFuncoes);
  const comFilhos = chamadas.filter((c) => c.filhos > 0);
  const ramificacao =
    comFilhos.length === 0
      ? 0
      : comFilhos.reduce((soma, c) => soma + c.filhos, 0) / comFilhos.length;

  const emArvore = maxFilhosRecursivos > 1;
  const mutua = ciclo.length > 1;

  const classe: ClasseDeRecursao = mutua ? 'mutua' : emArvore ? 'em-arvore' : 'linear';

  const porque = mutua
    ? `${ciclo.join(' → ')} → ${ciclo[0] ?? ''}: nenhuma se chama, mas juntas fecham o ciclo`
    : emArvore
      ? `algum quadro abriu ${maxFilhosRecursivos} chamadas — a recursão ramifica`
      : 'cada quadro abriu no máximo uma chamada — a recursão desce em linha';

  return {
    classe,
    // Profundidade 2 é compatível com uma coincidência; a partir de 3 a pilha
    // já mostra o padrão.
    confianca: profundidadeMaxima >= 3 ? 0.95 : 0.6,
    porque,
    profundidadeMaxima,
    totalDeChamadas: chamadas.length,
    ramificacao,
    repetidos,
    ciclo,
    chamadas,
  };
}

/**
 * O menor ciclo no grafo de "quem chama quem".
 *
 * Devolve `[f]` para recursão direta e `[a, b]` para mútua. É o que separa
 * "esta função se chama" de "estas duas se chamam" na explicação ao aluno.
 */
function acharCiclo(arestas: ReadonlySet<string>): readonly string[] {
  const saida = new Map<string, string[]>();
  for (const aresta of arestas) {
    const [de, para] = aresta.split('>');
    if (de === undefined || para === undefined) continue;
    saida.set(de, [...(saida.get(de) ?? []), para]);
  }

  let menor: readonly string[] | null = null;

  for (const inicio of saida.keys()) {
    // Busca em largura guardando o caminho: o primeiro retorno ao início é o
    // ciclo mais curto que passa por ele.
    const fila: string[][] = [[inicio]];
    const vistos = new Set<string>();

    while (fila.length > 0) {
      const caminho = fila.shift();
      if (caminho === undefined) break;
      const ultimo = caminho[caminho.length - 1] as string;

      for (const proximo of saida.get(ultimo) ?? []) {
        if (proximo === inicio) {
          if (menor === null || caminho.length < menor.length) menor = caminho;
          continue;
        }
        if (vistos.has(proximo)) continue;
        vistos.add(proximo);
        fila.push([...caminho, proximo]);
      }
    }
  }

  return menor ?? [];
}
