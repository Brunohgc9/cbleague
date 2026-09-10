/**
 * A casca React em volta do CodeMirror.
 *
 * Ela existe para três coisas, e nenhuma delas é desenhar:
 *
 * 1. **Segurar a fronteira do chunk.** O `import()` mora aqui e em nenhum
 *    outro lugar. `@codemirror/*` nunca aparece num import estático de tela.
 * 2. **Não deixar a pessoa esperando.** Enquanto o chunk viaja, um `textarea`
 *    de verdade ocupa o lugar e aceita texto. O CodeMirror monta com o que já
 *    foi escrito, então nada se perde no caminho.
 * 3. **Não quebrar quando o chunk não chega.** Rede caída ou build velho em
 *    cache deixam o `textarea` no lugar, com um aviso — e a página continua
 *    servindo para resolver o problema, que é o que ela existe para fazer.
 *
 * O React não re-renderiza por causa do editor: quem manda no DOM do editor é
 * o CodeMirror, e as três instruções que a tela dá a ele (valor, linguagem,
 * linha em execução) saem de `useEffect`, não de JSX.
 */
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';

import type { EditorMontado } from './editorCodeMirror.js';
import type { IdDeLinguagem } from './linguagens.js';

type Estado = 'carregando' | 'pronto' | 'falhou';

export interface EditorDeDesafioProps {
  readonly valor: string;
  readonly onChange: (valor: string) => void;
  /** `Ctrl`/`Cmd` + `Enter` — o mesmo gesto do botão de rodar. */
  readonly onRodar: () => void;
  readonly linguagem: IdDeLinguagem;
  /** Linha que a execução está pisando; some do gutter quando indefinida. */
  readonly linhaAtual: number | undefined;
  readonly rotulo: string;
}

export function EditorDeDesafio({
  valor,
  onChange,
  onRodar,
  linguagem,
  linhaAtual,
  rotulo,
}: EditorDeDesafioProps): JSX.Element {
  const hospedeiro = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorMontado | null>(null);
  const [estado, setEstado] = useState<Estado>('carregando');

  // O CodeMirror é montado uma vez e vive fora do ciclo do React. Estas
  // referências entregam a ele a versão mais nova das funções sem que a
  // montagem dependa delas — remontar o editor a cada tecla apagaria o
  // histórico de desfazer e a posição do cursor.
  const ultimas = useRef({ valor, linguagem, onChange, onRodar });

  // Sem lista de dependências: roda depois de todo render, e é declarado antes
  // do efeito de montagem para já estar atualizado quando ele ler daqui.
  useEffect(() => {
    ultimas.current = { valor, linguagem, onChange, onRodar };
  });

  useEffect(() => {
    const pai = hospedeiro.current;
    if (pai === null) return;

    let vivo = true;
    void import('./editorCodeMirror.js')
      .then(async (modulo) => {
        const montado = await modulo.montar({
          pai,
          valor: ultimas.current.valor,
          linguagem: ultimas.current.linguagem,
          rotulo,
          aoMudar: (novo) => ultimas.current.onChange(novo),
          aoRodar: () => ultimas.current.onRodar(),
        });
        // O StrictMode monta, desmonta e monta de novo; sem esta guarda o
        // editor do primeiro ciclo ficaria órfão dentro do DOM.
        if (!vivo) {
          montado.destruir();
          return;
        }
        editor.current = montado;
        setEstado('pronto');
      })
      .catch(() => {
        if (vivo) setEstado('falhou');
      });

    return () => {
      vivo = false;
      editor.current?.destruir();
      editor.current = null;
    };
  }, [rotulo]);

  useEffect(() => {
    editor.current?.definirValor(valor);
  }, [valor, estado]);

  useEffect(() => {
    void editor.current?.definirLinguagem(linguagem);
  }, [linguagem, estado]);

  useEffect(() => {
    editor.current?.definirLinhaAtual(linhaAtual);
  }, [linhaAtual, estado]);

  return (
    <div className="editor-desafio" data-editor={estado}>
      <div className="editor-desafio-cm" ref={hospedeiro} />

      {estado !== 'pronto' && (
        <textarea
          className="editor-desafio-texto"
          value={valor}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label={rotulo}
          onChange={(evento) => onChange(evento.target.value)}
          onKeyDown={(evento) => {
            if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) {
              evento.preventDefault();
              onRodar();
            }
          }}
        />
      )}

      {estado === 'falhou' && (
        <p className="editor-desafio-recado" role="status">
          o editor completo não carregou — você continua escrevendo aqui, sem cor de sintaxe
        </p>
      )}
    </div>
  );
}
