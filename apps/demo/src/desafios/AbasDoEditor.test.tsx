/**
 * @vitest-environment happy-dom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { AbasDoEditor } from './AbasDoEditor.js';
import { PainelDaAvaliacao } from './PainelDaAvaliacao.js';
import type { EstadoDaAvaliacao } from './avaliacaoDaIa.js';

afterEach(cleanup);

function Pagina({ estado, inicial = 'avaliacao' }: { estado: EstadoDaAvaliacao; inicial?: string }) {
  const [aba, setAba] = useState(inicial);
  const resultados =
    estado.fase === 'ocioso'
      ? []
      : [{ id: 'avaliacao', rotulo: 'avaliação da IA', dica: '', conteudo: <PainelDaAvaliacao estado={estado} /> }];
  return (
    <AbasDoEditor aba={aba} onTrocar={setAba} resultados={resultados}>
      <textarea aria-label="editor" defaultValue="meu código" />
    </AbasDoEditor>
  );
}

describe('AbasDoEditor', () => {
  it('sem avaliação pedida, é só o editor — sem abas', () => {
    render(<Pagina estado={{ fase: 'ocioso' }} />);
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.getByLabelText('editor')).toBeTruthy();
  });

  it('a avaliação abre no lugar do editor, e o editor continua montado, só oculto', () => {
    render(<Pagina estado={{ fase: 'carregando' }} />);

    expect(screen.getByRole('tab', { name: /avaliação da IA/ }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('status').textContent).toContain('lendo o seu código');
    const editor = screen.getByLabelText('editor');
    expect(editor.closest('[role=tabpanel]')?.hasAttribute('hidden')).toBe(true);
  });

  it('voltar para o código mostra o editor com o que estava escrito', () => {
    render(<Pagina estado={{ fase: 'erro', mensagem: 'sem chave' }} />);

    fireEvent.click(screen.getByRole('tab', { name: /código/ }));

    const editor = screen.getByLabelText('editor') as HTMLTextAreaElement;
    expect(editor.closest('[role=tabpanel]')?.hasAttribute('hidden')).toBe(false);
    expect(editor.value).toBe('meu código');
  });
});
