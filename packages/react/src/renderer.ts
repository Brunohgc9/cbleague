/**
 * O renderer SVG — imperativo de propósito.
 *
 * Ele **não** é um componente React. O React monta o `<svg>` uma vez e some; a
 * cada quadro quem mexe nos atributos é este arquivo, direto no DOM. É a única
 * forma honesta de manter 60fps com centenas de elementos: reconciliar uma
 * árvore React 60 vezes por segundo para mudar dois números de posição é gastar
 * o orçamento inteiro de frame com contabilidade.
 *
 * Regra do desenho: **nenhuma cor sai daqui escrita**. Todo valor visual é uma
 * custom property (`--tr-*`), então trocar o tema — ou encaixar a biblioteca no
 * design system de outra empresa — não passa por recompilar nada.
 */
import type { SceneEdge, SceneGraph, SceneMarker, SceneNode, VisualRole } from '@cbleague/core';

const NS = 'http://www.w3.org/2000/svg';

/** Traço de cada papel: a redundância que sobrevive ao daltonismo. */
const TRACEJADO: Partial<Record<VisualRole, string>> = {
  frontier: '6 4',
  candidate: '2 3',
  ghost: '3 5',
  window: '10 4',
};

function criar<K extends keyof SVGElementTagNameMap>(
  tag: K,
  atributos: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const elemento = document.createElementNS(NS, tag);
  for (const [chave, valor] of Object.entries(atributos)) {
    elemento.setAttribute(chave, String(valor));
  }
  return elemento;
}

function definir(elemento: Element, atributos: Record<string, string | number>): void {
  for (const [chave, valor] of Object.entries(atributos)) {
    const texto = String(valor);
    if (elemento.getAttribute(chave) !== texto) elemento.setAttribute(chave, texto);
  }
}

interface Desenhado {
  readonly g: SVGGElement;
  readonly corpo: SVGElement;
  /** As duas faixas do bisel: luz em cima e a esquerda, sombra embaixo e a direita. */
  readonly luz: SVGPathElement | null;
  readonly sombra: SVGPathElement | null;
  readonly valor: SVGTextElement;
  readonly slot: SVGTextElement | null;
  readonly selo: SVGPathElement | null;
  papel: VisualRole | null;
  forma: string;
}

export class RendererSvg {
  private readonly camadaDeBandas: SVGGElement;
  private readonly camadaDeArestas: SVGGElement;
  private readonly camadaDeNos: SVGGElement;
  private readonly camadaDeMarcas: SVGGElement;

  private readonly nos = new Map<string, Desenhado>();
  private readonly arestas = new Map<string, SVGGElement>();
  private readonly marcas = new Map<string, SVGGElement>();
  private readonly bandas = new Map<string, SVGGElement>();

  constructor(private readonly svg: SVGSVGElement) {
    svg.append(this.criarDefs());
    this.camadaDeBandas = criar('g', { class: 'cbleague-camada-bandas' });
    this.camadaDeArestas = criar('g', { class: 'cbleague-camada-arestas' });
    this.camadaDeNos = criar('g', { class: 'cbleague-camada-nos' });
    this.camadaDeMarcas = criar('g', { class: 'cbleague-camada-marcas' });
    svg.append(this.camadaDeBandas, this.camadaDeArestas, this.camadaDeNos, this.camadaDeMarcas);
  }

