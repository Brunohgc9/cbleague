/**
 * A coluna do enunciado.
 *
 * Só o problema e os exemplos que a pessoa consegue conferir na mão. Os casos
 * ocultos ficam de fora, como num juiz de verdade: quem os vê acaba escrevendo
 * para eles em vez de escrever para o problema.
 *
 * A dica do desafio **não** aparece aqui. Ela é andaime (P4) e vai ter contador
 * próprio quando existir; enquanto isso, aparecer de graça no primeiro segundo
 * seria entregar a resposta antes da tentativa.
 */
import type { JSX } from 'react';
import type { DesafioDeCodigo } from '@cbleague/compete';

/** Três é o que cabe sem empurrar o editor para fora da primeira tela. */
const EXEMPLOS_NA_TELA = 3;

export interface EnunciadoProps {
  readonly desafio: DesafioDeCodigo;
}

export function Enunciado({ desafio }: EnunciadoProps): JSX.Element {
  const exemplos = desafio.casos.filter((c) => c.oculto !== true).slice(0, EXEMPLOS_NA_TELA);

  return (
    <section className="desafio-enunciado">
      <h2 className="desafio-secao">enunciado</h2>
      <p>{desafio.enunciado}</p>

      <h2 className="desafio-secao">exemplos</h2>
      <ul className="desafio-exemplos">
        {exemplos.map((caso, i) => (
          <li key={i}>
            <code>{JSON.stringify(caso.entrada).slice(1, -1)}</code>
            <span aria-hidden="true">→</span>
            <code>{JSON.stringify(caso.esperado)}</code>
          </li>
        ))}
      </ul>
    </section>
  );
}
