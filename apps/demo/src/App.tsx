/**
 * A casca do produto: duas áreas, uma navegação.
 *
 * **Aprender** e **Competir** não são telas parecidas por acaso — são o mesmo
 * produto em dois momentos. Quem aprende vê a máquina executando devagar; quem
 * compete usa o que aprendeu contra o relógio e contra alguém. A navegação
 * deixa isso explícito no topo, sempre visível, porque o caminho de volta para
 * o estudo precisa estar a um clique de qualquer derrota.
 */
import { useState } from 'react';
import type { JSX } from 'react';

import { Aprender } from './Aprender.js';
import { Competicao } from './competicao/Competicao.js';

import '@trilho/react/trilho.css';
import './app.css';
import './competicao/competicao.css';
import './competicao/codigo.css';
import './competicao/perfil.css';
import './competicao/ia.css';

type Area = 'aprender' | 'competir';

const AREAS: readonly { id: Area; nome: string; dica: string }[] = [
  { id: 'aprender', nome: 'aprender', dica: 'ver a máquina executando o algoritmo' },
  { id: 'competir', nome: 'competir', dica: 'duelo, maratona e Trick Towers com rank' },
];

export function App(): JSX.Element {
  const [area, setArea] = useState<Area>('aprender');

  return (
    <div className="pagina">
      <header className="cabecalho">
        <h1 className="marca">
          Trilho<span className="marca-traco" aria-hidden="true" />
        </h1>

        <nav className="navegacao" aria-label="áreas">
          {AREAS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="navegacao-item"
              data-ativa={area === item.id ? 'sim' : 'nao'}
              aria-current={area === item.id ? 'page' : undefined}
              onClick={() => setArea(item.id)}
            >
              <span className="navegacao-nome">{item.nome}</span>
              <span className="navegacao-dica">{item.dica}</span>
            </button>
          ))}
        </nav>
      </header>

      <main>{area === 'aprender' ? <Aprender /> : <Competicao />}</main>
    </div>
  );
}
