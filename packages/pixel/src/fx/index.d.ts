// Tipos escritos à mão para o subconjunto vendorizado do pixelfx (o código copiado é JS puro).

export interface Quadro {
  readonly w: number;
  readonly h: number;
  readonly ox: number;
  readonly oy: number;
  readonly color: Uint32Array;
  readonly light: Uint32Array;
}

export interface MetaDeEfeito {
  readonly name: string;
  readonly size: readonly [number, number];
  readonly origin: readonly [number, number];
  readonly duration: number;
  readonly loop?: boolean;
  readonly fps?: number;
  readonly options?: Readonly<Record<string, unknown>>;
}

export interface ModuloDeEfeito {
  readonly meta: MetaDeEfeito;
}

export interface OpcoesDeEfeito {
  x?: number;
  y?: number;
  flip?: boolean;
  angle?: number;
  seed?: number;
  palette?: readonly string[];
  light?: number;
  [chave: string]: unknown;
}

export interface EfeitoVivo {
  readonly meta: MetaDeEfeito;
  readonly t: number;
  update(dt: number): void;
  draw(quadro: Quadro, camada?: 'back' | 'front'): void;
  stop(): void;
  done(): boolean;
}

export function createFrame(w: number, h: number, ox?: number, oy?: number): Quadro;
export function clearFrame(quadro: Quadro): Quadro;
export function createFx(modulo: ModuloDeEfeito, opcoes?: OpcoesDeEfeito): EfeitoVivo;
export function composite(
  quadro: Quadro,
  saida: Uint8ClampedArray,
  fundo?: number | Uint32Array | null,
  luz?: number,
): Uint8ClampedArray;

export const hitSpark: ModuloDeEfeito;
export const critHit: ModuloDeEfeito;
export const bluntHit: ModuloDeEfeito;
export const parry: ModuloDeEfeito;
export const ricochet: ModuloDeEfeito;
