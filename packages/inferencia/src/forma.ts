/**
 * O classificador de forma.
 *
 * Recebe a fotografia da memória e responde **o que o aluno construiu**, sem
 * ter perguntado nada e sem olhar um único nome de variável.
 *
 * ── De onde vem a regra ────────────────────────────────────────────────────
 * De Ghiya & Hendren, *"Is it a Tree, a DAG, or a Cyclic Graph?"* (POPL '96):
 * a diferença entre árvore, DAG e grafo cíclico **não está no código, está no
 * formato em tempo de execução**. Dois campos de ponteiro podem ser uma árvore
 * binária num programa e um grafo no outro; o que decide é se algum nó tem
 * mais de um pai e se existe ciclo. Então é exatamente isso que se mede aqui:
 * grau de entrada e ciclo.
 *
 * É por isso que a pergunta "qual estrutura você vai usar?" nunca precisa ser
 * feita — e por isso ela seria uma pergunta ruim: o aluno responderia "árvore"
 * e construiria um DAG sem perceber. A memória não erra essa resposta.
 *
 * ── As duas famílias ───────────────────────────────────────────────────────
 * Um grafo em JavaScript nasce de dois jeitos, e os dois precisam funcionar:
 *
 * 1. **Por referência** — `{ valor, vizinhos: [outroNo, ...] }`. Os vértices
 *    são objetos e as arestas são ponteiros.
 * 2. **Por adjacência** — `const g = {}; g[a].push(b)`. Os vértices são
 *    números ou strings e as arestas moram numa lista dentro de um dicionário.
 *
 * A segunda é a mais comum em prova de faculdade, e um classificador que só
 * olha ponteiro não enxerga nenhuma delas.
 *
 * ── Quando não dá para saber ───────────────────────────────────────────────
 * A classe vira `indeterminada` e a confiança cai. É a mesma disciplina da
 * ADR-006 do projeto para complexidade: **inferência fraca é declarada fraca**,
 * nunca chutada com cara de certeza. Uma tela que afirma "isto é uma árvore"
 * sobre um `{}` vazio ensina errado.
 */
import type { Heap, NoDoHeap, Primitivo } from './heap.js';

export type Classe =
  | 'sequencia'
  | 'matriz'
  | 'mapa'
  | 'lista'
  | 'lista-dupla'
  | 'lista-circular'
  | 'arvore-binaria'
  | 'arvore'
  | 'dag'
  | 'grafo'
  | 'indeterminada';

/** Como os vértices foram encontrados. Muda o desenho, não a classificação. */
export type Familia = 'referencia' | 'adjacencia' | 'plana';

export interface Vertice {
  /** Chave estável: id do heap, ou o próprio valor primitivo em texto. */
  readonly id: string;
  readonly rotulo: string;
}

export interface Aresta {
  readonly de: string;
  readonly para: string;
  /** O campo que criou a aresta. Aparece na tela como rótulo da seta. */
  readonly porCampo: string;
  /**
   * A aresta saiu de dentro de uma coleção — `no.vizinhos.push(outro)` — e não
   * de um campo que guarda **uma** referência — `no.prox = outro`.
   *
   * É a diferença entre "este nó tem uma lista de ligações" e "este nó tem o
   * próximo". Ninguém guarda o único sucessor de uma lista circular dentro de
   * um array, e é isso que impede um triângulo de vizinhos de ser lido como
   * lista. Não olha nome nenhum: olha se o valor do campo era uma coleção.
   */
  readonly viaColecao: boolean;
}

export interface Inferencia {
  readonly classe: Classe;
  readonly familia: Familia;
  /** 0 a 1. Abaixo de 0,5 a tela mostra a estrutura mas não afirma a classe. */
  readonly confianca: number;
  /** A evidência, em uma frase — vira o texto que a tela mostra ao aluno. */
  readonly porque: string;
  readonly vertices: readonly Vertice[];
  readonly arestas: readonly Aresta[];
  readonly metricas: {
    readonly nos: number;
    readonly arestas: number;
    readonly temCiclo: boolean;
    readonly maxGrauDeEntrada: number;
    readonly maxGrauDeSaida: number;
    /** Raízes: grau de entrada zero. Uma só numa árvore. */
    readonly fontes: number;
  };
}

