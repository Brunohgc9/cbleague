/**
 * A tela inicial, moldada no `which-key` do LazyVim.
 *
 * Logo em pixel, um fio, três colunas de `tecla → ícone rótulo`, e o rodapé
 * dizendo como sair. Grupos começam com `+` e vêm em magenta, exatamente como
 * `+file/find` e `+git` no editor.
 *
 * A razão de ser assim não é homenagem: **a tela inicial é a documentação dos
 * atalhos.** Quem abriu o produto uma vez já viu que `d` abre duelo, e da
 * segunda vez não precisa mais da tela. É o princípio do andaime que morre —
 * só que aplicado à navegação em vez de à lição.
 */
import { Sprite, SpriteAnimado, CURSOR, LOGO } from '@cbleague/pixel';
import type { JSX } from 'react';

export interface Acao {
  readonly tecla: string;
  readonly rotulo: string;
  /** Glifo geométrico. Nunca emoji — emoji não tem cor semântica. */
  readonly icone: string;
  /** Papel semântico, resolvido em token. */
  readonly papel: 'read' | 'compare' | 'swap' | 'sorted' | 'visited' | 'write';
}

export interface Grupo {
  readonly nome: string;
  readonly acoes: readonly Acao[];
}

export interface InicioProps {
  readonly grupos: readonly Grupo[];
  readonly onAcao: (tecla: string) => void;
  /** Linha de contexto acima do logo: quem está logado, quantos acessos. */
  readonly legenda: string;
}

export function Inicio({ grupos, onAcao, legenda }: InicioProps): JSX.Element {
  return (
    <div className="inicio">
      <header className="inicio-topo">
        <div className="inicio-logo">
          <Sprite desenho={LOGO} escala={5} rotulo="Code Behind League" />
          <SpriteAnimado animado={CURSOR} escala={5} />
        </div>
        <p className="inicio-legenda comentario">{legenda}</p>
      </header>

      <div className="inicio-grade">
        {grupos.map((grupo) => (
          <section key={grupo.nome} className="inicio-grupo">
            <h2 className="inicio-grupo-nome">+{grupo.nome}</h2>

            <ul className="inicio-lista">
              {grupo.acoes.map((acao) => (
                <li key={acao.tecla}>
                  <button
                    type="button"
                    className="inicio-acao"
                    onClick={() => onAcao(acao.tecla)}
                  >
                    <span className="inicio-tecla">{acao.tecla}</span>
                    <span className="inicio-seta" aria-hidden="true">
                      →
                    </span>
                    <span className="inicio-icone" data-papel={acao.papel} aria-hidden="true">
                      {acao.icone}
                    </span>
                    <span className="inicio-rotulo">{acao.rotulo}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <footer className="inicio-rodape comentario">
        <span className="tecla">:</span> comando{'  '}
        <span className="tecla">?</span> atalhos{'  '}
        <span className="tecla">esc</span> voltar
      </footer>
    </div>
  );
}
