/**
 * O painel da caça ao bug.
 *
 * Três perguntas em ordem — linha, caso, causa — e nenhuma forma de perguntar
 * ao computador. O botão de rodar **não existe nesta tela**, e isso não é
 * omissão: é a regra do modo. Ver `CodigoCacado`.
 *
 * O painel não decide nada. Quem confere o palpite, aplica a penalidade e move
 * o placar é a máquina (`CacaAoBug`); aqui só se desenha o que ela respondeu.
 * Tela que se policia sozinha é tela que o próximo cliente não policia.
 */
import { useReducer, useState } from 'react';
import type { JSX } from 'react';
import type { CacaAoBug, Pergunta, RespostaDePalpite } from '@cbleague/compete';

import { CasosDaCaca } from './CasosDaCaca.js';
import { CorrecaoDaCaca } from './CorrecaoDaCaca.js';
import { Progresso, Retorno } from './pecasDaCaca.js';
import { CodigoCacado } from './CodigoCacado.js';

export interface PainelDeCacaProps {
  readonly jogo: CacaAoBug;
  /** Avisa a tela de partida que algo mudou — o relógio é dela. */
  readonly onMudou: () => void;
}

const VAZIO: Record<Pergunta, number[]> = { linha: [], caso: [], causa: [], correcao: [] };

const ROTULO: Record<Pergunta, string> = {
  linha: 'Qual linha tem o defeito?',
  caso: 'Qual caso ele quebra?',
  causa: 'Por que quebra?',
  correcao: 'Agora conserte.',
};

export function PainelDeCaca({ jogo, onMudou }: PainelDeCacaProps): JSX.Element {
  /**
   * A máquina é estado mutável fora do React: nenhuma mutação dela dispara
   * render sozinha. Sem este contador, pular um código não aparecia na tela
   * até o pai redesenhar por outro motivo — o painel ficava dependendo de
   * sorte para mostrar a própria ação.
   */
  const [, redesenhar] = useReducer((n: number) => n + 1, 0);
  const [ultimo, setUltimo] = useState<RespostaDePalpite | null>(null);
  const [erradas, setErradas] = useState<Record<Pergunta, number[]>>(VAZIO);

  const desafio = jogo.atual;
  const aberta = jogo.aberta;
  const espera = jogo.espera;
  const bloqueado = jogo.terminou || espera > 0;

  const palpitar = (pergunta: Pergunta, valor: number): void => {
    const resposta = jogo.palpitar(pergunta, valor);
    if (resposta.aceito && !resposta.certo) {
      setErradas((atual) => ({ ...atual, [pergunta]: [...atual[pergunta], valor] }));
    }
    if (resposta.aceito && resposta.fechou) setErradas(VAZIO);
    setUltimo(resposta);
    redesenhar();
    onMudou();
  };

  if (desafio === null) {
    return (
      <section className="caca caca-vazia">
        <h3>a escada acabou</h3>
        <p>
          Você passou pelos três códigos. O relógio decide o resto — e o placar
          guarda tudo que você achou.
        </p>
      </section>
    );
  }

  return (
    <section className="caca" data-dificuldade={desafio.dificuldade}>
      <header className="caca-topo">
        <span className="caca-passo">
          código {jogo.posicao} de {jogo.escada.length}
        </span>
        <h3 className="caca-titulo">{desafio.titulo}</h3>
        <span className="caca-linguagem">{desafio.linguagem}</span>
      </header>

      <p className="caca-regra">
        Este código tem <strong>um</strong> defeito. Não dá para rodar — os casos
        abaixo já dizem o que deveria sair.
      </p>

      <CodigoCacado
        codigo={desafio.codigo}
        escolhendo={aberta === 'linha'}
        achada={jogo.encontrados.linha ? desafio.linhaDoDefeito : null}
        descartadas={erradas.linha}
        bloqueado={bloqueado}
        onEscolher={(linha) => palpitar('linha', linha)}
      />

      <Progresso jogo={jogo} />

      {aberta !== null && (
        <p className="caca-pergunta" data-travada={espera > 0 ? 'sim' : 'nao'}>
          <strong>{ROTULO[aberta]}</strong>
          {espera > 0 && <span className="caca-espera"> — liberado em {espera}s</span>}
        </p>
      )}

      <CasosDaCaca
        casos={desafio.casos}
        quebrados={jogo.encontrados.caso ? desafio.casosQuebrados : []}
        descartados={erradas.caso}
        escolhendo={aberta === 'caso' && !bloqueado}
        onEscolher={(indice) => palpitar('caso', indice)}
      />

      {aberta === 'causa' && (
        <ul className="caca-causas" aria-label="por que o código quebra">
          {desafio.causas.map((causa, i) => (
            <li key={i}>
              <button
                type="button"
                className="caca-causa"
                data-estado={erradas.causa.includes(i) ? 'descartada' : 'aberta'}
                onClick={() => palpitar('causa', i)}
                disabled={bloqueado || erradas.causa.includes(i)}
              >
                <span className="caca-causa-letra" aria-hidden="true">
                  {String.fromCharCode(97 + i)}
                </span>
                {causa}
              </button>
            </li>
          ))}
        </ul>
      )}

      {aberta === 'correcao' && (
        <CorrecaoDaCaca
          desafio={desafio}
          bloqueado={jogo.terminou}
          espera={espera}
          onSubmeter={(aprovados, total) => {
            setUltimo(jogo.corrigir(aprovados, total));
            redesenhar();
    onMudou();
          }}
        />
      )}

      {ultimo !== null && <Retorno resposta={ultimo} />}

      <button
        type="button"
        className="botao botao-discreto"
        onClick={() => {
          jogo.pular();
          setErradas(VAZIO);
          setUltimo(null);
          redesenhar();
    onMudou();
        }}
        disabled={jogo.terminou}
        title="vai para o próximo código; o que você já achou fica no placar"
      >
        pular este código
      </button>
    </section>
  );
}