/* ── Medidas sobre um grafo qualquer ──────────────────────────────────────── */

interface Medidas {
  readonly temCiclo: boolean;
  readonly maxGrauDeEntrada: number;
  readonly maxGrauDeSaida: number;
  readonly fontes: number;
}

/**
 * Ciclo por DFS de três cores.
 *
 * Iterativa: um grafo com dez mil nós numa lista ligada tem profundidade dez
 * mil, e a recursão morreria antes de responder.
 */
function medir(vertices: readonly string[], arestas: readonly Aresta[]): Medidas {
  const saida = new Map<string, string[]>();
  const entrada = new Map<string, number>();
  for (const v of vertices) {
    saida.set(v, []);
    entrada.set(v, 0);
  }
  for (const a of arestas) {
    saida.get(a.de)?.push(a.para);
    entrada.set(a.para, (entrada.get(a.para) ?? 0) + 1);
  }

  const BRANCO = 0;
  const CINZA = 1;
  const PRETO = 2;
  const cor = new Map<string, number>(vertices.map((v) => [v, BRANCO]));
  let temCiclo = false;

  for (const inicio of vertices) {
    if (cor.get(inicio) !== BRANCO) continue;
    const pilha: { v: string; i: number }[] = [{ v: inicio, i: 0 }];
    cor.set(inicio, CINZA);

    while (pilha.length > 0) {
      const topo = pilha[pilha.length - 1];
      if (topo === undefined) break;
      const vizinhos = saida.get(topo.v) ?? [];

      if (topo.i >= vizinhos.length) {
        cor.set(topo.v, PRETO);
        pilha.pop();
        continue;
      }

      const proximo = vizinhos[topo.i] as string;
      topo.i += 1;
      const c = cor.get(proximo);
      // Aresta para um nó ainda aberto na pilha: é aresta de retorno, é ciclo.
      if (c === CINZA) temCiclo = true;
      if (c === BRANCO) {
        cor.set(proximo, CINZA);
        pilha.push({ v: proximo, i: 0 });
      }
    }
  }

  let maxEntrada = 0;
  let maxSaida = 0;
  let fontes = 0;
  for (const v of vertices) {
    const e = entrada.get(v) ?? 0;
    const s = (saida.get(v) ?? []).length;
    if (e > maxEntrada) maxEntrada = e;
    if (s > maxSaida) maxSaida = s;
    if (e === 0) fontes += 1;
  }

  return { temCiclo, maxGrauDeEntrada: maxEntrada, maxGrauDeSaida: maxSaida, fontes };
}

/**
 * Lista duplamente ligada, e não um grafo não dirigido.
 *
 * As duas têm a mesma pinta numa medida ingênua: toda aresta tem volta. Um
 * triângulo `a—b—c—a` com vizinhos nos dois sentidos passaria por "lista dupla"
 * se o teste fosse só "todo par é mútuo" — e é justamente o grafo mais comum
 * que um aluno escreve.
 *
 * O que separa: **ignorando a direção, a lista dupla é um caminho.** `n` nós e
 * `n−1` ligações, ninguém com mais de dois vizinhos. O triângulo tem três nós e
 * três ligações, e cai fora na contagem antes de olhar qualquer outra coisa.
 */
function ehCaminhoDuplo(vertices: readonly string[], arestas: readonly Aresta[]): boolean {
  if (arestas.length === 0) return false;

  const dirigidas = new Set(arestas.map((a) => `${a.de}→${a.para}`));
  for (const a of arestas) {
    if (!dirigidas.has(`${a.para}→${a.de}`)) return false;
  }

  const naoDirigidas = new Set(arestas.map((a) => [a.de, a.para].sort().join('→')));
  if (naoDirigidas.size !== vertices.length - 1) return false;

  const grau = new Map<string, number>();
  for (const par of naoDirigidas) {
    for (const v of par.split('→')) grau.set(v, (grau.get(v) ?? 0) + 1);
  }
  return [...grau.values()].every((g) => g <= 2);
}

