import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const src = (p: string): string => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // Os testes rodam contra o código-fonte; o build é verificado à parte.
      '@cbleague/core': src('./packages/core/src/index.ts'),
      '@cbleague/algorithms': src('./packages/algorithms/src/index.ts'),
      '@cbleague/compete': src('./packages/compete/src/index.ts'),
      '@cbleague/pixel/golpe': src('./packages/pixel/src/golpe.ts'),
      '@cbleague/pixel': src('./packages/pixel/src/index.ts'),
      '@cbleague/inferencia': src('./packages/inferencia/src/index.ts'),
    },
  },
  test: {
    // `node` por padrão, e não um DOM falso para tudo: os pacotes são
    // TypeScript puro, montar um documento para eles custaria segundos a cada
    // rodada sem provar nada. Quem precisa de DOM pede por arquivo, abaixo.
    environment: 'node',
    // O DOM falso é pedido **por arquivo**, com o comentário `@vitest-environment
    // happy-dom` no topo do teste de componente. `environmentMatchGlobs` fazia o
    // mesmo e está depreciado; a alternativa oficial, `test.projects`, partiria
    // a configuração em duas para resolver uma linha.
    //
    // `happy-dom` em vez de `jsdom`: ~3× mais rápido para montar e desmontar, e
    // faz tudo que renderizar, consultar por papel e disparar clique exigem.
    // (ADR-013)
    include: [
      'packages/*/test/**/*.test.ts',
      'packages/*/src/**/*.test.ts',
      // `apps/*` entrou por causa do cliente do juiz: ele mora perto da tela
      // que vai usá-lo, não numa biblioteca, e um teste que não roda no `npm
      // test` da raiz é um teste que ninguém vê quebrar.
      'apps/*/src/**/*.test.ts',
      'apps/*/src/**/*.test.tsx',
    ],
  },
});
