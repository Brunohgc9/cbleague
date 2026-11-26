/**
 * Rodar os casos de teste — e **só** quando alguém pede.
 *
 * ══ A separação que esta tela precisa manter ═══════════════════════════════
 *
 * Duas coisas acontecem com o código escrito aqui, e elas têm donos
 * diferentes:
 *
 * **A análise de estrutura é automática** (`useInferencia`, 400 ms depois da
 * última tecla). Ela é a razão de o produto existir: a estrutura aparecendo
 * enquanto se escreve é o que faz "eu achei que tinha feito uma árvore" virar
 * uma coisa visível. Ela não julga, não aprova e não reprova — desenha. Por
 * isso pode ser contínua sem incomodar.
 *
 * **Rodar os casos é explícito** — este arquivo. Veredito contínuo é outra
 * coisa: transforma cada tecla num julgamento, ensina a escrever tentando
 * agradar o teste em vez de pensar no problema, e enche a tela de reprovação
 * em código que ainda está pela metade. Quem escreve decide quando quer ser
 * julgado: botão, ou `Ctrl+Enter`.
 *
 * ⚠ Se você veio aqui para "deixar tudo automático de novo": foi assim antes,
 * e foi por isso que mudou. Automatize a análise à vontade; o veredito, não.
 *
 * ── Rodar × submeter ───────────────────────────────────────────────────────
 * `rodar` usa os casos visíveis — os exemplos do enunciado, os que a pessoa
 * consegue conferir na mão. `submeter` vai ao juiz da API, que guarda os casos
 * ocultos (PR03): é a diferença entre testar e ser avaliado. O bundle não tem
 * os ocultos, então não há como "submeter" local.
 *
 * Em JavaScript o `rodar` acontece aqui no browser, no Worker. Nas outras
 * cinco linguagens não há como: o `rodar` também vai ao juiz, só que na rota
 * que usa os casos visíveis (`/execucoes`), e a resposta tem a mesma forma do
 * submeter — por isso as duas chegam à tela como `veredito`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DesafioDeCodigo } from '@cbleague/compete';

import { executar, type ResultadoDaExecucao } from '../competicao/executor.js';
import type { IdDeLinguagem, ResultadoDaSubmissao } from './juiz.js';
import { juizDaApi } from './juizDaApi.js';

export type Alcance = 'visiveis' | 'todos';

export interface EstadoDosTestes {
  readonly resultado: ResultadoDaExecucao | null;
  /** A resposta do juiz da API: o `submeter`, e o `rodar` fora do JavaScript. */
  readonly veredito: ResultadoDaSubmissao | null;
  /** Por que o juiz não julgou (fora do ar, pedido recusado). `null` se julgou. */
  readonly falha: string | null;
  /** Com que alcance o resultado na tela foi produzido. */
  readonly alcance: Alcance | null;
  readonly rodando: boolean;
}

const PARADO: EstadoDosTestes = { resultado: null, veredito: null, falha: null, alcance: null, rodando: false };

export interface Testes extends EstadoDosTestes {
  readonly disparar: (codigo: string, alcance: Alcance, linguagem?: IdDeLinguagem) => void;
  readonly limpar: () => void;
}

/** Quem julga no servidor. O `alcance` escolhe a rota: `todos` submete, `visiveis` só roda. */
export type Submeter = (
  id: string,
  codigo: string,
  linguagem: IdDeLinguagem,
  alcance: Alcance,
) => Promise<ResultadoDaSubmissao>;

const julgarNaApi: Submeter = (id, codigo, linguagem, alcance) =>
  alcance === 'todos'
    ? juizDaApi.submeterDesafio(id, codigo, { linguagem })
    : juizDaApi.rodarDesafio(id, codigo, { linguagem });

export function useTestes(desafio: DesafioDeCodigo, submeter: Submeter = julgarNaApi): Testes {
  const [estado, setEstado] = useState<EstadoDosTestes>(PARADO);

  // Número de série: quem clica duas vezes rápido, ou clica em "rodar" e depois
  // em "submeter", não pode ver o resultado antigo chegar por cima do novo.
  const serie = useRef(0);

  useEffect(() => {
    serie.current += 1;
    setEstado(PARADO);
  }, [desafio.id]);

  const limpar = useCallback(() => {
    serie.current += 1;
    setEstado(PARADO);
  }, []);

  const disparar = useCallback(
    (codigo: string, alcance: Alcance, linguagem: IdDeLinguagem = 'javascript') => {
      serie.current += 1;
      const minha = serie.current;
      setEstado({ ...PARADO, alcance, rodando: true });

      if (alcance === 'todos' || linguagem !== 'javascript') {
        submeter(desafio.id, codigo, linguagem, alcance).then(
          (veredito) => {
            if (serie.current === minha) setEstado({ ...PARADO, veredito, alcance, rodando: false });
          },
          (causa: unknown) => {
            if (serie.current !== minha) return;
            const falha = causa instanceof Error ? causa.message : 'o juiz falhou';
            setEstado({ ...PARADO, falha, alcance, rodando: false });
          },
        );
        return;
      }

      void executar({
        codigo,
        funcao: desafio.funcao,
        casos: desafio.casos.filter((caso) => caso.oculto !== true),
        comparador: desafio.comparador,
      }).then((resultado) => {
        if (serie.current !== minha) return;
        setEstado({ ...PARADO, resultado, alcance, rodando: false });
      });
    },
    [desafio, submeter],
  );

  return { ...estado, disparar, limpar };
}
