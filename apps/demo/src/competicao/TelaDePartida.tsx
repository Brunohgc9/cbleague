/**
 * A tela de partida — serve ao duelo e à torre.
 *
 * Não há duas telas: há uma, que muda o que destaca. O duelo mostra os cartões
 * lado a lado com a fileira de casos; a torre mostra as torres. O motor é o
 * mesmo, a HUD é a mesma, e é por isso que a torre custou uma seção e não um
 * aplicativo.
 *
 * ── O que mudou aqui, e por quê ───────────────────────────────────────────
 *
 * A aba "decisão rápida" **saiu**. Ela era um quiz de múltipla escolha ao lado
 * do editor, e dividia a atenção da partida em duas atividades que não se
 * conversavam — além de ser a parte que o próprio dono do produto apontou como
 * errada: *"eu quero que seja só código"*. O que ficou no lugar não é menos:
 * é o placar andando por caso de teste, que é o que faz oito minutos de código
 * terem o que acontecer durante eles.
 *
 * O relógio avança em passos de **1 segundo** porque o motor conta segundos
 * inteiros — os cronogramas dos bots têm marcos em segundo cheio, e meio passo
 * só criaria arredondamento sem mudar nada do que aparece na tela.
 */
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import {
  MODOS,
  assistente,
  classificar,
  contasDaPartida,
  type ContasDaPartida,
  type DesafioDeCodigo,
  type Partida,
} from '@cbleague/compete';

import { CartaoDeCompetidor, Registro, Torre, formatarTempo } from './pecas.js';
import { PainelDeDesafio } from './PainelDeDesafio.js';

const VELOCIDADES = [1, 2, 8] as const;

export interface TelaDePartidaProps {
  readonly partida: Partida;
  /** O problema da partida. Um só, do começo ao fim — é o que a SPEC-002 pede. */
  readonly desafio: DesafioDeCodigo;
  readonly onSair: () => void;
  readonly onRevanche: () => void;
  /**
   * Avisa o fim da partida — uma vez só.
   *
   * O pai não fica espiando o objeto da partida: durante o jogo ele nem
   * re-renderiza, então um `useEffect` olhando `partida.resultado` nunca
   * dispararia. Quem sabe que acabou é quem roda o relógio.
   */
  readonly onFim: (contas: ContasDaPartida) => void;
}

