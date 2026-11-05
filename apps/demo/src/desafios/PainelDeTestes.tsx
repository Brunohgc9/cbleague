/**
 * O resultado dos casos de teste.
 *
 * Cinco estados, porque o painel tem cinco: **vazio** (ninguém rodou ainda),
 * **carregando**, **erro** (nem chegou a testar — sintaxe, função ausente,
 * laço infinito), **parcial** (alguns casos passaram) e **pleno**.
 *
 * O caso que falha mostra **esperado × obtido** na mesma linha. Dizer só
 * "falhou" obriga a pessoa a reconstruir de cabeça o que a função devolveu, e
 * é aí que ela desiste de ler o resultado e passa a chutar.
 *
 * Reaproveita as classes `.testes*` do modo de partida de propósito: é a mesma
 * informação, e duas gramáticas visuais para a mesma coisa é o que faz o
 * produto parecer duas telas coladas.
 */
import type { JSX } from 'react';

import { ResultadoDoJuiz } from '../competicao/ResultadoDoJuiz.js';
import type { Alcance, EstadoDosTestes } from './useTestes.js';

export interface PainelDeTestesProps extends EstadoDosTestes {
  readonly desligado: boolean;
}

const NOME_DO_ALCANCE: Readonly<Record<Alcance, string>> = {
  visiveis: 'exemplos do enunciado',
  todos: 'o juiz, com os casos ocultos',
};

export function PainelDeTestes({
  resultado,
  veredito,
  falha,
  alcance,
  rodando,
  desligado,
}: PainelDeTestesProps): JSX.Element | null {
  if (desligado) return null;

  if (rodando) {
    return (
      <p className="testes-espera" role="status">
        rodando {alcance === null ? 'os casos' : NOME_DO_ALCANCE[alcance]}…
      </p>
    );
  }

  if (falha !== null) {
    return (
      <p className="problema-retorno" data-correta="nao" role="alert">
        <strong>o juiz não respondeu</strong> {falha}. Nada foi submetido.
      </p>
    );
  }

  if (veredito !== null) return <ResultadoDoJuiz resultado={veredito} />;

  if (resultado === null) {
    return (
      <p className="testes-espera">
        os casos rodam quando você pede — botão <kbd>rodar</kbd> ou{' '}
        <kbd>Ctrl</kbd>+<kbd>Enter</kbd>
      </p>
    );
  }

  const tudo = resultado.total > 0 && resultado.aprovados === resultado.total;

  return (
    <div className="testes" data-tudo={tudo ? 'sim' : 'nao'}>
      <p className="testes-resumo">
        <strong>
          {resultado.aprovados}/{resultado.total} casos
        </strong>{' '}
        em {resultado.duracaoMs}ms
        {alcance !== null && <> · {NOME_DO_ALCANCE[alcance]}</>}
        {resultado.falhaGeral !== undefined && (
          <span className="testes-falha"> · {resultado.falhaGeral}</span>
        )}
      </p>

      <ul className="testes-lista">
        {resultado.casos.map((caso) => (
          <li key={caso.indice} data-passou={caso.passou ? 'sim' : 'nao'}>
            <span className="testes-marca" aria-hidden="true">
              {caso.passou ? '✓' : '×'}
            </span>
            <code className="testes-entrada">
              ({caso.entrada}){caso.oculto ? ' · oculto' : ''}
            </code>
            {!caso.passou && (
              <code className="testes-diferenca">
                {caso.erro === undefined
                  ? `esperava ${caso.esperado} · veio ${caso.obtido}`
                  : `erro de execução · ${caso.erro}`}
              </code>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
