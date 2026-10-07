/**
 * Os casos de teste da caça — com o esperado **visível**.
 *
 * Mostrar o esperado é o que substitui rodar. Sem ele a pergunta "qual caso
 * quebra" seria adivinhação: a pessoa precisa saber o que deveria sair para
 * conseguir simular o código na cabeça e descobrir onde o resultado diverge.
 *
 * O que **não** aparece aqui é o que o código quebrado devolve de verdade.
 * Mostrar isso seria rodar com passos extras.
 */
import type { JSX } from 'react';
import type { CasoDeTeste } from '@cbleague/compete';

export interface CasosDaCacaProps {
  readonly casos: readonly CasoDeTeste[];
  /** Índices já confirmados como quebrados. */
  readonly quebrados: readonly number[];
  /** Índices que a pessoa chutou e estavam errados. */
  readonly descartados: readonly number[];
  readonly escolhendo: boolean;
  readonly onEscolher: (indice: number) => void;
}

export function CasosDaCaca({
  casos,
  quebrados,
  descartados,
  escolhendo,
  onEscolher,
}: CasosDaCacaProps): JSX.Element {
  return (
    <ol className="caca-casos" aria-label="casos de teste, com o resultado esperado">
      {casos.map((caso, i) => {
        const estado = quebrados.includes(i)
          ? 'quebrado'
          : descartados.includes(i)
            ? 'descartado'
            : 'aberto';

        const conteudo = (
          <>
            <span className="caca-caso-indice" aria-hidden="true">
              {i + 1}
            </span>
            <code className="caca-caso-entrada">({formatar(caso.entrada)})</code>
            <code className="caca-caso-esperado">→ {formatar([caso.esperado])}</code>
          </>
        );

        return (
          <li key={i} className="caca-caso" data-estado={estado}>
            {escolhendo ? (
              <button
                type="button"
                className="caca-caso-botao"
                onClick={() => onEscolher(i)}
                disabled={descartados.includes(i)}
                aria-label={`caso ${i + 1}: entrada ${formatar(caso.entrada)}, esperado ${formatar([caso.esperado])}`}
              >
                {conteudo}
              </button>
            ) : (
              <span className="caca-caso-botao">{conteudo}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Entrada e esperado em uma linha só, do jeito que um juiz imprimiria. */
function formatar(valores: readonly unknown[]): string {
  return valores.map((v) => JSON.stringify(v)).join(', ');
}
