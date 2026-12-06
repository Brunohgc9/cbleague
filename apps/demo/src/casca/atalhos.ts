/**
 * O mapa de teclas — a fonte única de "o que existe neste produto".
 *
 * A mesma tabela alimenta três coisas: a tela inicial, a linha de comando e o
 * atalho global. Se um item nasce aqui, ele já está documentado, já é
 * alcançável pelo teclado e já aparece na busca. Não existe um segundo lugar
 * onde registrar uma tela, e é de propósito — a segunda lista é a que fica
 * desatualizada.
 */
import { useEffect } from 'react';

import type { Grupo } from './Inicio.js';

/** Onde o produto pode estar. */
export type Destino = 'inicio' | 'aprender' | 'competir' | 'desafios' | 'historico';

export interface Atalho {
  readonly tecla: string;
  readonly destino: Destino;
}

export const GRUPOS: readonly Grupo[] = [
  {
    nome: 'aprender',
    acoes: [
      { tecla: 'a', rotulo: 'catálogo de algoritmos', icone: '▤', papel: 'read' },
      { tecla: 'v', rotulo: 'ver a máquina executando', icone: '▶', papel: 'sorted' },
    ],
  },
  {
    nome: 'praticar',
    acoes: [
      { tecla: 'c', rotulo: 'resolver um problema', icone: '⌗', papel: 'read' },
    ],
  },
  {
    nome: 'competir',
    acoes: [
      { tecla: 'd', rotulo: 'duelo rápido', icone: '⚔', papel: 'swap' },
      { tecla: 'm', rotulo: 'maratona', icone: '⧗', papel: 'compare' },
      { tecla: 't', rotulo: 'trick towers', icone: '▦', papel: 'write' },
    ],
  },
  {
    nome: 'social',
    acoes: [
      { tecla: 'r', rotulo: 'ranking', icone: '≡', papel: 'compare' },
      { tecla: 'p', rotulo: 'seu perfil', icone: '◆', papel: 'visited' },
    ],
  },
  {
    nome: 'IA',
    acoes: [{ tecla: 'h', rotulo: 'histórico das IAs', icone: '☰', papel: 'read' }],
  },
];

/** Tecla → destino. Tudo que compete cai na mesma área; ela decide o resto. */
const DESTINO_DA_TECLA: Readonly<Record<string, Destino>> = {
  a: 'aprender',
  v: 'aprender',
  c: 'desafios',
  d: 'competir',
  m: 'competir',
  t: 'competir',
  r: 'competir',
  p: 'competir',
  h: 'historico',
};

export function destinoDe(tecla: string): Destino | undefined {
  return DESTINO_DA_TECLA[tecla];
}

export interface UsoDeAtalhos {
  readonly onDestino: (destino: Destino) => void;
  readonly onComando: () => void;
  readonly onAjuda: () => void;
  readonly onVoltar: () => void;
  /** Desligado enquanto há campo de texto em foco ou janela aberta. */
  readonly ativo: boolean;
}

/**
 * Escuta o teclado global.
 *
 * A regra que evita o bug clássico de atalho de uma letra: se o foco está num
 * campo de texto, a tecla é texto. Ninguém que esteja escrevendo `duelo` numa
 * busca quer ser jogado para outra tela na letra `d`.
 */
export function useAtalhos({ onDestino, onComando, onAjuda, onVoltar, ativo }: UsoDeAtalhos): void {
  useEffect(() => {
    if (!ativo) return;

    const aoTeclar = (e: KeyboardEvent): void => {
      const alvo = e.target;
      const escrevendo =
        alvo instanceof HTMLElement &&
        (alvo.tagName === 'INPUT' ||
          alvo.tagName === 'TEXTAREA' ||
          alvo.tagName === 'SELECT' ||
          alvo.isContentEditable);
      if (escrevendo || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === ':') {
        e.preventDefault();
        onComando();
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        onAjuda();
        return;
      }
      if (e.key === 'Escape') {
        onVoltar();
        return;
      }

      const destino = destinoDe(e.key);
      if (destino !== undefined) {
        e.preventDefault();
        onDestino(destino);
      }
    };

    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [onDestino, onComando, onAjuda, onVoltar, ativo]);
}
