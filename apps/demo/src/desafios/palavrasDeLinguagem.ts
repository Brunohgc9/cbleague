/**
 * As palavras reservadas que o autocompletar oferece.
 *
 * Lista curta de propósito: o que se digita resolvendo um problema de
 * algoritmo. `volatile`, `synchronized` e `stackalloc` existem nas linguagens e
 * não existem aqui — uma lista completa empurraria para o fim do popup
 * justamente o `for` e o `return` que a pessoa está tentando escrever.
 *
 * Vive num arquivo separado de `linguagens.ts` porque só o chunk do editor
 * precisa dela: a rota principal não paga por seis listas de palavras.
 */
import type { IdDeLinguagem } from './linguagens.js';

const COMUNS = ['if', 'else', 'for', 'while', 'return', 'break', 'continue', 'true', 'false'];

const CHAVES_C = [...COMUNS, 'int', 'double', 'char', 'void', 'const', 'struct', 'sizeof', 'malloc', 'free'];

export const PALAVRAS: Readonly<Record<IdDeLinguagem, readonly string[]>> = {
  csharp: [
    ...COMUNS,
    'var', 'int', 'double', 'string', 'bool', 'new', 'class', 'public', 'private', 'static',
    'foreach', 'in', 'null', 'using', 'List', 'Dictionary', 'HashSet', 'Array', 'Math',
  ],
  c: CHAVES_C,
  cpp: [
    ...CHAVES_C,
    'auto', 'bool', 'string', 'vector', 'unordered_map', 'unordered_set', 'nullptr', 'class', 'namespace',
  ],
  java: [
    ...COMUNS,
    'int', 'double', 'String', 'boolean', 'new', 'class', 'public', 'private', 'static', 'null',
    'import', 'List', 'ArrayList', 'Map', 'HashMap', 'Set', 'HashSet', 'Arrays', 'Math',
  ],
  python: [
    'if', 'elif', 'else', 'for', 'while', 'return', 'break', 'continue', 'True', 'False',
    'None', 'def', 'class', 'import', 'from', 'in', 'not', 'and', 'or', 'len', 'range',
    'enumerate', 'sorted', 'dict', 'set', 'list',
  ],
  javascript: [
    ...COMUNS,
    'const', 'let', 'function', 'null', 'undefined', 'new', 'of', 'in', 'class',
    'Map', 'Set', 'Array', 'Math', 'Object', 'JSON', 'push', 'length',
  ],
};
