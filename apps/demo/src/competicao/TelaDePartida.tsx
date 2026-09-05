/**
 * A tela de partida — serve às três modalidades.
 *
 * Não há três telas: há uma, que muda o que destaca. Duelo mostra dois placares
 * lado a lado, maratona mostra a classificação de oito, Trick Towers mostra as
 * torres. O motor é o mesmo, a HUD é a mesma, e é por isso que uma modalidade
 * nova custa uma seção, não um aplicativo.
 *
 * O relógio avança em passos fixos de 100ms, contados a partir do tempo real
 * decorrido. O motor não sabe que existe um `setInterval` — trocar isso por um
 * tique vindo do servidor autoritativo é mudar uma linha.
 */
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import {
  MODOS,
  assistente,
  type Partida,
  type ResultadoDaSubmissao,
  type ResultadoFinal,
} from '@cbleague/compete';

import { CartaoDeCompetidor, FaixaDeEvento, Registro, Torre, formatarTempo } from './pecas.js';
import { PainelDeProblema } from './Problema.js';
import { PainelDeDesafio } from './PainelDeDesafio.js';

const VELOCIDADES = [1, 2, 8] as const;

/**
 * As duas formas de pontuar numa partida.
 *
 * Elas medem coisas diferentes e por isso convivem: a decisão cobra ler o
 * problema e escolher a estrutura em segundos; o código cobra construir a
 * solução e passar nos casos. Quem só decide rápido trava na implementação;
 * quem só implementa perde tempo no problema errado.
 */
type Frente = 'decisao' | 'codigo';

export interface TelaDePartidaProps {
  readonly partida: Partida;
  readonly onSair: () => void;
  readonly onRevanche: () => void;
  /**
   * Avisa o fim da partida — uma vez só.
   *
   * O pai não fica espiando o objeto da partida: durante o jogo ele nem
   * re-renderiza, então um `useEffect` olhando `partida.resultado` nunca
   * dispararia. Quem sabe que acabou é quem roda o relógio.
   */
  readonly onFim: (resultado: ResultadoFinal) => void;
}

