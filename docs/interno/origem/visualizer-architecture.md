# Arquitetura do visualizador — `@cbleague/core`

> Este é o ativo mais valioso do projeto. É ele que decide se adicionar o 40º algoritmo custa 3 horas ou 3 dias.

**Requisitos cobertos:** VIS-01 … VIS-16 · **ADR:** 001, 003, 007

---

## 1. A ideia central

Você **não anima algoritmos**. Você escreve o algoritmo uma vez, instrumentado, ele emite um **fluxo de eventos semânticos**, e o renderizador sabe animar **eventos** — não algoritmos.

Consequência prática: adicionar um algoritmo novo = escrever ~40 linhas instrumentadas. **Zero linhas de front.**

Se em algum momento adicionar um algoritmo exigir tocar em código de renderização, a arquitetura está errada. Isso é testado formalmente na semana 8 (ver `roadmap.md`).

---

## 2. Pipeline

```
   algoritmo instrumentado (generator)
              │
              ▼
      ┌───────────────┐   array imutável de eventos puros
      │    TRACE      │   determinístico · rebobinável · serializável · difável
      └───────┬───────┘
              ▼
      ┌───────────────┐   estado lógico → posições, cores, formas
      │    LAYOUT     │   grid · linear · reingold-tilford · force · matriz
      └───────┬───────┘
              ▼
      ┌───────────────┐   interpolação por springs entre keyframes
      │    RENDER     │   SVG (primário) · WebGL (só se medido como necessário)
      └───────────────┘
```

As três etapas são **independentes e substituíveis**. Trocar o renderer não toca no layout. Trocar o layout não toca no trace.

---

## 3. O vocabulário de eventos — o "ISA" do sistema

Cabe em ~20 verbos. **A restrição é a feature.** Adicionar um verbo exige ADR.

```ts
// packages/core/src/trace/events.ts

export type Id = string & { readonly __brand: 'NodeId' };

export type TraceEvent =
  // ── memória / notional machine ────────────────────────────────
  | { t: 'alloc';     id: Id; kind: 'cell' | 'node' | 'frame'; value?: Json }
  | { t: 'write';     id: Id; from: Json; to: Json }
  | { t: 'read';      id: Id }
  | { t: 'free';      id: Id }

  // ── ponteiros e ligações ──────────────────────────────────────
  | { t: 'pointer';   name: string; to: Id | null }
  | { t: 'link';      from: Id; to: Id | null; slot: string }   // next, left, right, parent…

  // ── comparação e decisão  ← onde mora o aprendizado ───────────
  | { t: 'compare';   a: Id; b: Id; result: -1 | 0 | 1 }
  | { t: 'branch';    label: string; taken: boolean }
  | { t: 'swap';      a: Id; b: Id }

  // ── regiões semânticas ────────────────────────────────────────
  | { t: 'mark';      ids: Id[]; role: MarkRole }

  // ── chamadas ──────────────────────────────────────────────────
  | { t: 'call';      fn: string; args: Json[]; frame: Id }
  | { t: 'return';    frame: Id; value: Json }

  // ── instrumentação pedagógica ─────────────────────────────────
  | { t: 'line';      n: number }                        // linha ativa → P3
  | { t: 'say';       text: string; level: 0 | 1 | 2 }   // narração por nível → P4
  | { t: 'predict';   question: Prediction }             // parada obrigatória → P1
  | { t: 'invariant'; text: string; holds: boolean }
  | { t: 'cost';      ops: number; label: string }

  // ── falha (trace parcial é caso de uso, não exceção) ──────────
  | { t: 'fault';     kind: FaultKind; message: string; line?: number };

export type MarkRole =
  | 'sorted' | 'window' | 'visited' | 'candidate' | 'pivot' | 'path' | 'error';

export type FaultKind =
  | 'runtime'        // exceção lançada pelo código do usuário
  | 'step-budget'    // estourou o orçamento de passos (provável laço infinito)
  | 'memory-budget'
  | 'timeout'
  | 'internal';

export interface Prediction {
  q: string;
  options: string[];
  answer: number;            // índice da opção correta
  whyWrong: string[];        // uma explicação por opção errada
}
```

### Os três eventos que os concorrentes não têm

| Evento | Por que existe |
|---|---|
| **`predict`** | O algoritmo declara **onde** a pessoa deve parar e apostar. A pedagogia mora no algoritmo, não no front — então todo problema novo já nasce com ela. Implementa P1. |
| **`invariant`** | Mostra na tela a propriedade que se mantém verdadeira. É literalmente o que separa quem entende de quem decorou. Nenhum visualizador do mercado expõe isso. |
| **`cost`** | Contador de operações que sobe visivelmente. A pessoa **sente** O(n²) contra O(n log n) em vez de memorizar a tabela. Dois algoritmos lado a lado com o contador correndo é a melhor aula de complexidade que existe. |

