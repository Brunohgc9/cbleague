/**
 * O histórico da sessão: tudo o que as três IAs responderam — e o que falhou.
 *
 * Mora **em memória**, de propósito: as imagens geradas passam de 1 MB cada e
 * não caberiam no `sessionStorage`, e o histórico é da sessão, não da conta.
 * Trocar de tela não apaga; recarregar a página apaga, e a tela de histórico
 * diz isso.
 */
import { useSyncExternalStore } from 'react';

export type ServicoDeIa = 'avaliacao' | 'duvida' | 'imagem';

export const NOME_DO_SERVICO: Readonly<Record<ServicoDeIa, string>> = {
  avaliacao: 'avaliação do código',
  duvida: 'dúvida por áudio',
  imagem: 'imagem explicativa',
};

interface Base {
  readonly id: number;
  readonly quando: Date;
  readonly servico: ServicoDeIa;
  readonly desafioId: string;
  readonly desafioTitulo: string;
  readonly linguagem: string;
}

/** O resultado de cada serviço, como ele veio. `unknown` aqui; quem mostra sabe o tipo pelo serviço. */
export type EntradaDoHistorico =
  | (Base & { readonly fase: 'pronto'; readonly resumo: string; readonly resultado: unknown })
  | (Base & { readonly fase: 'erro'; readonly mensagem: string });

type NovaEntrada = EntradaDoHistorico extends infer E ? (E extends unknown ? Omit<E, 'id' | 'quando'> : never) : never;

let entradas: readonly EntradaDoHistorico[] = [];
let proximoId = 1;
const ouvintes = new Set<() => void>();

function avisar(): void {
  for (const ouvir of ouvintes) ouvir();
}

export function registrarNoHistorico(entrada: NovaEntrada): void {
  entradas = [{ ...entrada, id: proximoId++, quando: new Date() } as EntradaDoHistorico, ...entradas];
  avisar();
}

export function limparHistorico(): void {
  entradas = [];
  avisar();
}

export function useHistorico(): readonly EntradaDoHistorico[] {
  return useSyncExternalStore(
    (ouvir) => {
      ouvintes.add(ouvir);
      return () => ouvintes.delete(ouvir);
    },
    () => entradas,
    () => entradas,
  );
}

/** Para a aba: quantas respostas a sessão já tem. */
export function useTotalDoHistorico(): number {
  return useHistorico().length;
}
