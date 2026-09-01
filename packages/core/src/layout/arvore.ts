/**
 * Árvores: o móbile pendurado.
 *
 * Layout tidy de Reingold–Tilford via `d3-hierarchy` — usado **só para o
 * cálculo**, nunca para tocar o DOM. Quem desenha é o renderer.
 *
 * O detalhe que quase todo visualizador erra: numa árvore binária com um filho
 * só, o filho precisa ficar do **lado certo**. Um nó com apenas o filho direito
 * desenhado embaixo do pai ensina uma árvore que não existe. A correção é
 * clássica: fantasmas ocupam o lugar do filho ausente e somem no fim.
 */
import { hierarchy, tree as arvoreTidy } from 'd3-hierarchy';

import { METRICA, formatarValor, type SceneEdge, type SceneMarker, type SceneNode } from '../scene.js';
import type { GroupState, State } from '../state.js';
import { blocoVazio, nosDoGrupo, papelDoNo, ponteirosPara, type Bloco } from './comum.js';

const ESQUERDA = new Set(['left', 'l', 'esq', '0']);
const DIREITA = new Set(['right', 'r', 'dir', '1']);

interface NoDaArvore {
  readonly id: string;
  readonly fantasma: boolean;
  readonly filhos: NoDaArvore[];
}

const ESPACO_X = 76;
const ESPACO_Y = 84;

export function layoutDeArvore(estado: State, grupo: GroupState, largura: number): Bloco {
  const nos = nosDoGrupo(estado, grupo.id);
  if (nos.length === 0) return blocoVazio();

  const doGrupo = new Set(nos.map((no) => no.id));
  const filhos = new Map<string, { slot: string; to: string }[]>();
  const temPai = new Set<string>();

  for (const aresta of estado.edges.values()) {
    if (!doGrupo.has(aresta.from) || !doGrupo.has(aresta.to)) continue;
    if (aresta.slot === 'parent') continue;
    const lista = filhos.get(aresta.from) ?? [];
    lista.push({ slot: aresta.slot, to: aresta.to });
    filhos.set(aresta.from, lista);
    temPai.add(aresta.to);
  }

  const raizes = nos.filter((no) => !temPai.has(no.id)).map((no) => no.id);
  if (raizes.length === 0) return blocoVazio();

  const binaria = [...filhos.values()].every(
    (lista) =>
      lista.length <= 2 && lista.every(({ slot }) => ESQUERDA.has(slot) || DIREITA.has(slot)),
  );

  let contadorDeFantasmas = 0;

  const montar = (id: string, visitados: Set<string>): NoDaArvore => {
    if (visitados.has(id)) return { id, fantasma: false, filhos: [] };
    visitados.add(id);

    const lista = filhos.get(id) ?? [];
    if (!binaria) {
      return { id, fantasma: false, filhos: lista.map(({ to }) => montar(to, visitados)) };
    }

    const esquerdo = lista.find(({ slot }) => ESQUERDA.has(slot));
    const direito = lista.find(({ slot }) => DIREITA.has(slot));
    const resultado: NoDaArvore[] = [];

    if (esquerdo !== undefined || direito !== undefined) {
      resultado.push(
        esquerdo !== undefined
          ? montar(esquerdo.to, visitados)
          : { id: `fantasma:${contadorDeFantasmas++}`, fantasma: true, filhos: [] },
      );
      resultado.push(
        direito !== undefined
          ? montar(direito.to, visitados)
          : { id: `fantasma:${contadorDeFantasmas++}`, fantasma: true, filhos: [] },
      );
    }

    return { id, fantasma: false, filhos: resultado };
  };

  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  const markers: SceneMarker[] = [];
  const posicoes = new Map<string, { x: number; y: number }>();

  let deslocamentoX = METRICA.padding;
  let alturaMaxima = 0;

  for (const raiz of raizes) {
    const arvore = hierarchy<NoDaArvore>(montar(raiz, new Set()), (no) => no.filhos);
    arvoreTidy<NoDaArvore>().nodeSize([ESPACO_X, ESPACO_Y])(arvore);

    const xs = arvore.descendants().map((d) => d.x ?? 0);
    const minimoX = Math.min(...xs);
    const maximoX = Math.max(...xs);

    for (const d of arvore.descendants()) {
      if (d.data.fantasma) continue;
      const x = (d.x ?? 0) - minimoX + deslocamentoX;
      const y = (d.y ?? 0) + METRICA.padding;
      posicoes.set(d.data.id, { x, y });
      alturaMaxima = Math.max(alturaMaxima, y);
    }

    deslocamentoX += maximoX - minimoX + ESPACO_X;
  }

  for (const no of nos) {
    const posicao = posicoes.get(no.id);
    if (posicao === undefined) continue;

    nodes.push({
      id: no.id,
      x: posicao.x - METRICA.raioNo,
      y: posicao.y - METRICA.raioNo,
      w: METRICA.raioNo * 2,
      h: METRICA.raioNo * 2,
      value: formatarValor(no.value),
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

  for (const aresta of estado.edges.values()) {
    const de = posicoes.get(aresta.from);
    const para = posicoes.get(aresta.to);
    if (de === undefined || para === undefined) continue;

    edges.push({
      id: `${aresta.from}->${aresta.to}`,
      x1: de.x,
      y1: de.y + METRICA.raioNo,
      x2: para.x,
      y2: para.y - METRICA.raioNo,
      kind: 'tree',
      role: 'idle',
      ...(binaria ? {} : { label: aresta.slot }),
    });
  }

  return {
    nodes,
    edges,
    markers,
    width: Math.max(deslocamentoX + METRICA.padding, largura),
    height: alturaMaxima + METRICA.raioNo + METRICA.padding,
  };
}
