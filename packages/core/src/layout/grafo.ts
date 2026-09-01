/**
 * Grafos: a constelação.
 *
 * `d3-force` roda **um número fixo de iterações, de forma síncrona**, e o
 * resultado é guardado em cache pela assinatura do grafo. Duas consequências
 * que importam mais do que parecem:
 *
 * 1. o layout é determinístico — o mesmo grafo cai sempre no mesmo lugar, então
 *    dois alunos vendo a mesma aula veem o mesmo desenho;
 * 2. os nós **não flutuam** entre um passo e outro. Um grafo que se reacomoda
 *    sozinho a cada passo destrói a permanência de objeto: a pessoa perde de
 *    vista qual nó era qual, que é justamente o que ela precisa acompanhar.
 */
import { forceCenter, forceLink, forceManyBody, forceSimulation, forceCollide } from 'd3-force';

import { METRICA, formatarValor, type SceneEdge, type SceneMarker, type SceneNode } from '../scene.js';
import type { GroupState, State } from '../state.js';
import { blocoVazio, nosDoGrupo, papelDoNo, ponteirosPara, type Bloco } from './comum.js';

interface NoDaSimulacao {
  id: string;
  x?: number;
  y?: number;
  fx?: number;
  fy?: number;
}

const ITERACOES = 320;
const cache = new Map<string, Map<string, { x: number; y: number }>>();

function calcularPosicoes(
  ids: readonly string[],
  arestas: readonly { from: string; to: string }[],
  largura: number,
  altura: number,
): Map<string, { x: number; y: number }> {
  const assinatura = `${largura}x${altura}|${ids.join(',')}|${arestas
    .map((a) => `${a.from}>${a.to}`)
    .sort()
    .join(',')}`;

  const guardado = cache.get(assinatura);
  if (guardado !== undefined) return guardado;

  const nos: NoDaSimulacao[] = ids.map((id) => ({ id }));
  const links = arestas.map((a) => ({ source: a.from, target: a.to }));

  const simulacao = forceSimulation(nos)
    .force('carga', forceManyBody().strength(-420))
    .force('centro', forceCenter(largura / 2, altura / 2))
    .force('colisao', forceCollide(METRICA.raioNo * 2))
    .force(
      'ligacao',
      forceLink(links)
        .id((no) => (no as NoDaSimulacao).id)
        .distance(110)
        .strength(0.7),
    )
    .stop();

  simulacao.tick(ITERACOES);

  const posicoes = new Map<string, { x: number; y: number }>();
  const margem = METRICA.raioNo + METRICA.padding;
  for (const no of nos) {
    posicoes.set(no.id, {
      x: Math.max(margem, Math.min(largura - margem, no.x ?? largura / 2)),
      y: Math.max(margem, Math.min(altura - margem, no.y ?? altura / 2)),
    });
  }

  cache.set(assinatura, posicoes);
  return posicoes;
}

export function layoutDeGrafo(
  estado: State,
  grupo: GroupState,
  largura: number,
  alturaSugerida = 320,
): Bloco {
  const nos = nosDoGrupo(estado, grupo.id);
  if (nos.length === 0) return blocoVazio();

  const doGrupo = new Set(nos.map((no) => no.id));
  const arestas = [...estado.edges.values()].filter(
    (a) => doGrupo.has(a.from) && doGrupo.has(a.to),
  );

  const posicoes = calcularPosicoes(
    nos.map((no) => no.id),
    arestas,
    largura,
    alturaSugerida,
  );

  const nodes: SceneNode[] = [];
  const markers: SceneMarker[] = [];

  for (const no of nos) {
    const posicao = posicoes.get(no.id) ?? { x: largura / 2, y: alturaSugerida / 2 };
    nodes.push({
      id: no.id,
      x: posicao.x - METRICA.raioNo,
      y: posicao.y - METRICA.raioNo,
      w: METRICA.raioNo * 2,
      h: METRICA.raioNo * 2,
      value: formatarValor(no.value ?? no.label),
      ...(no.label !== undefined ? { label: no.label } : {}),
      role: papelDoNo(no, estado.focus),
      shape: 'circle',
      group: grupo.id,
    });

    ponteirosPara(estado, no.id).forEach((nome, ordem) => {
      markers.push({
        id: `ptr:${nome}`,
        x: posicao.x,
        y: posicao.y - METRICA.raioNo - 10 - ordem * 14,
        text: nome,
        kind: 'pointer',
        role: 'active',
      });
    });
  }

  const edges: SceneEdge[] = arestas.map((aresta) => {
    const de = posicoes.get(aresta.from) ?? { x: 0, y: 0 };
    const para = posicoes.get(aresta.to) ?? { x: 0, y: 0 };
    return {
      id: `${aresta.from}->${aresta.to}`,
      x1: de.x,
      y1: de.y,
      x2: para.x,
      y2: para.y,
      kind: 'graph',
      role: 'idle',
      ...(/^\d+$/.test(aresta.slot) ? {} : { label: aresta.slot }),
    };
  });

  return {
    nodes,
    edges,
    markers,
    width: largura,
    height: alturaSugerida,
  };
}
