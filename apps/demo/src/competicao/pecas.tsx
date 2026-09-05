/**
 * Peças pequenas da competição: crachá de rank, barra de torre, cartão de
 * competidor, faixa de evento e o registro da partida.
 *
 * Regra que vale para todas: **número é monoespaçado**. Placar que dança de
 * largura a cada ponto é ruído no meio de uma disputa por meio segundo.
 */
import type { JSX } from 'react';
import { Sprite, BLOCO_CAINDO, BLOCO_INTEIRO, BLOCO_RACHADO, escudo, medalha } from '@cbleague/pixel';
import {
  conquistasDe,
  rankDoRating,
  type Competidor,
  type EventoAtivo,
  type LinhaDoLog,
  type PerfilDeJogador,
} from '@cbleague/compete';

export function RankBadge({
  rating,
  compacto = false,
}: {
  readonly rating: number;
  readonly compacto?: boolean;
}): JSX.Element {
  const rank = rankDoRating(rating);

  return (
    <span className="rank" data-faixa={rank.faixa.id} data-compacto={compacto ? 'sim' : 'nao'}>
      {/* Nove faixas, nove emblemas: o escudo distingue por forma antes de
          distinguir por cor. Quem nao separa ouro de platina pela cor separa
          pela estrela e pelas asas. */}
      <Sprite desenho={escudo(rank.faixa.id)} escala={compacto ? 1 : 2} />
      <span className="rank-texto">
        <span className="rank-rotulo">{rank.rotulo}</span>
        {!compacto && (
          <span className="rank-pontos">
            {rank.pontos} <abbr title="pontos de liga">PL</abbr> · {Math.round(rating)}
          </span>
        )}
      </span>
    </span>
  );
}

export function Avatar({ perfil }: { readonly perfil: PerfilDeJogador }): JSX.Element {
  return (
    <span
      className="avatar"
      data-bot={perfil.ehBot ? 'sim' : 'nao'}
      data-admin={perfil.admin === true ? 'sim' : 'nao'}
      aria-hidden="true"
    >
      {perfil.sigla}
    </span>
  );
}

/**
 * Fileira compacta de medalhas — as mais raras primeiro.
 *
 * Aparece do lado do nome em lista, onde não cabe explicação. O nome completo
 * vai no `title` e no rótulo acessível: um glifo sem nome não informa nada a
 * quem usa leitor de tela, e pouco a quem enxerga.
 */
export function Medalhas({
  perfil,
  limite = 3,
}: {
  readonly perfil: PerfilDeJogador;
  readonly limite?: number;
}): JSX.Element | null {
  const todas = conquistasDe(perfil);
  if (todas.length === 0) return null;

  const mostradas = limite > 0 ? todas.slice(0, limite) : todas;

  return (
    <span className="medalhas">
      {mostradas.map((conquista) => (
        <span
          key={conquista.id}
          className="medalha"
          data-raridade={conquista.raridade}
          data-cor={conquista.cor}
          title={`${conquista.nome} — ${conquista.descricao}`}
          aria-label={conquista.nome}
        >
          {/* A caixinha com borda colorida virava mosaico ao lado do nome. A
              medalha agora é objeto desenhado, e a raridade dá o material. */}
          <Sprite desenho={medalha(conquista.id, conquista.raridade)} escala={1} />
        </span>
      ))}
      {limite > 0 && todas.length > limite && (
        <span className="medalha medalha-resto">+{todas.length - limite}</span>
      )}
    </span>
  );
}

/**
 * A torre.
 *
 * Cada bloco é um elemento próprio para que a queda seja visível: quando o
 * adversário acerta, os blocos de cima **caem** em vez de a barra simplesmente
 * encolher. É a diferença entre sentir o golpe e ler um número menor.
 */
