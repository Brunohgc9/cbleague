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
      '@trilho/react/trilho.css': fonte('../../packages/react/src/trilho.css'),
      '@trilho/core': fonte('../../packages/core/src/index.ts'),
      '@trilho/react': fonte('../../packages/react/src/index.ts'),
      '@trilho/algorithms': fonte('../../packages/algorithms/src/index.ts'),
      '@trilho/compete': fonte('../../packages/compete/src/index.ts'),
    },
  },
  server: { port: 5183 },
});
