/**
 * A janela flutuante.
 *
 * Mais **escura** que o fundo, com um fio de 1px e o canto de 4px — o único
 * lugar onde o LazyVim arredonda. Nada de sombra, nada de blur: no terminal a
 * elevação é para dentro.
 *
 * O rodapé mostra as saídas com a sintaxe do editor (`<esc> fechar`), porque
 * quem aprendeu a fechar aqui já sabe fechar em qualquer outro lugar do
 * produto — é o mesmo contrato em toda tela.
 */
import { useEffect, useRef } from 'react';
import type { JSX, ReactNode } from 'react';

export interface FlutuanteProps {
  readonly titulo: string;
  readonly onFechar: () => void;
  /** Dica do rodapé. Ausente, mostra só a saída padrão. */
  readonly rodape?: ReactNode;
  readonly children: ReactNode;
}

export function Flutuante({ titulo, onFechar, rodape, children }: FlutuanteProps): JSX.Element {
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // O foco entra na janela ao abrir: quem navega por teclado não deve
    // precisar tabular a tela inteira para chegar até aqui.
    caixa.current?.focus();

    const aoTeclar = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onFechar();
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [onFechar]);

  return (
    <div
      className="flutuante-fundo"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      <div
        ref={caixa}
        className="flutuante"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
      >
        <header className="flutuante-titulo">
          <span>{titulo}</span>
          <button type="button" className="tecla" onClick={onFechar}>
            esc
          </button>
        </header>

        <div className="flutuante-corpo">{children}</div>

        <footer className="flutuante-rodape">
          {rodape ?? (
            <>
              <span className="tecla">esc</span> fechar
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
