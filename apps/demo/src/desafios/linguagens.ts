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
 * ── O esqueleto é o contrato com o juiz ────────────────────────────────────
 * O que vem pronto no editor é exatamente o que o juiz chama: o `main` que a
 * API monta em volta do código (`apps/api/.../Juiz/Harness*.cs`) sai dos mesmos
 * tipos declarados no desafio (`parametros`, `retorno`). Mudar a forma de um
 * esqueleto aqui sem mudar o harness lá é reprovar toda solução certa naquela
 * linguagem — por isso a convenção de cada uma está escrita abaixo, uma vez.
 */
import type { DesafioDeCodigo, TipoDeValor } from '@cbleague/compete';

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

/* ── Tipos por linguagem ──────────────────────────────────────────────────── */

type Escalar = 'int' | 'double' | 'bool' | 'string';
type Compilada = Exclude<IdDeLinguagem, 'javascript'>;

const ESCALAR: Readonly<Record<Compilada, Readonly<Record<Escalar, string>>>> = {
  csharp: { int: 'int', double: 'double', bool: 'bool', string: 'string' },
  java: { int: 'int', double: 'double', bool: 'boolean', string: 'String' },
  cpp: { int: 'int', double: 'double', bool: 'bool', string: 'string' },
  c: { int: 'int', double: 'double', bool: 'bool', string: 'char*' },
  python: { int: 'int', double: 'float', bool: 'bool', string: 'str' },
};

function partes(tipo: TipoDeValor): { readonly escalar: Escalar; readonly listas: number } {
  const listas = (tipo.match(/\[\]/g) ?? []).length;
  return { escalar: tipo.replace(/\[\]/g, '') as Escalar, listas };
}

function tipoEm(id: Compilada, tipo: TipoDeValor): string {
  const { escalar, listas } = partes(tipo);
  const base = ESCALAR[id][escalar];
  const voltas = Array.from({ length: listas });
  if (id === 'python') return voltas.reduce<string>((t) => `list[${t}]`, base);
  if (id === 'cpp') return voltas.reduce<string>((t) => `vector<${t}>`, base);
  // C usa ponteiro; C# e Java usam colchete. Um por lista.
  return base + (id === 'c' ? '*' : '[]').repeat(listas);
}

/**
 * Os parâmetros em C, na convenção do LeetCode (a que quem treina C conhece):
 * vetor leva o tamanho, matriz leva o tamanho e o vetor de colunas, e retorno
 * de vetor sai por parâmetros de saída no fim. Espelha `HarnessC.cs`.
 */
function parametrosEmC(desafio: DesafioDeCodigo): string[] {
  const lista = desafio.parametros.flatMap(({ nome, tipo }) => {
    const { listas } = partes(tipo);
    const declarado = `${tipoEm('c', tipo)} ${nome}`;
    if (listas === 0) return [declarado];
    if (listas === 1) return [declarado, `int ${nome}Tamanho`];
    return [declarado, `int ${nome}Tamanho`, `int* ${nome}Colunas`];
  });
  const { listas } = partes(desafio.retorno);
  if (listas >= 1) lista.push('int* tamanhoDoRetorno');
  if (listas === 2) lista.push('int** colunasDoRetorno');
  return lista;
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

/* ── O esqueleto ──────────────────────────────────────────────────────────── */

/** O que já vem escrito no editor quando a pessoa escolhe uma linguagem. */
export function esqueleto(desafio: DesafioDeCodigo, id: IdDeLinguagem): string {
  if (id === 'javascript') return desafio.assinatura;

  const nome = desafio.funcao;
  const retorno = tipoEm(id, desafio.retorno);
  const guia = guiaDe(desafio.assinatura, id === 'python' ? '#' : '//');

  if (id === 'python') {
    const args = desafio.parametros.map((p) => `${p.nome}: ${tipoEm(id, p.tipo)}`).join(', ');
    return `def ${nome}(${args}) -> ${retorno}:\n    ${guia || '# escreva a solução'}\n    pass\n`;
  }

  const args =
    id === 'c'
      ? parametrosEmC(desafio).join(', ')
      : desafio.parametros.map((p) => `${tipoEm(id, p.tipo)} ${p.nome}`).join(', ');
  const corpo = `        ${guia || '// escreva a solução'}\n`;
  const corpoRaso = `    ${guia || '// escreva a solução'}\n`;

  if (id === 'csharp') {
    return `using System;\nusing System.Collections.Generic;\nusing System.Linq;\n\npublic class Solucao\n{\n    public ${retorno} ${nome}(${args})\n    {\n${corpo}    }\n}\n`;
  }
  if (id === 'java') {
    return `import java.util.*;\n\nclass Solucao {\n    public ${retorno} ${nome}(${args}) {\n${corpo}    }\n}\n`;
  }
  if (id === 'cpp') {
    return `#include <algorithm>\n#include <string>\n#include <unordered_map>\n#include <vector>\nusing namespace std;\n\n${retorno} ${nome}(${args}) {\n${corpoRaso}}\n`;
  }
  return `#include <stdbool.h>\n#include <stdlib.h>\n#include <string.h>\n\n${retorno} ${nome}(${args}) {\n${corpoRaso}}\n`;
}
