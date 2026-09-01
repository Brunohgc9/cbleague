/**
 * Os painéis de texto ao redor do palco.
 *
 * Todos re-renderizam por **passo**, nunca por quadro. E todos seguem a mesma
 * regra tipográfica: valor em monoespaçada (dígito alinha com dígito), prosa em
 * serifada (invariante e explicação são texto para ler, não rótulo de UI),
 * rótulo em display.
 */
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import type { Prediction, RespostaDaPredicao, State, Timeline } from '@trilho/core';
import { descreverElemento } from '@trilho/core';

// ── código, com a linha ativa ligada ao desenho ───────────────────────────

export interface PainelDeCodigoProps {
  readonly fonte: string;
  readonly linhaAtiva: number | undefined;
}

export function PainelDeCodigo({ fonte, linhaAtiva }: PainelDeCodigoProps): JSX.Element {
  const linhas = fonte.split('\n');

  return (
    <div className="trilho-codigo">
      <ol className="trilho-codigo-lista">
        {linhas.map((linha, i) => {
          const numero = i + 1;
          const ativa = numero === linhaAtiva;
          return (
            <li
              key={numero}
              className="trilho-codigo-linha"
              data-ativa={ativa ? 'sim' : 'nao'}
              // O conector é desenhado a partir daqui: é este elemento que a
              // ligação código↔dado procura no DOM.
              data-linha={numero}
              aria-current={ativa ? 'step' : undefined}
            >
              <span className="trilho-codigo-numero" aria-hidden="true">
                {numero}
              </span>
              <code className="trilho-codigo-texto">{linha === '' ? ' ' : linha}</code>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ── contadores de custo ───────────────────────────────────────────────────

export function Contadores({ custos }: { readonly custos: ReadonlyMap<string, number> }): JSX.Element | null {
  if (custos.size === 0) return null;
  const maximo = Math.max(...custos.values(), 1);

  return (
    <section className="trilho-custos" aria-label="contadores de operações">
      {[...custos.entries()].map(([rotulo, total]) => (
        <div className="trilho-custo" key={rotulo}>
          <span className="trilho-custo-rotulo">{rotulo}</span>
          {/* Barra, não só número: a pessoa precisa ver o formato da curva. */}
          <span className="trilho-custo-barra" aria-hidden="true">
            <span className="trilho-custo-preenchimento" style={{ inlineSize: `${(total / maximo) * 100}%` }} />
          </span>
          <span className="trilho-custo-valor">{total}</span>
        </div>
      ))}
    </section>
  );
}

// ── invariante e narração ─────────────────────────────────────────────────

export function Invariante({
  invariante,
}: {
  readonly invariante: State['invariant'];
}): JSX.Element | null {
  if (invariante === undefined) return null;

  return (
    <p className="trilho-invariante" data-vale={invariante.holds ? 'sim' : 'nao'}>
      <span className="trilho-invariante-etiqueta">invariante</span>
      {invariante.text}
    </p>
  );
}

export function Narracao({ texto }: { readonly texto: string | undefined }): JSX.Element | null {
  if (texto === undefined || texto === '') return null;
  return <p className="trilho-narracao">{texto}</p>;
}

// ── predição: o rodapé que trava tudo ─────────────────────────────────────

export interface PredicaoProps {
  readonly pergunta: Prediction;
  readonly resposta: RespostaDaPredicao | undefined;
  readonly onResponder: (opcao: number) => void;
}

export function Predicao({ pergunta, resposta, onResponder }: PredicaoProps): JSX.Element {
  const primeiro = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // A pergunta chega sem aviso no meio da reprodução: mandar o foco para ela
    // é o que torna a parada real para quem navega por teclado.
    primeiro.current?.focus();
  }, [pergunta.q]);

  return (
    <section className="trilho-predicao" aria-live="assertive">
      <p className="trilho-predicao-pergunta">{pergunta.q}</p>
      <div className="trilho-predicao-opcoes">
        {pergunta.options.map((opcao, i) => (
          <button
            key={opcao}
            ref={i === 0 ? primeiro : undefined}
            type="button"
            className="trilho-botao trilho-botao-aposta"
            onClick={() => onResponder(i)}
          >
            {opcao}
          </button>
        ))}
      </div>
      {resposta !== undefined && (
        <p className="trilho-predicao-retorno" data-correta={resposta.correta ? 'sim' : 'nao'}>
          {resposta.correta ? 'isso.' : (resposta.porque ?? 'não era essa — veja o que aconteceu.')}
        </p>
      )}
    </section>
  );
}

// ── controles de reprodução ───────────────────────────────────────────────

export interface ControlesProps {
  readonly timeline: Timeline;
  readonly travado: boolean;
}

const VELOCIDADES = [0.5, 1, 2, 4] as const;

export function Controles({ timeline, travado }: ControlesProps): JSX.Element {
  const [velocidade, setVelocidade] = useState(1);

  return (
    <div className="trilho-controles">
      <div className="trilho-controles-botoes" role="group" aria-label="reprodução">
        <button
          type="button"
          className="trilho-botao"
          onClick={() => timeline.seek(0)}
          aria-label="voltar ao início"
        >
          ⏮
        </button>
        <button
          type="button"
          className="trilho-botao"
          onClick={() => timeline.step(-1)}
          aria-label="passo anterior"
        >
          ◂
        </button>
        <button
          type="button"
          className="trilho-botao trilho-botao-principal"
          onClick={() => (timeline.playing ? timeline.pause() : timeline.play(velocidade))}
          aria-disabled={travado}
          aria-label={timeline.playing ? 'pausar' : 'reproduzir'}
          title={travado ? 'responda a pergunta para continuar' : undefined}
        >
          {timeline.playing ? '❚❚' : '▶'}
        </button>
        <button
          type="button"
          className="trilho-botao"
          onClick={() => timeline.step(1)}
          aria-disabled={travado}
          aria-label="próximo passo"
        >
          ▸
        </button>
        <button
          type="button"
          className="trilho-botao"
          onClick={() => timeline.seek(timeline.length)}
          aria-disabled={travado}
          aria-label="ir para o fim"
        >
          ⏭
        </button>
      </div>

      <label className="trilho-controles-barra">
        <span className="trilho-visualmente-oculto">posição no trace</span>
        <input
          type="range"
          min={0}
          max={timeline.length}
          value={timeline.index}
          onChange={(evento) => timeline.seek(Number(evento.target.value))}
        />
      </label>

      <output className="trilho-controles-posicao">
        {timeline.index}/{timeline.length}
      </output>

      <label className="trilho-controles-velocidade">
        <span className="trilho-visualmente-oculto">velocidade</span>
        <select
          value={velocidade}
          onChange={(evento) => {
            const nova = Number(evento.target.value);
            setVelocidade(nova);
            timeline.setSpeed(nova);
          }}
        >
          {VELOCIDADES.map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

// ── acessibilidade: anúncio por passo e travessia por teclado ─────────────

export function Anunciador({ texto }: { readonly texto: string }): JSX.Element {
  return (
    <p className="trilho-visualmente-oculto" role="status" aria-live="polite">
      {texto}
    </p>
  );
}

export interface TravessiaProps {
  readonly estado: State;
  readonly focado: string | undefined;
  readonly onFocar: (id: string | undefined) => void;
}

/**
 * A visualização em forma de lista.
 *
 * Não é um extra: é a mesma informação por outro canal. Setas percorrem os
 * elementos e o leitor de tela anuncia valor, índice, papel e vizinhos — que é
 * exatamente o que a pessoa vidente lê da tela em um relance.
 */
export function Travessia({ estado, focado, onFocar }: TravessiaProps): JSX.Element {
  const ids = [...estado.nodes.keys()];
  const indice = focado === undefined ? -1 : ids.indexOf(focado);

  return (
    <ul
      className="trilho-travessia"
      aria-label="elementos da estrutura"
      onKeyDown={(evento) => {
        if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
        evento.preventDefault();
        const passo = evento.key === 'ArrowDown' ? 1 : -1;
        const proximo = ids[Math.max(0, Math.min(ids.length - 1, indice + passo))];
        onFocar(proximo);
      }}
    >
      {ids.map((id) => (
        <li key={id}>
          <button
            type="button"
            className="trilho-travessia-item"
            data-focado={id === focado ? 'sim' : 'nao'}
            tabIndex={id === focado || (focado === undefined && id === ids[0]) ? 0 : -1}
            onFocus={() => onFocar(id)}
          >
            {descreverElemento(estado, id)}
          </button>
        </li>
      ))}
    </ul>
  );
}
