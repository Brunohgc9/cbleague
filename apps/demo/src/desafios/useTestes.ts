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
 * consegue conferir na mão. `submeter` usa **todos**, inclusive os ocultos,
 * como num juiz de verdade: é a diferença entre testar e ser avaliado.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DesafioDeCodigo } from '@cbleague/compete';

import { executar, type ResultadoDaExecucao } from '../competicao/executor.js';

export type Alcance = 'visiveis' | 'todos';

export interface EstadoDosTestes {
  readonly resultado: ResultadoDaExecucao | null;
  /** Com que alcance o resultado na tela foi produzido. */
  readonly alcance: Alcance | null;
  readonly rodando: boolean;
}

const PARADO: EstadoDosTestes = { resultado: null, alcance: null, rodando: false };

export interface Testes extends EstadoDosTestes {
  readonly disparar: (codigo: string, alcance: Alcance) => void;
  readonly limpar: () => void;
}

export function useTestes(desafio: DesafioDeCodigo): Testes {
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
    (codigo: string, alcance: Alcance) => {
      serie.current += 1;
      const minha = serie.current;
      setEstado({ resultado: null, alcance, rodando: true });

      const casos =
        alcance === 'todos' ? desafio.casos : desafio.casos.filter((caso) => caso.oculto !== true);

      void executar({
        codigo,
        funcao: desafio.funcao,
        casos,
        comparador: desafio.comparador,
      }).then((resultado) => {
        if (serie.current !== minha) return;
        setEstado({ resultado, alcance, rodando: false });
      });
    },
    [desafio],
  );

  return { ...estado, disparar, limpar };
}
