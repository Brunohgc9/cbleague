/**
 * O servidor pergunta ao juiz; o navegador nunca é a origem de um veredito.
 *
 * A interface é pequena de propósito: o que a partida precisa saber é quantos
 * casos passaram de quantos. Trocar o HTTP direto por fila (ADR-015) muda só
 * quem implementa isto.
 */
export interface VereditoDoJuiz {
  readonly aprovados: number;
  readonly total: number;
  readonly tempoMs: number;
}

export interface JuizRemoto {
  /** Sem `linguagem`, JavaScript — o que a partida manda. */
  julgarDesafio(desafioId: string, codigo: string, linguagem?: string): Promise<VereditoDoJuiz>;
  /** Solução de referência. Só o servidor chama; o cliente nunca chega aqui. */
  solucao(desafioId: string): Promise<string>;
}

export class ErroDoJuiz extends Error {
  constructor(
    mensagem: string,
    readonly status: number,
  ) {
    super(mensagem);
    this.name = 'ErroDoJuiz';
  }
}

interface RespostaDeJulgamento {
  readonly aprovados: number;
  readonly total: number;
  readonly tempoMsTotal: number;
}

export function juizPorHttp(baseUrl: string, buscar: typeof fetch = fetch): JuizRemoto {
  const raiz = baseUrl.replace(/\/+$/, '');

  const pedir = async <T>(caminho: string, init?: RequestInit): Promise<T> => {
    let resposta: Response;
    try {
      resposta = await buscar(`${raiz}${caminho}`, init);
    } catch {
      throw new ErroDoJuiz('não foi possível falar com o juiz', 0);
    }
    if (!resposta.ok) throw new ErroDoJuiz(`o juiz respondeu ${resposta.status}`, resposta.status);
    return (await resposta.json()) as T;
  };

  return {
    async julgarDesafio(desafioId, codigo, linguagem) {
      const r = await pedir<RespostaDeJulgamento>(`/desafios/${encodeURIComponent(desafioId)}/submissoes`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(linguagem === undefined ? { codigo } : { codigo, linguagem }),
      });
      if (!Number.isInteger(r.aprovados) || !Number.isInteger(r.total)) {
        throw new ErroDoJuiz('resposta do juiz fora do contrato', 502);
      }
      return { aprovados: r.aprovados, total: r.total, tempoMs: r.tempoMsTotal };
    },

    async solucao(desafioId) {
      const r = await pedir<{ readonly codigo: string }>(`/desafios/${encodeURIComponent(desafioId)}/solucao`);
      return r.codigo;
    },
  };
}
