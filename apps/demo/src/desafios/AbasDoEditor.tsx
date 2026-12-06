/**
 * O lugar do editor com abas: o código e os resultados das IAs (avaliação,
 * dúvida por áudio, imagem explicativa).
 *
 * Como no LeetCode, o resultado abre **no lugar** do editor, do mesmo tamanho,
 * em vez de aparecer embaixo dos testes — antes era preciso descer para ler e
 * subir para corrigir. Uma aba só existe depois que alguém pede aquele
 * serviço: sem nenhum, o editor fica sozinho, sem moldura a mais.
 *
 * O editor não sai da árvore quando outra aba está aberta, só fica oculto:
 * cursor, seleção e histórico de desfazer continuam onde estavam.
 *
 * As abas usam a gramática das de estrutura/memória/pilha (`.frentes`), para a
 * página ter um tipo de aba só.
 */
import type { JSX, ReactNode } from 'react';

export interface AbaDeResultado {
  readonly id: string;
  readonly rotulo: string;
  /** A linha pequena embaixo do rótulo: "nota 8/10", "ouvindo…". */
  readonly dica: string;
  readonly conteudo: ReactNode;
}

export interface AbasDoEditorProps {
  /** `codigo` ou o id de uma das abas de resultado. */
  readonly aba: string;
  readonly onTrocar: (aba: string) => void;
  /** Só as abas dos serviços que já foram pedidos. */
  readonly resultados: readonly AbaDeResultado[];
  /** O editor em si. */
  readonly children: ReactNode;
}

export function AbasDoEditor({ aba, onTrocar, resultados, children }: AbasDoEditorProps): JSX.Element {
  if (resultados.length === 0) return <>{children}</>;

  // Uma aba que deixou de existir (o serviço foi limpo) devolve a vez ao código.
  const ativa = resultados.some((r) => r.id === aba) ? aba : 'codigo';
  const abas = [{ id: 'codigo', rotulo: 'código', dica: 'o que você escreveu' }, ...resultados];

  return (
    <div className="abas-do-editor">
      <div className="frentes" role="tablist" aria-label="o que mostrar no lugar do editor">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            id={`aba-${a.id}`}
            aria-controls={`painel-${a.id}`}
            className="frente"
            data-ativa={ativa === a.id ? 'sim' : 'nao'}
            aria-selected={ativa === a.id}
            onClick={() => onTrocar(a.id)}
          >
            {a.rotulo}
            <span className="frente-dica">{a.dica}</span>
          </button>
        ))}
      </div>

      <div id="painel-codigo" role="tabpanel" aria-labelledby="aba-codigo" hidden={ativa !== 'codigo'}>
        {children}
      </div>

      {resultados.map((r) => (
        <div
          key={r.id}
          id={`painel-${r.id}`}
          role="tabpanel"
          aria-labelledby={`aba-${r.id}`}
          className="abas-do-editor-avaliacao"
          hidden={ativa !== r.id}
        >
          {r.conteudo}
        </div>
      ))}
    </div>
  );
}