### `fault` — a diferença entre esta plataforma e as outras

`fault` **não** é um erro do sistema. É um evento do trace como qualquer outro. Consequências obrigatórias:

- um trace que termina em `fault` continua sendo um trace **válido e renderizável**;
- os eventos anteriores ao `fault` são reproduzidos normalmente;
- o ponto de falha é marcado visualmente (`mark` com role `error`) e explicado;
- **tela quebrada por causa de código errado do usuário é bug do produto.**

---

## 4. Como um algoritmo é escrito

```ts
// packages/algorithms/src/sorting/bubble-sort.ts
import { defineAlgorithm, schema } from '@cbleague/core';

export const bubbleSort = defineAlgorithm({
  id: 'bubble-sort',
  title: 'Bubble Sort',
  patterns: ['sorting', 'nested-loop'],
  optimalComplexity: 'O(n^2)',

  // declara o esquema da entrada → a UI de edição é GERADA a partir daqui.
  // é isto que garante engajamento nível 4 por construção (VIS-09).
  input: schema.array({ min: 4, max: 12, editable: true, of: 'int' }),

  *run(a, t) {                              // generator: cada yield é um passo
    const n = a.length;

    for (let i = 0; i < n - 1; i++) {
      yield t.invariant(`os ${i} maiores já estão no fim`, true);

      for (let j = 0; j < n - i - 1; j++) {
        yield t.line(4);
        const c = yield t.compare(a.cell(j), a.cell(j + 1));

        if (i === 0 && j === 2)             // ponto de predição calibrado
          yield t.predict({
            q: 'eles vão trocar?',
            options: ['sim', 'não'],
            answer: c > 0 ? 0 : 1,
            whyWrong: ['bubble só troca se o da esquerda for MAIOR'],
          });

        if (c > 0) yield t.swap(a.cell(j), a.cell(j + 1));
        yield t.cost(1, 'comparações');
      }

      yield t.mark([a.cell(n - i - 1)], 'sorted');
    }
  },
});
```

**Isso é tudo.** Quarenta linhas e você ganha, de graça: animação completa, controle de passo, predição, invariante, contador de custo, entrada editável, destaque de código sincronizado, replay compartilhável, modo comparação lado a lado, e snapshot test.

### O contrato de autoria

Um algoritmo publicável **precisa** ter:

- [ ] `input` com esquema editável (VIS-09 / EDU-07)
- [ ] ao menos um `predict` (EDU-01)
- [ ] ao menos um `invariant` (EDU-03)
- [ ] `cost` em todo passo de trabalho real (EDU-04)
- [ ] `line` sincronizado com o código exibido (P3)
- [ ] `optimalComplexity` declarada (usada por REG-11)

Isso é verificado por lint no CI. Ver `content-authoring.md`.

---

## 5. O que o trace determinístico dá de graça

Porque o trace é um array imutável de eventos puros:

| Recurso | Como sai de graça |
|---|---|
| **Rebobinar e avançar** | Snapshots a cada *k* eventos + reaplicação. O(1) amortizado. |
| **Diff de execuções** | Mesmo algoritmo, duas entradas → destacar onde os caminhos divergem. Aula de pior caso, resolvida. |
| **Corrida entre algoritmos** | Dois traces, dois contadores de `cost`, um cronômetro. Conteúdo de aula e conteúdo de jogo na mesma tela. |
| **Correção com feedback real** | O código do aluno emite um trace; compara-se com o de referência; o **primeiro evento divergente é exatamente o bug** — e é apontado no desenho. Infinitamente melhor que "Wrong Answer on test 34". |
| **Replay compartilhável** | Um trace é JSON. A URL carrega o trace. É o loop viral do produto. |
| **Testes** | Trace serializável ⇒ snapshot testing pega qualquer regressão lógica ou visual. |
| **Medição de Big O (Tier V)** | `cost` já conta as operações exatamente, sem ruído de máquina. Melhor medição possível (ADR-006). |

---

## 6. Contratos das camadas

### 6.1 Layout

```ts
export interface LayoutEngine<S extends SceneState = SceneState> {
  readonly id: string;
  /** Recebe o estado lógico no passo N e devolve o scene graph posicionado. */
  layout(state: S, viewport: Viewport): SceneGraph;
}
```

Estratégias previstas: `grid` (arrays) · `linear` (listas) · `reingold-tilford` (árvores) · `force` (grafos, via `d3-force`) · `matrix` (DP) · `stack` (pilha de chamadas).

Adicionar uma estratégia **não toca** no renderer nem no gravador de trace (VIS-04).

### 6.2 Renderer

