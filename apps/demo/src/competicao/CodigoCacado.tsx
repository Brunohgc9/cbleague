/**
 * O código sob caça: numerado, clicável, e **sem botão de rodar**.
 *
 * A ausência do botão é o modo inteiro. Lopez et al. (2008) mediram que
 * rastrear e explicar respondem por 46% da variância na capacidade de escrever
 * código — e os dois só são exercitados quando a pessoa **não pode** perguntar
 * ao computador. Um botão de rodar aqui converteria o modo de volta em tentativa
 * e erro, que é o que o resto do produto já faz.
 *
 * Cada linha é um `<button>`, não um `<div onClick>`: foco por teclado, `Enter`
 * e `Espaço` de graça, e leitor de tela anunciando "linha 6, botão". Uma caça ao
 * bug que exige mouse exclui gente por motivo nenhum.
 */
import type { JSX } from 'react';

export interface CodigoCacadoProps {
  readonly codigo: string;
  /** Quando `false`, as linhas viram texto: a pergunta da linha já fechou. */
  readonly escolhendo: boolean;
  /** Linha já confirmada como a do defeito, 1-indexada. */
  readonly achada: number | null;
  /** Linhas que a pessoa já chutou e estavam erradas. */
  readonly descartadas: readonly number[];
  readonly bloqueado: boolean;
  readonly onEscolher: (linha: number) => void;
}

export function CodigoCacado({
  codigo,
  escolhendo,
  achada,
  descartadas,
  bloqueado,
  onEscolher,
}: CodigoCacadoProps): JSX.Element {
  const linhas = codigo.split('\n');

  return (
    <ol
      className="caca-codigo"
      data-escolhendo={escolhendo ? 'sim' : 'nao'}
      aria-label={escolhendo ? 'código: escolha a linha do defeito' : 'código com o defeito'}
    >
      {linhas.map((texto, i) => {
        const numero = i + 1;
        const estado =
          achada === numero ? 'achada' : descartadas.includes(numero) ? 'descartada' : 'aberta';

        return (
          <li key={numero} className="caca-linha" data-estado={estado}>
            <span className="caca-numero" aria-hidden="true">
              {numero}
            </span>

            {/* Durante a espera as linhas continuam **botões desabilitados**, e
                não viram texto. Trocar o elemento no meio da interação tira o
                foco de quem navega por teclado e apaga o estado "descartada"
                justamente quando ele é a informação mais útil da tela. */}
            {escolhendo ? (
              <button
                type="button"
                className="caca-texto caca-texto-botao"
                onClick={() => onEscolher(numero)}
                disabled={bloqueado || descartadas.includes(numero)}
                aria-label={`linha ${numero}: ${texto.trim() || 'linha em branco'}`}
              >
                <code>{texto === '' ? ' ' : texto}</code>
              </button>
            ) : (
              <span className="caca-texto">
                <code>{texto === '' ? ' ' : texto}</code>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
