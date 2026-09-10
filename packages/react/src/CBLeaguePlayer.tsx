/**
 * `<CBLeaguePlayer>` — a superfície pública da biblioteca.
 *
 * Recebe um trace (objeto ou NDJSON cru, venha ele de onde vier: C#, C, Java,
 * do próprio browser) e devolve a aula inteira: animação, código sincronizado,
 * contadores, invariante, predição e travessia por teclado.
 *
 * O que ele NÃO faz, de propósito: executar código. Executar é problema de quem
 * emite o trace, e é justamente essa recusa que faz a biblioteca funcionar com
 * qualquer linguagem em vez de reimplementar um interpretador por linguagem.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { JSX } from 'react';
import {
  Timeline,
  descreverPasso,
  parseTrace,
  type RespostaDaPredicao,
  type Trace,
} from '@cbleague/core';

import { Palco } from './Palco.js';
import {
  Anunciador,
  Contadores,
  Controles,
  Invariante,
  Narracao,
  PainelDeCodigo,
  Predicao,
  Travessia,
} from './paineis.js';

export interface CBLeaguePlayerProps {
  /** O trace: objeto já lido, ou o NDJSON como veio do emissor. */
  readonly trace: Trace | string;
  /** Sobrescreve o código exibido. Por padrão vem do cabeçalho do trace. */
  readonly fonte?: string;
  readonly titulo?: string;
  readonly tema?: 'dark' | 'light' | 'auto';
  /** 2 = iniciante, 1 = intermediário, 0 = sem narração. */
  readonly nivelDeNarracao?: 0 | 1 | 2;
  readonly autoPlay?: boolean;
  readonly onPasso?: (indice: number) => void;
  readonly onPredicao?: (resposta: RespostaDaPredicao) => void;
}

function usarPreferenciaDeMovimento(): boolean {
  const [reduzir, setReduzir] = useState(false);

  useEffect(() => {
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
    const aplicar = (): void => setReduzir(consulta.matches);
    aplicar();
    consulta.addEventListener('change', aplicar);
    return () => consulta.removeEventListener('change', aplicar);
  }, []);

  return reduzir;
}

/** Re-renderiza por passo, nunca por quadro: a chave é o snapshot ser barato. */
function usarTimeline(timeline: Timeline): string {
  return useSyncExternalStore(
    useCallback((aoMudar: () => void) => timeline.subscribe(aoMudar), [timeline]),
    () => `${timeline.index}|${timeline.playing ? 1 : 0}|${timeline.blockedByPrediction ? 1 : 0}`,
    () => '0|0|0',
  );
}

