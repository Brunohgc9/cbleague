/**
 * A inferência a partir do trace — o caminho de **todas** as linguagens.
 *
 * A instrumentação com `acorn` é um atalho para JavaScript: ela existe porque o
 * browser precisa responder enquanto a pessoa digita, e para isso o programa
 * tem que rodar ali mesmo. Fora do JavaScript esse atalho não existe, e nem
 * deveria — reescrever um parser para C#, C, C++, Java e Python seria cinco
 * projetos, cada um com os próprios erros sutis.
 *
 * O caminho certo já estava decidido na ADR-003: **o programa roda no juiz e
 * emite um trace.** E o trace já carrega, sem que ninguém tivesse planejado
 * isso, exatamente o que o classificador precisa:
 *
 * - `node` cria um vértice;
 * - `link` cria uma aresta, e o `slot` diz por qual campo;
 * - `unlink` e `drop` desfazem;
 * - `push` e `pop` são a pilha de chamadas, de onde sai a recursão.
 *
 * Então a inferência é a mesma para as seis linguagens. O que muda é de onde
 * vêm os vértices — e o classificador nunca soube disso.
 *
 * ── O que continua sendo diferente, e é honesto dizer ──────────────────────
 * Em JavaScript a estrutura aparece **enquanto se digita**, porque o programa
 * roda no browser. Nas outras, aparece **depois de rodar**, porque o programa
 * roda no juiz. É a diferença entre tempo real e um clique de distância, não
 * entre ter e não ter.
 */
import type { Trace, TraceEvent } from '@cbleague/core';

import { classificarGrafo, type Aresta, type Inferencia, type Vertice } from './forma.js';
import type { EventoDePilha } from './recursao.js';

/** Estado de um vértice enquanto o trace é percorrido. */
interface Ponto {
  readonly id: string;
  rotulo: string;
  vivo: boolean;
}

/** Chave de uma aresta: origem, destino e o campo que a criou. */
const chaveDaAresta = (de: string, para: string, campo: string): string =>
  `${de}${para}${campo}`;

function textoDoValor(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  if (typeof valor === 'string') return valor.length > 12 ? `${valor.slice(0, 11)}…` : valor;
  if (typeof valor === 'object') return '{…}';
  return String(valor);
}

/**
 * Reconstrói o grafo até um ponto do trace e classifica.
 *
 * `ate` permite pedir o estado de um instante qualquer — é o que faz a régua da
 * tela funcionar igual para trace de C# e para execução de JavaScript.
 */
export function inferirDoTrace(trace: Trace, ate = Number.POSITIVE_INFINITY): Inferencia {
  const pontos = new Map<string, Ponto>();
  const arestas = new Map<string, Aresta>();
  /**
   * Quantas arestas distintas saem do mesmo par (origem, campo).
   *
   * É a detecção de coleção sem ler nome nenhum: um campo que guarda **uma**
   * referência aparece uma vez por origem; uma lista de vizinhos aparece
   * várias. É a mesma pergunta que o caminho por heap responde olhando se o
   * valor do campo era um array — aqui ela é respondida pela contagem.
   */
  const usosPorCampo = new Map<string, Set<string>>();

  const limite = Math.min(ate, trace.events.length - 1);

  for (let i = 0; i <= limite; i += 1) {
    const evento = trace.events[i] as TraceEvent | undefined;
    if (evento === undefined) continue;

    if (evento.e === 'node') {
      const id = String(evento.id);
      pontos.set(id, {
        id,
        rotulo: evento.label ?? textoDoValor(evento.value) ?? id,
        vivo: true,
      });
      continue;
    }

    if (evento.e === 'set') {
      const ponto = pontos.get(String(evento.id));
      if (ponto !== undefined) ponto.rotulo = textoDoValor(evento.value);
      continue;
    }

    if (evento.e === 'drop') {
      const id = String(evento.id);
      const ponto = pontos.get(id);
      if (ponto !== undefined) ponto.vivo = false;
      // Aresta que sobra apontando para um nó morto viraria seta para o nada.
      for (const [chave, aresta] of arestas) {
        if (aresta.de === id || aresta.para === id) arestas.delete(chave);
      }
      continue;
    }

    if (evento.e === 'link') {
      const de = String(evento.from);
      const para = String(evento.to);
      const campo = evento.slot ?? '';
      const origem = `${de}${campo}`;
      const usos = usosPorCampo.get(origem) ?? new Set<string>();
      usos.add(para);
      usosPorCampo.set(origem, usos);
      arestas.set(chaveDaAresta(de, para, campo), {
        de,
        para,
        porCampo: campo,
        // Recalculado no fim: o segundo `link` do mesmo campo é que revela a
        // coleção, e ele pode vir muito depois do primeiro.
        viaColecao: false,
      });
      continue;
    }

    if (evento.e === 'unlink') {
      const de = String(evento.from);
      const campo = evento.slot ?? '';
      if (evento.to !== undefined) {
        arestas.delete(chaveDaAresta(de, String(evento.to), campo));
        continue;
      }
      // Sem destino, `unlink` corta tudo que sai daquele campo.
      for (const [chave, aresta] of arestas) {
        if (aresta.de === de && aresta.porCampo === campo) arestas.delete(chave);
      }
    }
  }

  const vertices: Vertice[] = [...pontos.values()]
    .filter((p) => p.vivo)
    .map((p) => ({ id: p.id, rotulo: p.rotulo === '' ? p.id : p.rotulo }));

  const vivos = new Set(vertices.map((v) => v.id));
  const finais: Aresta[] = [...arestas.values()]
    .filter((a) => vivos.has(a.de) && vivos.has(a.para))
    .map((a) => ({
      ...a,
      viaColecao: (usosPorCampo.get(`${a.de}${a.porCampo}`)?.size ?? 0) > 1,
    }));

  return classificarGrafo(vertices, finais, 'referencia');
}

/**
 * Os eventos de pilha do trace, no formato que a inferência de recursão espera.
 *
 * `push` e `pop` do protocolo são exatamente entrada e saída de quadro. A única
 * tradução necessária é a assinatura dos argumentos — e ela segue a mesma
 * disciplina do caminho por heap: **só argumento primitivo conta**. Dois
 * objetos diferentes resumidos como `{…}` fariam duas chamadas distintas
 * parecerem a mesma, e a tela acusaria desperdício onde não houve.
 */
export function eventosDePilhaDoTrace(trace: Trace): readonly EventoDePilha[] {
  const eventos: EventoDePilha[] = [];
  const nomePorQuadro = new Map<string, string>();

  for (const evento of trace.events) {
    if (evento.e === 'push') {
      const args = evento.args ?? [];
      const comparaveis = args.every((a) => a === null || typeof a !== 'object');
      nomePorQuadro.set(String(evento.frame), evento.fn);
      eventos.push({
        tipo: 'entra',
        funcao: evento.fn,
        argumentos: comparaveis ? args.map((a) => String(a)).join(',') : '',
        linha: evento.line ?? 0,
      });
      continue;
    }

    if (evento.e === 'pop') {
      const quadro = String(evento.frame);
      eventos.push({
        tipo: 'sai',
        // O `pop` só traz o id do quadro; o nome veio no `push` correspondente.
        funcao: nomePorQuadro.get(quadro) ?? '',
        argumentos: '',
        linha: 0,
      });
    }
  }

  return eventos;
}
