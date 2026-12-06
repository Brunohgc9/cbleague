/**
 * O botão "avaliar com IA": manda o código e o último resultado dos testes ao
 * servidor (`apps/servidor`, rota `/avaliacoes`), que pergunta ao Claude.
 *
 * A chave da Anthropic é a que a pessoa colou em "chaves de IA"; ela vai no
 * cabeçalho do pedido e o servidor não a guarda. E daqui não sai nada de caso
 * oculto além de passou/falhou — o servidor descarta o resto de qualquer
 * jeito, mas o cliente não precisa nem mandar.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComplexidadeIdeal, DesafioDeCodigo } from '@cbleague/compete';

import type { ResultadoDaExecucao } from '../competicao/executor.js';
import { criarPostDeIa, type Buscar } from '../ia/servidor.js';
import type { IdDeLinguagem, ResultadoDaSubmissao } from './juiz.js';

export interface ObservacaoDaIa {
  readonly tipo: 'elogio' | 'problema' | 'sugestao';
  readonly linha: number | null;
  readonly texto: string;
}

export interface AvaliacaoDaIa {
  readonly nota: number;
  readonly resumo: string;
  /** A complexidade da solução do aluno (lida pela IA) ao lado da ideal (dado do desafio). */
  readonly complexidade: {
    readonly tempo: string;
    readonly espaco: string;
    readonly tempoOtimo: boolean;
    readonly espacoOtimo: boolean;
    readonly explicacao: string;
    readonly comoMelhorar: string;
    readonly ideal: ComplexidadeIdeal;
  };
  readonly observacoes: readonly ObservacaoDaIa[];
  readonly proximoPasso: string;
  readonly modelo: string;
}

interface CasoParaAvaliar {
  readonly oculto: boolean;
  readonly passou: boolean;
  readonly entrada?: string;
  readonly esperado?: string;
  readonly obtido?: string;
  readonly detalhe?: string;
}

export interface ResultadoParaAvaliar {
  readonly veredito: string;
  readonly aprovados: number;
  readonly total: number;
  readonly casos: readonly CasoParaAvaliar[];
}

const visivel = (oculto: boolean, campos: Omit<CasoParaAvaliar, 'oculto' | 'passou'>) => (oculto ? {} : campos);

/** O resultado do juiz (submeter, ou rodar fora do JS) no formato que a avaliação lê. */
export function doJuiz(r: ResultadoDaSubmissao): ResultadoParaAvaliar {
  return {
    veredito: r.veredito,
    aprovados: r.aprovados,
    total: r.total,
    casos: r.casos.map((c) => ({
      oculto: c.oculto,
      passou: c.veredito === 'aceito',
      ...visivel(c.oculto, {
        ...(c.entrada !== null ? { entrada: c.entrada } : {}),
        ...(c.esperado !== null ? { esperado: c.esperado } : {}),
        ...(c.obtido ? { obtido: c.obtido } : {}),
        ...(c.detalhe ? { detalhe: c.detalhe } : {}),
      }),
    })),
  };
}

/** O resultado do "rodar" em JavaScript, que acontece no browser. */
export function doNavegador(r: ResultadoDaExecucao): ResultadoParaAvaliar {
  const todos = r.total > 0 && r.aprovados === r.total;
  return {
    veredito: r.falhaGeral ?? (todos ? 'aceito' : 'resposta-errada'),
    aprovados: r.aprovados,
    total: r.total,
    casos: r.casos.map((c) => ({
      oculto: c.oculto,
      passou: c.passou,
      ...visivel(c.oculto, {
        entrada: c.entrada,
        esperado: c.esperado,
        obtido: c.obtido,
        ...(c.erro !== undefined ? { detalhe: c.erro } : {}),
      }),
    })),
  };
}

export interface PedidoDeAvaliacao {
  readonly desafioId: string;
  readonly linguagem: IdDeLinguagem;
  readonly codigo: string;
  readonly resultado?: ResultadoParaAvaliar;
}

export type PedirAvaliacao = (pedido: PedidoDeAvaliacao) => Promise<AvaliacaoDaIa>;

/** O pedido a `/avaliacoes`, com a chave da Anthropic no cabeçalho (`ia/servidor.ts`). */
export function criarPedirAvaliacao(baseUrl?: string, buscar?: Buscar): PedirAvaliacao {
  const postar = criarPostDeIa(baseUrl, buscar);
  return (pedido) => postar<AvaliacaoDaIa>('/avaliacoes', pedido, 'avaliação');
}

export type EstadoDaAvaliacao =
  | { readonly fase: 'ocioso' }
  | { readonly fase: 'carregando' }
  | { readonly fase: 'pronto'; readonly avaliacao: AvaliacaoDaIa }
  | { readonly fase: 'erro'; readonly mensagem: string };

const OCIOSO: EstadoDaAvaliacao = { fase: 'ocioso' };

export interface Avaliacao {
  readonly estado: EstadoDaAvaliacao;
  readonly avaliar: (pedido: Omit<PedidoDeAvaliacao, 'desafioId'>) => void;
  readonly limpar: () => void;
}

/** O estado do botão. Mesma regra de série do `useTestes`: resposta velha não escreve por cima da nova. */
export function useAvaliacao(desafio: DesafioDeCodigo, pedir: PedirAvaliacao = criarPedirAvaliacao()): Avaliacao {
  const [estado, setEstado] = useState<EstadoDaAvaliacao>(OCIOSO);
  const serie = useRef(0);
  const pedirRef = useRef(pedir);
  pedirRef.current = pedir;

  const limpar = useCallback(() => {
    serie.current += 1;
    setEstado(OCIOSO);
  }, []);

  useEffect(limpar, [desafio.id, limpar]);

  const avaliar = useCallback(
    (pedido: Omit<PedidoDeAvaliacao, 'desafioId'>) => {
      serie.current += 1;
      const minha = serie.current;
      setEstado({ fase: 'carregando' });
      pedirRef.current({ ...pedido, desafioId: desafio.id }).then(
        (avaliacao) => {
          if (serie.current === minha) setEstado({ fase: 'pronto', avaliacao });
        },
        (causa: unknown) => {
          if (serie.current !== minha) return;
          setEstado({ fase: 'erro', mensagem: causa instanceof Error ? causa.message : 'a avaliação falhou' });
        },
      );
    },
    [desafio.id],
  );

  return { estado, avaliar, limpar };
}
