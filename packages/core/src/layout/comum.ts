/**
 * Peças compartilhadas pelos layouts.
 *
 * Cada estrutura tem uma metáfora física e ela é a **mesma em todos os
 * problemas**: array é fileira de blocos numa trilha, árvore é móbile
 * pendurado, grafo é constelação. Trocar a metáfora entre um problema e outro
 * é jogar fora o vocabulário que a pessoa acabou de aprender.
 */
import type { SceneEdge, SceneMarker, SceneNode, VisualRole } from '../scene.js';
import type { Focus, NodeState, State } from '../state.js';
import type { MarkRole } from '../protocol.js';

export interface Bloco {
  readonly nodes: SceneNode[];
  readonly edges: SceneEdge[];
  readonly markers: SceneMarker[];
  readonly width: number;
  readonly height: number;
}

export function blocoVazio(): Bloco {
  return { nodes: [], edges: [], markers: [], width: 0, height: 0 };
}

const DE_MARK: Record<MarkRole, VisualRole> = {
  sorted: 'sorted',
  active: 'active',
  visited: 'visited',
  frontier: 'frontier',
  candidate: 'candidate',
  pivot: 'pivot',
  window: 'window',
  path: 'path',
  ghost: 'ghost',
  error: 'error',
};

const DE_FOCO: Record<NonNullable<Focus['kind']>, VisualRole | null> = {
  cmp: 'compare',
  read: 'read',
  swap: 'swap',
  set: 'write',
  push: 'active',
  pop: 'active',
  branch: null,
};

/**
 * O papel visual de um nó no passo atual.
 *
 * O foco do passo ganha da marca permanente: enquanto duas células estão sendo
 * comparadas, elas são âmbar mesmo que já estejam marcadas como ordenadas. O
 * que a pessoa precisa ver é o que está acontecendo **agora**.
 */
export function papelDoNo(no: NodeState, foco: Focus): VisualRole {
  if (foco.kind !== null && foco.ids.includes(no.id)) {
    const papel = DE_FOCO[foco.kind];
    if (papel !== null) return papel;
  }
  const ultima = no.roles.at(-1);
  return ultima !== undefined ? DE_MARK[ultima] : 'idle';
}

/** Nós de um grupo, na ordem de criação, com slot numérico respeitado. */
export function nosDoGrupo(estado: State, grupo: string): NodeState[] {
  const g = estado.groups.get(grupo);
  if (g === undefined) return [];

  const nos = g.order
    .map((id) => estado.nodes.get(id))
    .filter((no): no is NodeState => no !== undefined);

  const todosNumericos = nos.every((no) => no.slot !== undefined && /^-?\d+$/.test(no.slot));
  if (!todosNumericos) return nos;

  return [...nos].sort((a, b) => Number(a.slot) - Number(b.slot));
}

/** Ponteiros que apontam para um id, na ordem em que foram declarados. */
export function ponteirosPara(estado: State, id: string): string[] {
  const nomes: string[] = [];
  for (const [nome, destino] of estado.pointers) {
    if (destino === id) nomes.push(nome);
  }
  return nomes;
}

export function deslocar(bloco: Bloco, dx: number, dy: number): Bloco {
  return {
    nodes: bloco.nodes.map((no) => ({ ...no, x: no.x + dx, y: no.y + dy })),
    edges: bloco.edges.map((a) => ({
      ...a,
      x1: a.x1 + dx,
      y1: a.y1 + dy,
      x2: a.x2 + dx,
      y2: a.y2 + dy,
    })),
    markers: bloco.markers.map((m) => ({ ...m, x: m.x + dx, y: m.y + dy })),
    width: bloco.width,
    height: bloco.height,
  };
}
