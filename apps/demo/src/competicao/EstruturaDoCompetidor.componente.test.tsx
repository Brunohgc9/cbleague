/**
 * @vitest-environment happy-dom
 */
/**
 * A estrutura do competidor, montada.
 *
 * É o critério de aceitação da SPEC-002 que faltava: *a classe aparece quando
 * há evidência, e **some** quando não há*. Os dois casos, e o segundo é o que
 * custa — é fácil escrever uma tela que mostra "indeterminada" para sempre, e
 * ela ensina a ignorar aquele canto.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { EstruturaDoCompetidor } from './EstruturaDoCompetidor.js';

afterEach(cleanup);

describe('aparece quando há evidência', () => {
  it('mostra a classe com o nome em português', () => {
    render(<EstruturaDoCompetidor estrutura={{ classe: 'arvore-binaria', confianca: 0.82 }} />);

    expect(screen.getByText('árvore binária')).toBeTruthy();
  });

  it('o rótulo acessível diz o que a pessoa está montando', () => {
    render(<EstruturaDoCompetidor estrutura={{ classe: 'mapa', confianca: 0.9 }} />);

    expect(screen.getByLabelText('está montando mapa')).toBeTruthy();
  });

  it('no seu cartão o texto fala com você', () => {
    render(<EstruturaDoCompetidor estrutura={{ classe: 'mapa', confianca: 0.9 }} seu />);

    expect(screen.getByLabelText('você está montando mapa')).toBeTruthy();
  });

  it('a confiança vai no título, dizendo de onde veio', () => {
    // "inferido da execução, não do código" não é detalhe: é a diferença entre
    // este produto e um que adivinha lendo o texto.
    render(<EstruturaDoCompetidor estrutura={{ classe: 'grafo', confianca: 0.73 }} />);

    expect(screen.getByTitle(/73% de confiança.*execução, não do código/)).toBeTruthy();
  });
});

describe('some quando não há evidência', () => {
  it('não renderiza nada com estrutura nula', () => {
    const { container } = render(<EstruturaDoCompetidor estrutura={null} />);

    expect(container.innerHTML).toBe('');
  });

  it('não renderiza nada com `indeterminada`', () => {
    // A inferência rodou e não achou estrutura. Anunciar isso é ruído com nome
    // técnico — e ruído constante é o que faz a pessoa parar de olhar.
    const { container } = render(
      <EstruturaDoCompetidor estrutura={{ classe: 'indeterminada', confianca: 0.4 }} />,
    );

    expect(container.innerHTML).toBe('');
  });
});

describe('mostra, mas não afirma, com confiança baixa', () => {
  it('abaixo de 0,5 o nome vem com til', () => {
    render(<EstruturaDoCompetidor estrutura={{ classe: 'grafo', confianca: 0.3 }} />);

    expect(screen.getByText('~ grafo')).toBeTruthy();
    expect(screen.getByLabelText('está montando o que parece ser grafo')).toBeTruthy();
  });

  it('em 0,5 já afirma — o corte é o da ADR-010', () => {
    render(<EstruturaDoCompetidor estrutura={{ classe: 'grafo', confianca: 0.5 }} />);

    expect(screen.getByText('grafo')).toBeTruthy();
  });

  it('o estado fica legível para o CSS sem depender da cor', () => {
    const { container } = render(
      <EstruturaDoCompetidor estrutura={{ classe: 'lista', confianca: 0.2 }} />,
    );

    expect(container.querySelector('[data-afirma="nao"]')).toBeTruthy();
  });
});

describe('o que ele nunca mostra', () => {
  it('não há como extrair código do rótulo', () => {
    // O `CLAUDE.md` proíbe mandar o código do adversário ao cliente. O rótulo
    // respeita a proibição por construção: "mapa, 0,9" não reconstrói nada.
    const { container } = render(
      <EstruturaDoCompetidor estrutura={{ classe: 'mapa', confianca: 0.9 }} />,
    );

    expect(container.textContent).not.toMatch(/function|=>|return|\{/);
  });

  it('classe desconhecida não derruba a tela', () => {
    // O classificador cresce. Uma etiqueta que este arquivo ainda não conhece
    // tem que aparecer crua, não quebrar a partida de quem está jogando.
    render(<EstruturaDoCompetidor estrutura={{ classe: 'heap-fibonacci', confianca: 0.8 }} />);

    expect(screen.getByText('heap-fibonacci')).toBeTruthy();
  });
});
