/**
 * A tela de partida — serve aos três modos.
 *
 * Não há três telas: há uma, que muda o que destaca. O duelo mostra os cartões
 * lado a lado com a fileira de casos; a torre mostra as torres; a caça troca o
 * editor por código numerado. O motor é o mesmo, a HUD é a mesma, e é por isso
 * que cada modo novo custou um painel e não um aplicativo.
 *
 * O painel de ação chega **de fora**, por `acao`. A arena cuida do relógio, do
 * placar e do registro; o que a pessoa faz para pontuar é problema de quem
 * montou a partida. Sem isso, esta tela teria um `switch` por modo e cresceria
 * um ramo a cada modalidade — que é como uma tela vira três disfarçadas de uma.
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
import type { JSX, ReactNode } from 'react';
import {
  MODOS,
  assistente,
  classificar,
  contasDaPartida,
  type ContasDaPartida,
} from '@cbleague/compete';

import { ArenaDeDuelo } from './ArenaDeDuelo.js';
import { FimDaPartida } from './FimDaPartida.js';
import { CartaoDeCompetidor, FaixaDeEvento, Registro, Torre, formatarTempo } from './pecas.js';
import type { VistaDaPartida } from './servidor/PartidaRemota.js';

const VELOCIDADES = [1, 2, 8] as const;

export interface TelaDePartidaProps {
  /** O motor local ou o retrato que o servidor mantém: a tela só lê. */
  readonly partida: VistaDaPartida;
  /**
   * O painel onde se pontua: editor no duelo e na torre, código numerado na
   * caça. Recebe `redesenhar` para avisar a arena de que o placar mudou — o
   * relógio é daqui.
   */
  readonly acao: (redesenhar: () => void) => ReactNode;
  /** O que este modo mostra depois do placar. Na caça, a execução correta. */
  readonly aposOFim?: ReactNode;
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
  /**
   * Pausar e acelerar só existem quando o relógio é daqui. Numa partida do
   * servidor o tempo é dele (ADR-015): o botão enganaria, então não aparece.
   */
  readonly controlesDeTempo?: boolean;
}

export function TelaDePartida({
  partida,
  acao,
  aposOFim,
  onSair,
  onRevanche,
  onFim,
  controlesDeTempo = true,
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
  const rival = partida.placar.find((c) => c.perfil.id !== eu.perfil.id);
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
          {controlesDeTempo && (
            <>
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
            </>
          )}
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
          <FaixaDeEvento
            ativo={partida.eventoAtivo}
            anunciado={partida.eventoAnunciado}
            agora={partida.agora}
            nomes={nomes}
          />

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
            <>
            {partida.modo === 'duelo' && !partida.nevoeiro && rival !== undefined && <ArenaDeDuelo eu={eu} rival={rival} />}
            <div className="placar">
              {classificacao.map((competidor, i) => (
                <CartaoDeCompetidor
                  key={competidor.perfil.id}
                  competidor={competidor}
                  posicao={i + 1}
                  lider={competidor.perfil.id === lider?.perfil.id}
                  escondido={partida.nevoeiro && competidor.perfil.id !== eu.perfil.id}
                />
              ))}
            </div>
            </>
          )}

          <Registro eventos={partida.registro} nomes={nomes} />
        </section>

        <aside className="arena-acao">{acao(() => forcarDesenho((n) => n + 1))}</aside>
      </div>

      {contas !== null && (
        <FimDaPartida contas={contas} extra={aposOFim} onRevanche={onRevanche} onSair={onSair} />
      )}
    </div>
  );
}
