/**
 * A fila das seis linguagens, na mesma linha do título "seu código".
 *
 * O aviso de que fora do JavaScript a tela não desenha a execução (ADR-011)
 * mora no estado ao lado (`PaginaDeDesafio`, com a explicação inteira na dica)
 * e no painel de estrutura vazio — antes era um parágrafo de três linhas aqui,
 * tirando altura do editor.
 */
import type { JSX } from 'react';

import { LINGUAGENS, type IdDeLinguagem } from './linguagens.js';

export interface BarraDeLinguagemProps {
  readonly atual: IdDeLinguagem;
  readonly onTrocar: (id: IdDeLinguagem) => void;
}

export function BarraDeLinguagem({ atual, onTrocar }: BarraDeLinguagemProps): JSX.Element {
  return (
    <div className="linguagens">
      <div className="linguagens-fila" role="group" aria-label="linguagem do seu código">
        {LINGUAGENS.map((linguagem) => (
          <button
            key={linguagem.id}
            type="button"
            className="linguagem"
            data-ativa={linguagem.id === atual ? 'sim' : 'nao'}
            aria-pressed={linguagem.id === atual}
            onClick={() => onTrocar(linguagem.id)}
          >
            {linguagem.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}
