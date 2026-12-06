/**
 * O gravador da dúvida: microfone → `MediaRecorder` → um `Blob` de áudio.
 *
 * Para sozinho em `LIMITE_EM_SEGUNDOS`: uma dúvida cabe em dois minutos, e o
 * servidor recusa áudio grande demais. Cada falha do navegador vira uma frase
 * que diz o que fazer — permissão negada é a mais comum, e "NotAllowedError"
 * não ajuda ninguém.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export const LIMITE_EM_SEGUNDOS = 120;

export type EstadoDoGravador =
  | { readonly fase: 'parado' }
  | { readonly fase: 'pedindo-permissao' }
  | { readonly fase: 'gravando'; readonly segundos: number }
  | { readonly fase: 'erro'; readonly mensagem: string };

export interface Gravador {
  readonly estado: EstadoDoGravador;
  readonly iniciar: () => void;
  /** Para e entrega o áudio para `aoTerminar`. */
  readonly parar: () => void;
  /** Para e joga o áudio fora. */
  readonly cancelar: () => void;
}

function mensagemDeErro(erro: unknown): string {
  const nome = erro instanceof DOMException ? erro.name : '';
  if (nome === 'NotAllowedError') return 'o navegador não deixou usar o microfone; libere a permissão no cadeado da barra de endereço';
  if (nome === 'NotFoundError') return 'nenhum microfone encontrado';
  return 'não deu para gravar neste navegador';
}

export function useGravador(aoTerminar: (audio: Blob) => void): Gravador {
  const [estado, setEstado] = useState<EstadoDoGravador>({ fase: 'parado' });
  const gravador = useRef<MediaRecorder | null>(null);
  const pedacos = useRef<Blob[]>([]);
  const descartar = useRef(false);
  const relogio = useRef<number | undefined>(undefined);
  const aoTerminarRef = useRef(aoTerminar);
  aoTerminarRef.current = aoTerminar;

  const encerrar = useCallback((jogarFora: boolean) => {
    descartar.current = jogarFora;
    window.clearInterval(relogio.current);
    if (gravador.current?.state === 'recording') gravador.current.stop();
  }, []);

  useEffect(() => () => encerrar(true), [encerrar]);

  const iniciar = useCallback(() => {
    if (typeof MediaRecorder === 'undefined' || navigator.mediaDevices?.getUserMedia === undefined) {
      setEstado({ fase: 'erro', mensagem: 'este navegador não grava áudio' });
      return;
    }
    setEstado({ fase: 'pedindo-permissao' });
    navigator.mediaDevices.getUserMedia({ audio: true }).then(
      (fluxo) => {
        const tipo = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
        const novo = new MediaRecorder(fluxo, tipo ? { mimeType: tipo } : undefined);
        pedacos.current = [];
        descartar.current = false;
        novo.ondataavailable = (e) => pedacos.current.push(e.data);
        novo.onstop = () => {
          for (const trilha of fluxo.getTracks()) trilha.stop();
          setEstado({ fase: 'parado' });
          if (!descartar.current) aoTerminarRef.current(new Blob(pedacos.current, { type: novo.mimeType || 'audio/webm' }));
        };
        gravador.current = novo;
        novo.start();
        const inicio = Date.now();
        setEstado({ fase: 'gravando', segundos: 0 });
        relogio.current = window.setInterval(() => {
          const segundos = Math.floor((Date.now() - inicio) / 1000);
          if (segundos >= LIMITE_EM_SEGUNDOS) encerrar(false);
          else setEstado({ fase: 'gravando', segundos });
        }, 250);
      },
      (erro: unknown) => setEstado({ fase: 'erro', mensagem: mensagemDeErro(erro) }),
    );
  }, [encerrar]);

  return { estado, iniciar, parar: () => encerrar(false), cancelar: () => encerrar(true) };
}
