/**
 * O protocolo de trace — ver PROTOCOL.md.
 *
 * Este arquivo é o contrato entre **qualquer** linguagem que emita eventos e o
 * renderer. Ele não conhece React, não conhece DOM e não conhece o backend:
 * roda igual em Node, em Web Worker e no browser.
 */

export type Id = string;

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

/** As estruturas que o layout sabe desenhar. */
export type GroupKind =
  | 'array'
  | 'list'
  | 'stack'
  | 'queue'
  | 'tree'
  | 'graph'
  | 'matrix'
  | 'hashmap'
  | 'callstack';

/**
 * Papéis semânticos. Cada um tem UMA cor e UMA forma, fixas em todo o produto —
 * é o que faz a pessoa ler a cor sem pensar depois de dez minutos.
 */
export type MarkRole =
  | 'sorted'
  | 'active'
  | 'visited'
  | 'frontier'
  | 'candidate'
  | 'pivot'
  | 'window'
  | 'path'
  | 'ghost'
  | 'error';

export type FaultKind =
  | 'runtime'
  | 'step-budget'
  | 'memory-budget'
  | 'timeout'
  | 'compile'
  | 'internal';

export type Lang = 'c' | 'cpp' | 'csharp' | 'java' | 'go' | 'rust' | 'python' | 'js' | 'ts';

export interface TraceHeader {
  readonly v: 1;
  readonly algo: string;
  readonly title?: string;
  readonly lang?: Lang;
  /** Código-fonte exibido ao lado da animação. A ligação linha↔elemento depende dele. */
  readonly source?: string;
  readonly input?: Json;
}

export interface Prediction {
  readonly q: string;
  readonly options: readonly string[];
  /** Índice da opção correta. */
  readonly answer: number;
  /** Uma explicação por opção errada. Errar não pune — errar abre a explicação. */
  readonly whyWrong?: readonly string[];
}

export type TraceEvent =
  // estrutura
  | { readonly e: 'group'; readonly id: Id; readonly kind: GroupKind; readonly label?: string; readonly rows?: number; readonly cols?: number }
  | { readonly e: 'node'; readonly id: Id; readonly group?: Id; readonly slot?: string; readonly value?: Json; readonly label?: string }
  | { readonly e: 'drop'; readonly id: Id }
  | { readonly e: 'set'; readonly id: Id; readonly value: Json }
  | { readonly e: 'link'; readonly from: Id; readonly to: Id; readonly slot?: string }
  | { readonly e: 'unlink'; readonly from: Id; readonly slot?: string; readonly to?: Id }
  // leitura, decisão, movimento
  | { readonly e: 'read'; readonly id: Id }
  | { readonly e: 'cmp'; readonly a: Id; readonly b: Id; readonly r: -1 | 0 | 1 }
  | { readonly e: 'swap'; readonly a: Id; readonly b: Id }
  | { readonly e: 'point'; readonly name: string; readonly to: Id | null }
  | { readonly e: 'mark'; readonly ids: readonly Id[]; readonly role: MarkRole }
  | { readonly e: 'unmark'; readonly ids: readonly Id[]; readonly role?: MarkRole }
  | { readonly e: 'branch'; readonly label: string; readonly taken: boolean }
  // recursão
  | { readonly e: 'push'; readonly frame: Id; readonly fn: string; readonly args?: readonly Json[]; readonly parent?: Id; readonly line?: number }
  | { readonly e: 'pop'; readonly frame: Id; readonly value?: Json }
  // pedagogia
  | { readonly e: 'line'; readonly n: number }
  | { readonly e: 'say'; readonly text: string; readonly level: 0 | 1 | 2 }
  | { readonly e: 'predict'; readonly q: string; readonly options: readonly string[]; readonly answer: number; readonly whyWrong?: readonly string[] }
  | { readonly e: 'inv'; readonly text: string; readonly holds: boolean }
  | { readonly e: 'cost'; readonly label: string; readonly n: number }
  | { readonly e: 'fault'; readonly kind: FaultKind; readonly msg: string; readonly line?: number };

export type Verb = TraceEvent['e'];

export const VERBS: readonly Verb[] = [
  'group', 'node', 'drop', 'set', 'link', 'unlink',
  'read', 'cmp', 'swap', 'point', 'mark', 'unmark', 'branch',
  'push', 'pop',
  'line', 'say', 'predict', 'inv', 'cost', 'fault',
];

const VERB_SET: ReadonlySet<string> = new Set<string>(VERBS);

export interface Trace {
  readonly header: TraceHeader;
  readonly events: readonly TraceEvent[];
  /** Linhas que o parser não entendeu. Nunca quebram a reprodução. */
  readonly warnings: readonly string[];
}

export class TraceParseError extends Error {
  constructor(message: string, readonly line?: number) {
    super(line === undefined ? message : `linha ${line}: ${message}`);
    this.name = 'TraceParseError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Lê um trace NDJSON.
 *
 * Regra de compatibilidade: **linha ruim não derruba o trace**. Ela vira um
 * aviso e a reprodução segue. Um emissor morto no meio de uma linha, um verbo
 * que este renderer ainda não conhece, um campo a mais — nada disso justifica
 * mostrar tela de erro para quem só queria ver o algoritmo rodar.
 */
export function parseTrace(ndjson: string): Trace {
  const lines = ndjson.split('\n');
  const events: TraceEvent[] = [];
  const warnings: string[] = [];
  let header: TraceHeader | undefined;

  for (const [index, raw] of lines.entries()) {
    const text = raw.trim();
    if (text === '') continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      warnings.push(`linha ${index + 1}: JSON inválido, ignorada`);
      continue;
    }

    if (!isRecord(parsed)) {
      warnings.push(`linha ${index + 1}: esperava um objeto`);
      continue;
    }

    if (header === undefined) {
      if (parsed['v'] === undefined) {
        throw new TraceParseError('a primeira linha precisa ser o cabeçalho, com "v"', index + 1);
      }
      if (parsed['v'] !== 1) {
        throw new TraceParseError(
          `versão de protocolo não suportada: ${JSON.stringify(parsed['v'])}. Este renderer fala v1.`,
          index + 1,
        );
      }
      if (typeof parsed['algo'] !== 'string') {
        throw new TraceParseError('o cabeçalho precisa de "algo"', index + 1);
      }
      header = parsed as unknown as TraceHeader;
      continue;
    }

    const verb = parsed['e'];
    if (typeof verb !== 'string' || !VERB_SET.has(verb)) {
      warnings.push(`linha ${index + 1}: verbo desconhecido ${JSON.stringify(verb)}, ignorado`);
      continue;
    }

    events.push(parsed as unknown as TraceEvent);
  }

  if (header === undefined) throw new TraceParseError('trace vazio: nenhum cabeçalho encontrado');
  return { header, events, warnings };
}

/** Escreve um trace em NDJSON. Ida e volta sem perda. */
export function writeTrace(trace: Trace): string {
  return [trace.header, ...trace.events].map((linha) => JSON.stringify(linha)).join('\n');
}

/**
 * Constrói um trace na memória — o caminho usado pelos algoritmos escritos em
 * TypeScript, que rodam no próprio browser.
 */
export class TraceBuilder {
  private readonly events: TraceEvent[] = [];

  constructor(private readonly header: TraceHeader) {}

  emit(event: TraceEvent): this {
    this.events.push(event);
    return this;
  }

  build(): Trace {
    return { header: this.header, events: [...this.events], warnings: [] };
  }
}
