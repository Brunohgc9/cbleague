/**
 * O que o código **certo** faz — mostrado depois que a partida acaba.
 *
 * ── Por que só no fim ──────────────────────────────────────────────────────
 *
 * Durante a caça não há como rodar nada: é a regra que define o modo, e
 * mostrar a execução correta ali entregaria a resposta. Depois que o relógio
 * para, a mesma execução deixa de ser atalho e vira a explicação — a pessoa já
 * se comprometeu com um palpite, e agora vê onde ele estava.
 *
 * É o fechamento que a SPEC-002 previa para este modo: *o visualizador pode
 * mostrar o rastro da execução correta depois que a partida acaba, e aí a
 * pessoa vê onde o seu palpite estava*.
 *
 * ── O que aparece ─────────────────────────────────────────────────────────
 *
 * A linha do defeito e a linha que a corrigiu, lado a lado, e a estrutura que
 * o código certo constrói. Não é um diff do arquivo inteiro: o defeito é de
 * uma linha, e mostrar trinta linhas iguais para destacar uma é esconder a
 * resposta dentro da resposta.
 */
import { useEffect, useMemo, useState } from 'react';
import type { JSX } from 'react';
import type { DesafioDeCaca } from '@cbleague/compete';
import { executar, melhorForma } from '@cbleague/inferencia';
import { Estrutura } from '@cbleague/visual';

import type { Gabarito } from '../desafios/juiz.js';
import { juizDaApi } from '../desafios/juizDaApi.js';

/** Como o rastro obtém o código certo. Injetável para o teste não precisar de rede. */
export type BuscarCorreto = (id: string, sinal?: AbortSignal) => Promise<Gabarito>;

export interface RastroDaCacaProps {
  readonly desafios: readonly DesafioDeCaca[];
  readonly buscarCorreto?: BuscarCorreto;
}

export function RastroDaCaca({
  desafios,
  buscarCorreto = juizDaApi.correto,
}: RastroDaCacaProps): JSX.Element | null {
  if (desafios.length === 0) return null;

  return (
    <section className="rastro">
      <h3 className="rastro-titulo">
        o que o código certo fazia
        <span className="rastro-nota">
          a execução que não dava para rodar durante a caça
        </span>
      </h3>

      {desafios.map((desafio) => (
        <UmRastro key={desafio.id} desafio={desafio} buscarCorreto={buscarCorreto} />
      ))}
    </section>
  );
}

/**
 * Quantas linhas mudaram entre o quebrado e o correto.
 *
 * Decide a forma do rastro. Até duas linhas, o par "estava / era" é a leitura
 * mais útil que existe. Acima disso o conserto **não é uma edição**, é outro
 * algoritmo — e aí comparar a linha 6 com a linha 6 põe lado a lado dois
 * trechos que não têm nada a ver, com a aparência de que têm.
 */
function linhasQueMudaram(quebrado: string, correto: string): number {
  const a = quebrado.split('\n').map((l) => l.trim());
  const b = correto.split('\n').map((l) => l.trim());
  const sobras = Math.abs(a.length - b.length);

  let diferentes = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    if (a[i] !== b[i]) diferentes += 1;
  }
  return diferentes + sobras;
}

type Correto =
  | { readonly estado: 'carregando' }
  | { readonly estado: 'erro' }
  | { readonly estado: 'pleno'; readonly codigo: string };

/**
 * O código certo mora na API (ADR-018): o bundle não o carrega. Este rastro só
 * existe depois que a partida acabou, que é quando pedir o gabarito faz sentido.
 */
function useCorreto(id: string, buscar: BuscarCorreto): Correto {
  const [correto, setCorreto] = useState<Correto>({ estado: 'carregando' });

  useEffect(() => {
    const controle = new AbortController();
    setCorreto({ estado: 'carregando' });
    buscar(id, controle.signal).then(
      (g) => setCorreto({ estado: 'pleno', codigo: g.codigo }),
      () => {
        if (!controle.signal.aborted) setCorreto({ estado: 'erro' });
      },
    );
    return () => controle.abort();
  }, [id, buscar]);

  return correto;
}

function UmRastro({
  desafio,
  buscarCorreto,
}: {
  readonly desafio: DesafioDeCaca;
  readonly buscarCorreto: BuscarCorreto;
}): JSX.Element {
  const correto = useCorreto(desafio.id, buscarCorreto);

  return (
    <article className="rastro-item">
      <header className="rastro-item-topo">
        <span className="rastro-item-titulo">{desafio.titulo}</span>
        <span className="rastro-item-linha">linha {desafio.linhaDoDefeito}</span>
      </header>

      {correto.estado === 'carregando' && (
        <p className="rastro-aviso" role="status">
          buscando o código certo…
        </p>
      )}
      {correto.estado === 'erro' && (
        <p className="rastro-aviso" role="alert">
          Não deu para buscar o código certo agora: o juiz está fora do ar.
        </p>
      )}
      {correto.estado === 'pleno' && <ComCorreto desafio={desafio} correto={correto.codigo} />}

      <p className="rastro-porque">{desafio.causas[desafio.causaCerta]}</p>
    </article>
  );
}

function ComCorreto({
  desafio,
  correto,
}: {
  readonly desafio: DesafioDeCaca;
  readonly correto: string;
}): JSX.Element {
  const quebrada = desafio.codigo.split('\n')[desafio.linhaDoDefeito - 1]?.trim() ?? '';
  const corrigida = correto.split('\n')[desafio.linhaDoDefeito - 1]?.trim() ?? '';
  // Foi o `Troco mínimo` que mostrou isto rodando: o conserto dele troca guloso
  // por programação dinâmica, e o par de linhas exibia um `while` contra um
  // `dp[valor] = Math.min(...)` como se um virasse o outro.
  const reescrito = linhasQueMudaram(desafio.codigo, correto) > 2;

  // A inferência roda uma vez, no fim, e só sobre a **nossa** solução. É código
  // nosso: o Worker existe para conter laço infinito de aluno, e aqui não há
  // aluno. `useMemo` porque o diálogo de fim re-renderiza com o relógio do pai.
  const forma = useMemo(() => {
    const caso = desafio.casos.find((c) => c.oculto !== true) ?? desafio.casos[0];
    const execucao = executar(correto, {
      entrada: desafio.funcao,
      argumentos: [...(caso?.entrada ?? [])],
    });
    return melhorForma(execucao);
  }, [correto, desafio.funcao, desafio.casos]);

  return (
    <>
      {reescrito ? (
        <div className="rastro-reescrito">
          <p className="rastro-aviso">
            Aqui o conserto não é uma linha: a abordagem inteira muda.
          </p>
          <pre className="rastro-codigo">
            <code>{correto}</code>
          </pre>
        </div>
      ) : (
        <dl className="rastro-diff">
          <div data-lado="quebrado">
            <dt>estava</dt>
            <dd>
              <code>{quebrada}</code>
            </dd>
          </div>
          <div data-lado="certo">
            <dt>era</dt>
            <dd>
              <code>{corrigida}</code>
            </dd>
          </div>
        </dl>
      )}

      {/* A estrutura que o código certo constrói. Quando a inferência não acha
          nada, a seção some — o resto do rastro continua útil sozinho. */}
      {forma !== null && forma.inferencia.classe !== 'indeterminada' && (
        <Estrutura inferencia={forma.inferencia} className="rastro-estrutura" />
      )}
    </>
  );
}
