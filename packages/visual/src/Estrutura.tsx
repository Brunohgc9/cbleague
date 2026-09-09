/**
 * O desenho da estrutura inferida.
 *
 * Recebe o resultado da inferência e desenha. Não sabe o que é um grafo, uma
 * árvore ou uma lista — sabe desenhar vértices e arestas, e a classe só decide
 * o **arranjo** e o rótulo. É por isso que uma classe nova não exige um
 * componente novo.
 *
 * ── O que a pesquisa de UI de jogo mudou aqui ──────────────────────────────
 * Duas coisas, e as duas são informação, não enfeite:
 *
 * 1. **O selo da classe é HUD não-diegético** — na taxonomia de Fagerholt &
 *    Lorentzon, informação que existe para quem joga e não para o mundo do
 *    jogo. Fica fora da cena, canto superior, e nunca sobre um nó.
 * 2. **A entrada é escalonada por camada** — antecipação e continuidade, de
 *    "Juice it or lose it". O nó não aparece: ele **chega**, e a ordem de
 *    chegada é a ordem em que a estrutura foi construída. Um fade uniforme
 *    mostraria o resultado; o escalonamento mostra o processo.
 *
 * Quem pediu menos movimento recebe tudo de uma vez, sem perder nada.
 */
import type { CSSProperties, JSX } from 'react';
import type { Inferencia } from '@cbleague/inferencia';

import { posicionar, type Cena, type Ligacao, type Posicao } from './layout.js';

/** Nome de exibição por classe. O `porque` da inferência vai junto. */
const NOME: Readonly<Record<string, string>> = {
  sequencia: 'sequência',
  matriz: 'matriz',
  mapa: 'mapa',
  lista: 'lista ligada',
  'lista-dupla': 'lista duplamente ligada',
  'lista-circular': 'lista circular',
  'arvore-binaria': 'árvore binária',
  arvore: 'árvore',
  dag: 'DAG',
  grafo: 'grafo',
  indeterminada: 'ainda sem forma',
};

/** Papel semântico por classe — a cor do produto, não uma cor nova. */
const PAPEL: Readonly<Record<string, string>> = {
  sequencia: 'read',
  matriz: 'window',
  mapa: 'candidate',
  lista: 'read',
  'lista-dupla': 'read',
  'lista-circular': 'write',
  'arvore-binaria': 'sorted',
  arvore: 'sorted',
  dag: 'visited',
  grafo: 'pivot',
  indeterminada: 'idle',
};

export interface EstruturaProps {
  readonly inferencia: Inferencia;
  /** Ids a destacar — o passo atual da execução toca estes nós. */
  readonly ativos?: readonly string[];
  readonly className?: string;
}

export function Estrutura({ inferencia, ativos = [], className }: EstruturaProps): JSX.Element {
  const cena = posicionar(inferencia);
  const acesos = new Set(ativos);
  // Abaixo de 0,5 a evidência não sustenta o nome. O desenho aparece igual; o
  // selo é que muda de tom e passa a dizer "ainda não dá para afirmar".
  const afirma = inferencia.confianca >= 0.5;

  if (cena.posicoes.length === 0) {
    return (
      <div className={`estrutura estrutura-vazia ${className ?? ''}`}>
        <p className="estrutura-nada">
          nada na memória ainda — escreva algo que construa uma estrutura
        </p>
      </div>
    );
  }

  return (
    <div className={`estrutura ${className ?? ''}`} data-papel={PAPEL[inferencia.classe] ?? 'idle'}>
      <header className="estrutura-selo">
        <span className="estrutura-classe" data-afirma={afirma ? 'sim' : 'nao'}>
          {afirma ? NOME[inferencia.classe] : 'forma indefinida'}
        </span>
        <span className="estrutura-confianca" title="confiança da inferência">
          {Math.round(inferencia.confianca * 100)}%
        </span>
        <span className="estrutura-porque">{inferencia.porque}</span>
      </header>

      <div className="estrutura-palco">
        <svg
          viewBox={`0 0 ${cena.largura} ${cena.altura}`}
          width={cena.largura}
          height={cena.altura}
          className="estrutura-svg"
          role="img"
          aria-label={`${NOME[inferencia.classe]}: ${inferencia.metricas.nos} nós e ${inferencia.metricas.arestas} ligações`}
        >
          <defs>
            <marker
              id="ponta"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 8 4 L 0 8 z" fill="currentColor" />
            </marker>
          </defs>

          <g className="estrutura-ligacoes">
            {cena.ligacoes.map((l, i) => (
              <Seta key={`${l.de.id}-${l.para.id}-${l.rotulo}-${i}`} ligacao={l} redonda={cena.desenho === 'circulo'} />
            ))}
          </g>

          <g className="estrutura-nos">
            {cena.posicoes.map((p) => (
              <No key={p.id} posicao={p} redondo={cena.desenho === 'circulo'} aceso={acesos.has(p.id)} />
            ))}
          </g>
        </svg>
      </div>

      <footer className="estrutura-medidas">
        <Medida rotulo="nós" valor={inferencia.metricas.nos} />
        <Medida rotulo="ligações" valor={inferencia.metricas.arestas} />
        <Medida rotulo="ciclo" valor={inferencia.metricas.temCiclo ? 'sim' : 'não'} />
        <Medida rotulo="entrada máx" valor={inferencia.metricas.maxGrauDeEntrada} />
      </footer>
    </div>
  );
}

