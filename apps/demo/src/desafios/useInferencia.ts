/**
 * A ponte entre o que a pessoa digita e o que a tela desenha.
 *
 * Três cuidados, e cada um resolve um jeito específico de a tela ficar ruim:
 *
 * 1. **Espera a pessoa parar de digitar.** Rodar a cada tecla faria a
 *    estrutura tremer no meio de uma palavra — e metade dos estados
 *    intermediários de digitação nem compila.
 * 2. **Descarta resposta atrasada.** Um Worker que demorou devolve o resultado
 *    de um código que já não existe mais; sem o número de série, a tela voltaria
 *    no tempo sozinha.
 * 3. **Mantém o último desenho válido.** Enquanto a sintaxe está quebrada, o
 *    diagnóstico aparece e a estrutura **fica** — piscar para vazio a cada
 *    parêntese aberto é o que faz uma tela dessas ser insuportável.
 */
import { useEffect, useRef, useState } from 'react';
import type { Execucao } from '@cbleague/inferencia';

export interface EstadoDaInferencia {
  /** A última execução que rodou até o fim. Nula antes da primeira. */
  readonly execucao: Execucao | null;
  /** Erro da execução mais recente, mesmo que `execucao` seja de antes. */
  readonly erro: Execucao['erro'];
  readonly rodando: boolean;
}

const ESPERA_MS = 400;

export function useInferencia(codigo: string, entrada?: string): EstadoDaInferencia {
  const [estado, setEstado] = useState<EstadoDaInferencia>({
    execucao: null,
    erro: undefined,
    rodando: false,
  });

  const worker = useRef<Worker | null>(null);
  const serie = useRef(0);

  useEffect(() => {
    const w = new Worker(new URL('./executor.worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;

    w.onmessage = (evento: MessageEvent<{ serie: number; execucao: Execucao }>) => {
      // Chegou fora de ordem: é resposta de um código que já foi substituído.
      if (evento.data.serie !== serie.current) return;
      const { execucao } = evento.data;
      setEstado((antes) => ({
        // Execução que falhou na sintaxe não tem instantes; nesse caso o
        // desenho anterior continua na tela, com o diagnóstico ao lado.
        execucao: execucao.instantes.length > 0 ? execucao : antes.execucao,
        erro: execucao.erro,
        rodando: false,
      }));
    };

    return () => {
      w.terminate();
      worker.current = null;
    };
  }, []);

  useEffect(() => {
    if (codigo.trim() === '') {
      setEstado({ execucao: null, erro: undefined, rodando: false });
      return;
    }

    setEstado((antes) => ({ ...antes, rodando: true }));
    const id = window.setTimeout(() => {
      serie.current += 1;
      worker.current?.postMessage({
        serie: serie.current,
        codigo,
        opcoes: entrada === undefined ? {} : { entrada },
      });
    }, ESPERA_MS);

    return () => window.clearTimeout(id);
  }, [codigo, entrada]);

  return estado;
}
