/**
 * As vistas da execução: abas, régua de passos e **um** painel por vez.
 *
 * Mostrar estrutura, memória e pilha ao mesmo tempo foi a primeira ideia e era
 * ruim — três desenhos densos disputando a mesma atenção viram ruído, e a
 * pessoa acaba não olhando nenhum.
 *
 * A régua é o controle mais importante da tela: arrastar reconstrói a
 * estrutura no estado de qualquer instante, e é aí que "a estrutura sendo
 * construída" deixa de ser frase e vira coisa que se vê.
 */
import { useState } from 'react';
import type { JSX } from 'react';
import type { Execucao } from '@cbleague/inferencia';
import { Estrutura, Memoria, Pilha } from '@cbleague/visual';

import type { LinhaDoTempo } from './useLinhaDoTempo.js';

type Painel = 'estrutura' | 'memoria' | 'pilha';

const PAINEIS: readonly { id: Painel; rotulo: string; dica: string }[] = [
  { id: 'estrutura', rotulo: 'estrutura', dica: 'o que o seu código construiu' },
  { id: 'memoria', rotulo: 'memória', dica: 'variáveis e objetos' },
  { id: 'pilha', rotulo: 'pilha', dica: 'as chamadas' },
];

export interface VistasDaExecucaoProps {
  readonly execucao: Execucao | null;
  readonly tempo: LinhaDoTempo;
  /** Falso nas cinco linguagens sem instrumentação — o painel explica por quê. */
  readonly aoVivo: boolean;
  readonly rotuloDaLinguagem: string;
}

export function VistasDaExecucao({
  execucao,
  tempo,
  aoVivo,
  rotuloDaLinguagem,
}: VistasDaExecucaoProps): JSX.Element {
  const [painel, setPainel] = useState<Painel>('estrutura');
  const { instantes, instante, inferencia, indice, passo, irPara } = tempo;

  return (
    <section className="desafio-vistas">
      <div className="frentes" role="tablist" aria-label="o que mostrar">
        {PAINEIS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            className="frente"
            data-ativa={painel === p.id ? 'sim' : 'nao'}
            aria-selected={painel === p.id}
            onClick={() => setPainel(p.id)}
          >
            {p.rotulo}
            <span className="frente-dica">{p.dica}</span>
          </button>
        ))}
      </div>

      {instantes.length > 1 && (
        <div className="regua">
          <label className="regua-rotulo" htmlFor="regua-passo">
            passo
          </label>
          <input
            id="regua-passo"
            type="range"
            min={0}
            max={instantes.length - 1}
            value={indice}
            className="regua-controle"
            onChange={(e) => irPara(Number(e.target.value))}
          />
          <span className="regua-posicao">
            {indice + 1}/{instantes.length}
            {instante !== undefined && <span className="regua-linha">linha {instante.linha}</span>}
          </span>
          {passo !== null && (
            <button type="button" className="botao botao-discreto" onClick={() => irPara(null)}>
              voltar ao instante principal
            </button>
          )}
        </div>
      )}

      <div className="desafio-painel">
        {!aoVivo && (
          <p className="desafio-espera">
            a estrutura sai de instrumentar o código enquanto ele roda, e isso é de JavaScript — em{' '}
            {rotuloDaLinguagem} o programa roda no juiz, fora do browser
          </p>
        )}

        {aoVivo && painel === 'estrutura' && (
          inferencia === null ? (
            <p className="desafio-espera">escreva algo que construa uma estrutura</p>
          ) : (
            <Estrutura inferencia={inferencia} />
          )
        )}

        {aoVivo && painel === 'memoria' && (
          instante === undefined ? (
            <p className="desafio-espera">nada na memória ainda</p>
          ) : (
            <Memoria heap={instante.heap} quadro={instante.funcao} />
          )
        )}

        {aoVivo && painel === 'pilha' && (
          execucao === null ? (
            <p className="desafio-espera">nenhuma chamada ainda</p>
          ) : (
            <Pilha recursao={execucao.recursao} />
          )
        )}
      </div>
    </section>
  );
}
