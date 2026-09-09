/**
 * O Worker que roda o código do aluno.
 *
 * A thread principal nunca executa código de usuário. Não é zelo teórico: o
 * primeiro `while` mal escrito congelaria a aba enquanto a pessoa digita, e
 * esta tela **roda a cada tecla**. Aqui o laço infinito é interrompido de fora
 * e a página nem pisca.
 *
 * O parser também mora só aqui: este arquivo vira um chunk separado, e o
 * orçamento da rota principal não paga por ele (ADR-011).
 */
import { executar, type OpcoesDeExecucao } from '@cbleague/inferencia';

export interface PedidoDeInferencia {
  /** Ecoa na resposta: descarta resultado de uma execução já superada. */
  readonly serie: number;
  readonly codigo: string;
  readonly opcoes?: OpcoesDeExecucao;
}

self.onmessage = (evento: MessageEvent<PedidoDeInferencia>) => {
  const { serie, codigo, opcoes } = evento.data;
  try {
    self.postMessage({ serie, execucao: executar(codigo, opcoes ?? {}) });
  } catch (problema) {
    // Falha do próprio runner, não do aluno. Vira erro na linha 1 em vez de
    // silêncio — silêncio aqui pareceria "seu código não faz nada".
    const e = problema as { message?: string };
    self.postMessage({
      serie,
      execucao: {
        instantes: [],
        eventos: [],
        recursao: { classe: 'nenhuma', confianca: 0, porque: '', profundidadeMaxima: 0, totalDeChamadas: 0, ramificacao: 0, repetidos: 0, ciclo: [], chamadas: [] },
        retorno: undefined,
        erro: { mensagem: e.message ?? 'falha ao executar', linha: 1 },
        truncado: false,
        ms: 0,
        funcoes: [],
      },
    });
  }
};
