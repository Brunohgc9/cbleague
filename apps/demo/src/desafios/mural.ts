/**
 * O mural de soluções do `apps/servidor`: as soluções de outras pessoas e as de
 * referência. Só lê e pede para publicar — quem decide se a solução entra é o
 * servidor, depois de perguntar ao juiz.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { IdDeLinguagem } from './juiz.js';

export interface SolucaoDoMural {
  readonly id: string;
  readonly desafioId: string;
  readonly autor: string;
  readonly linguagem: IdDeLinguagem;
  readonly codigo: string;
  readonly quando: string;
  readonly referencia: boolean;
}

export type EstadoDoMural =
  | { readonly fase: 'carregando' }
  | { readonly fase: 'pronto'; readonly solucoes: readonly SolucaoDoMural[] }
  | { readonly fase: 'erro'; readonly mensagem: string };

const URL_DO_SERVIDOR =
  (import.meta.env.VITE_SERVIDOR_URL as string | undefined) || 'http://localhost:5100';

export interface ClienteDoMural {
  listar(desafioId: string): Promise<readonly SolucaoDoMural[]>;
  publicar(desafioId: string, pedido: { autor: string; linguagem: IdDeLinguagem; codigo: string }): Promise<SolucaoDoMural>;
}

export function criarClienteDoMural(
  baseUrl: string = URL_DO_SERVIDOR,
  buscar: typeof fetch = globalThis.fetch.bind(globalThis),
): ClienteDoMural {
  const raiz = baseUrl.replace(/\/+$/, '');

  const pedir = async <T>(caminho: string, init?: RequestInit): Promise<T> => {
    let resposta: Response;
    try {
      resposta = await buscar(`${raiz}${caminho}`, init);
    } catch {
      throw new Error('não foi possível falar com o servidor das soluções (apps/servidor, porta 5100)');
    }
    const corpo = (await resposta.json().catch(() => null)) as { erro?: string } | T | null;
    if (!resposta.ok) {
      const erro = corpo !== null && typeof corpo === 'object' && 'erro' in corpo ? corpo.erro : undefined;
      throw new Error(erro ?? `o servidor respondeu ${resposta.status}`);
    }
    return corpo as T;
  };

  return {
    listar: (id) => pedir(`/desafios/${encodeURIComponent(id)}/solucoes`),
    publicar: (id, pedido) =>
      pedir(`/desafios/${encodeURIComponent(id)}/solucoes`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(pedido),
      }),
  };
}

export interface Mural {
  readonly estado: EstadoDoMural;
  readonly recarregar: () => void;
}

/** Carrega quando a aba abre (`ativo`), não antes: quem só quer resolver não paga a ida ao servidor. */
export function useMural(desafioId: string, ativo: boolean, cliente: ClienteDoMural): Mural {
  const [estado, setEstado] = useState<EstadoDoMural>({ fase: 'carregando' });
  const [versao, setVersao] = useState(0);
  const serie = useRef(0);

  useEffect(() => {
    if (!ativo) return;
    serie.current += 1;
    const minha = serie.current;
    setEstado({ fase: 'carregando' });
    cliente.listar(desafioId).then(
      (solucoes) => {
        if (serie.current === minha) setEstado({ fase: 'pronto', solucoes });
      },
      (causa: unknown) => {
        if (serie.current === minha) {
          setEstado({ fase: 'erro', mensagem: causa instanceof Error ? causa.message : 'o mural falhou' });
        }
      },
    );
  }, [desafioId, ativo, versao, cliente]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { estado, recarregar };
}
