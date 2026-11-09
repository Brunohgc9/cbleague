/**
 * Golpes em pixel art (efeitos vendorizados do pixelfx, ADR-019).
 *
 * Sem React: quem anima chama `atualizar(dt)` e `desenhar(ctx, x, y, escala)` dentro do
 * próprio `requestAnimationFrame`. O efeito é determinístico dada a semente, então a
 * mesma luta (eventos do servidor + semente) produz os mesmos golpes em qualquer tela.
 */
import {
  bluntHit,
  composite,
  createFrame,
  createFx,
  critHit,
  hitSpark,
  parry,
  ricochet,
  clearFrame,
  type ModuloDeEfeito,
} from './fx/index.js';

export const GOLPES = { faisca: hitSpark, critico: critHit, pesado: bluntHit, defesa: parry, ricochete: ricochet } as const;
export type NomeDoGolpe = keyof typeof GOLPES;

export interface Golpe {
  /** Largura e altura do quadro, em pixels de arte. */
  readonly tamanho: readonly [number, number];
  atualizar(dt: number): void;
  terminou(): boolean;
  /** Desenha com o ponto de impacto em (x, y), em pixels de tela. `escala` é inteira. */
  desenhar(ctx: CanvasRenderingContext2D, x: number, y: number, escala: number): void;
}

export interface OpcoesDoGolpe {
  readonly semente?: number;
  readonly espelhado?: boolean;
  /** Ângulo em radianos; 0 bate para a direita. */
  readonly angulo?: number;
}

export function criarGolpe(nome: NomeDoGolpe, { semente = 1, espelhado = false, angulo = 0 }: OpcoesDoGolpe = {}): Golpe {
  const modulo: ModuloDeEfeito = GOLPES[nome];
  const [w, h] = modulo.meta.size;
  const [ox, oy] = modulo.meta.origin;
  const quadro = createFrame(w, h);
  const efeito = createFx(modulo, { x: ox, y: oy, seed: semente, flip: espelhado, angle: angulo });
  const bytes = new Uint8ClampedArray(w * h * 4);
  let tela: HTMLCanvasElement | OffscreenCanvas | null = null;

  return {
    tamanho: [w, h],
    atualizar: (dt) => efeito.update(dt),
    terminou: () => efeito.done(),
    desenhar(ctx, x, y, escala) {
      clearFrame(quadro);
      efeito.draw(quadro, 'back');
      efeito.draw(quadro, 'front');
      composite(quadro, bytes);
      tela ??= typeof OffscreenCanvas === 'undefined' ? document.createElement('canvas') : new OffscreenCanvas(w, h);
      tela.width = w;
      tela.height = h;
      const alvo = tela.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
      if (alvo === null) return;
      alvo.putImageData(new ImageData(bytes, w, h), 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tela, x - ox * escala, y - oy * escala, w * escala, h * escala);
    },
  };
}
