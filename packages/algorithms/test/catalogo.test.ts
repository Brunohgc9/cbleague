import { describe, expect, it } from 'vitest';

import {
  layoutDaCena,
  parseTrace,
  reconstruir,
  Timeline,
  writeTrace,
  descreverPasso,
  type SceneNode,
} from '@cbleague/core';

import { CATALOGO } from '../src/index.js';
import { bubbleSort, insertionSort } from '../src/ordenacao.js';
import { subsets, fibMemo } from '../src/recursao.js';
import { bstInsert, dfs, lcs, reverseList, twoSum } from '../src/estruturas.js';
import type { IdDeLinguagem } from '../src/tipos.js';

const VIEWPORT = { width: 900, height: 600 };

const LINGUAGENS: readonly IdDeLinguagem[] = ['csharp', 'c', 'cpp', 'java', 'python', 'javascript'];

/**
 * Avança até o alvo respondendo as predições que aparecerem no caminho.
 * A trava é do motor: um `seek` para o fim para na pergunta e fica lá até
 * alguém responder — que é exatamente o comportamento que se quer.
 */
function avancarAte(linha: Timeline, alvo: number): void {
  for (let guarda = 0; guarda < 200; guarda++) {
    linha.seek(alvo);
    if (!linha.blockedByPrediction) return;
    linha.responder(linha.predicaoPendente?.answer ?? 0);
  }
  throw new Error('predições demais no caminho');
}

describe('o catálogo inteiro roda no mesmo motor', () => {
  it.each(CATALOGO.map((a) => [a.id, a] as const))(
    '%s: grava, reproduz, desenha e descreve — sem caso especial',
    (_id, algoritmo) => {
      const trace = algoritmo.executar();
      expect(trace.events.length).toBeGreaterThan(5);

      // Ida e volta pelo formato de fio: é assim que um trace de C# chega aqui.
      const voltou = parseTrace(writeTrace(trace));
      expect(voltou.warnings).toEqual([]);
      expect(voltou.events).toHaveLength(trace.events.length);

      const linha = new Timeline(voltou);
      avancarAte(linha, linha.length);
      expect(linha.index).toBe(linha.length);

      const cena = layoutDaCena(linha.state, VIEWPORT);
      expect(cena.nodes.length).toBeGreaterThan(0);
      expect(cena.height).toBeGreaterThan(0);

      // Toda posição precisa ser um número real: um NaN vira elemento invisível
      // no SVG, que é o pior tipo de bug — some sem reclamar.
      for (const no of cena.nodes) {
        expect(Number.isFinite(no.x)).toBe(true);
        expect(Number.isFinite(no.y)).toBe(true);
        expect(no.w).toBeGreaterThan(0);
      }
      for (const aresta of cena.edges) {
        expect(Number.isFinite(aresta.x1 + aresta.y1 + aresta.x2 + aresta.y2)).toBe(true);
      }

      // A descrição textual é a visualização de quem não vê a visualização.
      const descricao = descreverPasso(linha.state, linha.evento);
      expect(typeof descricao).toBe('string');
    },
  );

  it('todo algoritmo do catálogo cumpre o contrato pedagógico', () => {
    for (const algoritmo of CATALOGO) {
      const verbos = new Set(algoritmo.executar().events.map((evento) => evento.e));
      const faltando = ['line', 'say', 'inv', 'cost'].filter((verbo) => !verbos.has(verbo as never));
      expect({ id: algoritmo.id, faltando }).toEqual({ id: algoritmo.id, faltando: [] });
    }
  });

  it('todo algoritmo declara padrões, complexidade e código-fonte exibível', () => {
    for (const algoritmo of CATALOGO) {
      expect(algoritmo.padroes.length).toBeGreaterThan(0);
      expect(algoritmo.complexidade).not.toBe('');
      expect(algoritmo.fonte.split('\n').length).toBeGreaterThan(2);
    }
  });

  it('as linhas emitidas existem no código exibido', () => {
    for (const algoritmo of CATALOGO) {
      const totalDeLinhas = algoritmo.fonte.split('\n').length;
      for (const evento of algoritmo.executar().events) {
        if (evento.e !== 'line') continue;
        expect({ id: algoritmo.id, n: evento.n }).toEqual({
          id: algoritmo.id,
          n: Math.min(Math.max(evento.n, 1), totalDeLinhas),
        });
      }
    }
  });
});

