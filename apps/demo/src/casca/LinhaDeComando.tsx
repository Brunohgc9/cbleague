/**
 * A linha de comando — o `:` do editor.
 *
 * Existe pela mesma razão que existe no Vim: quem já sabe onde quer chegar não
 * deveria precisar navegar até lá. `:duelo` abre um duelo. `:tema day` troca o
 * tema. E, como no editor, a lista de comandos aparece enquanto se digita, o
 * que faz da linha o seu próprio manual.
 *
 * Não é busca difusa. É prefixo, ordenado, previsível — porque o valor aqui é
 * a pessoa **decorar** o comando e parar de olhar a lista.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';

export interface Comando {
  readonly nome: string;
  readonly descricao: string;
  readonly executar: (argumento: string) => void;
}

export interface LinhaDeComandoProps {
  readonly comandos: readonly Comando[];
  readonly onFechar: () => void;
}

export function LinhaDeComando({ comandos, onFechar }: LinhaDeComandoProps): JSX.Element {
  const [texto, setTexto] = useState('');
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    campo.current?.focus();
  }, []);

  const [nome = '', ...resto] = texto.trim().split(/\s+/);
  const argumento = resto.join(' ');

  const sugestoes = useMemo(
    () => comandos.filter((c) => c.nome.startsWith(nome)).slice(0, 6),
    [comandos, nome],
  );

  const executar = (): void => {
    // Casamento exato ganha do prefixo: quem digitou o comando inteiro quis
    // aquele comando, mesmo que outro comece com o mesmo texto.
    const escolhido = comandos.find((c) => c.nome === nome) ?? sugestoes[0];
    if (escolhido !== undefined) escolhido.executar(argumento);
    onFechar();
  };

  return (
    <>
      {sugestoes.length > 0 && texto.length > 0 && (
        <ul className="comando-sugestoes">
          {sugestoes.map((c, i) => (
            <li key={c.nome} className="comando-sugestao" data-alvo={i === 0 ? 'sim' : 'nao'}>
              <span className="comando-nome">:{c.nome}</span>
              <span className="comentario">{c.descricao}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="linha-comando">
        <span className="linha-comando-prompt" aria-hidden="true">
          :
        </span>
        <input
          ref={campo}
          className="linha-comando-campo"
          value={texto}
          aria-label="comando"
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') executar();
            if (e.key === 'Escape') onFechar();
          }}
        />
        <span className="linha-comando-dica">
          <span className="tecla">enter</span> executar <span className="tecla">esc</span> sair
        </span>
      </div>
    </>
  );
}
