/**
 * A vista da memória.
 *
 * Duas colunas, que é a divisão que o Módulo 0 do produto ensina e que a pessoa
 * precisa carregar para o resto da vida: **a variável guarda o valor ou guarda
 * o endereço.** À esquerda, os nomes vivos naquele instante. À direita, os
 * objetos. Entre os dois, a referência.
 *
 * ── Por que ficha e não seta ───────────────────────────────────────────────
 * A referência aparece como uma ficha `→ #3` que acende o objeto de destino
 * quando o ponteiro passa. Seta desenhada por cima de layout de texto quebra
 * assim que uma linha reflui, e uma seta que aponta para o lugar errado ensina
 * a coisa errada. A ficha nunca desalinha, e o realce diz a mesma coisa.
 *
 * ── O que a cópia contra referência mostra sozinha ─────────────────────────
 * Duas variáveis com a mesma ficha estão olhando para o **mesmo** objeto. É a
 * lição de aliasing inteira, e ela não precisa de texto nenhum: são duas
 * fichas com o mesmo número.
 */
import { useState } from 'react';
import type { JSX } from 'react';
import { comoTexto, type Heap, type NoDoHeap } from '@cbleague/inferencia';

export interface MemoriaProps {
  readonly heap: Heap;
  /** Rótulo do quadro: nome da função, ou vazio para o corpo do módulo. */
  readonly quadro?: string;
  readonly className?: string;
}

const ESPECIE: Readonly<Record<string, string>> = {
  objeto: '{ }',
  array: '[ ]',
  mapa: 'Map',
  conjunto: 'Set',
};

export function Memoria({ heap, quadro, className }: MemoriaProps): JSX.Element {
  const [realce, setRealce] = useState<number | null>(null);

  const raiz = heap.raizes[0] === undefined ? undefined : heap.nos.get(heap.raizes[0]);
  // A raiz é o objeto de escopo que o runner monta; os outros nós são o heap
  // de verdade. Mostrar a raiz como "um objeto" confundiria as duas coisas.
  const doHeap = [...heap.nos.values()].filter((n) => n.id !== raiz?.id);

  return (
    <div className={`memoria ${className ?? ''}`}>
      <section className="memoria-coluna">
        <h3 className="memoria-titulo">
          variáveis
          {quadro !== undefined && quadro !== '' && (
            <span className="memoria-quadro">em {quadro}()</span>
          )}
        </h3>

        {raiz === undefined || raiz.campos.length === 0 ? (
          <p className="memoria-vazio">nenhuma variável viva neste ponto</p>
        ) : (
          <ul className="memoria-lista">
            {raiz.campos.map((campo) => (
              <li key={campo.chave} className="memoria-variavel">
                <span className="memoria-nome">{campo.chave}</span>
                {campo.alvo === null ? (
                  <span className="memoria-valor">{comoTexto(campo.valor)}</span>
                ) : (
                  <Ficha alvo={campo.alvo} realce={realce} onRealce={setRealce} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="memoria-coluna memoria-heap">
        <h3 className="memoria-titulo">
          objetos
          <span className="memoria-quadro">
            {doHeap.length}
            {heap.truncado && ' · parcial'}
          </span>
        </h3>

        {doHeap.length === 0 ? (
          <p className="memoria-vazio">
            nada foi alocado ainda — só valores diretos nas variáveis
          </p>
        ) : (
          <ul className="memoria-lista">
            {doHeap.map((no) => (
              <Objeto
                key={no.id}
                no={no}
                aceso={realce === no.id}
                realce={realce}
                onRealce={setRealce}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Ficha({
  alvo,
  realce,
  onRealce,
}: {
  alvo: number;
  realce: number | null;
  onRealce: (id: number | null) => void;
}): JSX.Element {
  return (
    <button
      type="button"
      className="memoria-ficha"
      data-aceso={realce === alvo ? 'sim' : 'nao'}
      onMouseEnter={() => onRealce(alvo)}
      onMouseLeave={() => onRealce(null)}
      onFocus={() => onRealce(alvo)}
      onBlur={() => onRealce(null)}
      onClick={() => onRealce(realce === alvo ? null : alvo)}
    >
      → #{alvo}
    </button>
  );
}

function Objeto({
  no,
  aceso,
  realce,
  onRealce,
}: {
  no: NoDoHeap;
  aceso: boolean;
  realce: number | null;
  onRealce: (id: number | null) => void;
}): JSX.Element {
  return (
    <li className="memoria-objeto" data-aceso={aceso ? 'sim' : 'nao'} id={`obj-${no.id}`}>
      <header className="memoria-objeto-topo">
        <span className="memoria-endereco">#{no.id}</span>
        <span className="memoria-especie">{ESPECIE[no.especie] ?? no.especie}</span>
        {no.construtor !== null && no.construtor !== 'Object' && no.especie === 'objeto' && (
          <span className="memoria-construtor">{no.construtor}</span>
        )}
      </header>

      <ul className="memoria-campos">
        {no.campos.slice(0, 12).map((campo) => (
          <li key={campo.chave} className="memoria-campo">
            <span className="memoria-chave">{campo.chave}</span>
            {campo.alvo === null ? (
              <span className="memoria-valor">{comoTexto(campo.valor)}</span>
            ) : (
              <Ficha alvo={campo.alvo} realce={realce} onRealce={onRealce} />
            )}
          </li>
        ))}
        {no.campos.length > 12 && (
          <li className="memoria-campo memoria-resto">
            e mais {no.campos.length - 12}
          </li>
        )}
      </ul>
    </li>
  );
}
