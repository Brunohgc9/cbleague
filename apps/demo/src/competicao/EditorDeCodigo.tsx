/**
 * Editor de código mínimo.
 *
 * `textarea` com numeração alinhada, e não um editor completo, por uma razão de
 * orçamento: CodeMirror 6 custa ~200 KB para entregar recursos — dobrar
 * parênteses, LSP, temas — que ninguém usa nos noventa segundos de uma partida.
 * Quando o modo de estudo pedir refatoração longa, aí o editor de verdade se
 * paga; aqui ele seria peso morto na rota mais quente do produto.
 *
 * O que **não** foi cortado: Tab que indenta (sem isso ninguém escreve nada),
 * numeração sincronizada com a rolagem, e fonte monoespaçada de verdade.
 */
import { useEffect, useRef } from 'react';
import type { JSX } from 'react';

export interface EditorDeCodigoProps {
  readonly valor: string;
  readonly onChange: (valor: string) => void;
  readonly somenteLeitura?: boolean;
  readonly rotulo: string;
}

export function EditorDeCodigo({
  valor,
  onChange,
  somenteLeitura = false,
  rotulo,
}: EditorDeCodigoProps): JSX.Element {
  const area = useRef<HTMLTextAreaElement>(null);
  const numeros = useRef<HTMLDivElement>(null);
  const linhas = valor.split('\n');

  /** A numeração acompanha a rolagem do texto — senão desalinha na primeira tela cheia. */
  useEffect(() => {
    const campo = area.current;
    const coluna = numeros.current;
    if (campo === null || coluna === null) return;

    const acompanhar = (): void => {
      coluna.scrollTop = campo.scrollTop;
    };
    campo.addEventListener('scroll', acompanhar);
    return () => campo.removeEventListener('scroll', acompanhar);
  }, []);

  /** O piloto automático digita: manter a visão no fim do texto. */
  useEffect(() => {
    const campo = area.current;
    if (campo !== null && somenteLeitura) campo.scrollTop = campo.scrollHeight;
  }, [valor, somenteLeitura]);

  return (
    <div className="editor" data-lendo={somenteLeitura ? 'sim' : 'nao'}>
      <div className="editor-numeros" ref={numeros} aria-hidden="true">
        {linhas.map((_, i) => (
          <span key={i}>{i + 1}</span>
        ))}
      </div>

      <textarea
        ref={area}
        className="editor-texto"
        value={valor}
        onChange={(evento) => onChange(evento.target.value)}
        readOnly={somenteLeitura}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-label={rotulo}
        onKeyDown={(evento) => {
          if (evento.key !== 'Tab') return;
          evento.preventDefault();

          const campo = evento.currentTarget;
          const { selectionStart, selectionEnd } = campo;
          const novo = `${valor.slice(0, selectionStart)}  ${valor.slice(selectionEnd)}`;
          onChange(novo);

          // Devolve o cursor depois dos dois espaços: sem isto, o cursor volta
          // para o começo a cada Tab e escrever vira sofrimento.
          requestAnimationFrame(() => {
            campo.selectionStart = selectionStart + 2;
            campo.selectionEnd = selectionStart + 2;
          });
        }}
      />
    </div>
  );
}
