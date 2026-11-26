/**
 * O enunciado, no formato do LeetCode: o texto do problema, os exemplos com
 * entrada, saída e explicação, as restrições e o "acompanhamento" (follow-up).
 *
 * Só os exemplos que a pessoa consegue conferir na mão. Os casos ocultos ficam
 * de fora, como num juiz de verdade: quem os vê acaba escrevendo para eles em
 * vez de escrever para o problema.
 *
 * A dica do desafio **não** aparece aqui. Ela é andaime (P4) e vai ter contador
 * próprio quando existir; aparecer de graça no primeiro segundo seria entregar
 * a resposta antes da tentativa.
 */
import type { JSX, ReactNode } from 'react';
import type { DesafioDeCodigo } from '@cbleague/compete';

export interface EnunciadoProps {
  readonly desafio: DesafioDeCodigo;
}

/**
 * A marcação mínima do texto: `código` e **negrito** dentro da linha. Sem
 * biblioteca de Markdown — o dado é nosso e só usa essas duas, e um parser de
 * Markdown inteiro custaria mais bundle que todos os enunciados juntos.
 */
export function TextoRico({ texto }: { readonly texto: string }): JSX.Element {
  const partes: ReactNode[] = [];
  const padrao = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let ultimo = 0;
  for (const casou of texto.matchAll(padrao)) {
    if (casou.index > ultimo) partes.push(texto.slice(ultimo, casou.index));
    partes.push(
      casou[1] !== undefined ? (
        <code key={casou.index} className="enunciado-codigo">
          {casou[1]}
        </code>
      ) : (
        <strong key={casou.index}>{casou[2]}</strong>
      ),
    );
    ultimo = casou.index + casou[0].length;
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo));
  return <>{partes}</>;
}

/** Parágrafos separados por linha em branco; linhas que começam com "- " viram lista. */
function Blocos({ texto }: { readonly texto: string }): JSX.Element {
  return (
    <>
      {texto.split(/\n\s*\n/).map((bloco, i) => {
        const linhas = bloco.split('\n');
        const itens = linhas.filter((l) => l.startsWith('- '));
        const prosa = linhas.filter((l) => !l.startsWith('- ')).join(' ');
        return (
          <div key={i} className="enunciado-bloco">
            {prosa !== '' && (
              <p>
                <TextoRico texto={prosa} />
              </p>
            )}
            {itens.length > 0 && (
              <ul className="enunciado-lista">
                {itens.map((item) => (
                  <li key={item}>
                    <TextoRico texto={item.slice(2)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </>
  );
}

/** `nums = [2,7,11,15], alvo = 9` — os argumentos com o nome de cada parâmetro, como no LeetCode. */
function entradaComNomes(desafio: DesafioDeCodigo, entrada: readonly unknown[]): string {
  return entrada.map((valor, i) => `${desafio.parametros[i]?.nome ?? `arg${i + 1}`} = ${JSON.stringify(valor)}`).join(', ');
}

export function Enunciado({ desafio }: EnunciadoProps): JSX.Element {
  const exemplos = desafio.casos.filter((c) => c.oculto !== true);

  return (
    <section className="desafio-enunciado">
      <h2 className="desafio-secao">enunciado</h2>
      <Blocos texto={desafio.enunciado} />

      {exemplos.map((caso, i) => {
        const explicacao = desafio.explicacoes[i];
        return (
          <div key={i} className="enunciado-exemplo">
            <h3 className="enunciado-exemplo-titulo">Exemplo {i + 1}:</h3>
            {/* `tabIndex={0}`: o exemplo rola na horizontal quando é longo, e uma
                região que rola e não recebe foco é inalcançável por teclado. */}
            <p className="enunciado-linha">
              <strong>Entrada:</strong>{' '}
              <code tabIndex={0} role="group" aria-label={`entrada do exemplo ${i + 1}`}>
                {entradaComNomes(desafio, caso.entrada)}
              </code>
            </p>
            <p className="enunciado-linha">
              <strong>Saída:</strong>{' '}
              <code tabIndex={0} role="group" aria-label={`saída esperada do exemplo ${i + 1}`}>
                {JSON.stringify(caso.esperado)}
              </code>
            </p>
            {explicacao != null && (
              <p className="enunciado-linha">
                <strong>Explicação:</strong> <TextoRico texto={explicacao} />
              </p>
            )}
          </div>
        );
      })}

      {desafio.restricoes.length > 0 && (
        <div className="enunciado-restricoes">
          <h3 className="enunciado-exemplo-titulo">Restrições:</h3>
          <ul className="enunciado-lista">
            {desafio.restricoes.map((r) => (
              <li key={r}>
                <TextoRico texto={r} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {desafio.acompanhamento !== undefined && (
        <p className="enunciado-linha enunciado-acompanhamento">
          <strong>Acompanhamento:</strong> <TextoRico texto={desafio.acompanhamento} />
        </p>
      )}
    </section>
  );
}