```ts
export interface Renderer {
  mount(container: HTMLElement): void;
  draw(graph: SceneGraph, t: number): void;   // t = progresso da interpolação
  unmount(): void;
}
```

`SvgRenderer` é o primário. `WebGLRenderer` só entra se a medição provar necessidade (VIS-05, VIS-15). Teto declarado do SVG: ~500 nós.

### 6.3 Timeline

```ts
export interface Timeline {
  readonly length: number;
  readonly index: number;
  seek(i: number): void;      // ≤16ms para qualquer i, mesmo com 10.000 eventos
  step(delta: number): void;
  play(speed: number): void;
  pause(): void;
  readonly blockedByPrediction: boolean;   // P1: trava os controles
}
```

---

## 7. Regras invioláveis do motor

1. **Zero dependência de framework de UI.** Existe um teste no CI que importa o core em Node puro, sem DOM, e roda um trace completo (VIS-07 / RNF-09).
2. **Determinismo.** Mesmo código + mesma entrada ⇒ trace idêntico byte a byte. Snapshot testing de 100% do catálogo (VIS-02).
3. **Nenhum `Math.random()` sem semente injetada.** Aleatoriedade entra por parâmetro.
4. **Nenhum acesso a relógio de parede dentro do trace.** Tempo é índice de evento, não milissegundo.
5. **Orçamento de execução sempre ativo.** Limite de passos e de memória; ao estourar, `fault` com `step-budget` e detecção do ciclo repetido para mostrar ao usuário o padrão que se repete (VIS-12).
6. **React fora do laço de animação.** A animação roda em `requestAnimationFrame` sobre o scene graph. O profiler deve mostrar 0 re-renders durante reprodução contínua (FE-04).

---

## 8. Acessibilidade da visualização (VIS-14)

Não é opcional e não é "depois". Toda estrutura precisa de:

- **representação textual navegável por teclado** — uma árvore percorrível por setas, anunciando "nó 42, filho esquerdo de 50";
- **descrição por passo** emitida em região `aria-live="polite"` — "comparando 5 e 2; 5 é maior";
- **redundância de codificação** — nenhuma informação existe só na cor (RNF-04). Cada estado tem cor **e** forma/ícone/padrão;
- **respeito a `prefers-reduced-motion`** — springs desligados, transições instantâneas, feedback de estado preservado.

Uma pessoa cega precisa conseguir seguir o algoritmo. Se ela não consegue, o componente não está pronto.

---

## 9. Vocabulário visual por estrutura (VIS-13)

Cada estrutura tem uma metáfora física **consistente e reutilizada em todos os problemas**.

| Estrutura | Metáfora | Detalhe que importa |
|---|---|---|
| Array | Fileira de blocos numa trilha | Índice gravado **fora**, na trilha; valor **dentro**, no bloco. Separar índice de valor é o erro nº 1 dos iniciantes. |
| Ponteiro | Seta com nome, presa embaixo | Move com spring. Dois ponteiros nunca da mesma cor. |
| Lista ligada | Blocos soltos com cabos elásticos | O cabo estica e balança quando o nó se move. `null` = cabo terminando numa âncora aterrada. |
| Pilha | Cartas empilhadas com perspectiva | Push cai de cima com bounce. Pop voa para fora. |
| Fila | Esteira transportadora | Movimento lateral contínuo. |
| Árvore | Móbile pendurado | Rebalanceamento = o móbile oscila e reassenta. Rotação AVL fica **óbvia**. |
| Hash map | Painel de escaninhos | O hash é uma bolinha que cai por um funil até um escaninho. Colisão = dois na mesma gaveta. |
| Grafo | Constelação com arestas elásticas | Visitado escurece. Fronteira pulsa. |
| Pilha de chamadas | Cartas empilhadas à direita | Recursão: cada chamada é uma carta nova. Retorno = a carta se dissolve e passa o valor para debaixo. |
| Heap | Árvore e array **espelhados lado a lado** | Sift-up destaca os dois ao mesmo tempo. Isso resolve a confusão clássica do heap. |
| DP | Grade que se preenche | Setas de dependência acendem ao calcular a célula. |

---

## 10. Ordem de construção

1. Tipos de evento + gravador de trace + serialização
2. Timeline com snapshots e `seek` O(1)
3. Layout `grid` + `SvgRenderer` + springs → **bubble sort roda**
4. Layout `reingold-tilford` → **inserção em BST roda**
5. Layout `force` → **DFS roda**
6. `predict`, `invariant`, `say`, `cost` (camada pedagógica)
7. Diff de traces
8. Acessibilidade textual

**Marco de verificação (semana 8):** os passos 3, 4 e 5 rodam no mesmo motor **sem código especial para nenhum deles**. Se um exigir gambiarra, pare e refaça o vocabulário de eventos.
