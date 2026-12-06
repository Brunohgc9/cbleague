/**
 * A casca HTTP em `node:http`. Sem framework de propósito: a escolha entre
 * Fastify e NestJS pede ADR e acontece junto do tempo real, não nesta fatia.
 *
 * Rotas (o token da partida viaja no cabeçalho `x-token`):
 *   POST /partidas                  cria o duelo
 *   GET  /partidas/:id              estado
 *   POST /partidas/:id/submissoes   { codigo }: só código, nunca contagem
 *   GET  /partidas/:id/gabarito     só depois do fim
 *   POST /avaliacoes                { desafioId, linguagem, codigo, resultado? }:
 *                                   a avaliação do código por IA (avaliacao.ts)
 *   POST /duvidas                   { desafioId, linguagem, codigo, audio, mime }:
 *                                   a dúvida em áudio, transcrita e explicada (duvidas.ts)
 *   POST /imagens                   { desafioId, linguagem, codigo }:
 *                                   a imagem explicativa do código (imagens.ts)
 *
 * As três rotas de IA leem as chaves dos cabeçalhos `x-chave-anthropic` e
 * `x-chave-openai`, a cada pedido (ia.ts). Nenhuma chave fica no servidor.
 *   GET  /desafios/:id/solucoes     o mural de soluções (solucoes.ts)
 *   POST /desafios/:id/solucoes     { autor, linguagem, codigo }: só se aceita no juiz
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { lerPedido, type Avaliador } from './avaliacao.js';
import { lerPedidoDeDuvida, type RespondedorDeDuvida } from './duvidas.js';
import { ErroDaIa, lerChaves } from './ia.js';
import type { Ilustrador } from './imagens.js';
import { ErroDaSala, type FalhaDaSala, type Sala } from './sala.js';
import { ErroDoMural, type MuralDeSolucoes } from './solucoes.js';

const LIMITE_DO_CORPO = 64 * 1024;
/** O áudio da dúvida viaja em base64 no corpo: ~6 MB de áudio viram ~8 MB de texto. */
const LIMITE_DO_CORPO_COM_AUDIO = 9 * 1024 * 1024;

/** Os serviços de IA além da avaliação. Ausentes, as rotas respondem 503. */
export interface ServicosDeIa {
  readonly duvidas?: RespondedorDeDuvida | undefined;
  readonly imagens?: Ilustrador | undefined;
}

const STATUS: Record<FalhaDaSala, number> = {
  'partida-desconhecida': 404,
  'token-invalido': 403,
  'desafio-desconhecido': 400,
  'modo-nao-suportado': 400,
  'em-julgamento': 409,
  'juiz-indisponivel': 502,
  'veredito-incoerente': 502,
  'gabarito-fechado': 403,
};

class CorpoInvalido extends Error {}

