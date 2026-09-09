/**
 * O posicionamento.
 *
 * Recebe o resultado da inferência e devolve coordenadas. Uma regra manda em
 * tudo: **o mesmo grafo tem que sair sempre no mesmo lugar.** Layout que muda
 * de posição entre dois quadros faz a estrutura piscar enquanto a pessoa
 * digita, e aí ninguém acompanha o que está sendo construído.
 *
 * Por isso não há força, nem aleatório, nem semente: tudo é derivado de uma
 * ordem determinística — a ordem em que a busca em largura alcança os nós.
 *
 * ── Três desenhos, escolhidos pela forma ───────────────────────────────────
 * - **em camadas** — lista, árvore, DAG. A camada é a distância da fonte, e é
 *   a informação que essas três estruturas carregam: quem vem antes de quem.
 * - **em círculo** — grafo com ciclo. Sem fonte natural e sem hierarquia,
 *   qualquer tentativa de camada mente sobre a estrutura.
 * - **em grade** — matriz e sequência, que já são posição.
 */
import type { Aresta, Inferencia, Vertice } from '@cbleague/inferencia';

export interface Posicao {
  readonly id: string;
  readonly rotulo: string;
  readonly x: number;
  readonly y: number;
  /** Distância da fonte. A tela usa para escalonar a entrada dos nós. */
  readonly camada: number;
}

export interface Ligacao {
  readonly de: Posicao;
  readonly para: Posicao;
  readonly rotulo: string;
  /** Aponta para uma camada anterior ou igual — é a aresta que fecha o ciclo. */
  readonly deRetorno: boolean;
}

export interface Cena {
  readonly posicoes: readonly Posicao[];
  readonly ligacoes: readonly Ligacao[];
  readonly largura: number;
  readonly altura: number;
  readonly desenho: 'camadas' | 'circulo' | 'grade';
}

export const PASSO_X = 120;
export const PASSO_Y = 76;
export const MARGEM = 40;

const VAZIA: Cena = {
  posicoes: [],
  ligacoes: [],
  largura: 0,
  altura: 0,
  desenho: 'camadas',
};

/**
 * Camadas por busca em largura a partir das fontes.
 *
 * Fonte é nó de grau de entrada zero. Grafo sem fonte nenhuma — todo mundo é
 * apontado — começa pelo primeiro da lista, que é estável porque a ordem dos
 * vértices vem da ordem de descoberta na memória.
 */
function emCamadas(vertices: readonly Vertice[], arestas: readonly Aresta[]): Cena {
  const saida = new Map<string, string[]>();
  const entrada = new Map<string, number>();
  for (const v of vertices) {
    saida.set(v.id, []);
    entrada.set(v.id, 0);
  }
  for (const a of arestas) {
    saida.get(a.de)?.push(a.para);
    entrada.set(a.para, (entrada.get(a.para) ?? 0) + 1);
  }

  const camada = new Map<string, number>();
  const fontes = vertices.filter((v) => (entrada.get(v.id) ?? 0) === 0).map((v) => v.id);
  const inicio = fontes.length > 0 ? fontes : vertices.slice(0, 1).map((v) => v.id);

  const fila = [...inicio];
  for (const id of fila) camada.set(id, 0);

  while (fila.length > 0) {
    const atual = fila.shift();
    if (atual === undefined) break;
    const nivel = camada.get(atual) ?? 0;
    for (const vizinho of saida.get(atual) ?? []) {
      // Nó alcançado por vários caminhos fica na camada mais **profunda**:
      // é o que mantém toda aresta apontando para a frente num DAG.
      const atualDoVizinho = camada.get(vizinho);
      if (atualDoVizinho === undefined || atualDoVizinho < nivel + 1) {
        camada.set(vizinho, nivel + 1);
        fila.push(vizinho);
      }
    }
  }

  // Desconectado do resto entra numa camada própria, no fim.
  let sobra = Math.max(-1, ...camada.values()) + 1;
  for (const v of vertices) {
    if (!camada.has(v.id)) {
      camada.set(v.id, sobra);
      sobra += 1;
    }
  }

  const porCamada = new Map<number, Vertice[]>();
  for (const v of vertices) {
    const nivel = camada.get(v.id) ?? 0;
    porCamada.set(nivel, [...(porCamada.get(nivel) ?? []), v]);
  }

  const posicoes: Posicao[] = [];
  const alturaMaxima = Math.max(1, ...[...porCamada.values()].map((l) => l.length));

  for (const [nivel, linha] of porCamada) {
    linha.forEach((v, i) => {
      // Centraliza cada camada: uma raiz sozinha fica sobre os filhos, e não
      // encostada no topo.
      const deslocamento = (alturaMaxima - linha.length) / 2;
      posicoes.push({
        id: v.id,
        rotulo: v.rotulo,
        x: MARGEM + nivel * PASSO_X,
        y: MARGEM + (i + deslocamento) * PASSO_Y,
        camada: nivel,
      });
    });
  }

  return montar(posicoes, arestas, camada, 'camadas', porCamada.size, alturaMaxima);
}

