/**
 * Sequências: array, lista ligada, pilha, fila, matriz e hash map.
 *
 * O detalhe que não é estética: **o índice fica fora, na trilha; o valor fica
 * dentro, no bloco.** Confundir índice com valor é o erro número um de quem
 * está aprendendo, e um layout que empilha os dois dentro da mesma caixa
 * ensina o erro.
 */
import { METRICA, formatarValor, type SceneEdge, type SceneMarker, type SceneNode } from '../scene.js';
import type { GroupState, State } from '../state.js';
import { blocoVazio, nosDoGrupo, papelDoNo, ponteirosPara, type Bloco } from './comum.js';

function larguraDaCelula(quantidade: number, disponivel: number): number {
  const bruta = (disponivel - METRICA.padding * 2 - METRICA.gap * (quantidade - 1)) / quantidade;
  return Math.max(METRICA.celulaMin, Math.min(METRICA.celula, bruta));
}

/** Array e fila: fileira de blocos numa trilha, com o índice gravado fora. */
export function layoutDeFileira(
  estado: State,
  grupo: GroupState,
  largura: number,
  horizontal = true,
): Bloco {
  const nos = nosDoGrupo(estado, grupo.id);
  if (nos.length === 0) return blocoVazio();

  const lado = larguraDaCelula(nos.length, largura);
  const passo = lado + METRICA.gap;
  const nodes: SceneNode[] = [];
  const markers: SceneMarker[] = [];

  nos.forEach((no, i) => {
    const x = horizontal ? METRICA.padding + i * passo : METRICA.padding;
    const y = horizontal ? METRICA.alturaDaTrilha : METRICA.alturaDaTrilha + i * passo;

    nodes.push({
      id: no.id,
      x,
      y,
      w: lado,
      h: lado,
      value: formatarValor(no.value),
      slot: no.slot ?? String(i),
      ...(no.label !== undefined ? { label: no.label } : {}),
      role: papelDoNo(no, estado.focus),
      shape: 'block',
      group: grupo.id,
    });

    const apontadores = ponteirosPara(estado, no.id);
    apontadores.forEach((nome, ordem) => {
      markers.push({
        id: `ptr:${nome}`,
        x: x + lado / 2,
        y: y + lado + 14 + ordem * 16,
        text: nome,
        kind: 'pointer',
        role: 'active',
      });
    });
  });

  const alturaDosPonteiros = markers.length > 0 ? 34 : 0;
  return {
    nodes,
    edges: [],
    markers,
    width: horizontal ? METRICA.padding * 2 + nos.length * passo : METRICA.padding * 2 + lado,
    height: horizontal
      ? METRICA.alturaDaTrilha + lado + alturaDosPonteiros + 8
      : METRICA.alturaDaTrilha + nos.length * passo + alturaDosPonteiros,
  };
}

/** Lista ligada: blocos soltos com cabos elásticos. `null` termina numa âncora. */
export function layoutDeLista(estado: State, grupo: GroupState, largura: number): Bloco {
  const base = layoutDeFileira(estado, grupo, largura);
  const porId = new Map(base.nodes.map((no) => [no.id, no]));
  const edges: SceneEdge[] = [];

  for (const aresta of estado.edges.values()) {
    const de = porId.get(aresta.from);
    const para = porId.get(aresta.to);
    if (de === undefined || para === undefined) continue;

    edges.push({
      id: `${aresta.from}->${aresta.to}:${aresta.slot}`,
      x1: de.x + de.w,
      y1: de.y + de.h / 2,
      x2: para.x,
      y2: para.y + para.h / 2,
      kind: 'link',
      role: 'idle',
      directed: true,
      ...(aresta.slot !== 'next' ? { label: aresta.slot } : {}),
    });
  }

  return { ...base, edges };
}

