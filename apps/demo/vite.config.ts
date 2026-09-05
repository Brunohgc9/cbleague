import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const fonte = (caminho: string): string => fileURLToPath(new URL(caminho, import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // A demo consome o código-fonte dos pacotes: editar o motor recarrega
      // a tela na hora, sem passo de build no meio.
      // O mais específico primeiro: alias de string em Vite casa por prefixo.
      '@cbleague/react/cbleague.css': fonte('../../packages/react/src/cbleague.css'),
      '@cbleague/core': fonte('../../packages/core/src/index.ts'),
      '@cbleague/react': fonte('../../packages/react/src/index.ts'),
      '@cbleague/algorithms': fonte('../../packages/algorithms/src/index.ts'),
      '@cbleague/compete': fonte('../../packages/compete/src/index.ts'),
    },
  },
  server: { port: 5183 },
});
