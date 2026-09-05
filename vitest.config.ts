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
    },
  },
  test: {
    environment: 'node',
    include: ['packages/*/test/**/*.test.ts', 'packages/*/src/**/*.test.ts'],
  },
});