/** Pilha: cartas empilhadas. O topo é o que está mais acima e mais claro. */
export function layoutDePilha(estado: State, grupo: GroupState, largura: number): Bloco {
  const nos = nosDoGrupo(estado, grupo.id);
  if (nos.length === 0) return blocoVazio();

  const w = Math.min(METRICA.cartaLargura, largura - METRICA.padding * 2);
  const h = METRICA.cartaAltura;
  const nodes: SceneNode[] = nos.map((no, i) => ({
    id: no.id,
    x: METRICA.padding,
    // O primeiro empilhado fica embaixo: o topo da pilha é o último a chegar.
    y: (nos.length - 1 - i) * (h + METRICA.gap),
    w,
    h,
    value: formatarValor(no.value),
    ...(no.slot !== undefined ? { slot: no.slot } : {}),
    role: papelDoNo(no, estado.focus),
    shape: 'card',
    group: grupo.id,
  }));

  return {
    nodes,
    edges: [],
    markers: [
      {
        id: `${grupo.id}:topo`,
        x: METRICA.padding + w + 12,
        y: h / 2,
        text: 'topo',
        kind: 'pointer',
        role: 'active',
      },
    ],
    width: METRICA.padding * 2 + w + 60,
    height: nos.length * (h + METRICA.gap),
  };
}

/**
 * Matriz e programação dinâmica: grade que se preenche.
 * O slot é `linha,coluna`; sem isso, cai para `cols` do grupo.
 */
export function layoutDeMatriz(estado: State, grupo: GroupState, largura: number): Bloco {
  const nos = nosDoGrupo(estado, grupo.id);
  if (nos.length === 0) return blocoVazio();

  const colunas = grupo.cols ?? Math.ceil(Math.sqrt(nos.length));
  const lado = larguraDaCelula(Math.min(colunas, nos.length), largura);
  const passo = lado + METRICA.gap;

  const nodes: SceneNode[] = nos.map((no, i) => {
    const partes = (no.slot ?? '').split(',');
    const linha = partes.length === 2 ? Number(partes[0]) : Math.floor(i / colunas);
    const coluna = partes.length === 2 ? Number(partes[1]) : i % colunas;

    return {
      id: no.id,
      x: METRICA.padding + coluna * passo,
      y: METRICA.alturaDaTrilha + linha * passo,
      w: lado,
      h: lado,
      value: formatarValor(no.value),
      slot: no.slot ?? `${linha},${coluna}`,
      role: papelDoNo(no, estado.focus),
      shape: 'slot',
      group: grupo.id,
    };
  });

  const linhas = Math.max(...nodes.map((no) => (no.y - METRICA.alturaDaTrilha) / passo)) + 1;
  return {
    nodes,
    edges: [],
    markers: [],
    width: METRICA.padding * 2 + colunas * passo,
    height: METRICA.alturaDaTrilha + linhas * passo,
  };
}

/**
 * Hash map: painel de escaninhos. O slot é `balde:posição`, e duas coisas no
 * mesmo balde ficam visivelmente na mesma gaveta — que é a lição da colisão.
 */
export function layoutDeHashMap(estado: State, grupo: GroupState, largura: number): Bloco {
  const nos = nosDoGrupo(estado, grupo.id);
  if (nos.length === 0) return blocoVazio();

  const baldes = new Map<string, typeof nos>();
  for (const no of nos) {
    const balde = (no.slot ?? '0').split(':')[0] ?? '0';
    const lista = baldes.get(balde) ?? [];
    lista.push(no);
    baldes.set(balde, lista);
  }

  const chaves = [...baldes.keys()].sort((a, b) => Number(a) - Number(b));
  const lado = larguraDaCelula(chaves.length, largura);
  const passo = lado + METRICA.gap;
  const nodes: SceneNode[] = [];
  const markers: SceneMarker[] = [];

  chaves.forEach((balde, coluna) => {
    markers.push({
      id: `balde:${balde}`,
      x: METRICA.padding + coluna * passo + lado / 2,
      y: 12,
      text: balde,
      kind: 'note',
      role: 'idle',
    });

    (baldes.get(balde) ?? []).forEach((no, profundidade) => {
      nodes.push({
        id: no.id,
        x: METRICA.padding + coluna * passo,
        y: METRICA.alturaDaTrilha + profundidade * passo,
        w: lado,
        h: lado,
        value: formatarValor(no.value),
        ...(no.label !== undefined ? { slot: no.label } : {}),
        role: papelDoNo(no, estado.focus),
        shape: 'slot',
        group: grupo.id,
        depth: profundidade,
      });
    });
  });

  const maisFundo = Math.max(...[...baldes.values()].map((lista) => lista.length));
  return {
    nodes,
    edges: [],
    markers,
    width: METRICA.padding * 2 + chaves.length * passo,
    height: METRICA.alturaDaTrilha + maisFundo * passo,
  };
}
