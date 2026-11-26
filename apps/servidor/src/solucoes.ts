/**
 * O mural de soluções: as soluções de outras pessoas, como no LeetCode.
 *
 * ── O que entra ────────────────────────────────────────────────────────────
 * Só solução **aceita em todos os casos**, e quem confere é este servidor,
 * perguntando ao juiz — nunca o browser dizendo "passou". Um mural que aceita
 * a palavra do cliente vira mural de código errado com selo de certo.
 *
 * ── De onde vem o conteúdo ─────────────────────────────────────────────────
 * As contas ainda são locais (PR11): não existe "outra pessoa" sem um lugar
 * comum. Este é o lugar comum — quem usa o mesmo servidor vê o que os outros
 * publicaram. Para o mural não nascer vazio, ele começa com as soluções de
 * referência nas seis linguagens, marcadas como referência e nunca misturadas
 * com as de gente: JavaScript vem do gabarito da API (aberto em
 * Development), as outras cinco dos arquivos que o teste de integração do juiz
 * já prova aceitos (`apps/api/tests/.../Gabaritos/`).
 *
 * ── Onde fica ──────────────────────────────────────────────────────────────
 * Num arquivo JSON (`SOLUCOES_ARQUIVO`), escrito inteiro a cada publicação via
 * arquivo temporário + rename: um processo que morre no meio da escrita não
 * deixa o mural corrompido. É uma fatia para uso pessoal; banco de verdade
 * entra junto com conta de verdade.
 */
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { DESAFIOS } from '@cbleague/compete';

import type { JuizRemoto } from './juiz.js';

export const LINGUAGENS_DO_MURAL = ['javascript', 'python', 'c', 'cpp', 'csharp', 'java'] as const;
export type LinguagemDoMural = (typeof LINGUAGENS_DO_MURAL)[number];

const LIMITE_DO_CODIGO = 64 * 1024;
const LIMITE_DO_AUTOR = 40;

export interface SolucaoPublicada {
  readonly id: string;
  readonly desafioId: string;
  readonly autor: string;
  readonly linguagem: LinguagemDoMural;
  readonly codigo: string;
  /** ISO 8601. */
  readonly quando: string;
  /** Solução de referência do CBLeague, e não de uma pessoa. */
  readonly referencia: boolean;
}

export class ErroDoMural extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'ErroDoMural';
  }
}

export interface PedidoDePublicacao {
  readonly autor: string;
  readonly linguagem: string;
  readonly codigo: string;
}

/** As soluções de referência, carregadas uma vez. Falha ao carregar é mural sem referência, não erro. */
export type FonteDeReferencias = () => Promise<readonly SolucaoPublicada[]>;

