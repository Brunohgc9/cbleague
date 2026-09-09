/**
 * A execução observada.
 *
 * Instrumenta o código, roda, e devolve a linha do tempo: cada instante tem a
 * linha, a profundidade da pilha e a **fotografia da memória** daquele ponto.
 * A classificação não é feita aqui — a tela pede `inferir(instante.heap)` do
 * passo que está mostrando, e é isso que faz a estrutura aparecer se montando
 * em vez de aparecer pronta.
 *
 * ── Onde isto roda ─────────────────────────────────────────────────────────
 * Sempre em Web Worker, nunca na thread principal. O laço infinito do aluno é
 * interrompido de fora e a aba nem pisca. O orçamento de passos aqui dentro é
 * a segunda rede, não a primeira: um `while (true) i++;` sem bloco não tem
 * nenhuma instrução para contar, e só o Worker segura esse caso.
 */
import { fotografar, type Heap, type LimitesDaFoto } from './heap.js';
import { instrumentar } from './instrumentar.js';
import { inferirRecursao, type EventoDePilha, type InferenciaDeRecursao } from './recursao.js';

export interface Instante {
  readonly linha: number;
  /** Nome da função no topo da pilha; vazio no corpo do módulo. */
  readonly funcao: string;
  readonly profundidade: number;
  /** As variáveis vivas naquele ponto e tudo que elas alcançam. */
  readonly heap: Heap;
}

export interface Execucao {
  readonly instantes: readonly Instante[];
  readonly eventos: readonly EventoDePilha[];
  readonly recursao: InferenciaDeRecursao;
  readonly retorno: unknown;
  /** Mensagem de erro do aluno — sintaxe, exceção ou orçamento estourado. */
  readonly erro?: { readonly mensagem: string; readonly linha: number };
  /** A linha do tempo bateu no teto: o desenho é dos primeiros passos. */
  readonly truncado: boolean;
  readonly ms: number;
  readonly funcoes: readonly string[];
}

export interface OpcoesDeExecucao {
  /** Nome da função a chamar. Ausente, roda só o corpo do módulo. */
  readonly entrada?: string;
  readonly argumentos?: readonly unknown[];
  /** Teto de instantes guardados. Passar disso o programa segue, sem foto. */
  readonly maxInstantes?: number;
  /** Teto de instruções executadas. É a rede contra laço infinito com corpo. */
  readonly maxPassos?: number;
  readonly limitesDaFoto?: LimitesDaFoto;
}

const PADRAO = { maxInstantes: 600, maxPassos: 200_000 };

/** Sinaliza estouro de orçamento sem se confundir com erro do aluno. */
class OrcamentoEstourado extends Error {}

export function executar(fonte: string, opcoes: OpcoesDeExecucao = {}): Execucao {
  const inicio = Date.now();
  const maxInstantes = opcoes.maxInstantes ?? PADRAO.maxInstantes;
  const maxPassos = opcoes.maxPassos ?? PADRAO.maxPassos;

  const preparado = instrumentar(fonte);
  if (preparado.erro !== undefined) {
    return {
      instantes: [],
      eventos: [],
      recursao: inferirRecursao([]),
      retorno: undefined,
      erro: preparado.erro,
      truncado: false,
      ms: Date.now() - inicio,
      funcoes: [],
    };
  }

  const instantes: Instante[] = [];
  const eventos: EventoDePilha[] = [];
  const pilha: string[] = [];
  let passos = 0;
  let truncado = false;

  const __entra = (funcao: string, args: readonly unknown[], linha: number): void => {
    pilha.push(funcao);
    eventos.push({
      tipo: 'entra',
      funcao,
      // Argumento comparável é primitivo. Um objeto resumido como `{…}` faria
      // `inserir(arvoreA, 5)` e `inserir(arvoreB, 5)` parecerem a mesma
      // chamada, e a tela acusaria desperdício onde não houve. Quando não dá
      // para comparar, a assinatura fica vazia e a contagem de subproblema
      // repetido simplesmente não opina.
      argumentos: args.every(comparavel) ? args.map(resumir).join(',') : '',
      linha,
    });
  };

  const __sai = (funcao: string, linha: number): void => {
    pilha.pop();
    eventos.push({ tipo: 'sai', funcao, argumentos: '', linha });
  };

  const __passo = (linha: number, locais: Record<string, unknown>): void => {
    passos += 1;
    if (passos > maxPassos) {
      throw new OrcamentoEstourado(
        `mais de ${maxPassos.toLocaleString('pt-BR')} instruções — provavelmente há um laço que não termina`,
      );
    }
    if (instantes.length >= maxInstantes) {
      truncado = true;
      return;
    }
    instantes.push({
      linha,
      funcao: pilha[pilha.length - 1] ?? '',
      profundidade: pilha.length,
      heap: fotografar(locais, opcoes.limitesDaFoto),
    });
  };

  let retorno: unknown;
  let erro: Execucao['erro'];

  try {
    const alvo = opcoes.entrada ?? '';
    const corpo =
      alvo === ''
        ? preparado.codigo
        : `${preparado.codigo}\n;return typeof ${alvo}==="function"?${alvo}:undefined;`;

    const criar = new Function('__entra', '__sai', '__passo', corpo) as (
      e: typeof __entra,
      s: typeof __sai,
      p: typeof __passo,
    ) => unknown;

    const devolvido = criar(__entra, __sai, __passo);

    if (alvo !== '') {
      if (typeof devolvido !== 'function') {
        erro = { mensagem: `não achei a função \`${alvo}\` no seu código`, linha: 1 };
      } else {
        retorno = (devolvido as (...a: unknown[]) => unknown)(...(opcoes.argumentos ?? []));
      }
    }
  } catch (problema) {
    if (problema instanceof OrcamentoEstourado) {
      erro = { mensagem: problema.message, linha: instantes[instantes.length - 1]?.linha ?? 1 };
      truncado = true;
    } else {
      const e = problema as { message?: string };
      // A linha do último instante é onde o programa estava — é a informação
      // que o aluno precisa, e a pilha do navegador não a dá de graça.
      erro = {
        mensagem: e.message ?? String(problema),
        linha: instantes[instantes.length - 1]?.linha ?? 1,
      };
    }
  }

  return {
    instantes,
    eventos,
    recursao: inferirRecursao(eventos),
    retorno,
    ...(erro === undefined ? {} : { erro }),
    truncado,
    ms: Date.now() - inicio,
    funcoes: preparado.funcoes,
  };
}

/**
 * Dois argumentos iguais significam o mesmo subproblema?
 *
 * Só quando são primitivos. Duas árvores diferentes passadas para a mesma
 * função são dois subproblemas diferentes, e nenhum resumo curto de objeto
 * consegue dizer isso sem percorrer a estrutura inteira a cada chamada.
 */
const comparavel = (v: unknown): boolean => v === null || typeof v !== 'object';

/** Argumento em texto curto e estável, para casar repetição de subproblema. */
function resumir(v: unknown): string {
  if (v === null) return 'null';
  if (typeof v === 'string') return v.length > 12 ? `"${v.slice(0, 11)}…"` : `"${v}"`;
  return String(v);
}

/** Reexportado por conveniência: a tela pede a foto de um instante. */
export type { Heap };
