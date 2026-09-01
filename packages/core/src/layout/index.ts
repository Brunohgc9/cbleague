/**
 * O orquestrador de layout.
 *
 * Recebe o estado lógico e devolve a cena inteira. Cada grupo vira uma **banda**
 * horizontal, empilhada na ordem em que foi declarada; a recursão, quando
 * existe, ganha duas bandas automáticas (árvore e pilha) sem que o algoritmo
 * precise declarar nada.
 *
 * É aqui que se prova a tese da arquitetura: adicionar uma estrutura nova é
 * adicionar **uma função** neste arquivo. Nenhum algoritmo, nenhum renderer e
 * nenhum componente React sabe que ela existe.
 */
import type { SceneBand, SceneGraph, Viewport } from '../scene.js';
import { METRICA } from '../scene.js';
import type { State } from '../state.js';
import { deslocar, type Bloco } from './comum.js';
import { layoutDeArvore } from './arvore.js';
import { layoutDeGrafo } from './grafo.js';
import { layoutDaArvoreDeRecursao, layoutDaPilhaDeChamadas } from './recursao.js';
import {
  layoutDeFileira,
  layoutDeHashMap,
  layoutDeLista,
  layoutDeMatriz,
  layoutDePilha,
} from './sequencias.js';

export * from './comum.js';
export { layoutDeArvore } from './arvore.js';
export { layoutDeGrafo } from './grafo.js';
export { layoutDaArvoreDeRecursao, layoutDaPilhaDeChamadas } from './recursao.js';
export {
  layoutDeFileira,
  layoutDeHashMap,
  layoutDeLista,
  layoutDeMatriz,
  layoutDePilha,
} from './sequencias.js';

export function layoutDaCena(estado: State, viewport: Viewport): SceneGraph {
  const bandas: SceneBand[] = [];
  const blocos: Bloco[] = [];
  let y = 0;

  /**
   * Uma estrutura declarada **reserva** a faixa dela mesmo quando está vazia.
   *
   * Sem isso, uma pilha que enche e esvazia empurraria tudo que está abaixo
   * para cima e para baixo a cada passo, e a pessoa perderia de vista o array
   * que nem se mexeu. Espaço reservado é mais barato que reancorar o olhar.
   */
  const adicionar = (id: string, rotulo: string, bloco: Bloco, minimo = 0): void => {
    const altura = Math.max(bloco.height, minimo);
    if (altura === 0) return;
    blocos.push(deslocar(bloco, 0, y));
    bandas.push({ id, label: rotulo, y, h: altura });
    y += altura + METRICA.bandaGap;
  };

  const RESERVA = 48;

  for (const grupo of estado.groups.values()) {
    const rotulo = grupo.label ?? grupo.id;
    const largura = viewport.width;

    switch (grupo.kind) {
      case 'array':
      case 'queue':
        adicionar(grupo.id, rotulo, layoutDeFileira(estado, grupo, largura), RESERVA);
        break;
      case 'list':
        adicionar(grupo.id, rotulo, layoutDeLista(estado, grupo, largura), RESERVA);
        break;
      case 'stack':
        adicionar(grupo.id, rotulo, layoutDePilha(estado, grupo, largura), RESERVA);
        break;
      case 'tree':
        adicionar(grupo.id, rotulo, layoutDeArvore(estado, grupo, largura), RESERVA);
        break;
      case 'graph':
        adicionar(grupo.id, rotulo, layoutDeGrafo(estado, grupo, largura), RESERVA);
        break;
      case 'matrix':
        adicionar(grupo.id, rotulo, layoutDeMatriz(estado, grupo, largura), RESERVA);
        break;
      case 'hashmap':
        adicionar(grupo.id, rotulo, layoutDeHashMap(estado, grupo, largura), RESERVA);
        break;
      case 'callstack':
        // Declarado à mão: o algoritmo quer a pilha, mas os frames vêm de
        // push/pop como em qualquer outro. Nada de caminho especial.
        break;
    }
  }

  if (estado.frames.size > 0) {
    adicionar('recursao', 'árvore de recursão', layoutDaArvoreDeRecursao(estado, viewport.width));
    adicionar('pilha', 'pilha de chamadas', layoutDaPilhaDeChamadas(estado, viewport.width));
  }

  return {
    width: Math.max(viewport.width, ...blocos.map((b) => b.width), 1),
    height: Math.max(y - METRICA.bandaGap, 1),
    nodes: blocos.flatMap((b) => b.nodes),
    edges: blocos.flatMap((b) => b.edges),
    markers: blocos.flatMap((b) => b.markers),
    bands: bandas,
  };
}