/**
 * A decisão, dado o grafo e as medidas.
 *
 * A ordem importa: ciclo domina grau de entrada, e grau de entrada domina o
 * número de ponteiros. Uma "árvore binária" cujo nó tem dois pais é um DAG, e
 * chamá-la de árvore seria mentir para quem está aprendendo justamente isso.
 */
function decidir(
  m: Medidas,
  vertices: readonly string[],
  arestas: readonly Aresta[],
  familia: Familia,
): { classe: Classe; porque: string } {
  if (arestas.length === 0) {
    return { classe: 'indeterminada', porque: 'nenhuma ligação entre os nós ainda' };
  }

  if (m.temCiclo) {
    // Quantos campos **distintos** carregam as arestas. Não lê o nome de
    // nenhum deles; só conta. É o que separa três formas que a contagem de
    // grau sozinha confunde:
    //
    //   um campo   → toda ligação é do mesmo tipo: a lista fecha em círculo;
    //   dois campos → ida por um, volta pelo outro: ligação dupla;
    //   três ou mais → é grafo, e nenhum apelido salva.
    const campos = new Set(arestas.map((a) => a.porCampo));
    // Lista, simples ou dupla, guarda **uma** referencia por campo. Se as
    // arestas sairam de colecoes, o autor modelou vizinhanca, nao sucessao.
    const deColecao = arestas.some((a) => a.viaColecao);

    // Com dois nós, ligação dupla e ciclo de dois são o **mesmo desenho**.
    // Não há como decidir, então não se decide: cai em grafo, e a confiança
    // baixa já avisa a tela para não afirmar o nome.
    if (!deColecao && campos.size === 2 && vertices.length >= 3 && ehCaminhoDuplo(vertices, arestas)) {
      return {
        classe: 'lista-dupla',
        porque: 'ida por um campo, volta por outro, e os nós formam um caminho',
      };
    }

    if (!deColecao && campos.size === 1 && m.maxGrauDeSaida <= 1 && m.maxGrauDeEntrada <= 1) {
      return {
        classe: 'lista-circular',
        porque: 'um ponteiro por nó, sempre o mesmo campo, e o último volta ao primeiro',
      };
    }

    return {
      classe: 'grafo',
      porque: 'existe caminho que volta a um nó já visitado — há ciclo',
    };
  }

  if (m.maxGrauDeEntrada > 1) {
    return {
      classe: 'dag',
      porque: `um nó é apontado por ${m.maxGrauDeEntrada} outros — não é árvore, é DAG`,
    };
  }

  if (m.maxGrauDeSaida <= 1) {
    return { classe: 'lista', porque: 'cada nó aponta para no máximo um seguinte' };
  }

  if (m.maxGrauDeSaida === 2 && familia === 'referencia') {
    return { classe: 'arvore-binaria', porque: 'cada nó tem no máximo dois filhos e um pai' };
  }

  return { classe: 'arvore', porque: 'sem ciclo e cada nó tem um pai só' };
}

/* ── Família 1: vértices são objetos, arestas são ponteiros ───────────────── */

interface Candidata {
  readonly assinatura: string;
  readonly ids: readonly number[];
  readonly arestas: readonly Aresta[];
}

function porReferencia(heap: Heap): Candidata | null {
  const porAssinatura = new Map<string, number[]>();
  for (const no of heap.nos.values()) {
    // Array e Set não têm assinatura própria: só entram como campo de alguém.
    if (no.especie === 'array' || no.especie === 'conjunto') continue;
    porAssinatura.set(no.assinatura, [...(porAssinatura.get(no.assinatura) ?? []), no.id]);
  }

  let melhor: Candidata | null = null;

  for (const [assinatura, ids] of porAssinatura) {
    const doGrupo = new Set(ids);
    const arestas: Aresta[] = [];

    for (const id of ids) {
      const no = heap.nos.get(id);
      if (no === undefined) continue;
      for (const campo of no.campos) {
        if (campo.alvo === null) continue;
        const alvo = heap.nos.get(campo.alvo);
        if (alvo === undefined) continue;

        // Ponteiro direto para um nó do mesmo tipo: `no.prox = outro`.
        if (doGrupo.has(alvo.id)) {
          arestas.push({ de: String(id), para: String(alvo.id), porCampo: campo.chave, viaColecao: false });
          continue;
        }

        // Ponteiro para uma lista de nós do mesmo tipo: `no.vizinhos = [...]`.
        // É como quase todo mundo escreve grafo com objeto, e sem este ramo o
        // classificador acharia que cada nó não aponta para ninguém.
        if (alvo.especie === 'array' || alvo.especie === 'conjunto') {
          for (const item of alvo.campos) {
            if (item.alvo !== null && doGrupo.has(item.alvo)) {
              arestas.push({ de: String(id), para: String(item.alvo), porCampo: campo.chave, viaColecao: true });
            }
          }
        }
      }
    }

    if (arestas.length === 0) continue;
    if (melhor === null || ids.length > melhor.ids.length) {
      melhor = { assinatura, ids, arestas };
    }
  }

  return melhor;
}

