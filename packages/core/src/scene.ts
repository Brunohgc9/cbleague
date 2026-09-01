/**
 * O scene graph: o que está na tela, em coordenadas, **sem cor e sem pixel de
 * estilo**.
 *
 * O layout diz "este elemento está sendo comparado e fica em (x, y)". Quem
 * decide que "sendo comparado" é âmbar com dois traços de conexão é o renderer,
 * lendo tokens. Essa fronteira é o que permite trocar o renderer inteiro (SVG →
 * Canvas → WebGL) sem tocar em layout, e trocar o tema sem tocar em nada.
 */

/** Papel visual de um elemento no passo atual. Um papel, um significado, sempre. */
export type VisualRole =
  | 'idle'
  | 'read'
  | 'compare'
  | 'swap'
  | 'write'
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

export type NodeShape = 'block' | 'circle' | 'card' | 'slot';

export interface SceneNode {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Texto do valor, já formatado. Sempre monoespaçado no renderer. */
  readonly value: string;
  /** Rótulo do slot — o índice do array, a chave do mapa. Fica FORA do bloco. */
  readonly slot?: string;
  readonly label?: string;
  readonly role: VisualRole;
  readonly shape: NodeShape;
  readonly group: string;
  /** Profundidade, quando faz sentido (árvore, recursão). */
  readonly depth?: number;
  /** Frame de recursão já retornado — desenhado com menos peso. */
  readonly fechado?: boolean;
}

export interface SceneEdge {
  readonly id: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly kind: 'link' | 'tree' | 'graph' | 'call';
  readonly label?: string;
  readonly role: VisualRole;
  /** Aresta dirigida desenha ponta de seta. */
  readonly directed?: boolean;
}

export interface SceneMarker {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly kind: 'pointer' | 'title' | 'note' | 'return';
  readonly role: VisualRole;
}

export interface SceneBand {
  readonly id: string;
  readonly label: string;
  readonly y: number;
  readonly h: number;
}

export interface SceneGraph {
  readonly width: number;
  readonly height: number;
  readonly nodes: readonly SceneNode[];
  readonly edges: readonly SceneEdge[];
  readonly markers: readonly SceneMarker[];
  readonly bands: readonly SceneBand[];
}

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

/** Métricas do desenho. Em unidades de cena — o renderer escala. */
export const METRICA = {
  celula: 56,
  celulaMin: 34,
  gap: 8,
  raioNo: 22,
  bandaGap: 24,
  padding: 24,
  alturaDaTrilha: 18,
  cartaLargura: 168,
  cartaAltura: 44,
} as const;

export function formatarValor(valor: unknown): string {
  if (valor === undefined || valor === null) return '';
  if (typeof valor === 'string') return valor;
  if (typeof valor === 'number') return Number.isInteger(valor) ? String(valor) : valor.toFixed(2);
  if (typeof valor === 'boolean') return valor ? 'V' : 'F';
  if (Array.isArray(valor)) return `[${valor.map(formatarValor).join(',')}]`;
  return JSON.stringify(valor);
}