/** Círculo, na ordem de descoberta. Determinístico e sem sobreposição. */
function emCirculo(vertices: readonly Vertice[], arestas: readonly Aresta[]): Cena {
  const n = vertices.length;
  const raio = Math.max(80, (n * PASSO_Y) / (2 * Math.PI));
  const centro = raio + MARGEM;

  const posicoes = vertices.map((v, i) => {
    // Começa no topo e anda no sentido horário: para três nós dá um triângulo
    // com a ponta para cima, que é como qualquer pessoa desenharia.
    const angulo = (i / n) * 2 * Math.PI - Math.PI / 2;
    return {
      id: v.id,
      rotulo: v.rotulo,
      x: centro + raio * Math.cos(angulo),
      y: centro + raio * Math.sin(angulo),
      camada: 0,
    };
  });

  const porId = new Map(posicoes.map((p) => [p.id, p]));
  const ligacoes: Ligacao[] = [];
  for (const a of arestas) {
    const de = porId.get(a.de);
    const para = porId.get(a.para);
    if (de === undefined || para === undefined) continue;
    ligacoes.push({ de, para, rotulo: a.porCampo, deRetorno: false });
  }

  return { posicoes, ligacoes, largura: centro * 2, altura: centro * 2, desenho: 'circulo' };
}

/** Grade: sequência é uma linha, matriz é o próprio retângulo. */
function emGrade(vertices: readonly Vertice[], colunas: number): Cena {
  const posicoes = vertices.map((v, i) => ({
    id: v.id,
    rotulo: v.rotulo,
    x: MARGEM + (i % colunas) * PASSO_Y,
    y: MARGEM + Math.floor(i / colunas) * PASSO_Y,
    camada: Math.floor(i / colunas),
  }));

  const linhas = Math.ceil(vertices.length / colunas);
  return {
    posicoes,
    ligacoes: [],
    largura: MARGEM * 2 + Math.min(colunas, vertices.length) * PASSO_Y,
    altura: MARGEM * 2 + linhas * PASSO_Y,
    desenho: 'grade',
  };
}

function montar(
  posicoes: readonly Posicao[],
  arestas: readonly Aresta[],
  camada: ReadonlyMap<string, number>,
  desenho: Cena['desenho'],
  colunas: number,
  linhas: number,
): Cena {
  const porId = new Map(posicoes.map((p) => [p.id, p]));
  const ligacoes: Ligacao[] = [];

  for (const a of arestas) {
    const de = porId.get(a.de);
    const para = porId.get(a.para);
    if (de === undefined || para === undefined) continue;
    ligacoes.push({
      de,
      para,
      rotulo: a.porCampo,
      // A aresta que não avança de camada é a que fecha o ciclo. A tela
      // desenha ela curva e em outra cor — é a informação, não um detalhe.
      deRetorno: (camada.get(a.para) ?? 0) <= (camada.get(a.de) ?? 0),
    });
  }

  return {
    posicoes,
    ligacoes,
    largura: MARGEM * 2 + Math.max(1, colunas) * PASSO_X,
    altura: MARGEM * 2 + Math.max(1, linhas) * PASSO_Y,
    desenho,
  };
}

/** Escolhe o desenho pela classe e posiciona. */
export function posicionar(inferencia: Inferencia): Cena {
  const { vertices, arestas, classe } = inferencia;
  if (vertices.length === 0) return VAZIA;

  if (classe === 'sequencia' || classe === 'mapa') return emGrade(vertices, vertices.length);
  if (classe === 'matriz') {
    // A raiz da matriz virou uma linha por vértice; a grade quadrada aproxima
    // o retângulo original sem precisar carregar a largura até aqui.
    const colunas = Math.max(1, Math.round(Math.sqrt(vertices.length)));
    return emGrade(vertices, colunas);
  }

  if (classe === 'grafo' || classe === 'lista-circular') {
    return emCirculo(vertices, arestas);
  }

  return emCamadas(vertices, arestas);
}
