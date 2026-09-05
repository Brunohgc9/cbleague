/**
 * O cartão de problema — o botão que o usuário aperta durante a partida.
 *
 * A decisão de design que importa aqui: **o problema não é um enunciado para
 * ler, é uma decisão para tomar.** Numa competição de algoritmos, o que separa
 * quem resolve de quem trava é escolher a estrutura certa nos primeiros trinta
 * segundos — então é isso que o cartão cobra, e é isso que a pontuação premia.
 *
 * Errar não tira ponto: zera o combo e **abre a explicação**. Punir o erro
 * ensina a pessoa a não arriscar, que é o oposto do que uma competição de
 * treino deveria produzir.
 */
import { useState } from 'react';
import type { JSX } from 'react';
import type { Problema, ResultadoDaSubmissao } from '@cbleague/compete';

export interface PainelDeProblemaProps {
  readonly problema: Problema | null;
  readonly ultimo: ResultadoDaSubmissao | null;
  readonly bloqueado: boolean;
  readonly onSortear: () => void;
  readonly onResponder: (opcao: number) => void;
  readonly onPular: () => void;
}

const ROTULO_DE_DIFICULDADE: Record<Problema['dificuldade'], string> = {
  facil: 'fácil',
  medio: 'médio',
  dificil: 'difícil',
};

export function PainelDeProblema({
  problema,
  ultimo,
  bloqueado,
  onSortear,
  onResponder,
  onPular,
}: PainelDeProblemaProps): JSX.Element {
  const [escolhida, setEscolhida] = useState<number | null>(null);

  if (problema === null) {
    return (
      <section className="problema problema-vazio">
        <div className="problema-chamada">
          <h3>sem problema em mãos</h3>
          <p>
            Sorteie um problema para atacar. Quanto mais difícil, mais pontos — e, no Trick
            Towers, mais blocos derrubados.
          </p>
        </div>

        {ultimo !== null && (
          <p className="problema-retorno" data-correta={ultimo.correta ? 'sim' : 'nao'}>
            <strong>{ultimo.correta ? `+${ultimo.pontos} pontos` : 'não era essa'}</strong>{' '}
            {ultimo.explicacao}
          </p>
        )}

        <button
          type="button"
          className="botao botao-grande"
          onClick={() => {
            setEscolhida(null);
            onSortear();
          }}
          disabled={bloqueado}
        >
          sortear problema
        </button>
      </section>
    );
  }

  return (
    <section className="problema" data-dificuldade={problema.dificuldade}>
      <header className="problema-topo">
        <span className="problema-numero">#{problema.numero}</span>
        <h3 className="problema-titulo">{problema.titulo}</h3>
        <span className="problema-dificuldade">{ROTULO_DE_DIFICULDADE[problema.dificuldade]}</span>
      </header>

      <p className="problema-enunciado">{problema.enunciado}</p>

      <ul className="problema-tags">
        {problema.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>

      <p className="problema-pergunta">{problema.pergunta.q}</p>

      <div className="problema-opcoes">
        {problema.pergunta.opcoes.map((opcao, i) => (
          <button
            key={opcao}
            type="button"
            className="botao botao-opcao"
            data-escolhida={escolhida === i ? 'sim' : 'nao'}
            onClick={() => {
              setEscolhida(i);
              onResponder(i);
            }}
            disabled={bloqueado}
          >
            <span className="botao-opcao-letra" aria-hidden="true">
              {String.fromCharCode(65 + i)}
            </span>
            {opcao}
          </button>
        ))}
      </div>

      <button type="button" className="botao botao-discreto" onClick={onPular}>
        pular (perde o combo)
      </button>
    </section>
  );
}
