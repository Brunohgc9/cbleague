/**
 * A fotografia da memória.
 *
 * Percorre um valor de JavaScript e devolve o **grafo de objetos** que ele
 * alcança: cada objeto, array, `Map` e `Set` vira um nó; cada propriedade que
 * aponta para outro objeto vira uma aresta.
 *
 * ── Por que isto existe ────────────────────────────────────────────────────
 * O produto precisa dizer "você construiu um grafo" sem perguntar nada e sem
 * olhar o nome de nenhuma variável. A única fonte honesta dessa resposta é a
 * memória: o que o programa **fez**, não o que o programador chamou as coisas.
 * Um nó de árvore com campos `esquerda`/`direita`, `l`/`r` ou `a`/`b` é o mesmo
 * nó de árvore, e nenhuma heurística de nome acerta os três.
 *
 * ── A assinatura de tipo ───────────────────────────────────────────────────
 * Dois nós são "do mesmo tipo" quando têm o **mesmo conjunto de chaves** (ou o
 * mesmo construtor). É isso que permite achar a recursão da estrutura sem
 * nome: um campo é recursivo quando aponta para um nó da mesma assinatura.
 *
 * ── Limites ────────────────────────────────────────────────────────────────
 * O aluno escreve o código, então o heap pode ser enorme ou cíclico. A
 * travessia tem teto de nós e de profundidade, e diz quando truncou — melhor
 * uma resposta parcial e rotulada do que a aba travada.
 */

export type Primitivo = string | number | boolean | bigint | null | undefined;

export type Especie = 'objeto' | 'array' | 'mapa' | 'conjunto';

export interface Campo {
  /** Nome da propriedade, índice do array, ou a chave do `Map` já em texto. */
  readonly chave: string;
  /** Id do nó apontado; `null` quando o valor é primitivo. */
  readonly alvo: number | null;
  /** O valor, quando primitivo. */
  readonly valor: Primitivo;
}

export interface NoDoHeap {
  readonly id: number;
  readonly especie: Especie;
  /** Nome do construtor, quando não é `Object`. Só rotula; não classifica. */
  readonly construtor: string | null;
  readonly campos: readonly Campo[];
  /**
   * As chaves ordenadas, ou `[]:n` para arrays.
   *
   * É a identidade estrutural do nó. Nada aqui olha o **nome** da variável que
   * apontou para ele — só o formato do que ele é.
   */
  readonly assinatura: string;
}

export interface Heap {
  readonly nos: ReadonlyMap<number, NoDoHeap>;
  /** Ids alcançados diretamente pelo valor fotografado, na ordem. */
  readonly raizes: readonly number[];
  /** A travessia bateu num teto — a resposta é parcial e a tela precisa dizer. */
  readonly truncado: boolean;
}

export interface LimitesDaFoto {
  readonly maxNos: number;
  readonly maxProfundidade: number;
  /** Campos por nó. Um array de dez mil não vira dez mil arestas. */
  readonly maxCampos: number;
}

export const LIMITES_PADRAO: LimitesDaFoto = {
  maxNos: 4000,
  maxProfundidade: 64,
  maxCampos: 512,
};

const ehObjeto = (v: unknown): v is object => typeof v === 'object' && v !== null;

/** Primitivo em texto curto, para caber numa célula na tela. */
export function comoTexto(v: Primitivo): string {
  if (typeof v === 'string') return v.length > 24 ? `"${v.slice(0, 21)}…"` : `"${v}"`;
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  return String(v);
}

function especieDe(v: object): Especie {
  if (Array.isArray(v)) return 'array';
  if (v instanceof Map) return 'mapa';
  if (v instanceof Set) return 'conjunto';
  return 'objeto';
}

