/**
 * A aba "editorial": as resoluções comuns, da ingênua à ideal, com a ideia,
 * os passos e a complexidade de cada uma (`packages/compete/src/editoriais.ts`).
 * A que bate com a complexidade ideal do desafio ganha o selo de "ideal".
 */
import type { JSX } from 'react';
import { EDITORIAIS, type DesafioDeCodigo } from '@cbleague/compete';

export function Editorial({ desafio }: { readonly desafio: DesafioDeCodigo }): JSX.Element {
  const editorial = EDITORIAIS[desafio.id];
  const ideal = desafio.complexidadeIdeal;

  if (editorial === undefined) {
    return <p className="problema-vazio">este desafio ainda não tem editorial</p>;
  }

  return (
    <div className="editorial">
      {editorial.abordagens.map((a, i) => {
        const eIdeal = a.tempo === ideal.tempo && a.espaco === ideal.espaco;
        return (
          <article key={a.titulo} className="editorial-abordagem" data-ideal={eIdeal ? 'sim' : 'nao'}>
            <h3 className="editorial-titulo">
              <span className="editorial-numero">abordagem {i + 1}</span> {a.titulo}
              {eIdeal && <span className="editorial-selo">ideal</span>}
            </h3>
            <p className="editorial-ideia">{a.ideia}</p>
            <ol className="editorial-passos">
              {a.passos.map((passo) => (
                <li key={passo}>{passo}</li>
              ))}
            </ol>
            <p className="editorial-complexidade">
              tempo <code>{a.tempo}</code> · espaço <code>{a.espaco}</code>
            </p>
          </article>
        );
      })}
      <p className="problema-nota">onde {ideal.variaveis}</p>
    </div>
  );
}