/* ── Família 2: vértices são primitivos, arestas moram numa lista ─────────── */

function chavesDeAdjacencia(no: NoDoHeap, heap: Heap): Aresta[] | null {
  const arestas: Aresta[] = [];
  let listas = 0;

  for (const campo of no.campos) {
    if (campo.alvo === null) continue;
    const alvo = heap.nos.get(campo.alvo);
    if (alvo === undefined) continue;
    if (alvo.especie !== 'array' && alvo.especie !== 'conjunto') return null;

    listas += 1;
    for (const item of alvo.campos) {
      // Aresta para objeto não é adjacência por valor — isso é o caso 1.
      if (item.alvo !== null) return null;
      if (item.valor === undefined) continue;
      arestas.push({ de: campo.chave, para: String(item.valor), porCampo: campo.chave, viaColecao: true });
    }
  }

  return listas > 0 ? arestas : null;
}

function porAdjacencia(heap: Heap): { vertices: string[]; arestas: Aresta[] } | null {
  let melhor: { vertices: string[]; arestas: Aresta[] } | null = null;

  for (const no of heap.nos.values()) {
    if (no.especie !== 'objeto' && no.especie !== 'mapa') continue;
    const arestas = chavesDeAdjacencia(no, heap);
    if (arestas === null || arestas.length === 0) continue;

    const chaves = new Set(no.campos.map((c) => c.chave));

    /**
     * A prova de que é adjacência, e não um dicionário qualquer.
     *
     * "Pelo menos um destino é chave" foi a primeira regra e era fraca demais.
     * Ela transformava **agrupar anagramas** em grafo: o dicionário vai de
     * `"aet"` para `["eat","tea","ate"]`, e basta uma palavra que já esteja em
     * ordem alfabética — `"act"` — para ela ser igual à própria chave. Uma
     * coincidência em seis, e o classificador anunciava um grafo que não existe.
     *
     * Num grafo de verdade **quase todo** destino é vértice, porque destino é
     * vértice por definição — o diamante `{a:[b,c], b:[d], c:[d], d:[]}` fecha
     * em 100%. O agrupamento de anagramas fecha em 33%, mesmo contando `"los"`
     * e `"amor"`, que por acaso já estão em ordem alfabética.
     *
     * Então a régua é **proporção**, e só ela. Exigir também "dois destinos
     * distintos" foi a primeira tentativa e derrubava grafo pequeno legítimo:
     * `{a:['b'], b:[], z:[]}` é um grafo de três vértices e uma aresta, e a
     * contagem de coincidências não sabe disso. A proporção sabe.
     */
    const dentro = arestas.filter((a) => chaves.has(a.para)).length;
    if (dentro / arestas.length < 0.6) continue;

    const vertices = [...new Set([...chaves, ...arestas.map((a) => a.para)])];
    if (melhor === null || vertices.length > melhor.vertices.length) melhor = { vertices, arestas };
  }

  return melhor;
}

/* ── Formas planas ────────────────────────────────────────────────────────── */

const ehPrimitivo = (c: { alvo: number | null }): boolean => c.alvo === null;

