/**
 * A arena do duelo: dois campeões, uma barra de vida cada, e um golpe visível
 * para cada caso de teste que passa (ADR-019, `docs/interno/proposta-jogo-e-arte.md` §6).
 *
 * Ela não tem regra própria. A vida de um lado é o que o outro ainda **não**
 * passou: `1 − casos do rival / total`. Tudo que aparece aqui é função do placar
 * que a partida já calcula; a arena é outra renderização do mesmo `Partida`.
 *
 * O React não redesenha por frame. Os golpes vivem num `<canvas>` movido por
 * `requestAnimationFrame`, e o componente só re-renderiza quando o placar muda
 * (a cada tique de 250ms da tela de partida, como já acontecia). Os recuos e
 * pulos dos campeões são animações de CSS reiniciadas por `key`.
 *
 * Os efeitos carregam sob demanda (`import()`), para o bundle da rota não pagar
 * por eles antes do primeiro golpe.
 */
import { useEffect, useRef } from 'react';
import type { JSX } from 'react';
import type { EstadoDoCompetidor } from '@cbleague/compete';
import { BOT, HEROI, Sprite } from '@cbleague/pixel';
import type { Golpe } from '@cbleague/pixel/golpe';

const ESCALA = 3;
const LARGURA = 320;
const ALTURA = 120;

interface Viva {
  readonly golpe: Golpe;
  readonly x: number;
  readonly y: number;
}

/** Fração de vida de quem sofre os golpes de `rival`. */
export function vidaRestante(rival: Pick<EstadoDoCompetidor, 'casosPassados' | 'totalDeCasos'>): number {
  if (rival.totalDeCasos <= 0) return 1;
  return Math.max(0, 1 - rival.casosPassados / rival.totalDeCasos);
}

/** Quanto da barra um golpe tira, em pontos percentuais inteiros. */
export function danoPorGolpe(rival: Pick<EstadoDoCompetidor, 'totalDeCasos'>): number {
  return rival.totalDeCasos <= 0 ? 0 : Math.round(100 / rival.totalDeCasos);
}

