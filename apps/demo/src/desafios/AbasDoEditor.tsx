/**
 * O lugar do editor com duas abas: o código e a avaliação da IA.
 *
 * Como no LeetCode, a avaliação abre **no lugar** do editor, do mesmo tamanho,
 * em vez de aparecer embaixo dos testes — antes era preciso descer para ler e
 * subir para corrigir. A aba só existe depois que alguém pede uma avaliação:
 * sem ela, o editor fica sozinho, sem moldura a mais.
 *
 * O editor não sai da árvore quando a avaliação está aberta, só fica oculto:
 * cursor, seleção e histórico de desfazer continuam onde estavam.
 *
 * As abas usam a gramática das de estrutura/memória/pilha (`.frentes`), para a
 * página ter um tipo de aba só.
 */
import type { JSX, ReactNode } from 'react';

import type { EstadoDaAvaliacao } from './avaliacaoDaIa.js';
import { PainelDaAvaliacao } from './PainelDaAvaliacao.js';

export type AbaDoEditor = 'codigo' | 'avaliacao';

export interface AbasDoEditorProps {
  readonly aba: AbaDoEditor;
  readonly onTrocar: (aba: AbaDoEditor) => void;
  readonly avaliacao: EstadoDaAvaliacao;
  /** O editor em si. */
  readonly children: ReactNode;
}

function rotuloDaAvaliacao(estado: EstadoDaAvaliacao): string {
  if (estado.fase === 'carregando') return 'avaliando…';
  if (estado.fase === 'pronto') return `nota ${estado.avaliacao.nota}/10`;
  if (estado.fase === 'erro') return 'não veio';
  return '';
}

export function AbasDoEditor({ aba, onTrocar, avaliacao, children }: AbasDoEditorProps): JSX.Element {
  if (avaliacao.fase === 'ocioso') return <>{children}</>;

  const naAvaliacao = aba === 'avaliacao';

  return (
    <div className="abas-do-editor">
      <div className="frentes" role="tablist" aria-label="o que mostrar no lugar do editor">
        <button
          type="button"
          role="tab"
          id="aba-codigo"
          aria-controls="painel-codigo"
          className="frente"
          data-ativa={naAvaliacao ? 'nao' : 'sim'}
          aria-selected={!naAvaliacao}
          onClick={() => onTrocar('codigo')}
        >
          código
          <span className="frente-dica">o que você escreveu</span>
        </button>
        <button
          type="button"
          role="tab"
          id="aba-avaliacao"
          aria-controls="painel-avaliacao"
          className="frente"
          data-ativa={naAvaliacao ? 'sim' : 'nao'}
          aria-selected={naAvaliacao}
          onClick={() => onTrocar('avaliacao')}
        >
          avaliação da IA
          <span className="frente-dica">{rotuloDaAvaliacao(avaliacao)}</span>
        </button>
      </div>

      <div id="painel-codigo" role="tabpanel" aria-labelledby="aba-codigo" hidden={naAvaliacao}>
        {children}
      </div>

      <div
        id="painel-avaliacao"
        role="tabpanel"
        aria-labelledby="aba-avaliacao"
        className="abas-do-editor-avaliacao"
        hidden={!naAvaliacao}
      >
        <PainelDaAvaliacao estado={avaliacao} />
      </div>
    </div>
  );
}
