/**
 * O lado secreto dos desafios, para os testes.
 *
 * Os casos ocultos, as soluções de referência e o código correto das caças
 * moram em `apps/api/src/CBLeague.Api/Dados/` — o que está em `src/` vai para o
 * bundle do navegador (PR03, ADR-018). Os testes que provam "a solução passa em
 * todos os casos" precisam dos dois lados, e este arquivo os junta de volta.
 *
 * Fica em `test/` e não em `src/` de propósito: nada que o bundle importe pode
 * ler este JSON.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CACAS, type DesafioDeCaca } from '../src/caca.js';
import { DESAFIOS, type CasoDeTeste, type DesafioDeCodigo } from '../src/desafios.js';

const RELATIVO = '../../../apps/api/src/CBLeague.Api/Dados/';

// Em ambiente happy-dom (testes de componente) `import.meta.url` é http:, não
// file:. Aí a pasta vem do cwd, que no vitest é a raiz do repositório.
const PASTA = import.meta.url.startsWith('file:')
  ? fileURLToPath(new URL(RELATIVO, import.meta.url))
  : resolve(process.cwd(), 'apps/api/src/CBLeague.Api/Dados');

interface DesafioPrivado {
  readonly id: string;
  readonly funcao: string;
  readonly comparador: string;
  readonly parametros: readonly { readonly nome: string; readonly tipo: string }[];
  readonly retorno: string;
  readonly solucao: string;
  readonly casos: readonly CasoDeTeste[];
}

interface CacaPrivada {
  readonly id: string;
  readonly funcao: string;
  readonly comparador: string;
  readonly correto: string;
  readonly casos: readonly CasoDeTeste[];
}

const ler = <T>(arquivo: string): readonly T[] =>
  JSON.parse(readFileSync(PASTA + arquivo, 'utf8')) as readonly T[];

export const DESAFIOS_PRIVADOS = ler<DesafioPrivado>('desafios-de-funcao.json');
export const CACAS_PRIVADAS = ler<CacaPrivada>('cacas.json');

/** O desafio como o juiz o conhece: todos os casos e a solução de referência. */
export interface DesafioCompleto extends DesafioDeCodigo {
  readonly solucao: string;
}

/** A caça com o código correto de volta. */
export interface CacaCompleta extends DesafioDeCaca {
  readonly correto: string;
}

export const DESAFIOS_COMPLETOS: readonly DesafioCompleto[] = DESAFIOS.map((publico) => {
  const privado = DESAFIOS_PRIVADOS.find((p) => p.id === publico.id);
  if (!privado) throw new Error(`desafio "${publico.id}" sem dado privado`);
  return { ...publico, casos: privado.casos, solucao: privado.solucao };
});

export const CACAS_COMPLETAS: readonly CacaCompleta[] = CACAS.map((publica) => {
  const privada = CACAS_PRIVADAS.find((p) => p.id === publica.id);
  if (!privada) throw new Error(`caça "${publica.id}" sem dado privado`);
  return { ...publica, correto: privada.correto };
});
