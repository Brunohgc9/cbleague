/**
 * O pedido aos serviços de IA do `apps/servidor`, com as chaves no cabeçalho.
 *
 * Um lugar só para os três serviços: a mesma URL, o mesmo jeito de mandar as
 * chaves e a mesma tradução de falha em mensagem — cada serviço trata os
 * próprios erros, mas a pessoa lê todos do mesmo jeito.
 */
import { cabecalhosDasChaves } from './chaves.js';

export const URL_DO_SERVIDOR =
  (import.meta.env.VITE_SERVIDOR_URL as string | undefined) || 'http://localhost:5100';

export type Buscar = typeof fetch;

/**
 * IA no front: no site estático (GitHub Pages) não há servidor, então os três
 * serviços rodam aqui mesmo, com o código do servidor (`direto.ts`). O build
 * do Pages liga isto com `VITE_IA_NO_NAVEGADOR=1`.
 */
export const IA_NO_NAVEGADOR = import.meta.env.VITE_IA_NO_NAVEGADOR === '1';

export function criarPostDeIa(
  baseUrl: string = URL_DO_SERVIDOR,
  buscar: Buscar = globalThis.fetch.bind(globalThis),
  noNavegador: boolean = IA_NO_NAVEGADOR,
): <T>(rota: string, corpo: unknown, servico: string) => Promise<T> {
  return async <T>(rota: string, corpo: unknown, servico: string): Promise<T> => {
    if (noNavegador) {
      const { executarNoNavegador } = await import('./direto.js');
      return executarNoNavegador<T>(rota, corpo);
    }
    let resposta: Response;
    try {
      resposta = await buscar(`${baseUrl.replace(/\/+$/, '')}${rota}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...cabecalhosDasChaves() },
        body: JSON.stringify(corpo),
      });
    } catch {
      throw new Error(`não foi possível falar com o servidor (${servico}: apps/servidor, porta 5100)`);
    }

    const dados = (await resposta.json().catch(() => null)) as { erro?: string } | T | null;
    if (!resposta.ok) {
      const erro = dados !== null && typeof dados === 'object' && 'erro' in dados ? dados.erro : undefined;
      throw new Error(erro || `o servidor respondeu ${resposta.status}`);
    }
    return dados as T;
  };
}