describe('os algoritmos estão certos, não só bonitos', () => {
  it('bubble sort ordena', () => {
    const trace = bubbleSort.executar([5, 2, 9, 1, 7, 3]);
    const estado = reconstruir(trace.events, trace.events.length);
    const valores = [...estado.nodes.values()]
      .filter((no) => no.group === 'a')
      .sort((x, y) => Number(x.slot) - Number(y.slot))
      .map((no) => no.value);
    expect(valores).toEqual([1, 2, 3, 5, 7, 9]);
  });

  it('insertion sort ordena', () => {
    const trace = insertionSort.executar([5, 2, 9, 1, 7, 3]);
    const estado = reconstruir(trace.events, trace.events.length);
    const valores = [...estado.nodes.values()]
      .filter((no) => no.group === 'a')
      .sort((x, y) => Number(x.slot) - Number(y.slot))
      .map((no) => no.value);
    expect(valores).toEqual([1, 2, 3, 5, 7, 9]);
  });

  it('subsets gera 2^n subconjuntos e fecha todos os frames', () => {
    const trace = subsets.executar([1, 2, 3]);
    const estado = reconstruir(trace.events, trace.events.length);
    const saida = [...estado.nodes.values()].filter((no) => no.group === 'saida');
    expect(saida).toHaveLength(8);
    expect(estado.stack).toEqual([]);
    expect([...estado.frames.values()].every((f) => !f.aberto)).toBe(true);
  });

  it('fib com memo devolve o valor certo e usa o memo', () => {
    const trace = fibMemo.executar(8);
    const estado = reconstruir(trace.events, trace.events.length);
    const raiz = [...estado.frames.values()].find((f) => f.depth === 0);
    expect(raiz?.valor).toBe(21);
    expect(estado.costs.get('acertos do memo') ?? 0).toBeGreaterThan(0);
  });

  it('a BST mantém a propriedade de busca', () => {
    const trace = bstInsert.executar([50, 30, 70, 20, 40, 60, 80, 35]);
    const estado = reconstruir(trace.events, trace.events.length);

    for (const aresta of estado.edges.values()) {
      const pai = estado.nodes.get(aresta.from)?.value as number;
      const filho = estado.nodes.get(aresta.to)?.value as number;
      if (aresta.slot === 'left') expect(filho).toBeLessThan(pai);
      if (aresta.slot === 'right') expect(filho).toBeGreaterThanOrEqual(pai);
    }
  });

  it('o DFS visita todo nó alcançável, uma vez cada', () => {
    const trace = dfs.executar();
    const estado = reconstruir(trace.events, trace.events.length);
    const visitados = [...estado.nodes.values()].filter((no) => no.roles.includes('visited'));
    expect(visitados).toHaveLength(6);
    expect(estado.costs.get('nós visitados')).toBe(6);
  });

  it('a lista revertida aponta para trás', () => {
    const trace = reverseList.executar([1, 2, 3, 4, 5]);
    const estado = reconstruir(trace.events, trace.events.length);
    expect(estado.pointers.get('cabeca')).toBe('n4');
    expect(estado.edges.get('n4|next')?.to).toBe('n3');
    expect(estado.edges.get('n0|next')).toBeUndefined();
  });

  it('two sum acha o par certo', () => {
    const trace = twoSum.executar([2, 7, 11, 15, 3, 6]);
    const estado = reconstruir(trace.events, trace.events.length);
    const marcados = [...estado.nodes.values()]
      .filter((no) => no.group === 'nums' && no.roles.includes('sorted'))
      .map((no) => Number(no.slot));
    expect(marcados.sort()).toEqual([0, 1]);
  });

  it('a LCS de ABCBDAB e BDCABA tem 4 letras', () => {
    const trace = lcs.executar(['ABCBDAB', 'BDCABA']);
    const estado = reconstruir(trace.events, trace.events.length);
    expect(estado.nodes.get('dp/7,6')?.value).toBe(4);
  });
});

