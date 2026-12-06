/**
 * O que a IA disse sobre o código.
 *
 * A nota e o resumo vêm primeiro porque é o que se lê em pé; depois a
 * complexidade e as observações, cada uma com a linha. O rodapé diz qual
 * modelo respondeu: é a opinião de um modelo, não o veredito do juiz, e a
 * tela não deixa as duas coisas se confundirem (`packages/compete/src/ia.ts`).
 */
import type { JSX } from 'react';

import { AvisoDeIa } from '../ia/AvisoDeIa.js';
import type { AvaliacaoDaIa, EstadoDaAvaliacao, ObservacaoDaIa } from './avaliacaoDaIa.js';

const ROTULO: Readonly<Record<ObservacaoDaIa['tipo'], string>> = {
  elogio: 'bom',
  problema: 'problema',
  sugestao: 'sugestão',
};

export interface PainelDaAvaliacaoProps {
  readonly estado: EstadoDaAvaliacao;
}

export function PainelDaAvaliacao({ estado }: PainelDaAvaliacaoProps): JSX.Element | null {
  if (estado.fase === 'ocioso') return null;

  if (estado.fase === 'carregando') {
    return (
      <p className="avaliacao-espera" role="status">
        a IA está lendo o seu código… costuma levar de 10 a 30 segundos
      </p>
    );
  }

  if (estado.fase === 'erro') {
    return (
      <p className="problema-retorno" data-correta="nao" role="alert">
        <strong>a avaliação não veio</strong> {estado.mensagem}
      </p>
    );
  }

  const { avaliacao } = estado;

  return (
    <section className="avaliacao" aria-label="avaliação da IA" data-boa={avaliacao.nota >= 7 ? 'sim' : 'nao'}>
      <header className="avaliacao-topo">
        <span className="avaliacao-nota" aria-label={`nota ${avaliacao.nota} de 10`}>
          {avaliacao.nota}
          <small>/10</small>
        </span>
        <p className="avaliacao-resumo">{avaliacao.resumo}</p>
      </header>

      <ComparacaoDeComplexidade complexidade={avaliacao.complexidade} />

      {avaliacao.observacoes.length > 0 && (
        <ul className="avaliacao-lista">
          {avaliacao.observacoes.map((o, i) => (
            <li key={i} data-tipo={o.tipo}>
              <span className="avaliacao-tipo">{ROTULO[o.tipo]}</span>
              <span>
                {o.linha !== null && <code className="avaliacao-linha">linha {o.linha}</code>} {o.texto}
              </span>
            </li>
          ))}
        </ul>
      )}

      <p className="avaliacao-proximo">
        <strong>próximo passo</strong> {avaliacao.proximoPasso}
      </p>

      <AvisoDeIa origem={`opinião de ${avaliacao.modelo}`} />
    </section>
  );
}

/**
 * Sua solução × a ideal, como a análise de complexidade do LeetCode.
 *
 * A coluna "ideal" é dado do desafio; a coluna "sua" é a leitura que a IA fez
 * do código — e a tela diz isso, porque complexidade medida rodando (D4) e
 * complexidade lida do texto são coisas diferentes.
 */
function ComparacaoDeComplexidade({ complexidade: c }: { readonly complexidade: AvaliacaoDaIa['complexidade'] }): JSX.Element {
  const linhas = [
    { rotulo: 'tempo', sua: c.tempo, ideal: c.ideal.tempo, otimo: c.tempoOtimo },
    { rotulo: 'espaço', sua: c.espaco, ideal: c.ideal.espaco, otimo: c.espacoOtimo },
  ];

  return (
    <div className="avaliacao-big-o">
      <table>
        <caption>complexidade</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="visualmente-oculto">medida</span>
            </th>
            <th scope="col">sua solução</th>
            <th scope="col">ideal</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.rotulo} data-otimo={l.otimo ? 'sim' : 'nao'}>
              <th scope="row">{l.rotulo}</th>
              <td>
                <code>{l.sua}</code>{' '}
                <span className="avaliacao-marca">{l.otimo ? '✓ ótimo' : '✗ dá para melhorar'}</span>
              </td>
              <td>
                <code>{l.ideal}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="avaliacao-variaveis">onde {c.ideal.variaveis} · a sua é a leitura da IA, não uma medição</p>
      <p className="avaliacao-complexidade">{c.explicacao}</p>
      {c.comoMelhorar.trim() !== '' && (
        <p className="avaliacao-complexidade">
          <strong>como chegar ao ideal</strong> {c.comoMelhorar}
        </p>
      )}
    </div>
  );
}
