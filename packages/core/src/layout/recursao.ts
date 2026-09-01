/**
 * Recursão — a parte que quase nenhuma ferramenta mostra inteira.
 *
 * A literatura de ensino de recursão é consistente num ponto: as visualizações
 * existentes mostram a **ida** (pilha crescendo) e escondem a **volta** (o valor
 * subindo de volta pela árvore). É exatamente na volta que a pessoa se perde —
 * "e aí, o que essa chamada devolveu?".
 *
 * Aqui os mesmos dois eventos (`push`/`pop`) desenham três coisas ao mesmo
 * tempo:
 *
 * 1. **a pilha viva** — só os frames abertos, empilhados;
 * 2. **a árvore inteira** — inclusive os ramos já fechados, que continuam na
 *    tela em vez de sumirem;
 * 3. **o retorno** — cada frame fechado carrega o valor que devolveu.
 *
 * O eixo X é a ordem de criação, então a árvore **cresce para a direita e nunca
 * se reacomoda**: um nó que já foi desenhado não muda de lugar. Sem isso, cada
 * chamada nova embaralharia a tela e a pessoa perderia o fio.
 */
import { METRICA, formatarValor, type SceneEdge, type SceneMarker, type SceneNode } from '../scene.js';
import type { FrameState, State } from '../state.js';
import { blocoVazio, type Bloco } from './comum.js';

const PASSO_X = 92;
const PASSO_Y = 74;
const RAIO = 26;

function rotuloDoFrame(frame: FrameState): string {
  const args = frame.args.map((a) => formatarValor(a)).join(', ');
  return `${frame.fn}(${args})`;
}

/** Árvore de recursão: todos os frames que já existiram, com o retorno de cada. */
export function layoutDaArvoreDeRecursao(estado: State, largura: number): Bloco {
  const frames = [...estado.frames.values()].sort((a, b) => a.ordem - b.ordem);
  if (frames.length === 0) return blocoVazio();

  const filhos = new Map<string, FrameState[]>();
  const raizes: FrameState[] = [];

  for (const frame of frames) {
    if (frame.parent !== undefined && estado.frames.has(frame.parent)) {
      const lista = filhos.get(frame.parent) ?? [];
      lista.push(frame);
      filhos.set(frame.parent, lista);
    } else {
      raizes.push(frame);
    }
  }

  const x = new Map<string, number>();
  let proximaFolha = 0;

  const posicionar = (frame: FrameState): number => {
    const meus = filhos.get(frame.id) ?? [];
    if (meus.length === 0) {
      const posicao = proximaFolha++;
      x.set(frame.id, posicao);
      return posicao;
    }
    // Pai centralizado sobre os filhos: os filhos já colocados nunca se mexem,
    // só os ancestrais se ajustam conforme a recursão desce.
    const posicoes = meus.map(posicionar);
    const centro = (Math.min(...posicoes) + Math.max(...posicoes)) / 2;
    x.set(frame.id, centro);
    return centro;
  };

  for (const raiz of raizes) posicionar(raiz);

  const nodes: SceneNode[] = [];
  const markers: SceneMarker[] = [];
  const edges: SceneEdge[] = [];
  const noTopo = estado.stack.at(-1);

  for (const frame of frames) {
    const cx = METRICA.padding + (x.get(frame.id) ?? 0) * PASSO_X + RAIO;
    const cy = METRICA.padding + frame.depth * PASSO_Y + RAIO;

    nodes.push({
      id: `frame:${frame.id}`,
      x: cx - RAIO,
      y: cy - RAIO,
      w: RAIO * 2,
      h: RAIO * 2,
      value: frame.args.map((a) => formatarValor(a)).join(','),
      label: rotuloDoFrame(frame),
      role: frame.id === noTopo ? 'active' : frame.aberto ? 'frontier' : 'visited',
      shape: 'circle',
      group: 'recursao',
      depth: frame.depth,
      fechado: !frame.aberto,
    });

    if (!frame.aberto && frame.valor !== undefined) {
      markers.push({
        id: `ret:${frame.id}`,
        x: cx,
        y: cy + RAIO + 13,
        text: `↩ ${formatarValor(frame.valor)}`,
        kind: 'return',
        role: 'sorted',
      });
    }

    if (frame.parent !== undefined && x.has(frame.parent)) {
      const px = METRICA.padding + (x.get(frame.parent) ?? 0) * PASSO_X + RAIO;
      const py = METRICA.padding + ((estado.frames.get(frame.parent)?.depth ?? 0) * PASSO_Y) + RAIO;
      edges.push({
        id: `call:${frame.parent}->${frame.id}`,
        x1: px,
        y1: py + RAIO,
        x2: cx,
        y2: cy - RAIO,
        kind: 'call',
        role: frame.aberto ? 'active' : 'visited',
        directed: true,
      });
    }
  }

  const profundidadeMaxima = Math.max(...frames.map((f) => f.depth));
  return {
    nodes,
    edges,
    markers,
    width: Math.max(largura, METRICA.padding * 2 + proximaFolha * PASSO_X + RAIO * 2),
    height: METRICA.padding * 2 + (profundidadeMaxima + 1) * PASSO_Y,
  };
}

/** Pilha de chamadas: só o que está vivo agora, empilhado como cartas. */
export function layoutDaPilhaDeChamadas(estado: State, largura: number): Bloco {
  if (estado.stack.length === 0) return blocoVazio();

  const largurraDaCarta = Math.min(METRICA.cartaLargura + 60, largura - METRICA.padding * 2);
  const nodes: SceneNode[] = [];

  estado.stack.forEach((id, i) => {
    const frame = estado.frames.get(id);
    if (frame === undefined) return;

    nodes.push({
      id: `pilha:${id}`,
      x: METRICA.padding + frame.depth * 10,
      // O frame mais recente fica em cima — é a carta que acabou de cair.
      y: (estado.stack.length - 1 - i) * (METRICA.cartaAltura + METRICA.gap),
      w: largurraDaCarta - frame.depth * 10,
      h: METRICA.cartaAltura,
      value: rotuloDoFrame(frame),
      slot: `#${frame.depth}`,
      role: i === estado.stack.length - 1 ? 'active' : 'frontier',
      shape: 'card',
      group: 'pilha',
      depth: frame.depth,
    });
  });

  return {
    nodes,
    edges: [],
    markers: [],
    width: largurraDaCarta + METRICA.padding * 2,
    height: estado.stack.length * (METRICA.cartaAltura + METRICA.gap),
  };
}
