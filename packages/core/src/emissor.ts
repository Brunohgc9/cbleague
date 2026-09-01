/**
 * O emissor de TypeScript.
 *
 * É a mesma API que os emissores de C#, C e Java expõem — de propósito. Quem
 * aprende a instrumentar em uma linguagem já sabe instrumentar nas outras, e um
 * algoritmo portado entre elas produz o **mesmo trace**, o que permite comparar
 * execuções entre linguagens lado a lado.
 *
 * Regra de ouro: o emissor **deriva** o que dá para derivar. Quem chama diz
 * "compare estas duas posições"; quem calcula o resultado, lê o valor anterior
 * de uma escrita e aplica a troca é o emissor. Assim o trace nunca contradiz o
 * estado.
 */
import type { GroupKind, Id, Json, Lang, MarkRole, Trace, TraceEvent, TraceHeader } from './protocol.js';

export interface OpcoesDoEmissor {
  readonly algo: string;
  readonly title?: string;
  readonly lang?: Lang;
  readonly source?: string;
  readonly input?: Json;
  /** Teto de eventos. Estourou, entra um `fault` e a gravação para. */
  readonly maxEventos?: number;
}

const MAX_EVENTOS_PADRAO = 200_000;

export class Tracer {
  private readonly eventos: TraceEvent[] = [];
  private readonly header: TraceHeader;
  private readonly maxEventos: number;
  private estourou = false;
  private proximoFrame = 0;
  private readonly pilha: Id[] = [];

  constructor(opcoes: OpcoesDoEmissor) {
    this.header = {
      v: 1,
      algo: opcoes.algo,
      ...(opcoes.title !== undefined ? { title: opcoes.title } : {}),
      ...(opcoes.lang !== undefined ? { lang: opcoes.lang } : { lang: 'ts' as Lang }),
      ...(opcoes.source !== undefined ? { source: opcoes.source } : {}),
      ...(opcoes.input !== undefined ? { input: opcoes.input } : {}),
    };
    this.maxEventos = opcoes.maxEventos ?? MAX_EVENTOS_PADRAO;
  }

  /** @internal */
  emit(evento: TraceEvent): void {
    if (this.estourou) return;

    if (this.eventos.length >= this.maxEventos) {
      this.estourou = true;
      this.eventos.push({
        e: 'fault',
        kind: 'step-budget',
        msg: `a execução passou de ${this.maxEventos.toLocaleString('pt-BR')} eventos — laço infinito provável`,
      });
      throw new OrcamentoEstourado();
    }
    this.eventos.push(evento);
  }

  // ── estrutura ───────────────────────────────────────────────────────────

  group(id: Id, kind: GroupKind, label?: string, extra?: { rows?: number; cols?: number }): void {
    this.emit({
      e: 'group',
      id,
      kind,
      ...(label !== undefined ? { label } : {}),
      ...(extra?.rows !== undefined ? { rows: extra.rows } : {}),
      ...(extra?.cols !== undefined ? { cols: extra.cols } : {}),
    });
  }

  node(id: Id, opcoes: { group?: Id; slot?: string; value?: Json; label?: string } = {}): void {
    this.emit({ e: 'node', id, ...opcoes });
  }

  drop(id: Id): void {
    this.emit({ e: 'drop', id });
  }

  link(from: Id, to: Id, slot?: string): void {
    this.emit({ e: 'link', from, to, ...(slot !== undefined ? { slot } : {}) });
  }

  unlink(from: Id, slot?: string): void {
    this.emit({ e: 'unlink', from, ...(slot !== undefined ? { slot } : {}) });
  }

  // ── leitura, decisão, movimento ─────────────────────────────────────────

  read(id: Id): void {
    this.emit({ e: 'read', id });
  }

  set(id: Id, value: Json): void {
    this.emit({ e: 'set', id, value });
  }

  cmp(a: Id, b: Id, resultado: -1 | 0 | 1): -1 | 0 | 1 {
    this.emit({ e: 'cmp', a, b, r: resultado });
    return resultado;
  }

  swap(a: Id, b: Id): void {
    this.emit({ e: 'swap', a, b });
  }

  point(name: string, to: Id | null): void {
    this.emit({ e: 'point', name, to });
  }

  mark(ids: Id | readonly Id[], role: MarkRole): void {
    this.emit({ e: 'mark', ids: typeof ids === 'string' ? [ids] : ids, role });
  }

  unmark(ids: Id | readonly Id[], role?: MarkRole): void {
    this.emit({
      e: 'unmark',
      ids: typeof ids === 'string' ? [ids] : ids,
      ...(role !== undefined ? { role } : {}),
    });
  }

  branch(label: string, taken: boolean): boolean {
    this.emit({ e: 'branch', label, taken });
    return taken;
  }

  // ── recursão ────────────────────────────────────────────────────────────

  /**
   * Abre um frame. O pai é o topo da pilha, então recursão comum não precisa
   * declarar nada — é isso que faz a árvore aparecer de graça.
   */
  push(fn: string, args: readonly Json[] = [], line?: number): Id {
    const frame = `f${this.proximoFrame++}`;
    const pai = this.pilha.at(-1);
    this.emit({
      e: 'push',
      frame,
      fn,
      args,
      ...(pai !== undefined ? { parent: pai } : {}),
      ...(line !== undefined ? { line } : {}),
    });
    this.pilha.push(frame);
    return frame;
  }

