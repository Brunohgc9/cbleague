/**
 * Reconstrução do estado lógico a partir dos eventos.
 *
 * O estado é **derivado**: nada aqui é fonte da verdade além do trace. É isso
 * que permite rebobinar, comparar duas execuções e reproduzir um trace vindo de
 * outra linguagem sem nenhum caminho especial.
 *
 * Nada nesta camada sabe onde as coisas ficam na tela. Posição é assunto do
 * layout — se um campo de posição aparecer aqui, a camada errada está decidindo.
 */
import type { GroupKind, Id, Json, MarkRole, Prediction, TraceEvent } from './protocol.js';

export interface NodeState {
  readonly id: Id;
  group?: Id;
  slot?: string;
  value?: Json;
  label?: string;
  /** Papéis ativos, em ordem de aplicação. O último vence na cor. */
  roles: MarkRole[];
}

export interface GroupState {
  readonly id: Id;
  readonly kind: GroupKind;
  label?: string;
  rows?: number;
  cols?: number;
  /** Ordem de criação dos nós — é o que dá estabilidade ao layout. */
  order: Id[];
}

export interface Edge {
  readonly from: Id;
  readonly to: Id;
  readonly slot: string;
}

export interface FrameState {
  readonly id: Id;
  readonly fn: string;
  readonly args: readonly Json[];
  readonly parent?: Id;
  /** Profundidade na árvore de recursão. A raiz é 0. */
  readonly depth: number;
  /** Ordem de criação — dá o eixo do tempo na árvore de recursão. */
  readonly ordem: number;
  aberto: boolean;
  valor?: Json;
  line?: number;
}

/**
 * O destaque do passo atual. Existe porque "está sendo comparado agora" é
 * diferente de "está marcado como ordenado": um dura um passo, o outro dura até
 * alguém desmarcar.
 */
export interface Focus {
  kind: 'cmp' | 'read' | 'swap' | 'set' | 'push' | 'pop' | 'branch' | null;
  ids: readonly Id[];
  result?: -1 | 0 | 1;
  taken?: boolean;
}

export interface Fault {
  readonly kind: string;
  readonly msg: string;
  readonly line?: number;
}

export interface State {
  groups: Map<Id, GroupState>;
  nodes: Map<Id, NodeState>;
  /** Chave: `from|slot`. Um nó pode ter várias saídas, uma por slot. */
  edges: Map<string, Edge>;
  pointers: Map<string, Id | null>;
  /** Todos os frames que já existiram — inclusive os que já retornaram. */
  frames: Map<Id, FrameState>;
  /** Frames abertos, do mais antigo ao mais recente. É a pilha de chamadas. */
  stack: Id[];
  costs: Map<string, number>;
  invariant?: { text: string; holds: boolean };
  /** Última narração de cada nível. */
  narration: Map<0 | 1 | 2, string>;
  line?: number;
  focus: Focus;
  fault?: Fault;
  /** Predição pendente neste ponto do trace. Trava a reprodução (P1). */
  prediction?: Prediction;
  proximoFrame: number;
}

export function estadoVazio(): State {
  return {
    groups: new Map(),
    nodes: new Map(),
    edges: new Map(),
    pointers: new Map(),
    frames: new Map(),
    stack: [],
    costs: new Map(),
    narration: new Map(),
    focus: { kind: null, ids: [] },
    proximoFrame: 0,
  };
}

export function clonarEstado(estado: State): State {
  return {
    groups: new Map([...estado.groups].map(([id, g]) => [id, { ...g, order: [...g.order] }])),
    nodes: new Map([...estado.nodes].map(([id, n]) => [id, { ...n, roles: [...n.roles] }])),
    edges: new Map(estado.edges),
    pointers: new Map(estado.pointers),
    frames: new Map([...estado.frames].map(([id, f]) => [id, { ...f }])),
    stack: [...estado.stack],
    costs: new Map(estado.costs),
    ...(estado.invariant !== undefined ? { invariant: { ...estado.invariant } } : {}),
    narration: new Map(estado.narration),
    ...(estado.line !== undefined ? { line: estado.line } : {}),
    focus: { ...estado.focus, ids: [...estado.focus.ids] },
    ...(estado.fault !== undefined ? { fault: { ...estado.fault } } : {}),
    ...(estado.prediction !== undefined ? { prediction: estado.prediction } : {}),
    proximoFrame: estado.proximoFrame,
  };
}

