/**
 * As suas submissões de cada desafio — a aba "submissões", como no LeetCode.
 *
 * Moram no navegador, junto da conta, que também é local (PR11): quando a conta
 * for para o servidor, o histórico vai junto. Cada submissão guarda o código,
 * para dar para reabrir no editor a versão que passou (ou a que quebrou).
 *
 * Armazenamento bloqueado (aba anônima, cookies desligados) não derruba a
 * tela: o histórico só não é lembrado entre visitas.
 */
import { useCallback, useEffect, useState } from 'react';

import type { IdDeLinguagem, ResultadoDaSubmissao, Veredito } from './juiz.js';

export interface MinhaSubmissao {
  readonly id: string;
  /** ISO 8601. */
  readonly quando: string;
  readonly linguagem: IdDeLinguagem;
  readonly veredito: Veredito;
  readonly aprovados: number;
  readonly total: number;
  readonly tempoMs: number;
  readonly codigo: string;
}

/** O bastante para a história de um exercício, sem crescer sem limite no navegador. */
const MAXIMO_POR_DESAFIO = 50;

const chave = (desafioId: string): string => `cbleague:submissoes:${desafioId}`;

export function lerSubmissoes(desafioId: string): readonly MinhaSubmissao[] {
  try {
    const bruto = localStorage.getItem(chave(desafioId));
    const lido: unknown = bruto === null ? [] : JSON.parse(bruto);
    return Array.isArray(lido) ? (lido as MinhaSubmissao[]) : [];
  } catch {
    return [];
  }
}

function gravar(desafioId: string, lista: readonly MinhaSubmissao[]): void {
  try {
    localStorage.setItem(chave(desafioId), JSON.stringify(lista));
  } catch {
    // sem armazenamento: o histórico vale só nesta visita
  }
}

export function novaSubmissao(resultado: ResultadoDaSubmissao, codigo: string, agora = new Date()): MinhaSubmissao {
  return {
    id: `${agora.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    quando: agora.toISOString(),
    linguagem: resultado.linguagem,
    veredito: resultado.veredito,
    aprovados: resultado.aprovados,
    total: resultado.total,
    tempoMs: resultado.tempoMsTotal,
    codigo,
  };
}

export interface Submissoes {
  /** Mais recente primeiro. */
  readonly lista: readonly MinhaSubmissao[];
  readonly registrar: (submissao: MinhaSubmissao) => void;
}

export function useSubmissoes(desafioId: string): Submissoes {
  const [lista, setLista] = useState<readonly MinhaSubmissao[]>(() => lerSubmissoes(desafioId));

  useEffect(() => setLista(lerSubmissoes(desafioId)), [desafioId]);

  const registrar = useCallback(
    (submissao: MinhaSubmissao) => {
      setLista((antes) => {
        const nova = [submissao, ...antes].slice(0, MAXIMO_POR_DESAFIO);
        gravar(desafioId, nova);
        return nova;
      });
    },
    [desafioId],
  );

  return { lista, registrar };
}