function Medida({ rotulo, valor }: { rotulo: string; valor: string | number }): JSX.Element {
  return (
    <span className="estrutura-medida">
      <span className="estrutura-medida-rotulo">{rotulo}</span>
      <span className="estrutura-medida-valor">{valor}</span>
    </span>
  );
}

const RAIO = 22;
const LARGURA_CAIXA = 64;
const ALTURA_CAIXA = 30;

function No({
  posicao,
  redondo,
  aceso,
}: {
  posicao: Posicao;
  redondo: boolean;
  aceso: boolean;
}): JSX.Element {
  // O atraso por camada é o que faz a estrutura chegar em ondas, na ordem em
  // que ela foi construída. É a mesma ideia de antecipação de animação de jogo.
  const estilo = { '--camada': String(posicao.camada) } as CSSProperties;

  return (
    <g
      className="estrutura-no"
      data-aceso={aceso ? 'sim' : 'nao'}
      style={estilo}
      transform={`translate(${posicao.x} ${posicao.y})`}
    >
      {redondo ? (
        <circle r={RAIO} className="estrutura-no-forma" />
      ) : (
        <rect
          x={-LARGURA_CAIXA / 2}
          y={-ALTURA_CAIXA / 2}
          width={LARGURA_CAIXA}
          height={ALTURA_CAIXA}
          className="estrutura-no-forma"
        />
      )}
      <text className="estrutura-no-texto" textAnchor="middle" dominantBaseline="central">
        {posicao.rotulo.length > 8 ? `${posicao.rotulo.slice(0, 7)}…` : posicao.rotulo}
      </text>
    </g>
  );
}

function Seta({ ligacao, redonda }: { ligacao: Ligacao; redonda: boolean }): JSX.Element {
  const { de, para } = ligacao;
  const dx = para.x - de.x;
  const dy = para.y - de.y;
  const dist = Math.hypot(dx, dy) || 1;
  const margem = redonda ? RAIO + 4 : LARGURA_CAIXA / 2 + 4;

  // Encurta nas duas pontas para a seta encostar na borda do nó, e não no
  // centro dele — seta enfiada dentro da caixa não mostra direção.
  const x1 = de.x + (dx / dist) * margem;
  const y1 = de.y + (dy / dist) * margem;
  const x2 = para.x - (dx / dist) * margem;
  const y2 = para.y - (dy / dist) * margem;

  // Aresta de retorno arqueia para não passar por cima dos nós do caminho.
  const curvatura = ligacao.deRetorno ? 0.35 : 0;
  const cx = (x1 + x2) / 2 - dy * curvatura;
  const cy = (y1 + y2) / 2 + dx * curvatura;

  return (
    <g className="estrutura-ligacao" data-retorno={ligacao.deRetorno ? 'sim' : 'nao'}>
      <path
        d={curvatura === 0 ? `M ${x1} ${y1} L ${x2} ${y2}` : `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
        className="estrutura-ligacao-traco"
        markerEnd="url(#ponta)"
      />
    </g>
  );
}

/** Reexportado para quem quiser posicionar sem desenhar. */
export type { Cena };
