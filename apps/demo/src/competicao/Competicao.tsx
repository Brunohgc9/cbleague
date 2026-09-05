/**
 * A área de competição: lobby, fila, partida e ranking.
 *
 * O rating do jogador vive **aqui**, e não dentro da partida: cada resultado
 * atualiza o perfil, o rank muda no crachá e o próximo pareamento já usa o
 * número novo. É o loop inteiro em miniatura — jogar, subir, encontrar gente
 * mais forte — que é o que faz alguém voltar amanhã.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import {
  JOGADORES,
  MODOS,
  Partida,
  VOCE,
  aplicarResultado,
  chanceDeVitoria,
  compararRanks,
  criarPartida,
  criarSorte,
  janelaDeBusca,
  procurarOponentes,
  rankDoRating,
  sementeLegivel,
  type Modo,
  type PerfilDeJogador,
  type ResultadoFinal,
} from '@cbleague/compete';

import { Avatar, Medalhas, RankBadge } from './pecas.js';
import { TelaDePerfil } from './TelaDePerfil.js';
import { TelaDePartida } from './TelaDePartida.js';

type Area = 'lobby' | 'ranking';

interface Busca {
  readonly modo: Modo;
  readonly segundos: number;
  readonly oponentes: readonly PerfilDeJogador[];
  readonly pronta: boolean;
}

export interface CompeticaoProps {
  /** A conta local, quando existe. Sem ela, joga-se como visitante. */
  readonly conta?: PerfilDeJogador;
  /** Avisa a aplicação para gravar o perfil depois de cada partida. */
  readonly onPerfilMudou?: (perfil: PerfilDeJogador) => void;
}

export function Competicao({ conta, onPerfilMudou }: CompeticaoProps = {}): JSX.Element {
  const [perfil, setPerfil] = useState<PerfilDeJogador>(conta ?? VOCE);
  const [area, setArea] = useState<Area>('lobby');
  const [busca, setBusca] = useState<Busca | null>(null);
  const [partida, setPartida] = useState<Partida | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [perfilAberto, setPerfilAberto] = useState<PerfilDeJogador | null>(null);
  const resultadoTratado = useRef<Partida | null>(null);

  /** A fila: a janela de pareamento abre a cada segundo, e isso fica visível. */
  useEffect(() => {
    if (busca === null || busca.pronta) return;

    const relogio = setInterval(() => {
      setBusca((atual) => {
        if (atual === null) return atual;
        const segundos = atual.segundos + 1;
        const sorte = criarSorte(Math.floor(Date.now() / 1000) + segundos);
        const quantos = MODOS[atual.modo].jogadores - 1;
        const oponentes = procurarOponentes(perfil, quantos, segundos, sorte);
        return { ...atual, segundos, oponentes, pronta: segundos >= 3 };
      });
    }, 700);

    return () => clearInterval(relogio);
  }, [busca, perfil]);

  /** Quando a partida termina, o rating do perfil acompanha. */
  const registrarResultado = (resultado: ResultadoFinal): void => {
    if (resultadoTratado.current === partida) return;
    resultadoTratado.current = partida;

    const mudanca = compararRanks(perfil.rating.rating, resultado.rating.depois.rating);
    const meu = resultado.classificacao.find((quem) => quem.perfil.id === perfil.id);

    // O cálculo acontece **fora** do updater do `setState`.
    //
    // Updater precisa ser função pura: o React o invoca mais de uma vez em
    // desenvolvimento, e um efeito colateral lá dentro gravou duas partidas
    // para cada partida jogada. Sintoma clássico, e some assim que a gravação
    // sai de dentro da atualização de estado.
    const atualizado = aplicarResultado(perfil, resultado.voceVenceu, resultado.rating.depois, {
      maiorCombo: meu?.maiorCombo ?? 0,
      resolvidos: meu?.resolvidos ?? 0,
    });

    setPerfil(atualizado);
    onPerfilMudou?.(atualizado);

    if (mudanca.subiu) setAviso(`promoção: ${mudanca.de.rotulo} → ${mudanca.para.rotulo}`);
    else if (mudanca.desceu) setAviso(`rebaixamento: ${mudanca.de.rotulo} → ${mudanca.para.rotulo}`);
    else setAviso(`+${resultado.rating.delta} de rating`);
  };

  const começar = (modo: Modo, oponentes: readonly PerfilDeJogador[]): void => {
    const semente = (Date.now() ^ (oponentes.length * 2654435761)) >>> 0;
    setPartida(criarPartida(modo, perfil, oponentes, semente));
    setBusca(null);
    setPerfilAberto(null);
  };

  /**
   * Desafio direto: sem fila e sem pareamento.
   *
   * O desafiado entra garantido; as vagas restantes de maratona e Trick Towers
   * são preenchidas por rating, porque uma maratona de oito com sete cadeiras
   * vazias não é modalidade nenhuma.
   */
  const desafiar = (modo: Modo, oponente: PerfilDeJogador): void => {
    const vagas = MODOS[modo].jogadores - 2;
    const sorte = criarSorte(Date.now() >>> 0);
    const acompanhantes =
      vagas > 0
        ? procurarOponentes(perfil, vagas, 4, sorte).filter((outro) => outro.id !== oponente.id)
        : [];
    começar(modo, [oponente, ...acompanhantes].slice(0, MODOS[modo].jogadores - 1));
  };

  if (partida !== null) {
    return (
      <TelaDePartida
        partida={partida}
        onFim={registrarResultado}
        onSair={() => setPartida(null)}
        onRevanche={() =>
          começar(
            partida.config.modo,
            partida.config.oponentes,
          )
        }
      />
    );
  }

  if (perfilAberto !== null) {
    return (
      <div className="competicao">
        <TelaDePerfil
          perfil={perfilAberto}
          voce={perfil}
          onDesafiar={desafiar}
          onVoltar={() => setPerfilAberto(null)}
        />
      </div>
    );
  }

  return (
    <div className="competicao">
      <header className="competicao-topo">
        <PerfilDoJogador perfil={perfil} aviso={aviso} onAbrir={() => setPerfilAberto(perfil)} />
        <nav className="competicao-abas" aria-label="áreas da competição">
          {(['lobby', 'ranking'] as const).map((qual) => (
            <button
              key={qual}
              type="button"
              className="aba-secao"
              data-ativa={area === qual ? 'sim' : 'nao'}
              onClick={() => setArea(qual)}
            >
              {qual === 'lobby' ? 'jogar' : 'ranking'}
            </button>
          ))}
        </nav>
      </header>

      {area === 'lobby' ? (
        <Lobby
          perfil={perfil}
          busca={busca}
          onAbrirPerfil={setPerfilAberto}
          onProcurar={(modo) => {
            const sorte = criarSorte(Date.now() >>> 0);
            setBusca({
              modo,
              segundos: 0,
              oponentes: procurarOponentes(perfil, MODOS[modo].jogadores - 1, 0, sorte),
              pronta: false,
            });
          }}
          onCancelar={() => setBusca(null)}
          onAceitar={(modo, oponentes) => começar(modo, oponentes)}
        />
      ) : (
        <Ranking perfil={perfil} onAbrirPerfil={setPerfilAberto} />
      )}
    </div>
  );
}

