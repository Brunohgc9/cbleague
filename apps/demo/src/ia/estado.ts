/**
 * O estado de um pedido a um serviço de IA: ocioso, carregando, pronto ou
 * erro — o mesmo nos três serviços, para a tela tratar todos igual.
 *
 * A regra de série é a do `useTestes`: resposta velha não escreve por cima da
 * nova. Quem pede de novo antes da primeira voltar vê só a segunda.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export type EstadoDoPedido<T> =
  | { readonly fase: 'ocioso' }
  | { readonly fase: 'carregando' }
  | { readonly fase: 'pronto'; readonly resultado: T }
  | { readonly fase: 'erro'; readonly mensagem: string };

const OCIOSO = { fase: 'ocioso' } as const;

export interface Pedido<P, T> {
  readonly estado: EstadoDoPedido<T>;
  readonly pedir: (pedido: P) => void;
  readonly limpar: () => void;
}

/** `zerarQuando` muda → o estado volta a ocioso (ex.: trocou de desafio). */
export function usePedido<P, T>(fazer: (pedido: P) => Promise<T>, zerarQuando: unknown): Pedido<P, T> {
  const [estado, setEstado] = useState<EstadoDoPedido<T>>(OCIOSO);
  const serie = useRef(0);
  const fazerRef = useRef(fazer);
  fazerRef.current = fazer;

  const limpar = useCallback(() => {
    serie.current += 1;
    setEstado(OCIOSO);
  }, []);

  useEffect(limpar, [zerarQuando, limpar]);

  const pedir = useCallback((pedido: P) => {
    serie.current += 1;
    const minha = serie.current;
    setEstado({ fase: 'carregando' });
    fazerRef.current(pedido).then(
      (resultado) => {
        if (serie.current === minha) setEstado({ fase: 'pronto', resultado });
      },
      (causa: unknown) => {
        if (serie.current !== minha) return;
        setEstado({ fase: 'erro', mensagem: causa instanceof Error ? causa.message : 'o pedido falhou' });
      },
    );
  }, []);

  return { estado, pedir, limpar };
}