  pop<T extends Json>(frame: Id, valor?: T): T | undefined {
    this.emit({ e: 'pop', frame, ...(valor !== undefined ? { value: valor } : {}) });
    const posicao = this.pilha.lastIndexOf(frame);
    if (posicao >= 0) this.pilha.splice(posicao, 1);
    return valor;
  }

  /** Açúcar: abre o frame, roda o corpo, fecha com o valor devolvido. */
  chamada<T extends Json>(fn: string, args: readonly Json[], corpo: (frame: Id) => T): T {
    const frame = this.push(fn, args);
    const resultado = corpo(frame);
    this.pop(frame, resultado);
    return resultado;
  }

  // ── pedagogia ───────────────────────────────────────────────────────────

  line(n: number): void {
    this.emit({ e: 'line', n });
  }

  say(text: string, level: 0 | 1 | 2 = 1): void {
    this.emit({ e: 'say', text, level });
  }

  predict(pergunta: {
    q: string;
    options: readonly string[];
    answer: number;
    whyWrong?: readonly string[];
  }): void {
    this.emit({ e: 'predict', ...pergunta });
  }

  inv(text: string, holds = true): void {
    this.emit({ e: 'inv', text, holds });
  }

  cost(label: string, n = 1): void {
    this.emit({ e: 'cost', label, n });
  }

  fault(kind: 'runtime' | 'internal' | 'timeout', msg: string, line?: number): void {
    this.emit({ e: 'fault', kind, msg, ...(line !== undefined ? { line } : {}) });
  }

  // ── açúcar por estrutura ────────────────────────────────────────────────

  /** Cria um array observável. Ler, escrever, comparar e trocar já emitem. */
  array(id: Id, valores: readonly number[], label?: string): ArrayObservavel {
    this.group(id, 'array', label ?? id);
    valores.forEach((valor, i) => {
      this.node(`${id}/${i}`, { group: id, slot: String(i), value: valor });
    });
    return new ArrayObservavel(this, id, [...valores]);
  }

  build(): Trace {
    return { header: this.header, events: [...this.eventos], warnings: [] };
  }
}

/** Sinaliza estouro de orçamento. Capturado por `gravar`, nunca vaza para a tela. */
export class OrcamentoEstourado extends Error {
  constructor() {
    super('orçamento de eventos estourado');
    this.name = 'OrcamentoEstourado';
  }
}

/**
 * Array que se conta.
 *
 * A intenção é que o algoritmo instrumentado seja **quase idêntico** ao
 * algoritmo normal: `a.get(i)`, `a.set(i, v)`, `a.cmp(i, j)`, `a.swap(i, j)`.
 * Quanto mais o código instrumentado parece o código do livro, mais barato é
 * escrever o próximo.
 */
export class ArrayObservavel {
  constructor(
    private readonly t: Tracer,
    readonly id: Id,
    private readonly valores: number[],
  ) {}

  get length(): number {
    return this.valores.length;
  }

  get valoresAtuais(): readonly number[] {
    return this.valores;
  }

  cell(i: number): Id {
    return `${this.id}/${i}`;
  }

  /** Lê emitindo `read` — a leitura pisca na tela. */
  get(i: number): number {
    this.t.read(this.cell(i));
    return this.valores[i] as number;
  }

  /** Lê sem emitir nada, para uso interno do algoritmo. */
  peek(i: number): number {
    return this.valores[i] as number;
  }

  set(i: number, valor: number): void {
    this.valores[i] = valor;
    this.t.set(this.cell(i), valor);
  }

  cmp(i: number, j: number): -1 | 0 | 1 {
    const a = this.valores[i] as number;
    const b = this.valores[j] as number;
    return this.t.cmp(this.cell(i), this.cell(j), a < b ? -1 : a > b ? 1 : 0);
  }

  /** Compara a posição `i` com um valor solto (alvo de busca, pivô guardado). */
  cmpValor(i: number, valor: number): -1 | 0 | 1 {
    const a = this.valores[i] as number;
    this.t.read(this.cell(i));
    return a < valor ? -1 : a > valor ? 1 : 0;
  }

  swap(i: number, j: number): void {
    const temporario = this.valores[i] as number;
    this.valores[i] = this.valores[j] as number;
    this.valores[j] = temporario;
    this.t.swap(this.cell(i), this.cell(j));
  }

  mark(indices: number | readonly number[], role: MarkRole): void {
    const lista = typeof indices === 'number' ? [indices] : indices;
    this.t.mark(lista.map((i) => this.cell(i)), role);
  }

  unmark(indices: number | readonly number[], role?: MarkRole): void {
    const lista = typeof indices === 'number' ? [indices] : indices;
    this.t.unmark(lista.map((i) => this.cell(i)), role);
  }

  point(nome: string, i: number | null): void {
    this.t.point(nome, i === null ? null : this.cell(i));
  }

  range(inicio: number, fim: number): Id[] {
    const ids: Id[] = [];
    for (let i = Math.max(0, inicio); i < Math.min(fim, this.length); i++) ids.push(this.cell(i));
    return ids;
  }
}
