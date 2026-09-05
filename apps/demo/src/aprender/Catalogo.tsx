/**
 * O catálogo — o `neo-tree` do produto.
 *
 * A grade de cartões que havia aqui antes não dizia nada sobre o material: um
 * cartão de bubble sort e um cartão de DFS tinham exatamente o mesmo peso
 * visual, e o estudante precisava **ler os dois** para descobrir que um é
 * vetor e o outro é grafo. Numa árvore, a pasta já respondeu isso antes de ele
 * ler o primeiro nome.
 *
 * Cada pasta é uma estrutura de dados, com o sprite dela. Cada folha é um
 * algoritmo, com o mesmo sprite em tamanho menor. É a mesma ideia do ícone de
 * arquivo por extensão — só que aqui a "extensão" é a estrutura, que é o que
 * de fato organiza a disciplina.
 */
import { useState } from 'react';
import type { JSX } from 'react';
import { Sprite, estrutura } from '@cbleague/pixel';

export interface ItemDeCatalogo {
  readonly id: string;
  readonly titulo: string;
  /** Complexidade, linguagem — o que aparece à direita, alinhado. */
  readonly meta: string;
}

export interface Pasta {
  readonly nome: string;
  /** Estrutura de dados que dá o ícone. `traces` usa a própria etiqueta. */
  readonly estrutura: string;
  readonly itens: readonly ItemDeCatalogo[];
}

export interface CatalogoProps {
  readonly pastas: readonly Pasta[];
  readonly ativo: string;
  readonly onEscolher: (id: string) => void;
}

export function Catalogo({ pastas, ativo, onEscolher }: CatalogoProps): JSX.Element {
  // Toda pasta começa aberta: o catálogo é pequeno e esconder conteúdo por
  // padrão custa um clique para descobrir que existe.
  const [fechadas, setFechadas] = useState<ReadonlySet<string>>(new Set());

  const alternar = (nome: string): void =>
    setFechadas((antes) => {
      const proximo = new Set(antes);
      if (proximo.has(nome)) proximo.delete(nome);
      else proximo.add(nome);
      return proximo;
    });

  return (
    <nav className="arvore" aria-label="catálogo de algoritmos">
      <h2 className="arvore-titulo">CATÁLOGO</h2>

      <ul className="arvore-raiz">
        {pastas.map((pasta) => {
          const aberta = !fechadas.has(pasta.nome);

          return (
            <li key={pasta.nome} className="arvore-pasta">
              <button
                type="button"
                className="arvore-linha arvore-linha-pasta"
                aria-expanded={aberta}
                onClick={() => alternar(pasta.nome)}
              >
                <span className="arvore-chevron" aria-hidden="true">
                  {aberta ? '▾' : '▸'}
                </span>
                <Sprite desenho={estrutura(pasta.estrutura)} escala={1} />
                <span className="arvore-nome">{pasta.nome}/</span>
                <span className="arvore-contagem comentario">{pasta.itens.length}</span>
              </button>

              {aberta && (
                <ul className="arvore-galhos">
                  {pasta.itens.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="arvore-linha arvore-linha-folha"
                        data-ativo={ativo === item.id ? 'sim' : 'nao'}
                        aria-current={ativo === item.id ? 'true' : undefined}
                        onClick={() => onEscolher(item.id)}
                      >
                        <Sprite desenho={estrutura(pasta.estrutura)} escala={1} />
                        <span className="arvore-nome">{item.titulo}</span>
                        <span className="arvore-meta comentario">{item.meta}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
