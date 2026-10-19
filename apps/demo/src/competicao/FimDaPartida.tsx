/**
 * O diálogo de fim de partida.
 *
 * Mostra o que mudou: vitória ou posição, o rating antes e depois com a
 * confiança do sistema, e a classificação em casos passados. Sai de arquivo
 * próprio porque a tela de partida já estava acima das 200 linhas do contrato,
 * e porque este diálogo não depende de nada do relógio — ele lê contas já
 * fechadas.
 */
import type { JSX, ReactNode } from 'react';
import type { ContasDaPartida } from '@cbleague/compete';

export function FimDaPartida({
  contas,
  extra,
  onRevanche,
  onSair,
}: {
  readonly contas: ContasDaPartida;
  /**
   * O que este modo tem a dizer depois do placar.
   *
   * Hoje é o rastro da caça — a execução correta, que durante a partida não
   * podia aparecer. Chega de fora porque o diálogo não deve ganhar um ramo por
   * modalidade: é assim que uma tela vira três disfarçadas de uma.
   */
  readonly extra?: ReactNode;
  readonly onRevanche: () => void;
  readonly onSair: () => void;
}): JSX.Element {
  return (
    <div className="fim" role="dialog" aria-label="resultado da partida">
      <div className="fim-caixa" data-venceu={contas.voceVenceu ? 'sim' : 'nao'}>
        <span className="fim-selo">
          {contas.voceVenceu ? 'vitória' : `${contas.posicao}º lugar`}
        </span>
        <h2 className="fim-titulo">
          {contas.vencedor === null ? 'empate' : `${contas.vencedor.perfil.nome} venceu`}
        </h2>

        <div className="fim-rating">
          <span className="fim-delta" data-sinal={contas.rating.delta >= 0 ? 'mais' : 'menos'}>
            {contas.rating.delta >= 0 ? '+' : ''}
            {contas.rating.delta}
          </span>
          <span className="fim-rating-texto">
            rating {Math.round(contas.rating.antes.rating)} →{' '}
            <strong>{Math.round(contas.rating.depois.rating)}</strong>
            <br />
            confiança do sistema: {contas.rating.confianca}%
          </span>
        </div>

        <ol className="fim-classificacao">
          {contas.classificacao.map((competidor, i) => (
            <li key={competidor.perfil.id} data-voce={competidor.perfil.ehBot ? 'nao' : 'sim'}>
              <span>{i + 1}º</span>
              <span>{competidor.perfil.nome}</span>
              <span className="fim-pontos">
                {competidor.casosPassados}/{competidor.totalDeCasos}
              </span>
            </li>
          ))}
        </ol>

        {extra}

        <div className="fim-botoes">
          <button type="button" className="botao botao-grande" onClick={onRevanche}>
            revanche
          </button>
          <button type="button" className="botao" onClick={onSair}>
            voltar ao lobby
          </button>
        </div>
      </div>
    </div>
  );
}