/** Pares chave→valor de qualquer um dos quatro tipos, com o mesmo formato. */
function paresDe(v: object, especie: Especie, max: number): readonly [string, unknown][] {
  if (especie === 'array') {
    return (v as unknown[]).slice(0, max).map((item, i) => [String(i), item] as const);
  }
  if (especie === 'mapa') {
    return [...(v as Map<unknown, unknown>).entries()]
      .slice(0, max)
      .map(([k, item]) => [typeof k === 'object' && k !== null ? '⟨obj⟩' : String(k), item] as const);
  }
  if (especie === 'conjunto') {
    return [...(v as Set<unknown>).values()].slice(0, max).map((item, i) => [String(i), item] as const);
  }
  // Só as próprias: herdadas e getters do protótipo não são o dado do aluno.
  return Object.entries(v as Record<string, unknown>).slice(0, max);
}

function assinaturaDe(especie: Especie, construtor: string | null, chaves: readonly string[]): string {
  // Array e conjunto não têm chaves com significado — o índice não distingue
  // nada. O que os distingue é o tamanho, e nem isso classifica: só rotula.
  if (especie === 'array') return `[]`;
  if (especie === 'conjunto') return `set`;
  if (especie === 'mapa') return `map`;
  const nome = construtor !== null && construtor !== 'Object' ? construtor : '';
  return `${nome}{${[...chaves].sort().join(',')}}`;
}

/**
 * Fotografa a memória alcançável a partir de `raiz`.
 *
 * Objetos já vistos reaparecem como a **mesma** id — é assim que o ciclo, o
 * compartilhamento e a lista duplamente ligada sobrevivem à travessia em vez
 * de virarem cópias. Sem isso, todo grafo pareceria uma árvore.
 */
export function fotografar(raiz: unknown, limites: LimitesDaFoto = LIMITES_PADRAO): Heap {
  const nos = new Map<number, NoDoHeap>();
  const ids = new Map<object, number>();
  let proximo = 0;
  let truncado = false;

  const idDe = (v: object): number => {
    const existente = ids.get(v);
    if (existente !== undefined) return existente;
    const id = proximo;
    proximo += 1;
    ids.set(v, id);
    return id;
  };

  // Iterativa de propósito: heap fundo com travessia recursiva estoura a pilha
  // do navegador, e a pilha que estoura é a nossa, não a do aluno.
  const fila: { valor: object; profundidade: number }[] = [];

  const enfileirar = (v: object, profundidade: number): number | null => {
    if (profundidade > limites.maxProfundidade) {
      truncado = true;
      return null;
    }
    const jaTinha = ids.has(v);
    const id = idDe(v);
    if (!jaTinha) {
      if (nos.size + fila.length >= limites.maxNos) {
        truncado = true;
        return null;
      }
      fila.push({ valor: v, profundidade });
    }
    return id;
  };

  const raizes: number[] = [];
  if (ehObjeto(raiz)) {
    const id = enfileirar(raiz, 0);
    if (id !== null) raizes.push(id);
  }

  while (fila.length > 0) {
    const atual = fila.shift();
    if (atual === undefined) break;

    const especie = especieDe(atual.valor);
    const proto = Object.getPrototypeOf(atual.valor) as { constructor?: { name?: string } } | null;
    const construtor = proto?.constructor?.name ?? null;

    const pares = paresDe(atual.valor, especie, limites.maxCampos);
    const campos: Campo[] = [];

    for (const [chave, valor] of pares) {
      if (ehObjeto(valor)) {
        // Função é comportamento, não dado. Aparece como primitivo rotulado.
        if (typeof valor === 'function') {
          campos.push({ chave, alvo: null, valor: '⟨função⟩' });
          continue;
        }
        const alvo = enfileirar(valor, atual.profundidade + 1);
        campos.push({ chave, alvo, valor: alvo === null ? '⟨cortado⟩' : undefined });
        continue;
      }
      if (typeof valor === 'function') {
        campos.push({ chave, alvo: null, valor: '⟨função⟩' });
        continue;
      }
      campos.push({ chave, alvo: null, valor: valor as Primitivo });
    }

    const id = idDe(atual.valor);
    nos.set(id, {
      id,
      especie,
      construtor,
      campos,
      assinatura: assinaturaDe(especie, construtor, campos.map((c) => c.chave)),
    });
  }

  return { nos, raizes, truncado };
}