function no(estado: State, id: Id): NodeState {
  const existente = estado.nodes.get(id);
  if (existente !== undefined) return existente;

  // Nó citado antes de ser declarado: cria em vez de reclamar. Emissor de outra
  // linguagem pode ter ordem diferente, e recusar aqui viraria tela quebrada.
  const criado: NodeState = { id, roles: [] };
  estado.nodes.set(id, criado);
  return criado;
}

function chaveDeAresta(from: Id, slot: string): string {
  return `${from}|${slot}`;
}

/** Aplica um evento ao estado, no lugar. Devolve o mesmo objeto. */
export function aplicar(estado: State, evento: TraceEvent): State {
  // O foco **persiste** até outra ação tomar o lugar dele.
  //
  // Zerar a cada evento faria o destaque piscar por um passo e sumir: a pessoa
  // veria "comparando" apenas no instante do `cmp`, e no passo seguinte — que é
  // justamente a decisão tomada a partir dessa comparação — a tela já não
  // mostraria mais quem foi comparado. O destaque tem que sobreviver até a
  // próxima ação real.
  switch (evento.e) {
    case 'group': {
      const existente = estado.groups.get(evento.id);
      estado.groups.set(evento.id, {
        id: evento.id,
        kind: evento.kind,
        ...(evento.label !== undefined ? { label: evento.label } : {}),
        ...(evento.rows !== undefined ? { rows: evento.rows } : {}),
        ...(evento.cols !== undefined ? { cols: evento.cols } : {}),
        order: existente?.order ?? [],
      });
      break;
    }

    case 'node': {
      const alvo = no(estado, evento.id);
      if (evento.group !== undefined) alvo.group = evento.group;
      if (evento.slot !== undefined) alvo.slot = evento.slot;
      if (evento.value !== undefined) alvo.value = evento.value;
      if (evento.label !== undefined) alvo.label = evento.label;

      const grupo = evento.group !== undefined ? estado.groups.get(evento.group) : undefined;
      if (grupo !== undefined && !grupo.order.includes(evento.id)) grupo.order.push(evento.id);
      break;
    }

    case 'drop': {
      const alvo = estado.nodes.get(evento.id);
      if (alvo?.group !== undefined) {
        const grupo = estado.groups.get(alvo.group);
        if (grupo !== undefined) grupo.order = grupo.order.filter((id) => id !== evento.id);
      }
      estado.nodes.delete(evento.id);
      if (estado.focus.ids.includes(evento.id)) estado.focus = { kind: null, ids: [] };
      for (const [chave, aresta] of estado.edges) {
        if (aresta.from === evento.id || aresta.to === evento.id) estado.edges.delete(chave);
      }
      for (const [nome, destino] of estado.pointers) {
        if (destino === evento.id) estado.pointers.set(nome, null);
      }
      break;
    }

    case 'set': {
      const alvo = no(estado, evento.id);
      alvo.value = evento.value;
      estado.focus = { kind: 'set', ids: [evento.id] };
      break;
    }

    case 'link': {
      const slot = evento.slot ?? evento.to;
      no(estado, evento.from);
      no(estado, evento.to);
      estado.edges.set(chaveDeAresta(evento.from, slot), {
        from: evento.from,
        to: evento.to,
        slot,
      });
      break;
    }

    case 'unlink': {
      if (evento.slot !== undefined) {
        estado.edges.delete(chaveDeAresta(evento.from, evento.slot));
      } else if (evento.to !== undefined) {
        estado.edges.delete(chaveDeAresta(evento.from, evento.to));
      } else {
        for (const [chave, aresta] of estado.edges) {
          if (aresta.from === evento.from) estado.edges.delete(chave);
        }
      }
      break;
    }

    case 'read':
      no(estado, evento.id);
      estado.focus = { kind: 'read', ids: [evento.id] };
      break;

    case 'cmp':
      no(estado, evento.a);
      no(estado, evento.b);
      estado.focus = { kind: 'cmp', ids: [evento.a, evento.b], result: evento.r };
      break;

    case 'swap': {
      const a = no(estado, evento.a);
      const b = no(estado, evento.b);
      const valorDeA = a.value;
      const valorDeB = b.value;
      if (valorDeB === undefined) delete a.value;
      else a.value = valorDeB;
      if (valorDeA === undefined) delete b.value;
      else b.value = valorDeA;
      estado.focus = { kind: 'swap', ids: [evento.a, evento.b] };
      break;
    }

    case 'point':
      if (evento.to !== null) no(estado, evento.to);
      estado.pointers.set(evento.name, evento.to);
      break;

    case 'mark':
      for (const id of evento.ids) {
        const alvo = no(estado, id);
        if (!alvo.roles.includes(evento.role)) alvo.roles.push(evento.role);
      }
      break;

    case 'unmark':
      for (const id of evento.ids) {
        const alvo = estado.nodes.get(id);
        if (alvo === undefined) continue;
        alvo.roles = evento.role === undefined ? [] : alvo.roles.filter((r) => r !== evento.role);
      }
      break;

    case 'branch':
      // A decisão é sobre o que acabou de ser comparado: mantém quem está em
      // foco e só anota o resultado do desvio.
      estado.focus = { ...estado.focus, ids: [...estado.focus.ids], taken: evento.taken };
      break;

    case 'push': {
      const pai = evento.parent ?? estado.stack.at(-1);
      const profundidade = pai !== undefined ? (estado.frames.get(pai)?.depth ?? 0) + 1 : 0;
      estado.frames.set(evento.frame, {
        id: evento.frame,
        fn: evento.fn,
        args: evento.args ?? [],
        ...(pai !== undefined ? { parent: pai } : {}),
        depth: profundidade,
        ordem: estado.proximoFrame++,
        aberto: true,
        ...(evento.line !== undefined ? { line: evento.line } : {}),
      });
      estado.stack.push(evento.frame);
      estado.focus = { kind: 'push', ids: [evento.frame] };
      break;
    }

    case 'pop': {
      const frame = estado.frames.get(evento.frame);
      if (frame !== undefined) {
        frame.aberto = false;
        if (evento.value !== undefined) frame.valor = evento.value;
      }
      estado.stack = estado.stack.filter((id) => id !== evento.frame);
      estado.focus = { kind: 'pop', ids: [evento.frame] };
      break;
    }

    case 'line':
      estado.line = evento.n;
      break;

    case 'say':
      estado.narration.set(evento.level, evento.text);
      break;

    case 'predict':
      estado.prediction = {
        q: evento.q,
        options: evento.options,
        answer: evento.answer,
        ...(evento.whyWrong !== undefined ? { whyWrong: evento.whyWrong } : {}),
      };
      break;

    case 'inv':
      estado.invariant = { text: evento.text, holds: evento.holds };
      break;

    case 'cost':
      estado.costs.set(evento.label, (estado.costs.get(evento.label) ?? 0) + evento.n);
      break;

    case 'fault':
      estado.fault = {
        kind: evento.kind,
        msg: evento.msg,
        ...(evento.line !== undefined ? { line: evento.line } : {}),
      };
      break;
  }

  return estado;
}

/** Aplica os eventos `[0, ate)` a um estado novo. */
export function reconstruir(eventos: readonly TraceEvent[], ate: number): State {
  const estado = estadoVazio();
  for (let i = 0; i < ate && i < eventos.length; i++) {
    aplicar(estado, eventos[i] as TraceEvent);
  }
  return estado;
}