function lerCorpo(req: IncomingMessage, limite = LIMITE_DO_CORPO): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let total = 0;
    const pedacos: Buffer[] = [];
    req.on('data', (p: Buffer) => {
      total += p.length;
      if (total > limite) {
        reject(new CorpoInvalido('corpo grande demais'));
        req.destroy();
        return;
      }
      pedacos.push(p);
    });
    req.on('end', () => {
      if (total === 0) return resolve({});
      try {
        const json: unknown = JSON.parse(Buffer.concat(pedacos).toString('utf8'));
        if (json === null || typeof json !== 'object' || Array.isArray(json)) throw new Error();
        resolve(json as Record<string, unknown>);
      } catch {
        reject(new CorpoInvalido('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function responder(res: ServerResponse, status: number, corpo: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(corpo));
}

/**
 * CORS por lista de origens, nunca `*`: o browser só pode ler a resposta se a
 * origem da página estiver aqui. O token viaja em cabeçalho próprio, então ele
 * também precisa ser declarado como permitido no preflight.
 */
function cabecalhosDeOrigem(req: IncomingMessage, permitidas: readonly string[]): Record<string, string> {
  const origem = req.headers.origin;
  if (typeof origem !== 'string' || !permitidas.includes(origem)) return {};
  return {
    'access-control-allow-origin': origem,
    'access-control-allow-headers': 'content-type, x-token, x-chave-anthropic, x-chave-openai, x-chave-groq, x-chave-gemini',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    vary: 'origin',
  };
}

const texto = (valor: unknown): string | undefined => (typeof valor === 'string' ? valor : undefined);

async function rotear(
  sala: Sala,
  avaliador: Avaliador | undefined,
  mural: MuralDeSolucoes | undefined,
  servicos: ServicosDeIa,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://servidor');
  const caminho = url.pathname.split('/').filter(Boolean);
  const token = req.headers['x-token'];
  const t = typeof token === 'string' ? token : '';

  if (req.method === 'GET' && url.pathname === '/saude') return responder(res, 200, { estado: 'vivo' });

  if (req.method === 'POST' && url.pathname === '/avaliacoes') {
    if (avaliador === undefined) return responder(res, 503, { erro: 'a avaliação por IA não está ligada neste servidor' });
    return responder(res, 200, await avaliador(lerPedido(await lerCorpo(req)), lerChaves(req.headers)));
  }

  if (req.method === 'POST' && url.pathname === '/duvidas') {
    if (servicos.duvidas === undefined) return responder(res, 503, { erro: 'o serviço de dúvidas por áudio não está ligado neste servidor' });
    const pedido = lerPedidoDeDuvida(await lerCorpo(req, LIMITE_DO_CORPO_COM_AUDIO));
    return responder(res, 200, await servicos.duvidas(pedido, lerChaves(req.headers)));
  }

  if (req.method === 'POST' && url.pathname === '/imagens') {
    if (servicos.imagens === undefined) return responder(res, 503, { erro: 'o serviço de imagens não está ligado neste servidor' });
    return responder(res, 200, await servicos.imagens(lerPedido(await lerCorpo(req)), lerChaves(req.headers)));
  }

  if (caminho[0] === 'desafios' && caminho[2] === 'solucoes' && caminho.length === 3) {
    if (mural === undefined) return responder(res, 503, { erro: 'o mural de soluções não está ligado neste servidor' });
    const desafioId = caminho[1] ?? '';
    if (req.method === 'GET') return responder(res, 200, await mural.listar(desafioId));
    if (req.method === 'POST') {
      const corpo = await lerCorpo(req);
      const publicada = await mural.publicar(desafioId, {
        autor: texto(corpo.autor) ?? '',
        linguagem: texto(corpo.linguagem) ?? '',
        codigo: texto(corpo.codigo) ?? '',
      });
      return responder(res, 201, publicada);
    }
  }

  if (caminho[0] !== 'partidas') return responder(res, 404, { erro: 'rota desconhecida' });

  if (caminho.length === 1 && req.method === 'POST') {
    const corpo = await lerCorpo(req);
    const pedido: { modo: string; desafioId?: string; nome?: string } = { modo: texto(corpo.modo) ?? 'duelo' };
    const desafioId = texto(corpo.desafioId);
    const nome = texto(corpo.nome);
    if (desafioId !== undefined) pedido.desafioId = desafioId;
    if (nome !== undefined) pedido.nome = nome;
    return responder(res, 201, sala.criar(pedido));
  }

  const id = caminho[1];
  if (id === undefined) return responder(res, 404, { erro: 'rota desconhecida' });

  if (caminho.length === 2 && req.method === 'GET') return responder(res, 200, sala.estado(id, t));

  if (caminho[2] === 'submissoes' && req.method === 'POST') {
    const codigo = texto((await lerCorpo(req)).codigo);
    if (codigo === undefined || codigo.trim() === '') return responder(res, 400, { erro: 'envie o campo "codigo"' });
    // Qualquer outro campo do corpo, "aprovados" inclusive, é ignorado: não é lido.
    const { resposta, partida } = await sala.submeter(id, t, codigo);
    return responder(res, 200, { resposta, partida });
  }

  if (caminho[2] === 'gabarito' && req.method === 'GET') {
    return responder(res, 200, { codigo: await sala.gabarito(id, t) });
  }

  return responder(res, 404, { erro: 'rota desconhecida' });
}

export function criarServidor(
  sala: Sala,
  origensPermitidas: readonly string[] = [],
  avaliador?: Avaliador,
  mural?: MuralDeSolucoes,
  servicos: ServicosDeIa = {},
): Server {
  return createServer((req, res) => {
    for (const [nome, valor] of Object.entries(cabecalhosDeOrigem(req, origensPermitidas))) res.setHeader(nome, valor);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
    rotear(sala, avaliador, mural, servicos, req, res).catch((erro: unknown) => {
      if (res.headersSent) return res.destroy();
      if (erro instanceof ErroDaIa) return responder(res, erro.status, { erro: erro.message });
      if (erro instanceof ErroDoMural) return responder(res, erro.status, { erro: erro.message });
      if (erro instanceof ErroDaSala) return responder(res, STATUS[erro.falha], { erro: erro.message, falha: erro.falha });
      if (erro instanceof CorpoInvalido) return responder(res, 400, { erro: erro.message });
      return responder(res, 500, { erro: 'erro interno' });
    });
  });
}
