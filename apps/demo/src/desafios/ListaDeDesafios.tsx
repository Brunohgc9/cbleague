/**
 * O índice dos desafios.
 *
 * Lista densa, como o resto do produto. O que ela mostra por problema é o que
 * ajuda a escolher: número, título, dificuldade e as etiquetas — e **nada**
 * sobre qual estrutura resolve. Adiantar isso na lista entregaria a resposta
 * antes de a pessoa abrir o enunciado, que é o contrário do que o produto faz.
 */
import type { JSX } from 'react';
import { Sprite, estrutura } from '@cbleague/pixel';
import type { DesafioDeCodigo } from '@cbleague/compete';

/** Ícone pela dificuldade, não pela estrutura — a estrutura é o exercício. */
const ICONE: Readonly<Record<string, string>> = {
  facil: 'array',
  medio: 'matriz',
  dificil: 'grafo',
};

export interface ListaDeDesafiosProps {
  readonly desafios: readonly DesafioDeCodigo[];
  readonly onAbrir: (id: string) => void;
}

export function ListaDeDesafios({ desafios, onAbrir }: ListaDeDesafiosProps): JSX.Element {
  return (
    <div className="desafios">
      <header className="desafios-topo">
        <h1 className="desafios-titulo">DESAFIOS</h1>
        <p className="comentario">
          Só o enunciado. Você escreve a solução do seu jeito, e a tela descobre
          sozinha que estrutura você construiu.
        </p>
      </header>

      <ul className="desafios-lista">
        {desafios.map((d) => (
          <li key={d.id}>
            <button type="button" className="desafios-item" onClick={() => onAbrir(d.id)}>
              <span className="desafios-numero">#{d.numero}</span>
              <Sprite desenho={estrutura(ICONE[d.dificuldade] ?? 'array')} escala={1} />
              <span className="desafios-nome">{d.titulo}</span>
              <span className="desafios-tags comentario">{d.tags.join(' · ')}</span>
              <span className="desafios-dificuldade" data-nivel={d.dificuldade}>
                {d.dificuldade}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
