import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';

const raiz = document.getElementById('raiz');
if (raiz === null) throw new Error('faltou #raiz no index.html');

// O escopo dos tokens fica aqui, na raiz, e nao na casca: a tela de entrada
// aparece antes da casca existir e tambem precisa das variaveis do tema.
raiz.classList.add('cbleague');

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