  private criarDefs(): SVGDefsElement {
    const defs = criar('defs');

    const seta = criar('marker', {
      id: 'cbleague-seta',
      viewBox: '0 0 10 10',
      refX: 9,
      refY: 5,
      markerWidth: 5,
      markerHeight: 5,
      orient: 'auto-start-reverse',
    });
    seta.append(criar('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: 'currentColor' }));

    // Hachura diagonal para erro: a segunda pista, além da cor.
    const hachura = criar('pattern', {
      id: 'cbleague-hachura',
      width: 6,
      height: 6,
      patternUnits: 'userSpaceOnUse',
      patternTransform: 'rotate(45)',
    });
    hachura.append(
      criar('rect', { width: 6, height: 6, fill: 'var(--tr-panel)' }),
      criar('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: 'var(--tr-error)', 'stroke-width': 3 }),
    );

    defs.append(seta, hachura);
    return defs;
  }

  desenhar(cena: SceneGraph): void {
    definir(this.svg, {
      viewBox: `0 0 ${Math.ceil(cena.width)} ${Math.ceil(cena.height)}`,
      'data-largura': Math.ceil(cena.width),
      'data-altura': Math.ceil(cena.height),
    });

    this.sincronizarBandas(cena);
    this.sincronizarArestas(cena);
    this.sincronizarNos(cena);
    this.sincronizarMarcas(cena);
  }

  private sincronizarBandas(cena: SceneGraph): void {
    const vistos = new Set<string>();

    for (const banda of cena.bands) {
      vistos.add(banda.id);
      let g = this.bandas.get(banda.id);

      if (g === undefined) {
        g = criar('g', { class: 'cbleague-banda' });
        const rotulo = criar('text', { class: 'cbleague-banda-rotulo', x: 4, y: 0 });
        rotulo.textContent = banda.label;
        const regua = criar('line', { class: 'cbleague-banda-regua', x1: 0, y1: 0, x2: 0, y2: 0 });
        g.append(regua, rotulo);
        this.camadaDeBandas.append(g);
        this.bandas.set(banda.id, g);
      }

      const rotulo = g.querySelector('.cbleague-banda-rotulo');
      const regua = g.querySelector('.cbleague-banda-regua');
      if (rotulo !== null) definir(rotulo, { x: 2, y: banda.y + 10 });
      if (regua !== null) {
        definir(regua, { x1: 0, y1: banda.y - 4, x2: cena.width, y2: banda.y - 4 });
      }
    }

    for (const [id, g] of this.bandas) {
      if (!vistos.has(id)) {
        g.remove();
        this.bandas.delete(id);
      }
    }
  }

  private sincronizarNos(cena: SceneGraph): void {
    const vistos = new Set<string>();

    for (const no of cena.nodes) {
      vistos.add(no.id);
      let desenhado = this.nos.get(no.id);

      if (desenhado === undefined || desenhado.forma !== no.shape) {
        desenhado?.g.remove();
        desenhado = this.criarNo(no);
        this.camadaDeNos.append(desenhado.g);
        this.nos.set(no.id, desenhado);
      }

      this.atualizarNo(desenhado, no);
    }

    for (const [id, desenhado] of this.nos) {
      if (!vistos.has(id)) {
        desenhado.g.remove();
        this.nos.delete(id);
      }
    }
  }

  private criarNo(no: SceneNode): Desenhado {
    const g = criar('g', { class: 'cbleague-no', 'data-id': no.id, 'data-forma': no.shape });

    /**
     * Canto reto, nao arredondado.
     *
     * O `rx: 4` que estava aqui era o vocabulário de outro produto. Terminal
     * tem canto reto, e pixel art tem canto reto por definição — não existe
     * arredondamento numa grade de pixels inteiros.
     */
    const corpo =
      no.shape === 'circle'
        ? criar('circle', { class: 'cbleague-no-corpo' })
        : criar('rect', { class: 'cbleague-no-corpo' });

    /**
     * O bisel de pixel art.
     *
     * Duas faixas em L: luz em cima e à esquerda, sombra embaixo e à direita.
     * É a **mesma convenção de iluminação** dos sprites de `@cbleague/pixel` —
     * luz vindo de cima e da esquerda, sempre —, e é o que faz a célula do
     * vetor parecer a mesma matéria que o escudo de rank e o bloco da torre,
     * em vez de um retângulo desenhado por outra pessoa.
     *
     * Só no bloco. Círculo é nó de grafo, e nó de grafo não é peça de jogo.
     */
    const luz = no.shape === 'circle' ? null : criar('path', { class: 'cbleague-no-luz' });
    const sombra = no.shape === 'circle' ? null : criar('path', { class: 'cbleague-no-sombra' });

    const valor = criar('text', { class: 'cbleague-no-valor', 'text-anchor': 'middle' });

    // O índice fica FORA do bloco, na trilha. Índice dentro da mesma caixa que
    // o valor é o erro nº 1 de quem está aprendendo — e um layout que junta os
    // dois ensina esse erro.
    const slot =
      no.slot !== undefined
        ? criar('text', { class: 'cbleague-no-slot', 'text-anchor': 'middle' })
        : null;

    // Selo de "concluído": a segunda pista do verde, para quem não vê verde.
    const selo = criar('path', { class: 'cbleague-no-selo', d: 'M0 0 l4 4 l7 -8' });

    // O bisel entra logo depois do corpo e antes do texto: ele e a superficie,
    // nao um enfeite por cima do valor.
    g.append(corpo);
    if (luz !== null && sombra !== null) g.append(luz, sombra);
    g.append(valor, selo);
    if (slot !== null) g.append(slot);

    return { g, corpo, luz, sombra, valor, slot, selo, papel: null, forma: no.shape };
  }

  private atualizarNo(desenhado: Desenhado, no: SceneNode): void {
    const { g, corpo, luz, sombra, valor, slot, selo } = desenhado;

    if (desenhado.papel !== no.role) {
      definir(g, { 'data-papel': no.role });
      definir(corpo, {
        'stroke-dasharray': TRACEJADO[no.role] ?? 'none',
      });
      desenhado.papel = no.role;
    }

    definir(g, { 'data-fechado': no.fechado === true ? 'sim' : 'nao' });

    if (no.shape === 'circle') {
      definir(corpo, { cx: no.x + no.w / 2, cy: no.y + no.h / 2, r: Math.max(2, no.w / 2) });
    } else {
      const w = Math.max(1, no.w);
      const h = Math.max(1, no.h);
      definir(corpo, { x: no.x, y: no.y, width: w, height: h });

      // A espessura acompanha a celula: 3px numa celula de 56 e a proporcao que
      // le como bisel; a mesma medida numa celula de 16 viraria borda grossa.
      const e = Math.max(2, Math.min(4, Math.round(Math.min(w, h) / 16)));
      const x = no.x;
      const y = no.y;

      // Dois "L" que se encaixam: o de cima-esquerda recebe a luz, o de
      // baixo-direita recebe a sombra. Juntos formam a moldura inteira, sem
      // sobrepor — é assim que um bloco de pixel art ganha volume sem gradiente.
      if (luz !== null) {
        definir(luz, {
          d: `M${x} ${y + h} L${x} ${y} L${x + w} ${y} L${x + w - e} ${y + e} L${x + e} ${y + e} L${x + e} ${y + h - e} Z`,
        });
      }
      if (sombra !== null) {
        definir(sombra, {
          d: `M${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} L${x + e} ${y + h - e} L${x + w - e} ${y + h - e} L${x + w - e} ${y + e} Z`,
        });
      }
    }

    const centroX = no.x + no.w / 2;
    const meio = no.y + no.h / 2;
    const tamanho = Math.min(18, Math.max(10, no.w / (Math.max(1, no.value.length) * 0.62)));

    definir(valor, { x: centroX, y: meio + tamanho * 0.35, 'font-size': tamanho });
    if (valor.textContent !== no.value) valor.textContent = no.value;

    if (slot !== null && no.slot !== undefined) {
      definir(slot, { x: centroX, y: no.y - 6 });
      if (slot.textContent !== no.slot) slot.textContent = no.slot;
    }

    if (selo !== null) {
      definir(selo, {
        transform: `translate(${no.x + no.w - 14} ${no.y + 9})`,
        opacity: no.role === 'sorted' || no.role === 'path' ? 1 : 0,
      });
    }

    if (no.label !== undefined) definir(g, { 'data-rotulo': no.label });
  }

  private sincronizarArestas(cena: SceneGraph): void {
    const vistos = new Set<string>();

    for (const aresta of cena.edges) {
      vistos.add(aresta.id);
      let g = this.arestas.get(aresta.id);

      if (g === undefined) {
        g = criar('g', { class: 'cbleague-aresta' });
        g.append(criar('path', { class: 'cbleague-aresta-linha' }));
        const rotulo = criar('text', { class: 'cbleague-aresta-rotulo', 'text-anchor': 'middle' });
        g.append(rotulo);
        this.camadaDeArestas.append(g);
        this.arestas.set(aresta.id, g);
      }

      this.atualizarAresta(g, aresta);
    }

    for (const [id, g] of this.arestas) {
      if (!vistos.has(id)) {
        g.remove();
        this.arestas.delete(id);
      }
    }
  }

  private atualizarAresta(g: SVGGElement, aresta: SceneEdge): void {
    definir(g, { 'data-papel': aresta.role, 'data-tipo': aresta.kind });

    const linha = g.querySelector('.cbleague-aresta-linha');
    if (linha !== null) {
      // Curva suave para ligação e chamada; reta para grafo, onde a curva
      // atrapalharia a leitura de quem se conecta com quem.
      const dx = aresta.x2 - aresta.x1;
      const dy = aresta.y2 - aresta.y1;
      const d =
        aresta.kind === 'graph'
          ? `M ${aresta.x1} ${aresta.y1} L ${aresta.x2} ${aresta.y2}`
          : `M ${aresta.x1} ${aresta.y1} C ${aresta.x1 + dx * 0.25} ${aresta.y1 + dy * 0.5}, ${
              aresta.x2 - dx * 0.25
            } ${aresta.y2 - dy * 0.5}, ${aresta.x2} ${aresta.y2}`;

      definir(linha, { d });
      if (aresta.directed === true) linha.setAttribute('marker-end', 'url(#cbleague-seta)');
      else linha.removeAttribute('marker-end');
    }

    const rotulo = g.querySelector('.cbleague-aresta-rotulo');
    if (rotulo !== null) {
      const texto = aresta.label ?? '';
      if (rotulo.textContent !== texto) rotulo.textContent = texto;
      definir(rotulo, {
        x: (aresta.x1 + aresta.x2) / 2,
        y: (aresta.y1 + aresta.y2) / 2 - 4,
        opacity: texto === '' ? 0 : 1,
      });
    }
  }

  private sincronizarMarcas(cena: SceneGraph): void {
    const vistos = new Set<string>();

    for (const marca of cena.markers) {
      vistos.add(marca.id);
      let g = this.marcas.get(marca.id);

      if (g === undefined) {
        g = this.criarMarca(marca);
        this.camadaDeMarcas.append(g);
        this.marcas.set(marca.id, g);
      }

      definir(g, { 'data-papel': marca.role, 'data-tipo': marca.kind });
      definir(g, { transform: `translate(${marca.x} ${marca.y})` });

      const texto = g.querySelector('text');
      if (texto !== null && texto.textContent !== marca.text) texto.textContent = marca.text;
    }

    for (const [id, g] of this.marcas) {
      if (!vistos.has(id)) {
        g.remove();
        this.marcas.delete(id);
      }
    }
  }

  private criarMarca(marca: SceneMarker): SVGGElement {
    const g = criar('g', { class: 'cbleague-marca' });

    if (marca.kind === 'pointer') {
      // Seta com nome, presa embaixo do elemento: o ponteiro é um objeto na
      // cena, não um texto solto na lateral.
      g.append(criar('path', { class: 'cbleague-marca-seta', d: 'M0 -9 l-5 8 l10 0 z' }));
    }

    const texto = criar('text', { class: 'cbleague-marca-texto', 'text-anchor': 'middle', y: 12 });
    texto.textContent = marca.text;
    g.append(texto);
    return g;
  }

  destruir(): void {
    this.nos.clear();
    this.arestas.clear();
    this.marcas.clear();
    this.bandas.clear();
    this.svg.replaceChildren();
  }
}
