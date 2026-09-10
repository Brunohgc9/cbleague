/**
 * As seis linguagens do produto, e o esqueleto inicial de cada uma.
 *
 * ── Por que só o JavaScript tem visualização ao vivo ───────────────────────
 * A estrutura e a recursão saem da **instrumentação do fonte com acorn**
 * (ADR-011) rodando dentro do Web Worker do browser. Isso é um caminho de
 * JavaScript e de mais nenhuma: para as outras cinco a decisão D1 manda o
 * programa para o juiz do servidor, que devolve veredito — não trace. A tela
 * diz isso em voz alta em `BarraDeLinguagem`; esconder a diferença faria a
 * pessoa achar que escreveu C# errado quando o desenho não aparecesse.
 *
 * ── Por que o esqueleto é gerado, e não escrito à mão ──────────────────────
 * São 7 desafios × 6 linguagens = 42 assinaturas para manter em sincronia à
 * mão, e cada uma que divergisse do `funcao` do desafio viraria uma reprovação
 * inexplicável. Os tipos saem dos **casos de teste** — que são a única fonte
 * que já existe e que não pode mentir sobre a forma da entrada.
 */
import type { DesafioDeCodigo } from '@cbleague/compete';

export type IdDeLinguagem = 'csharp' | 'c' | 'cpp' | 'java' | 'python' | 'javascript';

export interface Linguagem {
  readonly id: IdDeLinguagem;
  readonly rotulo: string;
  /** Roda instrumentada no browser e alimenta estrutura, memória e pilha. */
  readonly instrumentavel: boolean;
}

const JAVASCRIPT: Linguagem = { id: 'javascript', rotulo: 'JavaScript', instrumentavel: true };

export const LINGUAGENS: readonly Linguagem[] = [
  { id: 'csharp', rotulo: 'C#', instrumentavel: false },
  { id: 'c', rotulo: 'C', instrumentavel: false },
  { id: 'cpp', rotulo: 'C++', instrumentavel: false },
  { id: 'java', rotulo: 'Java', instrumentavel: false },
  { id: 'python', rotulo: 'Python', instrumentavel: false },
  JAVASCRIPT,
];

/** JavaScript abre a página: é a única onde a tela inteira funciona. */
export const LINGUAGEM_PADRAO: IdDeLinguagem = JAVASCRIPT.id;

export function linguagemDe(id: IdDeLinguagem): Linguagem {
  return LINGUAGENS.find((l) => l.id === id) ?? JAVASCRIPT;
}

/* ── A forma de um valor de teste ─────────────────────────────────────────── */

type Base = 'inteiro' | 'decimal' | 'texto' | 'booleano' | 'opaco';

interface Forma {
  readonly base: Base;
  /** Quantas listas encaixadas: `0` escalar, `1` vetor, `2` matriz. */
  readonly listas: number;
}

const OPACO: Forma = { base: 'opaco', listas: 0 };

function formaDe(valor: unknown): Forma {
  if (Array.isArray(valor)) {
    const dentro = valor.length === 0 ? OPACO : formaDe(valor[0]);
    return { base: dentro.base, listas: dentro.listas + 1 };
  }
  if (typeof valor === 'string') return { base: 'texto', listas: 0 };
  if (typeof valor === 'boolean') return { base: 'booleano', listas: 0 };
  if (typeof valor === 'number') {
    return { base: Number.isInteger(valor) ? 'inteiro' : 'decimal', listas: 0 };
  }
  return OPACO;
}

/**
 * Junta a evidência de vários casos.
 *
 * Um caso com lista vazia (`[[]]`) não diz o tipo de dentro, e um caso com
 * `0` esconde que a função também recebe `2.5`. Vence quem sabe mais: maior
 * encaixe de listas, e `decimal` sobre `inteiro` porque `int` reprovaria um
 * caso legítimo enquanto `double` aceita os dois.
 */
function juntar(a: Forma, b: Forma): Forma {
  if (a.base === 'opaco') return b;
  if (b.base === 'opaco') return a;
  const base: Base = a.base === 'decimal' || b.base === 'decimal' ? decimalSePossivel(a, b) : a.base;
  return { base, listas: Math.max(a.listas, b.listas) };
}

function decimalSePossivel(a: Forma, b: Forma): Base {
  const numericos = ['inteiro', 'decimal'];
  return numericos.includes(a.base) && numericos.includes(b.base) ? 'decimal' : a.base;
}

/** Nomes dos parâmetros, lidos da assinatura em JS — a única que tem nome real. */
function parametrosDe(assinatura: string, quantos: number): readonly string[] {
  const casou = /\(([^)]*)\)/.exec(assinatura);
  const nomes = (casou?.[1] ?? '')
    .split(',')
    .map((n) => n.trim())
    .filter((n) => n !== '');
  return Array.from({ length: quantos }, (_, i) => nomes[i] ?? `arg${i + 1}`);
}

