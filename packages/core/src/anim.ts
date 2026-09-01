/**
 * O motor de springs.
 *
 * Animação de jogo tem **antecipação, impacto e assentamento**. Animação de
 * painel administrativo tem um fade de 200ms. A diferença entre a visualização
 * parecer um instrumento e parecer um formulário está quase toda aqui.
 *
 * Roda fora de qualquer framework: recebe dois scene graphs e devolve o
 * intermediário. Quem chama é o laço de `requestAnimationFrame` do host — o
 * React nunca re-renderiza por frame.
 */
import type { SceneGraph, SceneNode } from './scene.js';

export interface Spring {
  readonly stiffness: number;
  readonly damping: number;
}

export interface TokensDeMovimento {
  readonly spring: Spring;
  /** Escala do impacto na chegada: 1 → pico → 1. */
  readonly impacto: number;
  /** Springs desligados: interpolação direta, sem passar do alvo. */
  readonly reduzido: boolean;
}

export const MOVIMENTO_PADRAO: TokensDeMovimento = {
  spring: { stiffness: 400, damping: 28 },
  impacto: 1.12,
  reduzido: false,
};

export const MOVIMENTO_REDUZIDO: TokensDeMovimento = {
  spring: { stiffness: 900, damping: 60 },
  impacto: 1,
  reduzido: true,
};

interface Corpo {
  x: number;
  y: number;
  vx: number;
  vy: number;
  escala: number;
  vEscala: number;
  /** Entrou agora: nasce pequeno e assenta. */
  novo: boolean;
}

const PARADO = 0.05;

export class Animador {
  private readonly corpos = new Map<string, Corpo>();
  private alvo: SceneGraph | undefined;
  private movimento: TokensDeMovimento;

  constructor(movimento: TokensDeMovimento = MOVIMENTO_PADRAO) {
    this.movimento = movimento;
  }

  configurar(movimento: TokensDeMovimento): void {
    this.movimento = movimento;
  }

  /** Define a cena de destino. Os corpos correm para lá; ninguém teleporta. */
  definirAlvo(cena: SceneGraph): void {
    this.alvo = cena;

    for (const no of cena.nodes) {
      const corpo = this.corpos.get(no.id);
      if (corpo === undefined) {
        this.corpos.set(no.id, {
          x: no.x,
          y: no.y,
          vx: 0,
          vy: 0,
          escala: this.movimento.reduzido ? 1 : 0.6,
          vEscala: 0,
          novo: true,
        });
      } else if (corpo.novo) {
        corpo.novo = false;
      }
    }

    const vivos = new Set(cena.nodes.map((no) => no.id));
    for (const id of this.corpos.keys()) {
      if (!vivos.has(id)) this.corpos.delete(id);
    }
  }

  /** Marca impacto num elemento — usado quando ele acabou de chegar ou trocar. */
  bater(id: string): void {
    const corpo = this.corpos.get(id);
    if (corpo === undefined || this.movimento.reduzido) return;
    corpo.escala = this.movimento.impacto;
    corpo.vEscala = 0;
  }

  get assentou(): boolean {
    for (const corpo of this.corpos.values()) {
      if (Math.abs(corpo.vx) > PARADO || Math.abs(corpo.vy) > PARADO) return false;
      if (Math.abs(corpo.escala - 1) > 0.005) return false;
    }
    return true;
  }

  /**
   * Integra um frame e devolve a cena interpolada.
   * `dt` em milissegundos, limitado para sobreviver a aba em segundo plano.
   */
  quadro(dt: number): SceneGraph | undefined {
    if (this.alvo === undefined) return undefined;

    const passo = Math.min(dt, 32) / 1000;
    const { stiffness, damping } = this.movimento.spring;

    const nodes: SceneNode[] = this.alvo.nodes.map((no) => {
      const corpo = this.corpos.get(no.id);
      if (corpo === undefined) return no;

      corpo.vx += (-stiffness * (corpo.x - no.x) - damping * corpo.vx) * passo;
      corpo.vy += (-stiffness * (corpo.y - no.y) - damping * corpo.vy) * passo;
      corpo.x += corpo.vx * passo;
      corpo.y += corpo.vy * passo;

      corpo.vEscala += (-stiffness * (corpo.escala - 1) - damping * corpo.vEscala) * passo;
      corpo.escala += corpo.vEscala * passo;

      if (this.movimento.reduzido) {
        corpo.x = no.x;
        corpo.y = no.y;
        corpo.escala = 1;
      }

      const escala = corpo.escala;
      const dw = no.w * (escala - 1);
      const dh = no.h * (escala - 1);

      return {
        ...no,
        x: corpo.x - dw / 2,
        y: corpo.y - dh / 2,
        w: no.w + dw,
        h: no.h + dh,
      };
    });

    return { ...this.alvo, nodes };
  }
}
