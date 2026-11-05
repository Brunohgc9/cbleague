/**
 * Peças pequenas da competição: crachá de rank, barra de torre, cartão de
 * competidor, faixa de evento e o registro da partida.
 *
 * Regra que vale para todas: **número é monoespaçado**. Placar que dança de
 * largura a cada ponto é ruído no meio de uma disputa por meio segundo.
 */
import type { JSX } from 'react';
import { Sprite, BLOCO_CAINDO, BLOCO_INTEIRO, BLOCO_RACHADO, escudo, medalha } from '@cbleague/pixel';

import { EstruturaDoCompetidor } from './EstruturaDoCompetidor.js';
import {
  EVENTOS,
  conquistasDe,
  rankDoRating,
  type EstadoDoCompetidor,
  type EventoAtivo,
  type EventoDaPartida,
  type EventoPendente,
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
          /* `role="img"`: `aria-label` em `span` sem papel é proibido pela
             ARIA, e o axe acusa como violação séria. A medalha é uma imagem
             desenhada, então o papel certo existe — faltava declará-lo. */
          role="img"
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
  readonly competidor: EstadoDoCompetidor;
  readonly altura: number;
  readonly destaque?: boolean;
}): JSX.Element {
  const dePe = competidor.blocosDePe ?? 0;
  const blocos = Array.from({ length: altura }, (_, i) => i);
  const perigo = dePe <= 3 && competidor.vivo;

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
            const inteiro = indice < dePe;
            const noTopo = indice === dePe - 1;
            return (
              <span
                key={indice}
                className="torre-bloco"
                data-de-pe={inteiro ? 'sim' : 'nao'}
                data-topo={noTopo ? 'sim' : 'nao'}
                style={{ ['--indice' as string]: String(indice) }}
              >
                {/* O bloco do topo racha quando a torre esta perto de cair, e o
                    que ja caiu aparece partido. A distancia de uma partida o
                    jogador le a forma antes de ler a cor. */}
                {inteiro && <Sprite desenho={perigo && noTopo ? BLOCO_RACHADO : BLOCO_INTEIRO} escala={2} />}
                {!inteiro && indice === dePe && <Sprite desenho={BLOCO_CAINDO} escala={2} />}
              </span>
            );
          })}
      </div>

      <div className="torre-base">
        <Avatar perfil={competidor.perfil} />
        <span className="torre-nome">{competidor.perfil.nome}</span>
        <span className="torre-blocos">{competidor.vivo ? `${dePe}/${altura}` : 'caiu'}</span>
      </div>
    </div>
  );
}

/**
 * O cartão de um competidor — e o lugar onde o placar **se mexe**.
 *
 * A fileira de casos é o coração da SPEC-002: cada quadradinho é um caso de
 * teste, e ele acende quando passa. Um número subindo de 3 para 4 passa
 * desapercebido no meio de uma partida; quatro quadrados acesos de sete não.
 *
 * O que o cartão **não** mostra: a entrada do caso, o esperado, e o código.
 * Ele recebe contagem, e contagem é tudo que ele tem para mostrar.
 */
export function CartaoDeCompetidor({
  competidor,
  lider,
  escondido,
  posicao,
}: {
  readonly competidor: EstadoDoCompetidor;
  readonly lider: boolean;
  readonly escondido: boolean;
  readonly posicao: number;
}): JSX.Element {
  const oculto = escondido && competidor.perfil.ehBot;
  const casos = Array.from({ length: competidor.totalDeCasos }, (_, i) => i);

  return (
    <div
      className="competidor"
      data-voce={competidor.perfil.ehBot ? 'nao' : 'sim'}
      data-lider={lider ? 'sim' : 'nao'}
      data-vivo={competidor.vivo ? 'sim' : 'nao'}
      data-fechou={competidor.resolvidoEm !== null ? 'sim' : 'nao'}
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
          {oculto ? '?' : competidor.casosPassados}
          <small>/{competidor.totalDeCasos}</small>
        </span>
        <span
          className="competidor-casos"
          role="img"
          aria-label={
            oculto
              ? 'placar escondido pelo nevoeiro'
              : `${competidor.casosPassados} de ${competidor.totalDeCasos} casos passando`
          }
        >
          {casos.map((i) => (
            <span
              key={i}
              className="caso-pino"
              data-passou={!oculto && i < competidor.casosPassados ? 'sim' : 'nao'}
              data-oculto={oculto ? 'sim' : 'nao'}
            />
          ))}
        </span>
        <span className="competidor-detalhe">
          {oculto
            ? 'nevoeiro'
            : `${competidor.tentativas} ${competidor.tentativas === 1 ? 'submissão' : 'submissões'}`}
        </span>

        {/* O que ele está construindo. É a informação que transforma a derrota
            em aula — e some sozinha quando não há evidência. */}
        {!oculto && (
          <EstruturaDoCompetidor
            estrutura={competidor.estrutura}
            seu={!competidor.perfil.ehBot}
          />
        )}
      </span>
    </div>
  );
}