function PerfilDoJogador({
  perfil,
  aviso,
  onAbrir,
}: {
  readonly perfil: PerfilDeJogador;
  readonly aviso: string | null;
  readonly onAbrir: () => void;
}): JSX.Element {
  const rank = rankDoRating(perfil.rating.rating);
  const total = perfil.vitorias + perfil.derrotas;

  return (
    <div className="perfil">
      <Avatar perfil={perfil} />
      <div className="perfil-dados">
        <span className="perfil-nome">{perfil.nome}</span>
        <RankBadge rating={perfil.rating.rating} />
        <div className="perfil-barra" aria-label={`${rank.pontos} pontos de liga`}>
          <span style={{ inlineSize: `${rank.pontos}%` }} />
        </div>
        <span className="perfil-numeros">
          {perfil.vitorias}V · {perfil.derrotas}D ·{' '}
          {total > 0 ? Math.round((perfil.vitorias / total) * 100) : 0}% de vitória
        </span>
        <Medalhas perfil={perfil} />
        <button type="button" className="botao botao-discreto" onClick={onAbrir}>
          ver meu perfil
        </button>
      </div>
      {aviso !== null && <span className="perfil-aviso">{aviso}</span>}
    </div>
  );
}

function Lobby({
  perfil,
  busca,
  onProcurar,
  onCancelar,
  onAceitar,
  onAbrirPerfil,
}: {
  readonly perfil: PerfilDeJogador;
  readonly busca: Busca | null;
  readonly onProcurar: (modo: Modo) => void;
  readonly onCancelar: () => void;
  readonly onAceitar: (modo: Modo, oponentes: readonly PerfilDeJogador[]) => void;
  readonly onAbrirPerfil: (perfil: PerfilDeJogador) => void;
}): JSX.Element {
  const modos: readonly Modo[] = ['rapida', 'maratona', 'torres'];

  return (
    <>
      <section className="modos">
        {modos.map((modo) => (
          <article key={modo} className="modo" data-modo={modo}>
            <h3 className="modo-nome">{MODOS[modo].nome}</h3>
            <p className="modo-resumo">{MODOS[modo].resumo}</p>
            <dl className="modo-numeros">
              <div>
                <dt>duração</dt>
                <dd>{Math.round(MODOS[modo].duracao / 60)} min</dd>
              </div>
              <div>
                <dt>jogadores</dt>
                <dd>{MODOS[modo].jogadores}</dd>
              </div>
              <div>
                <dt>torre</dt>
                <dd>{MODOS[modo].torre > 0 ? `${MODOS[modo].torre} blocos` : '—'}</dd>
              </div>
            </dl>
            <button
              type="button"
              className="botao botao-grande"
              onClick={() => onProcurar(modo)}
              disabled={busca !== null}
            >
              procurar partida
            </button>
          </article>
        ))}
      </section>

      {busca !== null && (
        <section className="fila" role="status">
          <div className="fila-cabecalho">
            <span className="fila-girando" aria-hidden="true" />
            <div>
              <strong>{busca.pronta ? 'partida encontrada' : 'procurando oponentes…'}</strong>
              <span className="fila-detalhe">
                {MODOS[busca.modo].nome} · {busca.segundos}s na fila · janela de pareamento ±
                {janelaDeBusca(busca.segundos)} de rating
              </span>
            </div>
            <button type="button" className="botao botao-discreto" onClick={onCancelar}>
              cancelar
            </button>
          </div>

          <ul className="fila-oponentes">
            {busca.oponentes.map((oponente) => (
              <li key={oponente.id}>
                <Avatar perfil={oponente} />
                <button
                  type="button"
                  className="fila-nome fila-nome-botao"
                  onClick={() => onAbrirPerfil(oponente)}
                  title="ver perfil"
                >
                  {oponente.nome} <span className="fila-bandeira">{oponente.bandeira}</span>
                  {oponente.admin === true && <span className="selo-admin">admin</span>}
                  <Medalhas perfil={oponente} limite={2} />
                </button>
                <RankBadge rating={oponente.rating.rating} compacto />
                <span className="fila-chance">
                  {Math.round(chanceDeVitoria(perfil.rating, oponente.rating) * 100)}% para você
                </span>
              </li>
            ))}
          </ul>

          {busca.pronta && (
            <button
              type="button"
              className="botao botao-grande botao-aceitar"
              onClick={() => onAceitar(busca.modo, busca.oponentes)}
            >
              aceitar e entrar
            </button>
          )}
        </section>
      )}
    </>
  );
}

