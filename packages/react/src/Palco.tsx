/**
 * O palco: onde a cena é desenhada.
 *
 * Dois laços, com responsabilidades separadas de propósito:
 *
 * ```
 * quando o PASSO muda  → recalcula o layout e desenha, na hora, de forma síncrona
 * a cada QUADRO        → interpola as posições com spring e redesenha
 * ```
 *
 * A separação importa: **o que está na tela nunca depende do laço de animação**.
 * Se `requestAnimationFrame` estiver estrangulado — aba em segundo plano, painel
 * escondido, economia de bateria —, o desenho continua correto; o que se perde é
 * só a suavidade do movimento. Amarrar correção a animação é como um jogo que
 * erra o placar quando cai o framerate.
 *
 * O React não participa de nenhum dos dois. Reconciliar componentes 60 vezes por
 * segundo gastaria o orçamento do quadro com contabilidade de árvore virtual em
 * vez de desenho.
 */
import { useEffect, useRef } from 'react';
import type { JSX } from 'react';
import {
  Animador,
  MOVIMENTO_PADRAO,
  MOVIMENTO_REDUZIDO,
  layoutDaCena,
  type SceneGraph,
  type Timeline,
} from '@cbleague/core';

export interface PalcoProps {
  readonly timeline: Timeline;
  readonly menosMovimento: boolean;
  /** Id do elemento em foco pelo teclado, para o anel de foco. */
  readonly focado?: string | undefined;
  readonly onCena?: ((cena: SceneGraph) => void) | undefined;
}

export function Palco({ timeline, menosMovimento, focado, onCena }: PalcoProps): JSX.Element {
  const container = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const aoMudarCena = useRef(onCena);
  aoMudarCena.current = onCena;

  useEffect(() => {
    const svg = svgRef.current;
    const caixa = container.current;
    if (svg === null || caixa === null) return;

    let vivo = true;
    let quadro = 0;
    let ultimoIndice = -1;
    let ultimaLargura = -1;
    let ultimoTempo = 0;

    const animador = new Animador(menosMovimento ? MOVIMENTO_REDUZIDO : MOVIMENTO_PADRAO);
    let renderer: { desenhar: (cena: SceneGraph) => void; destruir: () => void } | undefined;

    /** Recalcula o layout quando o passo — ou a largura disponível — mudou. */
    const atualizarAlvo = (): void => {
      const largura = caixa.clientWidth || 720;
      if (timeline.index === ultimoIndice && largura === ultimaLargura) return;

      ultimoIndice = timeline.index;
      ultimaLargura = largura;

      const cena = layoutDaCena(timeline.state, { width: largura, height: 0 });
      animador.definirAlvo(cena);
      for (const id of timeline.state.focus.ids) animador.bater(id);
      aoMudarCena.current?.(cena);
    };

    const desenhar = (dt: number): void => {
      if (renderer === undefined) return;
      const cena = animador.quadro(dt);
      if (cena === undefined) return;
      renderer.desenhar(cena);
      svg.style.height = `${Math.ceil(cena.height)}px`;
    };

    const quadroDeAnimacao = (agora: number): void => {
      if (!vivo) return;
      const dt = ultimoTempo === 0 ? 16 : Math.max(0, agora - ultimoTempo);
      ultimoTempo = agora;

      timeline.avancarTempo(dt);
      atualizarAlvo();
      desenhar(dt);

      quadro = requestAnimationFrame(quadroDeAnimacao);
    };

    /**
     * Desenho síncrono a cada passo. É esta assinatura — e não o rAF — que
     * garante que a tela corresponde ao estado do trace.
     */
    const desinscrever = timeline.subscribe(() => {
      if (!vivo) return;
      atualizarAlvo();
      desenhar(16);
    });

    // O renderer entra sob demanda: quem usa a biblioteca só para validar
    // traces no servidor nunca paga pelo código que toca DOM.
    void import('./renderer.js').then(({ RendererSvg }) => {
      if (!vivo) return;
      renderer = new RendererSvg(svg);
      atualizarAlvo();
      desenhar(16);
      quadro = requestAnimationFrame(quadroDeAnimacao);
    });

    const observador = new ResizeObserver(() => {
      atualizarAlvo();
      desenhar(16);
    });
    observador.observe(caixa);

    return () => {
      vivo = false;
      cancelAnimationFrame(quadro);
      desinscrever();
      observador.disconnect();
      // Renderer imperativo precisa de simetria entre montar e desmontar: sem
      // isto, o StrictMode desenha a cena duas vezes, uma por cima da outra.
      renderer?.destruir();
    };
  }, [timeline, menosMovimento]);

  return (
    <div className="cbleague-palco" ref={container}>
      <svg
        ref={svgRef}
        className="cbleague-svg"
        role="img"
        aria-label="visualização da estrutura de dados"
        data-focado={focado ?? ''}
        preserveAspectRatio="xMinYMin meet"
      />
    </div>
  );
}