/**
 * A melhor forma plana no heap inteiro.
 *
 * Não basta olhar a raiz: a raiz é o **objeto de escopo** que o runner monta
 * com as variáveis vivas, então uma matriz nunca está na raiz — está um nível
 * abaixo, guardada numa variável. Varrer tudo e escolher a forma mais
 * específica é o que faz `const dp = [[…]]` ser reconhecido como matriz em vez
 * de "um dicionário chamado dp".
 *
 * A ordem de preferência é a ordem da especificidade: matriz diz mais que
 * sequência, que diz mais que mapa.
 */
const RANQUE: Readonly<Record<string, number>> = { matriz: 3, sequencia: 2, mapa: 1 };

function plana(heap: Heap): Inferencia | null {
  let melhor: Inferencia | null = null;
  for (const no of heap.nos.values()) {
    const candidata = planaDoNo(no, heap);
    if (candidata === null) continue;
    const r = RANQUE[candidata.classe] ?? 0;
    const rMelhor = melhor === null ? -1 : (RANQUE[melhor.classe] ?? 0);
    if (r > rMelhor || (r === rMelhor && candidata.vertices.length > (melhor?.vertices.length ?? 0))) {
      melhor = candidata;
    }
  }
  return melhor;
}

function planaDoNo(raiz: NoDoHeap, heap: Heap): Inferencia | null {
  const vertices = raiz.campos.map((c, i) => ({
    id: String(i),
    rotulo: c.alvo === null ? textoCurto(c.valor) : '⟨obj⟩',
  }));

  if (raiz.especie === 'array') {
    if (raiz.campos.every(ehPrimitivo)) {
      return montarPlana('sequencia', 'todos os itens são valores, não referências', vertices);
    }
    // Matriz: linhas de mesmo comprimento, todas de primitivos.
    const linhas = raiz.campos.map((c) => (c.alvo === null ? null : heap.nos.get(c.alvo)));
    const todasArrays = linhas.every((l) => l !== null && l !== undefined && l.especie === 'array');
    if (todasArrays && linhas.length > 1) {
      const larguras = new Set(linhas.map((l) => l?.campos.length ?? -1));
      const soPrimitivos = linhas.every((l) => l?.campos.every(ehPrimitivo) === true);
      if (larguras.size === 1 && soPrimitivos) {
        const largura = [...larguras][0] ?? 0;
        return montarPlana(
          'matriz',
          `${linhas.length} linhas de ${largura} colunas, todas do mesmo tamanho`,
          vertices,
        );
      }
    }
    return null;
  }

  if ((raiz.especie === 'objeto' || raiz.especie === 'mapa') && raiz.campos.length > 0) {
    if (raiz.campos.every(ehPrimitivo)) {
      const rotulados = raiz.campos.map((c) => ({
        id: c.chave,
        rotulo: `${c.chave}: ${textoCurto(c.valor)}`,
      }));
      return montarPlana('mapa', 'chaves apontando para valores, sem referência entre si', rotulados);
    }
  }

  return null;
}

function textoCurto(v: Primitivo): string {
  if (typeof v === 'string') return v.length > 12 ? `${v.slice(0, 11)}…` : v;
  return String(v);
}

function montarPlana(classe: Classe, porque: string, vertices: readonly Vertice[]): Inferencia {
  return {
    classe,
    familia: 'plana',
    confianca: 0.95,
    porque,
    vertices,
    arestas: [],
    metricas: {
      nos: vertices.length,
      arestas: 0,
      temCiclo: false,
      maxGrauDeEntrada: 0,
      maxGrauDeSaida: 0,
      fontes: vertices.length,
    },
  };
}

/* ── A porta para outras linguagens ───────────────────────────────────────── */

/**
 * Classifica um grafo que veio de qualquer lugar.
 *
 * A fotografia de heap é **uma** fonte de vértices e arestas, não a única. Um
 * programa em C#, C, Java ou Python roda no juiz, emite um trace com os verbos
 * `node` e `link`, e chega aqui com o mesmo par de listas. Daqui para baixo o
 * classificador não sabe — nem precisa saber — de onde o grafo veio.
 *
 * É isto que faz a inferência ser da **plataforma**, e não do JavaScript: o
 * caminho por `acorn` (ADR-011) é o atalho que serve o browser em tempo real; o
 * caminho por trace serve todas as linguagens, e é o mesmo julgamento.
 */
