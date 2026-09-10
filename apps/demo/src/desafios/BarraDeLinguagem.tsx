/**
 * A barra das seis linguagens — e o aviso que ela carrega junto.
 *
 * ── Por que o aviso está aqui, e não escondido ─────────────────────────────
 * Trocar para C# muda o que a tela consegue fazer, e a pessoa não tem como
 * adivinhar isso. Sem o aviso, ela escreveria uma solução correta, veria o
 * painel de estrutura vazio e concluiria que errou o código — a tela teria
 * ensinado a coisa errada por omissão.
 *
 * O texto diz o **motivo** (a instrumentação é de JavaScript, ADR-011) e o que
 * continua valendo, sem culpar ninguém e sem pedir desculpa. Some inteiro
 * quando a linguagem é JavaScript: aviso permanente vira moldura, e moldura
 * ninguém lê.
 */
import type { JSX } from 'react';

import { LINGUAGENS, linguagemDe, type IdDeLinguagem } from './linguagens.js';

export interface BarraDeLinguagemProps {
  readonly atual: IdDeLinguagem;
  readonly onTrocar: (id: IdDeLinguagem) => void;
}

export function BarraDeLinguagem({ atual, onTrocar }: BarraDeLinguagemProps): JSX.Element {
  const escolhida = linguagemDe(atual);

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

      {!escolhida.instrumentavel && (
        <p className="linguagens-recado" role="note">
          <span aria-hidden="true">●</span> Estrutura, memória e pilha saem de instrumentar o
          código enquanto ele roda, e essa instrumentação é de JavaScript (ADR-011). Em{' '}
          {escolhida.rotulo} o programa roda no juiz do servidor, que devolve veredito e não linha
          do tempo — e o juiz ainda não está ligado nesta versão, então rodar e submeter ficam
          desligados aqui. Escrever e ler o código funciona; a tela inteira volta em JavaScript.
        </p>
      )}
    </div>
  );
}
