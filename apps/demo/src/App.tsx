/**
 * A casca do produto: entrada, duas áreas, uma navegação.
 *
 * **Aprender** e **Competir** não são telas parecidas por acaso — são o mesmo
 * produto em dois momentos. Quem aprende vê a máquina executando devagar; quem
 * compete usa o que aprendeu contra o relógio e contra alguém. A navegação
 * deixa isso explícito no topo, sempre visível, porque o caminho de volta para
 * o estudo precisa estar a um clique de qualquer derrota.
 *
 * A conta é local e a tela diz isso. O contador de acessos fica no cabeçalho,
 * com a origem rotulada — número sem procedência não serve para decidir nada.
 */
import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import type { PerfilDeJogador } from '@cbleague/compete';

import { Aprender } from './Aprender.js';
import { Competicao } from './competicao/Competicao.js';
import { Entrada } from './conta/Entrada.js';
import {
  carregarConta,
  esquecerConta,
  registrarAcesso,
  salvarConta,
  type Acessos,
} from './conta/armazenamento.js';

import '@cbleague/react/cbleague.css';
import './app.css';
import './competicao/competicao.css';
import './competicao/codigo.css';
import './competicao/perfil.css';
import './competicao/ia.css';
import './conta/conta.css';

type Area = 'aprender' | 'competir';

const AREAS: readonly { id: Area; nome: string; dica: string }[] = [
  { id: 'aprender', nome: 'aprender', dica: 'ver a máquina executando o algoritmo' },
  { id: 'competir', nome: 'competir', dica: 'duelo, maratona e Trick Towers com rank' },
];

export function App(): JSX.Element {
  const [area, setArea] = useState<Area>('aprender');
  const [conta, setConta] = useState<PerfilDeJogador | null>(null);
  const [visitante, setVisitante] = useState(false);
  const [acessos, setAcessos] = useState<Acessos | null>(null);
  const [partidas, setPartidas] = useState(0);

  useEffect(() => {
    const guardada = carregarConta();
    if (guardada !== null) {
      setConta(guardada.perfil);
      setPartidas(guardada.partidas);
    }
    void registrarAcesso().then(setAcessos);
  }, []);

  const gravar = (perfil: PerfilDeJogador): void => {
    // Contagem e gravação ficam fora do updater: escrever no armazenamento
    // dentro de um `setState` é efeito colateral em função que precisa ser pura.
    const total = partidas + 1;
    setConta(perfil);
    setPartidas(total);
    salvarConta(perfil, total);
  };

  if (conta === null && !visitante) {
    return (
      <Entrada
        acessos={acessos}
        onEntrar={(perfil) => {
          setConta(perfil);
          salvarConta(perfil, 0);
          setArea('competir');
        }}
        onVisitar={() => setVisitante(true)}
      />
    );
  }

  return (
    <div className="pagina">
      <header className="cabecalho">
        <h1 className="marca">
          CBLeague<span className="marca-traco" aria-hidden="true" />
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

        <div className="sessao">
          {acessos !== null && (
            <span
              className="sessao-acessos"
              title={
                acessos.origem === 'global'
                  ? 'total de acessos ao site'
                  : 'contador global fora do ar — mostrando seus acessos neste navegador'
              }
            >
              <span className="sessao-numero">{acessos.total.toLocaleString('pt-BR')}</span>
              <span className="sessao-rotulo">
                {acessos.origem === 'global' ? 'acessos' : 'acessos (local)'}
              </span>
            </span>
          )}

          {conta !== null ? (
            <span className="sessao-conta">
              <span className="sessao-numero">{conta.nome}</span>
              <span className="sessao-rotulo">
                {partidas} partida{partidas === 1 ? '' : 's'} · conta local
              </span>
              <button
                type="button"
                className="botao botao-discreto"
                onClick={() => {
                  esquecerConta();
                  setConta(null);
                  setPartidas(0);
                  setVisitante(false);
                }}
              >
                sair
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="botao botao-discreto"
              onClick={() => setVisitante(false)}
            >
              criar conta
            </button>
          )}
        </div>
      </header>

      <main>
        {area === 'aprender' ? (
          <Aprender />
        ) : (
          <Competicao
            key={conta?.id ?? 'visitante'}
            {...(conta !== null ? { conta } : {})}
            onPerfilMudou={gravar}
          />
        )}
      </main>
    </div>
  );
}
