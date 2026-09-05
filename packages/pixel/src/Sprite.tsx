/**
 * O renderizador de sprite.
 *
 * Um sprite aqui é uma **grade de caracteres** — literalmente o desenho, legível
 * no código-fonte, editável num diff. Cada caractere aponta para um degrau de
 * uma rampa do tema, nunca para um hex.
 *
 *     const MOEDA = {
 *       grade: [
 *         '.###.',
 *         '#122#',
 *         '#123#',
 *         '#233#',
 *         '.###.',
 *       ],
 *       paleta: { '#': 'var(--sp-ouro-0)', 1: 'var(--sp-ouro-1)', … },
 *     };
 *
 * ── Por que SVG e não PNG ──────────────────────────────────────────────────
 * PNG não troca de cor quando o tema vira `day`, e um sprite que não acompanha
 * o tema vira adesivo. Em SVG cada pixel é um retângulo pintado com uma
 * `var()`, então trocar o tema repinta o sprite inteiro sem redesenhar nada.
 * E escala sem borrar em qualquer densidade de tela.
 *
 * ── Por que não sai um retângulo por pixel ─────────────────────────────────
 * Sairiam milhares de nós. Corridas horizontais de mesma cor viram **um**
 * retângulo: um sprite de 32×32 cheio cai de 1024 nós para algumas dezenas.
 * Vertical não vale a pena — o ganho é pequeno e o algoritmo deixa de ser
 * óbvio para quem lê depois.
 */
import { useEffect, useState } from 'react';
import type { CSSProperties, JSX } from 'react';

/** Linhas do desenho, um caractere por pixel. `.` e espaço são transparentes. */
export type Grade = readonly string[];

/** Caractere → cor CSS. Na prática, sempre uma `var(--sp-*)`. */
export type Paleta = Readonly<Record<string, string>>;

export interface Desenho {
  readonly grade: Grade;
  readonly paleta: Paleta;
}

/** Um sprite com mais de um quadro. O primeiro quadro é o estado de repouso. */
export interface Animado {
  readonly quadros: readonly Grade[];
  readonly paleta: Paleta;
  /** Milissegundos por quadro. */
  readonly ritmo: number;
}

const VAZIO = new Set(['.', ' ']);

interface Faixa {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly cor: string;
}

/**
 * Varre a grade agrupando corridas horizontais da mesma cor.
 *
 * Exportada porque é testável sozinha — e é o único lugar do pacote onde dá
 * para errar silenciosamente.
 */
export function faixas(grade: Grade, paleta: Paleta): readonly Faixa[] {
  const saida: Faixa[] = [];

  for (let y = 0; y < grade.length; y += 1) {
    const linha = grade[y];
    if (linha === undefined) continue;

    let x = 0;
    while (x < linha.length) {
      const ch = linha[x] as string;
      if (VAZIO.has(ch)) {
        x += 1;
        continue;
      }

      const cor = paleta[ch];
      if (cor === undefined) {
        // Caractere sem cor é erro de desenho, não motivo para quebrar a tela:
        // o pixel some e o resto do sprite aparece.
        x += 1;
        continue;
      }

      let fim = x + 1;
      while (fim < linha.length && linha[fim] === ch) fim += 1;
      saida.push({ x, y, largura: fim - x, cor });
      x = fim;
    }
  }

  return saida;
}

/** Largura em pixels do desenho — a linha mais longa. */
export function largura(grade: Grade): number {
  return grade.reduce((maior, linha) => Math.max(maior, linha.length), 0);
}

export interface SpriteProps {
  readonly desenho: Desenho;
  /** Pixels de tela por pixel do sprite. */
  readonly escala?: number;
  /**
   * Texto alternativo. Ausente, o sprite é decorativo e some para o leitor de
   * tela — que é o certo para o sprite que **acompanha** um rótulo já escrito.
   */
  readonly rotulo?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function Sprite({
  desenho,
  escala = 4,
  rotulo,
  className,
  style,
}: SpriteProps): JSX.Element {
  const w = largura(desenho.grade);
  const h = desenho.grade.length;

  return (
    <svg
      className={className}
      style={style}
      width={w * escala}
      height={h * escala}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      role={rotulo === undefined ? 'presentation' : 'img'}
      {...(rotulo === undefined ? { 'aria-hidden': true } : { 'aria-label': rotulo })}
    >
      {faixas(desenho.grade, desenho.paleta).map((f) => (
        <rect
          key={`${f.x}:${f.y}`}
          x={f.x}
          y={f.y}
          width={f.largura}
          height={1}
          fill={f.cor}
        />
      ))}
    </svg>
  );
}

export interface SpriteAnimadoProps extends Omit<SpriteProps, 'desenho'> {
  readonly animado: Animado;
  /** Parado, mostra só o primeiro quadro. */
  readonly rodando?: boolean;
}

/**
 * O mesmo sprite, trocando de quadro no relógio.
 *
 * Usa `setInterval` de propósito: a animação de ambiente (água, fogo, folha ao
 * vento) não precisa de precisão de frame e **deve** parar quando a aba some —
 * que é exatamente o que o navegador faz com o timer em aba oculta. O palco do
 * algoritmo é outra história e roda em `requestAnimationFrame`.
 */
export function SpriteAnimado({
  animado,
  rodando = true,
  ...resto
}: SpriteAnimadoProps): JSX.Element {
  const [quadro, setQuadro] = useState(0);
  const total = animado.quadros.length;

  useEffect(() => {
    if (!rodando || total < 2) return;

    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (parado) return;

    const id = window.setInterval(
      () => setQuadro((q) => (q + 1) % total),
      animado.ritmo,
    );
    return () => window.clearInterval(id);
  }, [rodando, total, animado.ritmo]);

  const grade = animado.quadros[rodando ? quadro % total : 0] ?? animado.quadros[0] ?? [];
  return <Sprite {...resto} desenho={{ grade, paleta: animado.paleta }} />;
}
