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
  DESAFIOS,
  JOGADORES,
  MINIMO_DE_CASOS,
  MODOS,
  Partida,
  VOCE,
  alturaDeTorre,
  aplicarResultado,
  chanceDeVitoria,
  compararRanks,
  criarCaca,
  criarPartida,
  criarSorte,
  janelaDeBusca,
  procurarOponentes,
  rankDoRating,
  sementeLegivel,
  type CacaAoBug,
  type ContasDaPartida,
  type DesafioDeCodigo,
  type Modo,
  type PerfilDeJogador,
} from '@cbleague/compete';

import { Avatar, Medalhas, RankBadge } from './pecas.js';
import { TelaDePerfil } from './TelaDePerfil.js';
import { PainelDeCaca } from './PainelDeCaca.js';
import { RastroDaCaca } from './RastroDaCaca.js';
import { PainelDeDesafio } from './PainelDeDesafio.js';
import { TelaDePartida } from './TelaDePartida.js';
import { servidorDaPartida } from './servidor/clienteDoServidor.js';
import { PartidaRemota } from './servidor/PartidaRemota.js';
import { TelaDoServidor } from './servidor/TelaDoServidor.js';

type Area = 'lobby' | 'ranking';

interface Busca {
  readonly modo: Modo;
  readonly segundos: number;
  readonly oponentes: readonly PerfilDeJogador[];
  readonly pronta: boolean;
}

/**
 * Uma partida em jogo é o motor **mais** o problema dela.
 *
 * O motor não escolhe o problema: ele recebe quantos casos existem e conta. Quem
 * escolhe é esta tela, uma vez, no começo — a SPEC-002 pede um problema por
 * partida, do começo ao fim.
 */
interface EmJogo {
  readonly motor: Partida;
  readonly modo: Modo;
  readonly oponentes: readonly PerfilDeJogador[];
  /** Duelo e torre: o problema que se escreve. */
  readonly desafio?: DesafioDeCodigo;
  /** Caça: a máquina que dirige a escada de códigos com defeito. */
  readonly caca?: CacaAoBug;
}

/**
 * Problemas que servem a uma partida: os que têm casos suficientes.
 *
 * O motor recusa menos de seis — abaixo disso o placar tem poucos degraus e a
 * partida volta a ser tudo-ou-nada. Filtrar aqui é o que evita o motor jogar
 * uma exceção na cara de quem clicou em "procurar partida".
 */
const DESAFIOS_DE_PARTIDA = DESAFIOS.filter((d) => d.totalDeCasos >= MINIMO_DE_CASOS);

/** Identidade da partida, para o React saber quando remontar a arena. */
function chaveDaPartida(partida: EmJogo): string {
  const conteudo = partida.caca?.escada.map((c) => c.id).join('+') ?? partida.desafio?.id ?? '';
  return `${partida.modo}:${conteudo}:${partida.motor.duracaoMaxima}`;
}

