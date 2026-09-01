/**
 * O executor de código do jogador.
 *
 * Roda **sempre em Web Worker**, nunca na thread principal. Isso não é zelo
 * teórico: a primeira submissão de qualquer aluno com um `while` mal escrito
 * congelaria a aba inteira, e a competição acabaria ali. No Worker, o laço
 * infinito é interrompido de fora — a página nem pisca.
 *
 * O que este arquivo **não** é: uma sandbox de segurança. O código roda no
 * browser de quem escreveu, contra os dados de quem escreveu. Quando a
 * competição valer rating de verdade, a execução vale no juiz do servidor e
 * isto aqui vira só o feedback rápido de quem está escrevendo.
 */

export interface CasoExecutado {
  readonly indice: number;
  readonly oculto: boolean;
  readonly passou: boolean;
  readonly entrada: string;
  readonly esperado: string;
  readonly obtido: string;
  readonly ms: number;
  readonly erro?: string;
}

export interface ResultadoDaExecucao {
  readonly casos: readonly CasoExecutado[];
  readonly aprovados: number;
  readonly total: number;
  /** Erro que impediu a execução inteira: sintaxe, função ausente, tempo limite. */
  readonly falhaGeral?: string;
  readonly duracaoMs: number;
}

export interface PedidoDeExecucao {
  readonly codigo: string;
  readonly funcao: string;
  readonly casos: readonly { entrada: readonly unknown[]; esperado: unknown; oculto?: boolean }[];
  readonly comparador: 'exato' | 'conjunto';
  readonly limiteMs?: number;
}

/**
 * Fonte do worker.
 *
 * Vai como string e vira `Blob` — assim não existe arquivo separado para o
 * bundler perder de vista, e a biblioteca continua sendo um import só.
 */
const FONTE_DO_WORKER = `
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Ordena listas em profundidade para comparar sem depender da ordem. */
const canonico = (valor) => {
  if (!Array.isArray(valor)) return valor;
  const dentro = valor.map(canonico);
  return dentro
    .map((item) => JSON.stringify(item))
    .sort()
    .map((texto) => JSON.parse(texto));
};

self.onmessage = (evento) => {
  const { codigo, funcao, casos, comparador } = evento.data;
  let alvo;

  try {
    // eslint-disable-next-line no-new-func
    alvo = new Function(codigo + '\\nreturn typeof ' + funcao + " === 'function' ? " + funcao + ' : null;')();
  } catch (erro) {
    self.postMessage({ falhaGeral: 'erro de sintaxe: ' + String(erro && erro.message ? erro.message : erro) });
    return;
  }

  if (typeof alvo !== 'function') {
    self.postMessage({ falhaGeral: 'não encontrei a função ' + funcao + '(...)' });
    return;
  }

  const resultados = [];

  for (let i = 0; i < casos.length; i++) {
    const caso = casos[i];
    const comeco = performance.now();

    try {
      const obtido = alvo.apply(null, JSON.parse(JSON.stringify(caso.entrada)));
      const passou =
        comparador === 'conjunto'
          ? igual(canonico(obtido), canonico(caso.esperado))
          : igual(obtido, caso.esperado);

      resultados.push({
        indice: i,
        oculto: caso.oculto === true,
        passou,
        entrada: JSON.stringify(caso.entrada).slice(1, -1),
        esperado: JSON.stringify(caso.esperado),
        obtido: JSON.stringify(obtido === undefined ? null : obtido),
        ms: Math.round((performance.now() - comeco) * 100) / 100,
      });
    } catch (erro) {
      resultados.push({
        indice: i,
        oculto: caso.oculto === true,
        passou: false,
        entrada: JSON.stringify(caso.entrada).slice(1, -1),
        esperado: JSON.stringify(caso.esperado),
        obtido: '—',
        ms: Math.round((performance.now() - comeco) * 100) / 100,
        erro: String(erro && erro.message ? erro.message : erro),
      });
    }
  }

  self.postMessage({ casos: resultados });
};
`;

let urlDoWorker: string | null = null;

function obterUrl(): string {
  if (urlDoWorker === null) {
    urlDoWorker = URL.createObjectURL(new Blob([FONTE_DO_WORKER], { type: 'text/javascript' }));
  }
  return urlDoWorker;
}

const LIMITE_PADRAO = 2500;

/**
 * Executa o código contra os casos. Nunca lança: falha de sintaxe, função
 * ausente e laço infinito viram resultado, não exceção — tela quebrada por
 * causa de código errado do usuário é bug do produto, não do usuário.
 */
export function executar(pedido: PedidoDeExecucao): Promise<ResultadoDaExecucao> {
  const limite = pedido.limiteMs ?? LIMITE_PADRAO;
  const comeco = performance.now();

  return new Promise((resolver) => {
    const worker = new Worker(obterUrl());

    const encerrar = (parcial: Partial<ResultadoDaExecucao>): void => {
      clearTimeout(cronometro);
      worker.terminate();
      resolver({
        casos: parcial.casos ?? [],
        aprovados: (parcial.casos ?? []).filter((caso) => caso.passou).length,
        total: pedido.casos.length,
        ...(parcial.falhaGeral !== undefined ? { falhaGeral: parcial.falhaGeral } : {}),
        duracaoMs: Math.round(performance.now() - comeco),
      });
    };

    // O laço infinito morre aqui, sem levar a aba junto.
    const cronometro = setTimeout(() => {
      encerrar({
        falhaGeral: `tempo limite de ${limite}ms — provável laço infinito`,
      });
    }, limite);

    worker.onmessage = (evento: MessageEvent<Partial<ResultadoDaExecucao>>) => {
      encerrar(evento.data);
    };

    worker.onerror = (evento) => {
      encerrar({ falhaGeral: evento.message || 'erro ao executar' });
    };

    worker.postMessage({
      codigo: pedido.codigo,
      funcao: pedido.funcao,
      casos: pedido.casos,
      comparador: pedido.comparador,
    });
  });
}
