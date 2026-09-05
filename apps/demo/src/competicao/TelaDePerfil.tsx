/**
 * A página de perfil.
 *
 * É a parte "rede social" do módulo, e ela existe por um motivo mais concreto
 * do que vaidade: **num jogo competitivo, saber contra quem se está jogando
 * muda a partida.** Ver que o outro tem 1.287 torres derrubadas e o crachá de
 * Trick Towers avisa que a defesa vai ser testada; ver que ele resolve difícil
 * em vinte segundos avisa que correr atrás no placar não vai funcionar.
 *
 * Por isso o perfil mostra **números derivados de partidas**, e não frases
 * genéricas. E o botão de desafiar fica aqui, no fim da leitura: você decide
 * enfrentar alguém depois de saber o que ele é, não antes.
 */
import type { JSX } from 'react';
import { Sprite, medalha } from '@cbleague/pixel';
import {
  JOGADORES,
  MODOS,
  chanceDeVitoria,
  conquistasDe,
  quantosTem,
  type Modo,
  type PerfilDeJogador,
} from '@cbleague/compete';

import { Avatar, RankBadge } from './pecas.js';

export interface TelaDePerfilProps {
  readonly perfil: PerfilDeJogador;
  readonly voce: PerfilDeJogador;
  readonly onDesafiar: (modo: Modo, oponente: PerfilDeJogador) => void;
  readonly onVoltar: () => void;
}

const TODOS = [...JOGADORES];

export function TelaDePerfil({ perfil, voce, onDesafiar, onVoltar }: TelaDePerfilProps): JSX.Element {
  const conquistas = conquistasDe(perfil);
  const partidas = perfil.vitorias + perfil.derrotas;
  const aproveitamento = partidas > 0 ? Math.round((perfil.vitorias / partidas) * 100) : 0;
  const ehVoce = perfil.id === voce.id;
  // Arredondar para baixo mostraria "0%" contra um Desafiante — verdadeiro e
  // inútil. O piso em "<1%" diz a mesma coisa sem parecer que o cálculo quebrou.
  const bruta = chanceDeVitoria(voce.rating, perfil.rating) * 100;
  const chance = bruta < 1 ? '<1' : String(Math.round(bruta));

  return (
    <section className="perfil-pagina">
      <button type="button" className="botao botao-discreto" onClick={onVoltar}>
        ← voltar
      </button>

      <header className="perfil-capa" data-admin={perfil.admin === true ? 'sim' : 'nao'}>
        <Avatar perfil={perfil} />

        <div className="perfil-capa-identidade">
          <h2 className="perfil-capa-nome">
            {perfil.nome} <span className="fila-bandeira">{perfil.bandeira}</span>
            {perfil.admin === true && <span className="selo-admin">admin</span>}
          </h2>
          {perfil.titulo !== undefined && <p className="perfil-capa-titulo">{perfil.titulo}</p>}
          <RankBadge rating={perfil.rating.rating} />
        </div>

        <div className="perfil-capa-rank">
          <span className="perfil-capa-posicao">
            #{[...TODOS, voce].sort((a, b) => b.rating.rating - a.rating.rating).findIndex((j) => j.id === perfil.id) + 1}
          </span>
          <span className="perfil-capa-rotulo">na temporada</span>
        </div>
      </header>

      {perfil.bio !== undefined && <p className="perfil-bio">{perfil.bio}</p>}

      <dl className="perfil-numeros-grade">
        <div>
          <dt>rating</dt>
          <dd>{Math.round(perfil.rating.rating)}</dd>
        </div>
        <div>
          <dt>vitórias</dt>
          <dd>{perfil.vitorias}</dd>
        </div>
        <div>
          <dt>derrotas</dt>
          <dd>{perfil.derrotas}</dd>
        </div>
        <div>
          <dt>aproveitamento</dt>
          <dd>{aproveitamento}%</dd>
        </div>
        <div>
          <dt>problemas</dt>
          <dd>{(perfil.resolvidos ?? 0).toLocaleString('pt-BR')}</dd>
        </div>
        <div>
          <dt>maior combo</dt>
          <dd>{perfil.maiorCombo ?? 0}×</dd>
        </div>
        <div>
          <dt>torres derrubadas</dt>
          <dd>{(perfil.torresDerrubadas ?? 0).toLocaleString('pt-BR')}</dd>
        </div>
        <div>
          <dt>desde</dt>
          <dd>{perfil.entrouEm ?? '—'}</dd>
        </div>
      </dl>

      {perfil.linguagens !== undefined && perfil.linguagens.length > 0 && (
        <p className="perfil-linguagens">
          <span className="perfil-secao-rotulo">linguagens</span>
          {perfil.linguagens.map((lingua) => (
            <span key={lingua} className="perfil-lingua">
              {lingua}
            </span>
          ))}
        </p>
      )}

      <section className="perfil-conquistas">
        <h3 className="perfil-secao-rotulo">
          conquistas <span className="perfil-secao-conta">{conquistas.length} de 10</span>
        </h3>

        <ul className="conquistas-lista">
          {conquistas.map((conquista) => (
            <li key={conquista.id} className="conquista" data-raridade={conquista.raridade} data-cor={conquista.cor}>
              <span className="conquista-glifo" aria-hidden="true">
                {/* A medalha em tamanho grande: no perfil ela é o troféu, não
                    a etiqueta que aparece ao lado do nome numa lista. */}
                <Sprite desenho={medalha(conquista.id, conquista.raridade)} escala={3} />
              </span>
              <span className="conquista-texto">
                <strong>{conquista.nome}</strong>
                <span>{conquista.descricao}</span>
              </span>
              <span className="conquista-raridade">
                {conquista.raridade}
                <span className="conquista-quantos">
                  {quantosTem(conquista, [...TODOS, voce])} de {TODOS.length + 1}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {!ehVoce && (
        <section className="perfil-desafio">
          <div>
            <h3 className="perfil-secao-rotulo">desafiar diretamente</h3>
            <p className="perfil-desafio-chance">
              o sistema estima <strong>{chance}%</strong> de vitória para você — sem fila, sem
              pareamento, é este jogador
            </p>
          </div>

          <div className="perfil-desafio-botoes">
            {(['rapida', 'torres', 'maratona'] as const).map((modo) => (
              <button
                key={modo}
                type="button"
                className="botao botao-grande"
                onClick={() => onDesafiar(modo, perfil)}
              >
                {MODOS[modo].nome}
              </button>
            ))}
          </div>
        </section>
      )}

      {ehVoce && (
        <p className="perfil-desafio-chance">
          Este é o seu perfil. As conquistas se atualizam sozinhas conforme você joga — nenhuma
          delas é dada à mão.
        </p>
      )}
    </section>
  );
}