export function CBLeaguePlayer({
  trace,
  fonte,
  titulo,
  tema = 'auto',
  nivelDeNarracao = 1,
  autoPlay = false,
  onPasso,
  onPredicao,
}: CBLeaguePlayerProps): JSX.Element {
  const lido = useMemo(() => (typeof trace === 'string' ? parseTrace(trace) : trace), [trace]);
  const timeline = useMemo(() => new Timeline(lido), [lido]);
  const menosMovimento = usarPreferenciaDeMovimento();

  usarTimeline(timeline);

  const [focado, setFocado] = useState<string | undefined>(undefined);
  const [resposta, setResposta] = useState<RespostaDaPredicao | undefined>(undefined);
  const raiz = useRef<HTMLDivElement>(null);
  const conector = useRef<SVGPathElement>(null);

  const estado = timeline.state;
  const pendente = timeline.predicaoPendente;
  const codigo = fonte ?? lido.header.source ?? '';

  useEffect(() => {
    if (autoPlay) timeline.play();
  }, [timeline, autoPlay]);

  useEffect(() => {
    onPasso?.(timeline.index);
  }, [timeline.index, onPasso, timeline]);

  /**
   * O traço que liga a linha de código ao elemento que ela está tocando.
   *
   * Isto é a diferença entre "a linha 5 está destacada na lateral" e "a linha 5
   * está mexendo NESTA célula". Sem o traço, a pessoa tem que olhar em dois
   * lugares e casar os dois de cabeça — que é exatamente a carga cognitiva que
   * a visualização deveria estar removendo.
   */
  useLayoutEffect(() => {
    const caixa = raiz.current;
    const caminho = conector.current;
    if (caixa === null || caminho === null) return;

    const desenhar = (): void => {
      const linha = caixa.querySelector('.cbleague-codigo-linha[data-ativa="sim"]');
      const alvo = estado.focus.ids[0];
      const no = alvo === undefined ? null : caixa.querySelector(`.cbleague-no[data-id="${CSS.escape(alvo)}"]`);

      if (linha === null || no === null) {
        caminho.setAttribute('d', '');
        return;
      }

      const base = caixa.getBoundingClientRect();
      const a = linha.getBoundingClientRect();
      const b = no.getBoundingClientRect();

      const x1 = a.left - base.left;
      const y1 = a.top - base.top + a.height / 2;
      const x2 = b.left - base.left + b.width / 2;
      const y2 = b.top - base.top + b.height / 2;
      const curva = Math.max(40, Math.abs(x1 - x2) * 0.35);

      caminho.setAttribute('d', `M ${x1} ${y1} C ${x1 - curva} ${y1}, ${x2 + curva} ${y2}, ${x2} ${y2}`);
    };

    // Um quadro de atraso: o palco desenha por rAF, então o nó do passo atual
    // só existe no DOM depois do próximo quadro.
    const id = requestAnimationFrame(desenhar);
    return () => cancelAnimationFrame(id);
  }, [estado, timeline.index]);

  const responder = (opcao: number): void => {
    const dada = timeline.responder(opcao);
    setResposta(dada);
    onPredicao?.(dada);
  };

  useEffect(() => {
    if (pendente === undefined) setResposta(undefined);
  }, [pendente]);

  return (
    <div
      ref={raiz}
      className="cbleague"
      data-cbleague-theme={tema === 'auto' ? undefined : tema}
      data-travado={timeline.blockedByPrediction ? 'sim' : 'nao'}
    >
      <header className="cbleague-cabecalho">
        <h2 className="cbleague-titulo">{titulo ?? lido.header.title ?? lido.header.algo}</h2>
        <div className="cbleague-etiquetas">
          {lido.header.lang !== undefined && (
            <span className="cbleague-etiqueta" title="linguagem que produziu este trace">
              {lido.header.lang}
            </span>
          )}
          <span className="cbleague-etiqueta">{lido.events.length} eventos</span>
        </div>
      </header>

      <div className="cbleague-corpo">
        <div className="cbleague-coluna-palco">
          <Palco timeline={timeline} menosMovimento={menosMovimento} focado={focado} />
        </div>

        {codigo !== '' && (
          <div className="cbleague-coluna-codigo">
            <PainelDeCodigo fonte={codigo} linhaAtiva={estado.line} />
          </div>
        )}

        <svg className="cbleague-conector" aria-hidden="true">
          <path ref={conector} className="cbleague-conector-linha" />
        </svg>
      </div>

      <div className="cbleague-rodape">
        <div className="cbleague-rodape-texto">
          <Invariante invariante={estado.invariant} />
          {nivelDeNarracao > 0 && <Narracao texto={estado.narration.get(nivelDeNarracao)} />}
          {estado.fault !== undefined && (
            <p className="cbleague-falha" role="alert">
              <span className="cbleague-falha-etiqueta">{estado.fault.kind}</span>
              {estado.fault.msg}
            </p>
          )}
        </div>
        <Contadores custos={estado.costs} />
      </div>

      {pendente !== undefined && (
        <Predicao pergunta={pendente} resposta={resposta} onResponder={responder} />
      )}

      {/**
       * A parada de cadência, quando não há pergunta para fazer.
       *
       * O motor para a cada quatro passos automáticos (P1). Quando existe uma
       * predição ali, ela é a ação pedida e aparece acima. Quando não existe, a
       * reprodução parava **em silêncio** — e pausa muda é pior que não parar:
       * parece travamento, e não exige nada de ninguém.
       *
       * Então a parada se anuncia e pede o clique. É o mínimo do princípio: a
       * pessoa não fica assistindo. E é anúncio para leitor de tela também,
       * porque quem não vê a barra também não pode achar que travou.
       */}
      {pendente === undefined && timeline.pedindoAcao && (
        <div className="cbleague-cadencia" role="status">
          <span className="cbleague-cadencia-texto">
            quatro passos rodaram — continue quando quiser
          </span>
          <button
            type="button"
            className="cbleague-botao cbleague-botao-principal"
            onClick={() => timeline.play()}
          >
            continuar
          </button>
        </div>
      )}

      <Controles timeline={timeline} travado={timeline.blockedByPrediction} />

      <Anunciador texto={descreverPasso(estado, timeline.evento)} />

      <details className="cbleague-detalhes">
        <summary>ver como lista (navegável por teclado)</summary>
        <Travessia estado={estado} focado={focado} onFocar={setFocado} />
      </details>
    </div>
  );
}
