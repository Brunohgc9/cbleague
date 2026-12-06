/**
 * As chaves de API que quem está testando cola no botão "chaves de IA".
 *
 * ── Onde ficam ─────────────────────────────────────────────────────────────
 * No `sessionStorage`: só nesta aba, até ela fechar. Não vão para o
 * `localStorage` (que sobrevive para sempre no navegador), não vão para o
 * bundle e não ficam no servidor — ele recebe a chave a cada pedido, em
 * cabeçalho, e não guarda (`apps/servidor/src/ia.ts`).
 *
 * Sem `sessionStorage` (modo privado restrito, teste), a chave fica só na
 * memória desta página: funciona, e some ao recarregar.
 */
import { useSyncExternalStore } from 'react';

export type Provedor = 'groq' | 'gemini' | 'anthropic' | 'openai';

export type Chaves = Readonly<Record<Provedor, string>>;

const PREFIXO = 'cbleague:chave:';
export const PROVEDORES: readonly Provedor[] = ['groq', 'gemini', 'anthropic', 'openai'];

const naMemoria: Record<Provedor, string> = { groq: '', gemini: '', anthropic: '', openai: '' };
const ouvintes = new Set<() => void>();
let atual: Chaves = carregar();

function carregar(): Chaves {
  const lidas = { ...naMemoria };
  for (const p of PROVEDORES) {
    try {
      lidas[p] = sessionStorage.getItem(PREFIXO + p) ?? naMemoria[p];
    } catch {
      // sem sessionStorage: fica o que está na memória
    }
  }
  return lidas;
}

function avisar(): void {
  atual = carregar();
  for (const ouvir of ouvintes) ouvir();
}

export function gravarChave(provedor: Provedor, valor: string): void {
  const limpa = valor.trim();
  naMemoria[provedor] = limpa;
  try {
    if (limpa === '') sessionStorage.removeItem(PREFIXO + provedor);
    else sessionStorage.setItem(PREFIXO + provedor, limpa);
  } catch {
    // sem sessionStorage: a memória basta
  }
  avisar();
}

export function apagarChaves(): void {
  for (const p of PROVEDORES) gravarChave(p, '');
}

export function lerChaves(): Chaves {
  return atual;
}

export function useChaves(): Chaves {
  return useSyncExternalStore(
    (ouvir) => {
      ouvintes.add(ouvir);
      return () => ouvintes.delete(ouvir);
    },
    () => atual,
    () => atual,
  );
}

/** Os cabeçalhos que levam as chaves ao servidor. Chave vazia não vai. */
export function cabecalhosDasChaves(chaves: Chaves = lerChaves()): Record<string, string> {
  const cabecalhos: Record<string, string> = {};
  for (const p of PROVEDORES) if (chaves[p] !== '') cabecalhos[`x-chave-${p}`] = chaves[p];
  return cabecalhos;
}

/** "sk-ant-…a1b2": dá para conferir qual chave está colada sem mostrá-la. */
export function resumirChave(chave: string): string {
  return chave.length <= 10 ? '•'.repeat(chave.length) : `${chave.slice(0, 6)}…${chave.slice(-4)}`;
}
