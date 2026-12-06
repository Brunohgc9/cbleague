import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const fonte = (caminho: string): string => fileURLToPath(new URL(caminho, import.meta.url));

export default defineConfig({
  // No GitHub Pages o site mora em /<repositório>/, não na raiz: o workflow
  // de deploy passa BASE_PATH. Em `npm run dev` continua '/'.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  resolve: {
    alias: {
      // A demo consome o código-fonte dos pacotes: editar o motor recarrega
      // a tela na hora, sem passo de build no meio.
      // O mais específico primeiro: alias de string em Vite casa por prefixo.
      '@cbleague/react/cbleague.css': fonte('../../packages/react/src/cbleague.css'),
      '@cbleague/visual/visual.css': fonte('../../packages/visual/src/visual.css'),
      '@cbleague/pixel/golpe': fonte('../../packages/pixel/src/golpe.ts'),
      '@cbleague/core': fonte('../../packages/core/src/index.ts'),
      '@cbleague/react': fonte('../../packages/react/src/index.ts'),
      '@cbleague/algorithms': fonte('../../packages/algorithms/src/index.ts'),
      '@cbleague/compete': fonte('../../packages/compete/src/index.ts'),
      '@cbleague/inferencia': fonte('../../packages/inferencia/src/index.ts'),
      '@cbleague/pixel': fonte('../../packages/pixel/src/index.ts'),
      '@cbleague/visual': fonte('../../packages/visual/src/index.ts'),
    },
  },
  server: { port: 5183 },
});