export function classificarGrafo(
  vertices: readonly Vertice[],
  arestas: readonly Aresta[],
  familia: Familia,
): Inferencia {
  const ids = vertices.map((v) => v.id);
  const m = medir(ids, arestas);
  const { classe, porque } = decidir(m, ids, arestas, familia);

  return {
    classe,
    familia,
    confianca: confiancaDe(vertices.length, arestas.length),
    porque,
    vertices,
    arestas,
    metricas: { nos: vertices.length, arestas: arestas.length, ...m },
  };
}

/* ── A entrada ────────────────────────────────────────────────────────────── */

const INDETERMINADA: Inferencia = {
  classe: 'indeterminada',
  familia: 'plana',
  confianca: 0,
  porque: 'ainda não há estrutura suficiente na memória para afirmar nada',
  vertices: [],
  arestas: [],
  metricas: {
    nos: 0,
    arestas: 0,
    temCiclo: false,
    maxGrauDeEntrada: 0,
    maxGrauDeSaida: 0,
    fontes: 0,
  },
};

/**
 * Classifica o que existe na memória.
 *
 * A ordem de tentativa é a ordem da força da evidência: um grafo de ponteiros
 * ou de adjacência é uma afirmação forte; "isto é um array de números" é a
 * resposta de quando nada mais se aplica.
 */
export function inferir(heap: Heap): Inferencia {
  const referencia = porReferencia(heap);
  const adjacencia = porAdjacencia(heap);

  // Empate vai para a referência: objeto com ponteiro é evidência mais direta
  // do que valor que por acaso reaparece como chave.
  const usarReferencia =
    referencia !== null &&
    (adjacencia === null || referencia.ids.length >= adjacencia.vertices.length);

  if (usarReferencia && referencia !== null) {
    const vertices = referencia.ids.map((id) => ({
      id: String(id),
      rotulo: rotuloDoNo(heap.nos.get(id)),
    }));
    const m = medir(vertices.map((v) => v.id), referencia.arestas);
    const { classe, porque } = decidir(m, vertices.map((v) => v.id), referencia.arestas, 'referencia');
    return {
      classe,
      familia: 'referencia',
      confianca: confiancaDe(vertices.length, referencia.arestas.length),
      porque,
      vertices,
      arestas: referencia.arestas,
      metricas: { nos: vertices.length, arestas: referencia.arestas.length, ...m },
    };
  }

  if (adjacencia !== null) {
    const vertices = adjacencia.vertices.map((v) => ({ id: v, rotulo: v }));
    const m = medir(adjacencia.vertices, adjacencia.arestas);
    const { classe, porque } = decidir(m, adjacencia.vertices, adjacencia.arestas, 'adjacencia');
    return {
      classe,
      familia: 'adjacencia',
      confianca: confiancaDe(vertices.length, adjacencia.arestas.length),
      porque,
      vertices,
      arestas: adjacencia.arestas,
      metricas: { nos: vertices.length, arestas: adjacencia.arestas.length, ...m },
    };
  }

  return plana(heap) ?? INDETERMINADA;
}

/**
 * Confiança pelo tamanho da evidência.
 *
 * Dois nós e uma aresta são compatíveis com quase tudo — é cedo para afirmar
 * classe. A partir de três nós a forma começa a excluir alternativas, e aí a
 * tela pode dizer o nome em voz alta.
 */
function confiancaDe(nos: number, arestas: number): number {
  if (nos >= 4 && arestas >= 3) return 0.95;
  if (nos >= 3) return 0.8;
  if (nos >= 2) return 0.45;
  return 0.2;
}

function rotuloDoNo(no: NoDoHeap | undefined): string {
  if (no === undefined) return '?';
  // O primeiro campo primitivo é o que o aluno provavelmente chamaria de
  // "o valor" — e se não houver, o tipo já diz mais que um número de id.
  const primitivo = no.campos.find((c) => c.alvo === null && c.valor !== undefined);
  if (primitivo !== undefined) return textoCurto(primitivo.valor);
  return no.construtor ?? 'nó';
}