/**
 * O evento em curso — ou, nos 5s antes, o evento anunciado.
 *
 * O aviso existe para a pessoa poder reagir (submeter antes do congelamento,
 * guardar o caso para depois do escudo); um evento que cai sem aviso é sorte,
 * não decisão.
 */
export function FaixaDeEvento({
  ativo,
  anunciado = null,
  agora = 0,
  nomes,
}: {
  readonly ativo: EventoAtivo | null;
  readonly anunciado?: EventoPendente | null;
  readonly agora?: number;
  readonly nomes?: ReadonlyMap<string, string>;
}): JSX.Element | null {
  const mostrado = ativo ?? anunciado;
  if (mostrado === null) return null;

  const evento = mostrado.evento;
  const emBreve = ativo === null && anunciado !== null;
  const alvo = mostrado.alvo === null ? null : (nomes?.get(mostrado.alvo) ?? mostrado.alvo);
  const restam = emBreve ? Math.max(0, anunciado.comecaEm - agora) : 0;

  return (
    <div
      className="evento"
      data-cor={evento.cor}
      data-fase={emBreve ? 'aviso' : 'ativo'}
      role="status"
    >
      <span className="evento-glifo" aria-hidden="true">
        {evento.glifo}
      </span>
      <span className="evento-texto">
        <strong>
          {evento.nome}
          {emBreve && ` em ${restam}s`}
        </strong>
        <span>
          {evento.descricao}
          {alvo !== null && ` — alvo: ${alvo}`}
        </span>
      </span>
      <span className="evento-impacto" title="impacto no orçamento da partida">
        {'▮'.repeat(evento.impacto)}
      </span>
    </div>
  );
}

const ICONE_DO_EVENTO: Record<EventoDaPartida['tipo'], string> = {
  inicio: '▸',
  'caso-passou': '✓',
  submissao: '↵',
  'bloco-caiu': '↯',
  caiu: '☠',
  evento: '⚑',
  fim: '■',
};

/**
 * O registro lê o **mesmo** fluxo de eventos que o motor produz.
 *
 * Antes existia um `LinhaDoLog` separado, com um `texto` já escrito pelo motor.
 * Duas fontes para a mesma coisa é como o registro e o placar discordam: o
 * texto diz uma coisa, o número diz outra, e a pessoa não sabe em qual acreditar.
 * Agora o motor emite fato e a tela escreve a frase.
 */
export function Registro({
  eventos,
  nomes,
}: {
  readonly eventos: readonly EventoDaPartida[];
  /** id → nome, para o registro não repetir o id cru na tela. */
  readonly nomes: ReadonlyMap<string, string>;
}): JSX.Element {
  const frase = (evento: EventoDaPartida): string => {
    const quem = (id: string) => nomes.get(id) ?? id;

    switch (evento.tipo) {
      case 'inicio':
        return 'partida começou';
      case 'caso-passou':
        return `${quem(evento.quem)} passou o caso ${evento.indice} de ${evento.total}`;
      case 'submissao':
        return evento.avancou
          ? `${quem(evento.quem)} submeteu e avançou`
          : `${quem(evento.quem)} submeteu sem avançar`;
      case 'bloco-caiu':
        return `${quem(evento.quem)} perdeu um bloco — restam ${evento.restantes}`;
      case 'caiu':
        return `${quem(evento.quem)} ficou sem torre`;
      case 'evento': {
        const nome = EVENTOS.find((e) => e.id === evento.id)?.nome ?? evento.id;
        if (evento.fase === 'anunciado') return `${nome} a caminho`;
        return evento.fase === 'comecou' ? `${nome} começou` : `${nome} acabou`;
      }
      case 'fim':
        return `fim: ${evento.motivo}`;
    }
  };

  const ultimas = eventos.slice(-9).reverse();

  return (
    <ol className="registro" aria-label="registro da partida">
      {ultimas.map((evento, i) => (
        <li key={`${evento.em}-${i}-${evento.tipo}`} className="registro-linha" data-tipo={evento.tipo}>
          <span className="registro-tempo">{formatarTempo(evento.em)}</span>
          <span className="registro-icone" aria-hidden="true">
            {ICONE_DO_EVENTO[evento.tipo]}
          </span>
          <span className="registro-texto">{frase(evento)}</span>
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