export function TelaDePartida({ partida, onSair, onRevanche, onFim }: TelaDePartidaProps): JSX.Element {
  const [, forcarDesenho] = useState(0);
  const [velocidade, setVelocidade] = useState<number>(1);
  const [pausado, setPausado] = useState(false);
  const [ultimo, setUltimo] = useState<ResultadoDaSubmissao | null>(null);
  const [tremor, setTremor] = useState(false);
  const [frente, setFrente] = useState<Frente>('decisao');
  const blocosAnteriores = useRef<number[]>(partida.competidores.map((c) => c.blocos));
  const jaAvisou = useRef(false);
  const avisarFim = useRef(onFim);
  avisarFim.current = onFim;

  useEffect(() => {
    // Acumulador de passo fixo.
    //
    // `setInterval` não é um relógio: o browser estrangula o intervalo em aba de
    // segundo plano, e supor que cada tique vale 100ms faz a partida atrasar
    // sem ninguém perceber. Mede-se o tempo real e gasta-se em passos fixos de
    // 100ms — o motor sempre recebe o mesmo `dt`, e o ritmo acompanha o relógio
    // de parede mesmo quando o tique some.
    const PASSO = 0.1;
    let marcaAnterior = performance.now();
    let acumulado = 0;

    const relogio = setInterval(() => {
      const marca = performance.now();
      const decorrido = Math.min(2, (marca - marcaAnterior) / 1000);
      marcaAnterior = marca;

      if (!pausado) {
        acumulado += decorrido * velocidade;
        while (acumulado >= PASSO) {
          acumulado -= PASSO;
          partida.avancar(PASSO);
        }
      }

      // Levou dano? A tela treme. Feedback físico é o que faz o golpe existir.
      const blocosAgora = partida.competidores.map((c) => c.blocos);
      const perdeu = blocosAgora.some(
        (blocos, i) => blocos < (blocosAnteriores.current[i] ?? blocos),
      );
      blocosAnteriores.current = blocosAgora;
      if (perdeu) {
        setTremor(true);
        setTimeout(() => setTremor(false), 220);
      }

      if (partida.resultado !== null && !jaAvisou.current) {
        jaAvisou.current = true;
        avisarFim.current(partida.resultado);
      }

      forcarDesenho((n) => n + 1);
    }, 100);

    return () => clearInterval(relogio);
  }, [partida, velocidade, pausado]);

  const modo = partida.config.modo;
  const preset = MODOS[modo];
  const classificacao = partida.classificacao;
  const eu = partida.voce;
  const lider = classificacao[0];
  const resultado = partida.resultado;
  const alturaDaTorre = partida.config.alturaDaTorre ?? preset.torre;

  return (
    <div className="arena" data-modo={modo} data-tremor={tremor ? 'sim' : 'nao'}>
      <header className="arena-hud">
        <div className="hud-bloco">
          <span className="hud-rotulo">{preset.nome}</span>
          <span className="hud-relogio" data-urgente={partida.segundosRestantes <= 30 ? 'sim' : 'nao'}>
            {formatarTempo(partida.segundosRestantes)}
          </span>
        </div>

        <div className="hud-bloco hud-bloco-central">
          <span className="hud-rotulo">seus pontos</span>
          <span className="hud-pontos">{eu.pontos.toLocaleString('pt-BR')}</span>
        </div>

        <div className="hud-bloco">
          <span className="hud-rotulo">combo</span>
          <span className="hud-combo" data-quente={eu.combo >= 3 ? 'sim' : 'nao'}>
            {eu.combo}× <small>{eu.combo >= 2 ? `+${Math.min(eu.combo * 25, 100)}%` : ''}</small>
          </span>
        </div>

        <div className="hud-controles">
          <button type="button" className="botao botao-discreto" onClick={() => setPausado((p) => !p)}>
            {pausado ? 'continuar' : 'pausar'}
          </button>
          {VELOCIDADES.map((v) => (
            <button
              key={v}
              type="button"
              className="botao botao-velocidade"
              data-ativo={velocidade === v ? 'sim' : 'nao'}
              onClick={() => setVelocidade(v)}
              title={v > 1 ? 'acelera a simulação para a demonstração' : 'tempo real'}
            >
              {v}×
            </button>
          ))}
          <button type="button" className="botao botao-discreto" onClick={onSair}>
            sair
          </button>
        </div>
      </header>

      <FaixaDeEvento ativo={partida.eventoAtivo} />

      {/* O narrador comenta, nunca decide. IA no caminho crítico de uma partida
          ranqueada seria latência e não-determinismo em cima do rating. */}
      <p className="narrador" role="status">
        <span className="narrador-marca">IA</span>
        {assistente.narrar(partida.competidores, partida.log, partida.tempo)}
      </p>

      <div className="arena-corpo">
        <section className="arena-palco">
          {modo === 'torres' ? (
            <div className="torres">
              {partida.competidores.map((competidor) => (
                <Torre
                  key={competidor.perfil.id}
                  competidor={competidor}
                  altura={alturaDaTorre}
                  destaque={!competidor.perfil.ehBot}
                />
              ))}
            </div>
          ) : (
            <div className="placar">
              {classificacao.map((competidor, i) => (
                <CartaoDeCompetidor
                  key={competidor.perfil.id}
                  competidor={competidor}
                  posicao={i + 1}
                  lider={competidor.perfil.id === lider?.perfil.id}
                  escondido={partida.placarEscondido}
                />
              ))}
            </div>
          )}

          <Registro linhas={partida.log} />
        </section>

        <aside className="arena-acao">
          <div className="frentes" role="tablist" aria-label="como pontuar">
            {(['decisao', 'codigo'] as const).map((qual) => (
              <button
                key={qual}
                type="button"
                role="tab"
                className="frente"
                data-ativa={frente === qual ? 'sim' : 'nao'}
                aria-selected={frente === qual}
                onClick={() => setFrente(qual)}
              >
                {qual === 'decisao' ? 'decisão rápida' : 'código'}
                <span className="frente-dica">
                  {qual === 'decisao' ? 'escolha a abordagem' : 'escreva o algoritmo'}
                </span>
              </button>
            ))}
          </div>

          {frente === 'codigo' ? (
            <PainelDeDesafio
              desafio={partida.desafioAtual}
              bloqueado={partida.terminada}
              onSortear={() => {
                partida.sortearDesafio();
                forcarDesenho((n) => n + 1);
              }}
              onSubmeter={(aprovados, total) => {
                const resultado = partida.submeterCodigo(aprovados, total);
                forcarDesenho((n) => n + 1);
                return resultado;
              }}
              onPular={() => {
                partida.pular();
                forcarDesenho((n) => n + 1);
              }}
            />
          ) : (
          <PainelDeProblema
            problema={partida.problemaAtual}
            ultimo={ultimo}
            bloqueado={partida.terminada}
            onSortear={() => {
              partida.sortearProblema();
              setUltimo(null);
              forcarDesenho((n) => n + 1);
            }}
            onResponder={(opcao) => {
              setUltimo(partida.responder(opcao));
              forcarDesenho((n) => n + 1);
            }}
            onPular={() => {
              partida.pular();
              forcarDesenho((n) => n + 1);
            }}
          />
          )}
        </aside>
      </div>

      {resultado !== null && (
        <div className="fim" role="dialog" aria-label="resultado da partida">
          <div className="fim-caixa" data-venceu={resultado.voceVenceu ? 'sim' : 'nao'}>
            <span className="fim-selo">{resultado.voceVenceu ? 'vitória' : `${resultado.posicao}º lugar`}</span>
            <h2 className="fim-titulo">{resultado.vencedor.perfil.nome} venceu</h2>

            <div className="fim-rating">
              <span className="fim-delta" data-sinal={resultado.rating.delta >= 0 ? 'mais' : 'menos'}>
                {resultado.rating.delta >= 0 ? '+' : ''}
                {resultado.rating.delta}
              </span>
              <span className="fim-rating-texto">
                rating {Math.round(resultado.rating.antes.rating)} →{' '}
                <strong>{Math.round(resultado.rating.depois.rating)}</strong>
                <br />
                confiança do sistema: {resultado.rating.confianca}%
              </span>
            </div>

            <ol className="fim-classificacao">
              {resultado.classificacao.map((competidor, i) => (
                <li key={competidor.perfil.id} data-voce={competidor.perfil.ehBot ? 'nao' : 'sim'}>
                  <span>{i + 1}º</span>
                  <span>{competidor.perfil.nome}</span>
                  <span className="fim-pontos">{competidor.pontos.toLocaleString('pt-BR')}</span>
                </li>
              ))}
            </ol>

            <section className="plano">
              <h3 className="perfil-secao-rotulo">
                o que estudar agora
                <span className="perfil-secao-conta">IA · heurística local</span>
              </h3>
              <ul className="plano-lista">
                {assistente
                  .recomendarEstudo(partida.config.voce, partida.desempenhoPorPadrao)
                  .map((recomendacao) => (
                    <li key={recomendacao.padrao}>
                      <strong>{recomendacao.padrao}</strong>
                      <span className="plano-motivo">{recomendacao.motivo}</span>
                      <span className="plano-acao">{recomendacao.acao}</span>
                    </li>
                  ))}
              </ul>
            </section>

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
      )}
    </div>
  );
}