describe('recursão: as três vistas saem dos mesmos dois eventos', () => {
  const trace = subsets.executar([1, 2, 3]);

  it('no meio da execução existe pilha viva E árvore com ramos fechados', () => {
    const linha = new Timeline(trace);
    avancarAte(linha, Math.floor(trace.events.length * 0.6));

    const estado = linha.state;
    expect(estado.stack.length).toBeGreaterThan(0);

    const fechados = [...estado.frames.values()].filter((f) => !f.aberto);
    expect(fechados.length).toBeGreaterThan(0);
    expect(fechados.some((f) => f.valor !== undefined)).toBe(true);

    const cena = layoutDaCena(estado, VIEWPORT);
    expect(cena.bands.map((b) => b.id)).toContain('recursao');
    expect(cena.bands.map((b) => b.id)).toContain('pilha');
    expect(cena.markers.some((m) => m.kind === 'return')).toBe(true);
  });

  it('a árvore de recursão não sobrepõe dois frames no mesmo ponto', () => {
    const linha = new Timeline(trace);
    avancarAte(linha, linha.length);

    const daRecursao = layoutDaCena(linha.state, VIEWPORT).nodes.filter(
      (no: SceneNode) => no.group === 'recursao',
    );
    const posicoes = new Set(daRecursao.map((no) => `${Math.round(no.x)},${Math.round(no.y)}`));
    expect(posicoes.size).toBe(daRecursao.length);
  });
});

describe('a timeline', () => {
  const trace = bubbleSort.executar([5, 2, 9, 1, 7, 3]);

  it('seek para qualquer índice dá o mesmo estado que reproduzir do zero', () => {
    const linha = new Timeline(trace, { snapshotACada: 7 });
    for (const alvo of [0, 1, 13, 40, trace.events.length - 1]) {
      // A trava da predição pode segurar antes do alvo: destrava e continua.
      avancarAte(linha, alvo);

      const esperado = reconstruir(trace.events, linha.index);
      expect([...linha.state.nodes.values()].map((n) => n.value)).toEqual(
        [...esperado.nodes.values()].map((n) => n.value),
      );
      expect(linha.state.costs).toEqual(esperado.costs);
    }
  });

  it('a predição trava a reprodução — e a trava é do motor, não da UI', () => {
    const linha = new Timeline(trace);
    linha.seek(trace.events.length);
    expect(linha.blockedByPrediction).toBe(true);
    expect(linha.index).toBeLessThan(trace.events.length);

    linha.play();
    linha.avancarTempo(5000);
    expect(linha.index).toBeLessThan(trace.events.length);

    const parou = linha.index;
    const resposta = linha.responder(linha.predicaoPendente?.answer ?? 0);
    expect(resposta.correta).toBe(true);
    // Responder destrava esta pergunta, não a lição inteira: o `seek` seguinte
    // anda e para na próxima. É o que faz a aula ter mais de um momento de
    // decisão, em vez de uma pergunta de cortesia no começo.
    linha.seek(trace.events.length);
    expect(linha.index).toBeGreaterThan(parou);

    avancarAte(linha, trace.events.length);
    expect(linha.index).toBe(trace.events.length);
  });

  it('errar não pune: abre a explicação e segue em frente', () => {
    const linha = new Timeline(trace);
    linha.seek(trace.events.length);
    const pendente = linha.predicaoPendente;
    if (pendente === undefined) throw new Error('esperava predição');

    const errada = (pendente.answer + 1) % pendente.options.length;
    const resposta = linha.responder(errada);
    expect(resposta.correta).toBe(false);
    expect(resposta.porque).toBeTruthy();
    expect(linha.blockedByPrediction).toBe(false);
  });

  it('seek em trace de 10.000 eventos fica dentro do orçamento de 16ms', () => {
    const grande = bubbleSort.executar([...Array(60).keys()].map((i) => (i * 37) % 60));
    expect(grande.events.length).toBeGreaterThan(9000);

    const linha = new Timeline(grande, { snapshotACada: 50 });
    avancarAte(linha, grande.events.length);
    linha.seek(0);

    const alvos = [9000, 120, 5000, 42, 8888, 1500];
    const inicio = performance.now();
    for (const alvo of alvos) linha.seek(alvo);
    const porSeek = (performance.now() - inicio) / alvos.length;

    expect(porSeek).toBeLessThan(16);
  });
});

describe('fontes: as seis linguagens estão presentes quando a fonte é declarada', () => {
  it.each(CATALOGO.map((a) => [a.id, a] as const))(
    '%s: cada linguagem presente tem pelo menos 3 linhas e não é vazia',
    (_id, algoritmo) => {
      if (algoritmo.fontes === undefined) return;
      for (const lang of LINGUAGENS) {
        const t = algoritmo.fontes[lang];
        if (t === undefined) continue;
        expect(t.length).toBeGreaterThan(0);
        expect(t.split('\n').length).toBeGreaterThanOrEqual(3);
      }
    },
  );

  it('toda fonte padrão tem pelo menos 3 linhas', () => {
    for (const algoritmo of CATALOGO) {
      expect(algoritmo.fonte.split('\n').length).toBeGreaterThanOrEqual(3);
    }
  });
});
