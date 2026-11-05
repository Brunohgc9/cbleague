/**
 * O que o juiz da API respondeu a uma submissão.
 *
 * Caso oculto aparece como oculto: o DTO da API já nem leva a entrada nem o
 * esperado dele (PR03), então não há o que esconder aqui — só o que não mostrar.
 */
import type { JSX } from 'react';

import type { ResultadoDaSubmissao } from '../desafios/juiz.js';

export function ResultadoDoJuiz({ resultado }: { readonly resultado: ResultadoDaSubmissao }): JSX.Element {
  return (
    <div className="testes" data-tudo={resultado.aprovados === resultado.total ? 'sim' : 'nao'}>
      <p className="testes-resumo">
        <strong>
          {resultado.aprovados}/{resultado.total} casos
        </strong>{' '}
        em {resultado.tempoMsTotal}ms · {resultado.veredito}
      </p>

      <ul className="testes-lista">
        {resultado.casos.map((caso) => {
          const passou = caso.veredito === 'aceito';
          return (
            <li key={caso.indice} data-passou={passou ? 'sim' : 'nao'}>
              <span className="testes-marca" aria-hidden="true">
                {passou ? '✓' : '×'}
              </span>
              <code className="testes-entrada">
                {caso.oculto ? 'caso oculto' : `(${caso.entrada ?? ''})`}
              </code>
              {!passou && !caso.oculto && (
                <code className="testes-diferenca">
                  esperava {caso.esperado} · veio {caso.detalhe ?? caso.obtido}
                </code>
              )}
              {!passou && caso.oculto && <code className="testes-diferenca">{caso.veredito}</code>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