/** O comentário-guia que a assinatura em JS carrega, reaproveitado. */
function guiaDe(assinatura: string, prefixo: string): string {
  const corpo = assinatura.slice(assinatura.indexOf('{') + 1, assinatura.lastIndexOf('}'));
  return corpo
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha.startsWith('//'))
    .map((linha) => `${prefixo} ${linha.slice(2).trim()}`)
    .join('\n');
}

/* ── Tipos por linguagem ──────────────────────────────────────────────────── */

const ESCALAR: Readonly<Record<IdDeLinguagem, Readonly<Record<Base, string>>>> = {
  csharp: { inteiro: 'int', decimal: 'double', texto: 'string', booleano: 'bool', opaco: 'object' },
  c: { inteiro: 'int', decimal: 'double', texto: 'char*', booleano: 'int', opaco: 'void*' },
  cpp: { inteiro: 'int', decimal: 'double', texto: 'string', booleano: 'bool', opaco: 'void*' },
  java: { inteiro: 'int', decimal: 'double', texto: 'String', booleano: 'boolean', opaco: 'Object' },
  python: { inteiro: 'int', decimal: 'float', texto: 'str', booleano: 'bool', opaco: 'object' },
  javascript: { inteiro: '', decimal: '', texto: '', booleano: '', opaco: '' },
};

function tipoDe(id: IdDeLinguagem, forma: Forma): string {
  const base = ESCALAR[id][forma.base];
  if (id === 'python') {
    return Array.from({ length: forma.listas }).reduce<string>((t) => `list[${t}]`, base);
  }
  if (id === 'cpp') {
    return Array.from({ length: forma.listas }).reduce<string>((t) => `vector<${t}>`, base);
  }
  // C usa ponteiro; C# e Java usam colchete. Nos dois casos, um por encaixe.
  const sufixo = (id === 'c' ? '*' : '[]').repeat(forma.listas);
  return `${base}${sufixo}`;
}

/* ── O esqueleto ──────────────────────────────────────────────────────────── */

interface Assinatura {
  readonly nome: string;
  readonly retorno: string;
  readonly parametros: readonly string[];
  readonly guia: string;
}

function assinaturaDe(desafio: DesafioDeCodigo, id: IdDeLinguagem, prefixo: string): Assinatura {
  const aridade = desafio.casos[0]?.entrada.length ?? 0;
  const nomes = parametrosDe(desafio.assinatura, aridade);

  const formas = nomes.map((_, i) =>
    desafio.casos.reduce<Forma>((junta, caso) => juntar(junta, formaDe(caso.entrada[i])), OPACO),
  );
  const retorno = desafio.casos.reduce<Forma>((junta, caso) => juntar(junta, formaDe(caso.esperado)), OPACO);

  return {
    nome: desafio.funcao,
    retorno: tipoDe(id, retorno),
    parametros: nomes.map((nome, i) => ({ nome, tipo: tipoDe(id, formas[i] ?? OPACO) })).flatMap(
      // Em C um vetor não carrega o próprio tamanho: sem o parâmetro extra a
      // função não tem como percorrer nada, e o esqueleto começaria quebrado.
      ({ nome, tipo }) =>
        id === 'c' && tipo.endsWith('*')
          ? [`${tipo} ${nome}`, `int ${nome}Tamanho`]
          : [id === 'python' ? `${nome}: ${tipo}` : `${tipo} ${nome}`],
    ),
    guia: guiaDe(desafio.assinatura, prefixo),
  };
}

/** O que já vem escrito no editor quando a pessoa escolhe uma linguagem. */
export function esqueleto(desafio: DesafioDeCodigo, id: IdDeLinguagem): string {
  if (id === 'javascript') return desafio.assinatura;

  const prefixo = id === 'python' ? '#' : '//';
  const { nome, retorno, parametros, guia } = assinaturaDe(desafio, id, prefixo);
  const args = parametros.join(', ');

  if (id === 'python') {
    return `def ${nome}(${args}) -> ${retorno}:\n    ${guia || '# escreva a solução'}\n    pass\n`;
  }
  const corpo = `        ${guia || '// escreva a solução'}\n`;
  const corpoRaso = `    ${guia || '// escreva a solução'}\n`;

  if (id === 'csharp') {
    return `using System;\nusing System.Collections.Generic;\n\npublic class Solucao\n{\n    public ${retorno} ${nome}(${args})\n    {\n${corpo}    }\n}\n`;
  }
  if (id === 'java') {
    return `import java.util.*;\n\nclass Solucao {\n    public ${retorno} ${nome}(${args}) {\n${corpo}    }\n}\n`;
  }
  if (id === 'cpp') {
    return `#include <string>\n#include <vector>\nusing namespace std;\n\n${retorno} ${nome}(${args}) {\n${corpoRaso}}\n`;
  }
  return `#include <stdlib.h>\n#include <string.h>\n\n${retorno} ${nome}(${args}) {\n${corpoRaso}}\n`;
}