/** Plaqueta do topo, como no PokeArena 2D: retrato, nome, vida e progresso. */
function Placa({ lado, nome, vida, progresso, bot }: {
  readonly lado: 'eu' | 'rival';
  readonly nome: string;
  readonly vida: number;
  /** Fração dos casos que este lado já passou. */
  readonly progresso: number;
  readonly bot: boolean;
}): JSX.Element {
  return (
    <div className="placa" data-lado={lado} data-baixa={vida <= 0.34 ? 'sim' : 'nao'}>
      <span className="placa-retrato" aria-hidden="true"><Sprite desenho={bot ? BOT : HEROI} escala={2} /></span>
      <span className="placa-nome">{nome}</span>
      <span className="placa-pct">{Math.round(vida * 100)}%</span>
      <div
        className="placa-vida"
        role="meter"
        aria-label={`vida de ${nome}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(vida * 100)}
      >
        <span className="placa-vida-cheia" style={{ inlineSize: `${vida * 100}%` }} />
      </div>
      <div className="placa-energia" aria-hidden="true">
        <span style={{ inlineSize: `${Math.min(1, progresso) * 100}%` }} />
      </div>
    </div>
  );
}

function Lutador({ lado, nome, vida, sofridos, dados, dano, bot, final }: {
  readonly lado: 'eu' | 'rival';
  readonly nome: string;
  readonly vida: number;
  /** Golpes recebidos até agora; muda a cada golpe e reinicia o recuo. */
  readonly sofridos: number;
  /** Golpes dados até agora; muda a cada golpe e reinicia o avanço. */
  readonly dados: number;
  readonly dano: number;
  readonly bot: boolean;
  /** Este lado passou todos os casos. */
  readonly final: boolean;
}): JSX.Element {
  const caiu = vida <= 0;
  return (
    <div className="lutador" data-lado={lado} data-caiu={caiu ? 'sim' : 'nao'} aria-label={nome}>
      {dados > 0 && (
        <span key={`f${dados}`} className="lutador-fala" aria-hidden="true">
          {final ? 'Golpe final!' : `Caso ${dados}!`}
        </span>
      )}
      {sofridos > 0 && (
        <span key={`n${sofridos}`} className="lutador-dano" aria-hidden="true">
          −{dano}%
        </span>
      )}
      <span key={`d${dados}`} className="lutador-avanco" data-bateu={dados > 0 ? 'sim' : 'nao'}>
        <span key={`s${sofridos}`} className="lutador-corpo" data-apanhou={sofridos > 0 ? 'sim' : 'nao'}>
          <Sprite desenho={bot ? BOT : HEROI} escala={4} />
        </span>
      </span>
      <span className="lutador-anel" aria-hidden="true" />
    </div>
  );
}

export function ArenaDeDuelo({ eu, rival }: {
  readonly eu: EstadoDoCompetidor;
  readonly rival: EstadoDoCompetidor;
}): JSX.Element {
  const tela = useRef<HTMLCanvasElement>(null);
  const vivos = useRef<Viva[]>([]);
  const anteriores = useRef({ eu: eu.casosPassados, rival: rival.casosPassados });
  const rodando = useRef(false);
  const contagem = useRef(0);

  const desenharTudo = useRef<() => void>(() => undefined);
  desenharTudo.current = () => {
    if (rodando.current) return;
    rodando.current = true;
    let marca = performance.now();
    const quadro = (agora: number): void => {
      const dt = Math.min(0.05, (agora - marca) / 1000);
      marca = agora;
      const ctx = tela.current?.getContext('2d');
      if (ctx === null || ctx === undefined) {
        rodando.current = false;
        return;
      }
      ctx.clearRect(0, 0, LARGURA * ESCALA, ALTURA * ESCALA);
      vivos.current = vivos.current.filter((v) => !v.golpe.terminou());
      for (const v of vivos.current) {
        v.golpe.atualizar(dt);
        v.golpe.desenhar(ctx, v.x, v.y, ESCALA);
      }
      if (vivos.current.length > 0) requestAnimationFrame(quadro);
      else rodando.current = false;
    };
    requestAnimationFrame(quadro);
  };

  /** `contraRival`: eu acertei o rival (golpe sai à direita); senão o rival me acertou. */
  const lancar = (contraRival: boolean, finalizou: boolean): void => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    contagem.current += 1;
    const semente = contagem.current * 7919 + (contraRival ? 1 : 2);
    void import('@cbleague/pixel/golpe').then(({ criarGolpe }) => {
      const golpe = criarGolpe(finalizou ? 'critico' : 'faisca', { semente, espelhado: !contraRival });
      vivos.current.push({ golpe, x: (contraRival ? 0.78 : 0.22) * LARGURA * ESCALA, y: 0.6 * ALTURA * ESCALA });
      desenharTudo.current();
    });
  };

  useEffect(() => {
    const antes = anteriores.current;
    if (eu.casosPassados > antes.eu) lancar(true, eu.casosPassados >= eu.totalDeCasos);
    if (rival.casosPassados > antes.rival) lancar(false, rival.casosPassados >= rival.totalDeCasos);
    anteriores.current = { eu: eu.casosPassados, rival: rival.casosPassados };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `lancar` só lê refs
  }, [eu.casosPassados, rival.casosPassados, eu.totalDeCasos, rival.totalDeCasos]);

  return (
    <section className="arena-duelo" aria-label={`${eu.perfil.nome} contra ${rival.perfil.nome}`}>
      <div className="arena-placas">
        <Placa
          lado="eu" nome={eu.perfil.nome} vida={vidaRestante(rival)} bot={false}
          progresso={eu.totalDeCasos > 0 ? eu.casosPassados / eu.totalDeCasos : 0}
        />
        <Placa
          lado="rival" nome={rival.perfil.nome} vida={vidaRestante(eu)} bot={rival.perfil.ehBot}
          progresso={rival.totalDeCasos > 0 ? rival.casosPassados / rival.totalDeCasos : 0}
        />
      </div>
      <div className="arena-campo">
        <Lutador
          lado="eu" nome={eu.perfil.nome} vida={vidaRestante(rival)} bot={false}
          sofridos={rival.casosPassados} dados={eu.casosPassados} dano={danoPorGolpe(rival)}
          final={eu.totalDeCasos > 0 && eu.casosPassados >= eu.totalDeCasos}
        />
        <Lutador
          lado="rival" nome={rival.perfil.nome} vida={vidaRestante(eu)} bot={rival.perfil.ehBot}
          sofridos={eu.casosPassados} dados={rival.casosPassados} dano={danoPorGolpe(eu)}
          final={rival.totalDeCasos > 0 && rival.casosPassados >= rival.totalDeCasos}
        />
        <canvas ref={tela} className="arena-duelo-golpes" width={LARGURA * ESCALA} height={ALTURA * ESCALA} aria-hidden="true" />
      </div>
    </section>
  );
}