export function Torre({
  competidor,
  altura,
  destaque,
}: {
  readonly competidor: Competidor;
  readonly altura: number;
  readonly destaque?: boolean;
}): JSX.Element {
  const blocos = Array.from({ length: altura }, (_, i) => i);
  const perigo = competidor.blocos <= 3 && competidor.vivo;

  return (
    <div
      className="torre"
      data-viva={competidor.vivo ? 'sim' : 'nao'}
      data-perigo={perigo ? 'sim' : 'nao'}
      data-voce={destaque ? 'sim' : 'nao'}
    >
      <div className="torre-pilha">
        {blocos
          .slice()
          .reverse()
          .map((indice) => {
            const dePe = indice < competidor.blocos;
            const noTopo = indice === competidor.blocos - 1;
            return (
              <span
                key={indice}
                className="torre-bloco"
                data-de-pe={dePe ? 'sim' : 'nao'}
                data-topo={noTopo ? 'sim' : 'nao'}
                style={{ ['--indice' as string]: String(indice) }}
              >
                {/* O bloco do topo racha quando a torre esta perto de cair, e o
                    que ja caiu aparece partido. A distancia de uma partida o
                    jogador le a forma antes de ler a cor. */}
                {dePe && <Sprite desenho={perigo && noTopo ? BLOCO_RACHADO : BLOCO_INTEIRO} escala={2} />}
                {!dePe && noTopo === false && indice === competidor.blocos && (
                  <Sprite desenho={BLOCO_CAINDO} escala={2} />
                )}
              </span>
            );
          })}
      </div>

      <div className="torre-base">
        <Avatar perfil={competidor.perfil} />
        <span className="torre-nome">{competidor.perfil.nome}</span>
        <span className="torre-blocos">
          {competidor.vivo ? `${competidor.blocos}/${altura}` : 'caiu'}
        </span>
      </div>
      {competidor.escudo && <span className="torre-escudo">escudo ◫</span>}
    </div>
  );
}

export function CartaoDeCompetidor({
  competidor,
  lider,
  escondido,
  posicao,
}: {
  readonly competidor: Competidor;
  readonly lider: boolean;
  readonly escondido: boolean;
  readonly posicao: number;
}): JSX.Element {
  return (
    <div
      className="competidor"
      data-voce={competidor.perfil.ehBot ? 'nao' : 'sim'}
      data-lider={lider ? 'sim' : 'nao'}
      data-vivo={competidor.vivo ? 'sim' : 'nao'}
    >
      <span className="competidor-posicao">{posicao}º</span>
      <Avatar perfil={competidor.perfil} />
      <span className="competidor-identidade">
        <span className="competidor-nome">
          {competidor.perfil.nome}
          {competidor.perfil.ehBot && <span className="competidor-bot">bot</span>}
        </span>
        <RankBadge rating={competidor.perfil.rating.rating} compacto />
      </span>

      <span className="competidor-numeros">
        <span className="competidor-pontos">
          {escondido && competidor.perfil.ehBot ? '???' : competidor.pontos.toLocaleString('pt-BR')}
        </span>
        <span className="competidor-detalhe">
          {escondido && competidor.perfil.ehBot
            ? 'nevoeiro'
            : `${competidor.resolvidos} ok · ${competidor.erros} erro`}
        </span>
      </span>
    </div>
  );
}

export function FaixaDeEvento({ ativo }: { readonly ativo: EventoAtivo | null }): JSX.Element | null {
  if (ativo === null) return null;

  return (
    <div className="evento" data-cor={ativo.evento.cor} role="status">
      <span className="evento-glifo" aria-hidden="true">
        {ativo.evento.glifo}
      </span>
      <span className="evento-texto">
        <strong>{ativo.evento.nome}</strong>
        <span>{ativo.evento.descricao}</span>
      </span>
      <span className="evento-impacto" title="impacto no orçamento da partida">
        {'▮'.repeat(ativo.evento.impacto)}
      </span>
    </div>
  );
}

const ICONE_DO_LOG: Record<LinhaDoLog['tipo'], string> = {
  acerto: '✓',
  erro: '×',
  evento: '◆',
  ataque: '↯',
  eliminado: '☠',
  fim: '■',
  inicio: '▸',
};

export function Registro({ linhas }: { readonly linhas: readonly LinhaDoLog[] }): JSX.Element {
  const ultimas = linhas.slice(-9).reverse();

  return (
    <ol className="registro" aria-label="registro da partida">
      {ultimas.map((linha, i) => (
        <li key={`${linha.em}-${i}-${linha.texto}`} className="registro-linha" data-tipo={linha.tipo}>
          <span className="registro-tempo">{formatarTempo(linha.em)}</span>
          <span className="registro-icone" aria-hidden="true">
            {ICONE_DO_LOG[linha.tipo]}
          </span>
          <span className="registro-texto">
            {linha.autor !== undefined && <strong>{linha.autor} </strong>}
            {linha.texto}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function formatarTempo(segundos: number): string {
  const minutos = Math.floor(Math.max(0, segundos) / 60);
  const resto = Math.floor(Math.max(0, segundos) % 60);
  return `${String(minutos).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}
