/**
 * @vitest-environment happy-dom
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { PainelDaDuvida, PainelDaImagem } from './PaineisDeIa.js';
import type { ExplicacaoDaDuvida, ImagemExplicativa } from './servicosNovos.js';

afterEach(cleanup);

const explicacao: ExplicacaoDaDuvida = {
  transcricao: 'por que meu laço é quadrático?',
  dentroDoEscopo: true,
  resposta: 'Porque há um laço dentro do outro.',
  passos: ['olhe o laço de fora', 'olhe o de dentro'],
  conceitos: ['notação O'],
  dadosSensiveis: [],
  modelo: 'claude-opus-5-5',
  modeloDeTranscricao: 'gpt-4o-transcribe',
};

describe('painel da dúvida', () => {
  it('ocioso não mostra nada; carregando e erro dizem o que houve', () => {
    const { container, rerender } = render(<PainelDaDuvida estado={{ fase: 'ocioso' }} />);
    expect(container.textContent).toBe('');
    rerender(<PainelDaDuvida estado={{ fase: 'carregando' }} />);
    expect(screen.getByRole('status').textContent).toMatch(/transcrevendo/);
    rerender(<PainelDaDuvida estado={{ fase: 'erro', mensagem: 'falta a chave' }} />);
    expect(screen.getByRole('alert').textContent).toMatch(/falta a chave/);
  });

  it('pronto mostra a transcrição, a resposta e o aviso de IA', () => {
    render(<PainelDaDuvida estado={{ fase: 'pronto', resultado: explicacao }} />);
    expect(screen.getByText(/por que meu laço/)).toBeTruthy();
    expect(screen.getByRole('note').textContent).toMatch(/gerado por IA.*pode conter erros/s);
  });

  it('avisa de dados pessoais na fala e de pergunta fora do escopo', () => {
    render(
      <PainelDaDuvida
        estado={{
          fase: 'pronto',
          resultado: { ...explicacao, dentroDoEscopo: false, dadosSensiveis: [{ tipo: 'e-mail', trecho: 'a•••@x' }] },
        }}
      />,
    );
    expect(screen.getByRole('alert').textContent).toMatch(/dados pessoais/);
    expect(screen.getByText(/fora do escopo/)).toBeTruthy();
  });
});

describe('painel da imagem', () => {
  it('pronto mostra a imagem com texto alternativo e diz que é ilustrativa', () => {
    const imagem: ImagemExplicativa = {
      titulo: 'Dois ponteiros',
      legenda: 'os ponteiros se aproximam',
      passos: [],
      imagem: 'data:image/png;base64,AAAA',
      modelo: 'claude-opus-5-5',
      modeloDeImagem: 'gpt-image-1',
    };
    render(<PainelDaImagem estado={{ fase: 'pronto', resultado: imagem }} />);
    expect(screen.getByRole('img').getAttribute('alt')).toMatch(/gerada por IA/);
    expect(screen.getByRole('note').textContent).toMatch(/ilustrativa/);
  });
});
