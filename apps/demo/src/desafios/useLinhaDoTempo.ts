/**
 * A navegação pela execução: onde a régua está, e o que ela mostra ali.
 *
 * Mora fora da tela porque duas partes distantes dependem do mesmo instante —
 * o gutter do editor, que acende a linha, e o painel embaixo, que desenha a
 * estrutura daquele ponto. Se cada um calculasse o seu, a linha acesa e o
 * desenho poderiam discordar, e é exatamente essa ligação que o produto vende
 * (P3: um único campo de visão).
 */
import { useMemo, useState } from 'react';
import {
  inferir,
  melhorForma,
  type Execucao,
  type Inferencia,
  type Instante,
} from '@cbleague/inferencia';

export interface LinhaDoTempo {
  readonly instantes: readonly Instante[];
  readonly instante: Instante | undefined;
  readonly inferencia: Inferencia | null;
  readonly indice: number;
  /** `null` = "me leve ao instante que importa"; número = escolha da pessoa. */
  readonly passo: number | null;
  readonly irPara: (passo: number | null) => void;
}

export function useLinhaDoTempo(execucao: Execucao | null): LinhaDoTempo {
  const [passo, setPasso] = useState<number | null>(null);
  const instantes = execucao?.instantes ?? [];

  /**
   * O instante de repouso não é o último — é o mais expressivo.
   *
   * Numa solução de LeetCode a estrutura interessante é local de uma função, e
   * quando o programa termina aquele quadro já morreu. Parar no fim mostraria a
   * matriz que veio de presente no enunciado, e não o grafo que a pessoa montou
   * para resolvê-lo.
   */
  const melhor = useMemo(() => (execucao === null ? null : melhorForma(execucao)), [execucao]);

  // Com `null`, cada execução nova reposiciona sozinha — em vez de ficar num
  // índice que já não quer dizer a mesma coisa depois de o código mudar.
  const indice =
    passo === null
      ? (melhor?.indice ?? Math.max(0, instantes.length - 1))
      : Math.min(passo, instantes.length - 1);

  const instante = instantes[indice];

  const inferencia = useMemo(
    () => (instante === undefined ? null : inferir(instante.heap)),
    [instante],
  );

  return { instantes, instante, inferencia, indice, passo, irPara: setPasso };
}