/** `5` ou `4–5`, conforme os problemas do catálogo. */
function faixaDeTorre(): string {
  const alturas = DESAFIOS_DE_PARTIDA.map((d) => alturaDeTorre(d.totalDeCasos));
  const menor = Math.min(...alturas);
  const maior = Math.max(...alturas);
  return menor === maior ? String(menor) : `${menor}–${maior}`;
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
  const [partida, setPartida] = useState<EmJogo | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [perfilAberto, setPerfilAberto] = useState<PerfilDeJogador | null>(null);
  /** Duelo mantido pelo servidor, quando há um configurado e ele respondeu. */
  const [remota, setRemota] = useState<{ partida: PartidaRemota; desafio: DesafioDeCodigo } | null>(null);
  const resultadoTratado = useRef<object | null>(null);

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
  const registrarResultado = (contas: ContasDaPartida): void => {
    const dono = partida?.motor ?? remota?.partida ?? null;
    if (resultadoTratado.current === dono) return;
    resultadoTratado.current = dono;

    // Partida do servidor: lá o jogador entra com id e rating de visitante
    // (ADR-015), então o rating daqui não é mexido até existir conta. Contar
    // a derrota ou a vitória, sim.
    if (remota !== null) {
      const atualizado = aplicarResultado(perfil, contas.voceVenceu, perfil.rating, {
        resolvidos: contas.classificacao.some(
          (quem) => quem.perfil.id === remota.partida.voce.perfil.id && quem.resolvidoEm !== null,
        )
          ? 1
          : 0,
        torresDerrubadas: 0,
      });
      setPerfil(atualizado);
      onPerfilMudou?.(atualizado);
      setAviso('partida do servidor: o rating só muda quando existir conta');
      return;
    }

    const mudanca = compararRanks(perfil.rating.rating, contas.rating.depois.rating);
    const meu = contas.classificacao.find((quem) => quem.perfil.id === perfil.id);

    // O cálculo acontece **fora** do updater do `setState`.
    //
    // Updater precisa ser função pura: o React o invoca mais de uma vez em
    // desenvolvimento, e um efeito colateral lá dentro gravou duas partidas
    // para cada partida jogada. Sintoma clássico, e some assim que a gravação
    // sai de dentro da atualização de estado.
    const atualizado = aplicarResultado(perfil, contas.voceVenceu, contas.rating.depois, {
      // "Resolvido" agora quer dizer fechou todos os casos; placar parcial não
      // conta como problema resolvido no perfil, por mais perto que tenha ido.
      resolvidos: meu?.resolvidoEm !== null && meu !== undefined ? 1 : 0,
      torresDerrubadas:
        partida?.modo === 'torres' && contas.voceVenceu ? contas.classificacao.length - 1 : 0,
    });

    setPerfil(atualizado);
    onPerfilMudou?.(atualizado);

    if (mudanca.subiu) setAviso(`promoção: ${mudanca.de.rotulo} → ${mudanca.para.rotulo}`);
    else if (mudanca.desceu) setAviso(`rebaixamento: ${mudanca.de.rotulo} → ${mudanca.para.rotulo}`);
    else setAviso(`${contas.rating.delta >= 0 ? '+' : ''}${contas.rating.delta} de rating`);
  };

  /**
   * O duelo no servidor. Devolve `false` quando não deu — sem servidor
   * configurado, sem resposta ou com um problema que o catálogo daqui não
   * conhece — e quem chama segue com o motor local.
   */
  const começarNoServidor = async (): Promise<boolean> => {
    if (servidorDaPartida === null) return false;
    try {
      const criada = await servidorDaPartida.criar({ nome: perfil.nome });
      const desafio = DESAFIOS.find((d) => d.id === criada.desafio.id);
      if (desafio === undefined) return false;
      setRemota({ partida: new PartidaRemota(criada, servidorDaPartida), desafio });
      setBusca(null);
      setPerfilAberto(null);
      return true;
    } catch {
      setAviso('servidor da partida fora do ar — jogando no motor local');
      return false;
    }
  };

  const começar = (modo: Modo, oponentes: readonly PerfilDeJogador[]): void => {
    if (modo === 'duelo' && servidorDaPartida !== null) {
      void começarNoServidor().then((foi) => {
        if (!foi) começarLocal(modo, oponentes);
      });
      return;
    }
    começarLocal(modo, oponentes);
  };

  const começarLocal = (modo: Modo, oponentes: readonly PerfilDeJogador[]): void => {
    const semente = (Date.now() ^ (oponentes.length * 2654435761)) >>> 0;

    if (modo === 'caca') {
      // A caça monta o próprio motor: ela precisa da escada de códigos para
      // saber quantos degraus a partida tem, e sem espera mínima entre
      // palpites. Quem sabe disso é a máquina, não esta tela.
      const caca = criarCaca({ semente, voce: perfil, oponentes });
      setPartida({ motor: caca.partida, caca, modo, oponentes });
    } else {
      const desafio = criarSorte(semente).escolher(DESAFIOS_DE_PARTIDA);
      setPartida({
        motor: criarPartida({
          modo,
          semente,
          competidores: [perfil, ...oponentes],
          totalDeCasos: desafio.totalDeCasos,
          // Todo bot resolve **este** problema, então a estrutura dele é a que
          // a inferência lê da solução de referência — um valor medido e
          // provado por arnês, não inventado. Ela só entra no estado quando
          // ele pontua pela primeira vez; o motor cuida disso.
          estruturas: oponentes.map(() => desafio.estruturaDaSolucao),
        }),
        desafio,
        modo,
        oponentes,
      });
    }

    setBusca(null);
    setPerfilAberto(null);
  };

  /**
   * Desafio direto: sem fila e sem pareamento.
   *
   * O desafiado entra garantido; as vagas restantes do Trick Towers são
   * preenchidas por rating, porque uma torre de quatro com três lugares vazios
   * não é modalidade nenhuma.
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

  if (remota !== null) {
    return (
      <TelaDoServidor
        key={remota.partida.id}
        partida={remota.partida}
        desafio={remota.desafio}
        onFim={registrarResultado}
        onSair={() => setRemota(null)}
        onRevanche={() => {
          // Sem o servidor, a revanche volta ao lobby (com aviso): não há
          // oponentes locais para repetir, o servidor é quem sorteia.
          setRemota(null);
          void começarNoServidor();
        }}
      />
    );
  }

  if (partida !== null) {
    return (
      <TelaDePartida
        /* `key` pelo identificador da partida: na revanche o motor é outro, e
           sem a chave o React reaproveitaria o estado do editor e dos palpites
           da partida anterior. */
        key={chaveDaPartida(partida)}
        partida={partida.motor}
        acao={(redesenhar) =>
          partida.caca !== undefined ? (
            <PainelDeCaca jogo={partida.caca} onMudou={redesenhar} />
          ) : partida.desafio !== undefined ? (
            <PainelDeDesafio
              desafio={partida.desafio}
              bloqueado={partida.motor.terminou}
              espera={partida.motor.espera}
              onSubmeter={(aprovados, estrutura) => {
                const resposta = partida.motor.submeter(aprovados, estrutura ?? undefined);
                redesenhar();
                return resposta;
              }}
              onEstrutura={(estrutura) => {
                partida.motor.lerEstrutura(estrutura);
                redesenhar();
              }}
              onDesistir={() => {
                partida.motor.desistir();
                redesenhar();
              }}
            />
          ) : null
        }
        aposOFim={
          partida.caca !== undefined ? <RastroDaCaca desafios={partida.caca.escada} /> : null
        }
        onFim={registrarResultado}
        onSair={() => setPartida(null)}
        onRevanche={() => começar(partida.modo, partida.oponentes)}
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
        {/* `role="progressbar"` e não só `aria-label`: num `div` sem papel o
            rótulo é proibido pela ARIA, e aqui o papel diz mais — o leitor de
            tela ganha o valor e a escala, não só a frase. */}
        <div
          className="perfil-barra"
          role="progressbar"
          aria-valuenow={rank.pontos}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${rank.pontos} pontos de liga`}
        >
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
  const modos: readonly Modo[] = ['duelo', 'torres', 'caca'];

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
                {/* A altura sai do problema sorteado, não de um número fixo —
                    ela precisa ser menor que o número de casos para a torre
                    poder cair. Aqui mostramos a faixa que os problemas dão. */}
                <dd>{MODOS[modo].torre ? `${faixaDeTorre()} blocos` : '—'}</dd>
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