export class MuralDeSolucoes {
  private publicadas: SolucaoPublicada[] | null = null;
  private referencias: readonly SolucaoPublicada[] | null = null;
  private fila: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly arquivo: string,
    private readonly juiz: JuizRemoto,
    private readonly fonteDeReferencias: FonteDeReferencias = async () => [],
  ) {}

  /** Mais recentes primeiro; as de referência no fim, depois das de gente. */
  async listar(desafioId: string): Promise<readonly SolucaoPublicada[]> {
    conferirDesafio(desafioId);
    const [gente, referencias] = await Promise.all([this.carregar(), this.carregarReferencias()]);
    return [
      ...gente.filter((s) => s.desafioId === desafioId).sort((a, b) => b.quando.localeCompare(a.quando)),
      ...referencias.filter((s) => s.desafioId === desafioId),
    ];
  }

  async publicar(desafioId: string, pedido: PedidoDePublicacao): Promise<SolucaoPublicada> {
    conferirDesafio(desafioId);

    const autor = pedido.autor.trim();
    if (autor === '' || autor.length > LIMITE_DO_AUTOR) {
      throw new ErroDoMural(400, `o autor precisa ter de 1 a ${LIMITE_DO_AUTOR} caracteres`);
    }
    const linguagem = LINGUAGENS_DO_MURAL.find((l) => l === pedido.linguagem);
    if (linguagem === undefined) throw new ErroDoMural(400, 'linguagem desconhecida');
    if (pedido.codigo.trim() === '') throw new ErroDoMural(400, 'o código está vazio');
    if (Buffer.byteLength(pedido.codigo, 'utf8') > LIMITE_DO_CODIGO) throw new ErroDoMural(400, 'código grande demais');

    // O juiz decide, contra todos os casos, ocultos inclusive.
    let veredito;
    try {
      veredito = await this.juiz.julgarDesafio(desafioId, pedido.codigo, linguagem);
    } catch {
      throw new ErroDoMural(502, 'o juiz não respondeu; nada foi publicado');
    }
    if (veredito.total === 0 || veredito.aprovados !== veredito.total) {
      throw new ErroDoMural(
        422,
        `só solução aceita em todos os casos pode ser publicada — esta passou em ${veredito.aprovados} de ${veredito.total}`,
      );
    }

    const solucao: SolucaoPublicada = {
      id: randomUUID(),
      desafioId,
      autor,
      linguagem,
      codigo: pedido.codigo,
      quando: new Date().toISOString(),
      referencia: false,
    };

    // Uma por pessoa, linguagem e desafio: publicar de novo substitui a anterior.
    await this.emFila(async () => {
      const atuais = await this.carregar();
      this.publicadas = [
        ...atuais.filter((s) => !(s.desafioId === desafioId && s.autor === autor && s.linguagem === linguagem)),
        solucao,
      ];
      await this.salvar(this.publicadas);
    });

    return solucao;
  }

  private emFila<T>(tarefa: () => Promise<T>): Promise<T> {
    const proxima = this.fila.then(tarefa, tarefa);
    this.fila = proxima.catch(() => undefined);
    return proxima;
  }

  private async carregar(): Promise<SolucaoPublicada[]> {
    if (this.publicadas !== null) return this.publicadas;
    try {
      const lido: unknown = JSON.parse(await readFile(this.arquivo, 'utf8'));
      this.publicadas = Array.isArray(lido) ? (lido as SolucaoPublicada[]) : [];
    } catch {
      this.publicadas = [];
    }
    return this.publicadas;
  }

  private async carregarReferencias(): Promise<readonly SolucaoPublicada[]> {
    if (this.referencias !== null) return this.referencias;
    try {
      this.referencias = await this.fonteDeReferencias();
    } catch {
      this.referencias = [];
    }
    return this.referencias;
  }

  private async salvar(solucoes: readonly SolucaoPublicada[]): Promise<void> {
    await mkdir(dirname(this.arquivo), { recursive: true });
    const temporario = `${this.arquivo}.${process.pid}.tmp`;
    await writeFile(temporario, JSON.stringify(solucoes, null, 1));
    await rename(temporario, this.arquivo);
  }
}

function conferirDesafio(desafioId: string): void {
  if (!DESAFIOS.some((d) => d.id === desafioId)) throw new ErroDoMural(404, 'desafio desconhecido');
}

/* ── As referências ──────────────────────────────────────────────────────── */

const EXTENSOES: Readonly<Record<Exclude<LinguagemDoMural, 'javascript'>, string>> = {
  python: 'py',
  c: 'c',
  cpp: 'cpp',
  csharp: 'cs',
  java: 'java',
};

/**
 * JavaScript do gabarito da API; as outras cinco da pasta de gabaritos do
 * teste de integração. O que faltar — API sem gabarito aberto, pasta ausente —
 * simplesmente não aparece.
 */
export function referenciasDoRepositorio(juiz: JuizRemoto, pastaDeGabaritos: string): FonteDeReferencias {
  return async () => {
    const quando = new Date(0).toISOString();
    const lista: SolucaoPublicada[] = [];

    for (const desafio of DESAFIOS) {
      const base = { desafioId: desafio.id, autor: 'referência do CBLeague', quando, referencia: true } as const;

      try {
        const codigo = await juiz.solucao(desafio.id);
        lista.push({ ...base, id: `ref-${desafio.id}-javascript`, linguagem: 'javascript', codigo });
      } catch {
        // gabarito fechado neste servidor: sem referência em JavaScript
      }

      for (const [linguagem, extensao] of Object.entries(EXTENSOES) as [LinguagemDoMural, string][]) {
        try {
          const codigo = await readFile(join(pastaDeGabaritos, `${desafio.id}.${extensao}`), 'utf8');
          lista.push({ ...base, id: `ref-${desafio.id}-${linguagem}`, linguagem, codigo });
        } catch {
          // sem arquivo para esta linguagem
        }
      }
    }

    return lista;
  };
}
