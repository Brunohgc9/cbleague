/**
 * A prova de que a biblioteca é poliglota.
 *
 * Estes traces **não foram escritos por este repositório em TypeScript**: são
 * arquivos que saíram de um programa C# (`dotnet run`) e de um binário C
 * (`gcc`). O teste os lê do disco, reproduz do começo ao fim e desenha a cena —
 * exatamente o que o browser faz.
 *
 * Se este arquivo passar, a afirmação "funciona com qualquer linguagem" deixa
 * de ser slide e vira fato verificável no CI.
 *
 * Regerar os arquivos:
 *   dotnet run --project emitters/dotnet/CBLeague.Sample
 *   cd emitters/c && gcc -std=c99 -o exemplo exemplo.c && ./exemplo
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { layoutDaCena } from '../src/layout/index.js';
import { parseTrace } from '../src/protocol.js';
import { Timeline } from '../src/timeline.js';
import { descreverPasso } from '../src/descricao.js';

const PASTA = fileURLToPath(new URL('../../../emitters/traces/', import.meta.url));
const VIEWPORT = { width: 900, height: 600 };

const arquivos = existsSync(PASTA)
  ? readdirSync(PASTA).filter((nome) => nome.endsWith('.ndjson'))
  : [];

describe('traces produzidos por outras linguagens', () => {
  it('existem arquivos para testar', () => {
    // Falhar aqui significa que os emissores não rodaram — e uma promessa que
    // não é verificada é uma promessa que vai quebrar em silêncio.
    expect(arquivos.length).toBeGreaterThan(0);
  });

  it.each(arquivos)('%s: lê, reproduz e desenha', (nome) => {
    const trace = parseTrace(readFileSync(PASTA + nome, 'utf8'));

    expect(trace.warnings).toEqual([]);
    expect(trace.header.v).toBe(1);
    expect(trace.events.length).toBeGreaterThan(20);
    expect(['c', 'cpp', 'csharp', 'java', 'go', 'rust', 'python', 'js', 'ts']).toContain(
      trace.header.lang,
    );

    const linha = new Timeline(trace);
    for (let guarda = 0; guarda < 50; guarda++) {
      linha.seek(linha.length);
      if (!linha.blockedByPrediction) break;
      linha.responder(linha.predicaoPendente?.answer ?? 0);
    }
    expect(linha.index).toBe(linha.length);

    const cena = layoutDaCena(linha.state, VIEWPORT);
    expect(cena.nodes.length).toBeGreaterThan(0);
    for (const no of cena.nodes) {
      expect(Number.isFinite(no.x) && Number.isFinite(no.y)).toBe(true);
    }

    expect(descreverPasso(linha.state, linha.evento)).not.toBe('');
  });

  it('o C# resolve LeetCode 78 e a árvore de recursão fecha certinho', () => {
    const nome = arquivos.find((a) => a.includes('subsets'));
    expect(nome).toBeDefined();

    const linha = new Timeline(parseTrace(readFileSync(PASTA + (nome as string), 'utf8')));
    for (let guarda = 0; guarda < 50; guarda++) {
      linha.seek(linha.length);
      if (!linha.blockedByPrediction) break;
      linha.responder(linha.predicaoPendente?.answer ?? 0);
    }

    const estado = linha.state;
    const saida = [...estado.nodes.values()].filter((no) => no.group === 'saida');
    expect(saida).toHaveLength(8); // 2³

    expect(estado.stack).toEqual([]);
    expect(estado.frames.size).toBe(8);
    expect([...estado.frames.values()].every((f) => !f.aberto && f.valor !== undefined)).toBe(true);
  });

  it('o C ordena de verdade e a recursão do quicksort tem profundidade > 1', () => {
    const nome = arquivos.find((a) => a.includes('quicksort'));
    expect(nome).toBeDefined();

    const linha = new Timeline(parseTrace(readFileSync(PASTA + (nome as string), 'utf8')));
    for (let guarda = 0; guarda < 50; guarda++) {
      linha.seek(linha.length);
      if (!linha.blockedByPrediction) break;
      linha.responder(linha.predicaoPendente?.answer ?? 0);
    }

    const estado = linha.state;
    const valores = [...estado.nodes.values()]
      .filter((no) => no.group === 'a')
      .sort((x, y) => Number(x.slot) - Number(y.slot))
      .map((no) => no.value);

    expect(valores).toEqual([1, 2, 3, 4, 7, 8, 9]);
    expect(Math.max(...[...estado.frames.values()].map((f) => f.depth))).toBeGreaterThan(1);
    expect(estado.costs.get('comparações')).toBeGreaterThan(0);
    expect(estado.costs.get('trocas')).toBeGreaterThan(0);
  });

  it('C# e TypeScript falam o mesmo protocolo — os verbos usados são os mesmos', () => {
    const doCSharp = arquivos.find((a) => a.startsWith('csharp-bubble'));
    expect(doCSharp).toBeDefined();

    const verbos = new Set(
      parseTrace(readFileSync(PASTA + (doCSharp as string), 'utf8')).events.map((e) => e.e),
    );
    for (const esperado of ['group', 'node', 'cmp', 'swap', 'line', 'say', 'inv', 'cost', 'mark']) {
      expect({ verbo: esperado, presente: verbos.has(esperado as never) }).toEqual({
        verbo: esperado,
        presente: true,
      });
    }
  });
});