function Ranking({
  perfil,
  onAbrirPerfil,
}: {
  readonly perfil: PerfilDeJogador;
  readonly onAbrirPerfil: (perfil: PerfilDeJogador) => void;
}): JSX.Element {
  const tabela = useMemo(
    () =>
      [...JOGADORES, perfil]
        .sort((a, b) => b.rating.rating - a.rating.rating)
        .map((jogador, i) => ({ jogador, posicao: i + 1 })),
    [perfil],
  );

  return (
    <section className="ranking">
      <h3 className="ranking-titulo">
        classificação da temporada
        <span className="ranking-nota">
          rating Glicko-2 · o rank é só a tradução do número, e a semente de cada partida fica
          guardada ({sementeLegivel(20260819)} é um exemplo) para qualquer resultado poder ser
          reproduzido
        </span>
      </h3>

      <ol className="ranking-lista">
        {tabela.map(({ jogador, posicao }) => (
          <li
            key={jogador.id}
            data-voce={jogador.ehBot ? 'nao' : 'sim'}
            data-admin={jogador.admin === true ? 'sim' : 'nao'}
          >
            <span className="ranking-posicao">{posicao}</span>
            <Avatar perfil={jogador} />
            <button
              type="button"
              className="ranking-nome ranking-nome-botao"
              onClick={() => onAbrirPerfil(jogador)}
              title={'ver o perfil de ' + jogador.nome}
            >
              {jogador.nome} <span className="fila-bandeira">{jogador.bandeira}</span>
              {jogador.admin === true && <span className="selo-admin">admin</span>}
              {jogador.ehBot && jogador.admin !== true && (
                <span className="competidor-bot">bot</span>
              )}
              <Medalhas perfil={jogador} limite={3} />
            </button>
            <RankBadge rating={jogador.rating.rating} />
            <span className="ranking-vitorias">
              {jogador.vitorias}V/{jogador.derrotas}D
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