export function TelaDePartida({
  partida,
  desafio,
  onSair,
  onRevanche,
  onFim,
}: TelaDePartidaProps): JSX.Element {
  const [, forcarDesenho] = useState(0);
  const [velocidade, setVelocidade] = useState<number>(1);
  const [pausado, setPausado] = useState(false);
  const [tremor, setTremor] = useState(false);
  const [contas, setContas] = useState<ContasDaPartida | null>(null);
  const blocosAnteriores = useRef<readonly number[]>(
    partida.placar.map((c) => c.blocosDePe ?? 0),
  );
  const jaAvisou = useRef(false);
  const avisarFim = useRef(onFim);
  avisarFim.current = onFim;

  useEffect(() => {
    // Acumulador de passo fixo.
    //
    // `setInterval` não é um relógio: o browser estrangula o intervalo em aba
    // de segundo plano, e supor que cada tique vale 250ms faz a partida atrasar
    // sem ninguém perceber. Mede-se o tempo real e gasta-se em passos de 1s —
    // a unidade que o motor entende.
    let marcaAnterior = performance.now();
    let acumulado = 0;

    const relogio = setInterval(() => {
      const marca = performance.now();
      const decorrido = Math.min(2, (marca - marcaAnterior) / 1000);
      marcaAnterior = marca;

      if (!pausado) {
        acumulado += decorrido * velocidade;
        while (acumulado >= 1) {
          acumulado -= 1;
          partida.avancar(partida.agora + 1);
        }
      }

      // Levou dano? A tela treme. Feedback físico é o que faz o golpe existir.
      const agora = partida.placar.map((c) => c.blocosDePe ?? 0);
      const perdeu = agora.some((blocos, i) => blocos < (blocosAnteriores.current[i] ?? blocos));
      blocosAnteriores.current = agora;
      if (perdeu) {
        setTremor(true);
        setTimeout(() => setTremor(false), 220);
      }

      const fim = partida.resultado;
      if (fim !== null && !jaAvisou.current) {
        jaAvisou.current = true;
        const fechadas = contasDaPartida(fim, partida.placar, partida.voce.perfil.id);
        setContas(fechadas);
        avisarFim.current(fechadas);
      }

      forcarDesenho((n) => n + 1);
    }, 250);

    return () => clearInterval(relogio);
  }, [partida, velocidade, pausado]);

  const preset = MODOS[partida.modo];
  const eu = partida.voce;
  // Reordenado a cada tique, e não só no fim: a posição é o placar. Mostrar
  // "1º · 0/7" enquanto o adversário tem 1/7 é a tela contradizendo o número
  // que está escrito do lado dela. O `key` é o id do jogador, então isto
  // reordena o DOM em vez de remontar os cartões.
  const classificacao = contas?.classificacao ?? classificar(partida.placar);
  const lider = classificacao[0];
  const restante = Math.max(0, partida.duracaoMaxima - partida.agora);
  const espera = partida.espera;
  const nomes = new Map(partida.placar.map((c) => [c.perfil.id, c.perfil.nome]));

  return (
    <div className="arena" data-modo={partida.modo} data-tremor={tremor ? 'sim' : 'nao'}>
      <header className="arena-hud">
        <div className="hud-bloco">
          <span className="hud-rotulo">{preset.nome}</span>
          <span className="hud-relogio" data-urgente={restante <= 30 ? 'sim' : 'nao'}>
            {formatarTempo(restante)}
          </span>
        </div>

        <div className="hud-bloco hud-bloco-central">
          <span className="hud-rotulo">casos passando</span>
          <span className="hud-pontos">
            {eu.casosPassados}
            <small>/{eu.totalDeCasos}</small>
          </span>
        </div>

        <div className="hud-bloco">
          <span className="hud-rotulo">próxima submissão</span>
          {/* O intervalo de 5s é a única trava: ela existe para a submissão ser
              uma decisão e não um botão de força bruta contra os casos. */}
          <span className="hud-combo" data-quente={espera > 0 ? 'sim' : 'nao'}>
            {espera > 0 ? `em ${espera}s` : 'liberada'}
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

      {/* O narrador comenta, nunca decide. IA no caminho crítico de uma partida
          ranqueada seria latência e não-determinismo em cima do rating. */}
      <p className="narrador" role="status">
        <span className="narrador-marca">IA</span>
        {assistente.narrar(partida.placar, partida.registro, partida.agora)}
      </p>

      <div className="arena-corpo">
        <section className="arena-palco">
          {partida.modo === 'torres' ? (
            <div className="torres">
              {partida.placar.map((competidor) => (
                <Torre
                  key={competidor.perfil.id}
                  competidor={competidor}
                  altura={partida.alturaDaTorre}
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
                  escondido={false}
                />
              ))}
            </div>
          )}

          <Registro eventos={partida.registro} nomes={nomes} />
        </section>

        <aside className="arena-acao">
          <PainelDeDesafio
            desafio={desafio}
            bloqueado={partida.terminou}
            espera={espera}
            onSubmeter={(aprovados) => {
              const resposta = partida.submeter(aprovados);
              forcarDesenho((n) => n + 1);
              return resposta;
            }}
            onDesistir={() => {
              partida.desistir();
              forcarDesenho((n) => n + 1);
            }}
          />
        </aside>
      </div>

      {contas !== null && (
        <FimDaPartida contas={contas} onRevanche={onRevanche} onSair={onSair} />
      )}
    </div>
  );
}

function FimDaPartida({
  contas,
  onRevanche,
  onSair,
}: {
  readonly contas: ContasDaPartida;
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
