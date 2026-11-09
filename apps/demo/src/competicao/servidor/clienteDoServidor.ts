/**
 * Cliente HTTP do `apps/servidor`.
 *
 * Só código sobe e só estado desce. O cliente nunca manda contagem: quem
 * conta é o juiz, lá do outro lado (ADR-015). Ligado por `VITE_SERVIDOR_URL`;
 * sem a variável não existe cliente, e o duelo roda no motor local.
 */
import type {
  DesafioDeCodigo,
  EstadoDoCompetidor,
  EventoDaPartida,
  FimDePartida,
  RespostaDeSubmissao,
} from '@cbleague/compete';

export interface VisaoDaPartida {
  readonly id: string;
  readonly desafioId: string;
  readonly segundo: number;
  readonly duracaoMaxima: number;
  readonly terminou: boolean;
  readonly resultado: FimDePartida | null;
  readonly espera: number;
  readonly voce: EstadoDoCompetidor;
  readonly placar: readonly EstadoDoCompetidor[];
  readonly registro: readonly EventoDaPartida[];
}

export interface PartidaCriada {
  readonly token: string;
  readonly partida: VisaoDaPartida;
  readonly desafio: Pick<DesafioDeCodigo, 'id' | 'titulo' | 'enunciado' | 'assinatura' | 'totalDeCasos'>;
}

export interface RespostaDaSubmissao {
  readonly resposta: RespostaDeSubmissao;
  readonly partida: VisaoDaPartida;
}

export class ErroDoServidor extends Error {
  constructor(
    mensagem: string,
    readonly status: number | null,
  ) {
    super(mensagem);
  }
}

export interface ClienteDoServidor {
  criar(pedido: { readonly nome?: string }): Promise<PartidaCriada>;
  estado(id: string, token: string): Promise<VisaoDaPartida>;
  submeter(id: string, token: string, codigo: string): Promise<RespostaDaSubmissao>;
}

export function criarClienteDoServidor({ baseUrl }: { readonly baseUrl: string }): ClienteDoServidor {
  const base = baseUrl.replace(/\/+$/, '');

  async function chamar<T>(caminho: string, init: RequestInit & { token?: string } = {}): Promise<T> {
    const { token, ...resto } = init;
    let resposta: Response;
    try {
      resposta = await fetch(`${base}${caminho}`, {
        ...resto,
        headers: { ...(token === undefined ? {} : { 'x-token': token }), ...(resto.body === undefined ? {} : { 'content-type': 'application/json' }) },
      });
    } catch {
      throw new ErroDoServidor('o servidor da partida não respondeu', null);
    }
    const corpo = (await resposta.json().catch(() => ({}))) as { erro?: string };
    if (!resposta.ok) throw new ErroDoServidor(corpo.erro ?? `o servidor respondeu ${resposta.status}`, resposta.status);
    return corpo as T;
  }

  return {
    criar: (pedido) => chamar('/partidas', { method: 'POST', body: JSON.stringify({ modo: 'duelo', ...pedido }) }),
    estado: (id, token) => chamar(`/partidas/${id}`, { token }),
    submeter: (id, token, codigo) =>
      chamar(`/partidas/${id}/submissoes`, { method: 'POST', token, body: JSON.stringify({ codigo }) }),
  };
}

const URL_DO_SERVIDOR = import.meta.env.VITE_SERVIDOR_URL as string | undefined;

/** `null` quando o servidor não está configurado: o duelo cai no motor local. */
export const servidorDaPartida: ClienteDoServidor | null =
  URL_DO_SERVIDOR === undefined || URL_DO_SERVIDOR === '' ? null : criarClienteDoServidor({ baseUrl: URL_DO_SERVIDOR });
