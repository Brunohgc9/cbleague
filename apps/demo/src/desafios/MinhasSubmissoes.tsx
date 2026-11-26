/**
 * A aba "submissões": o histórico das suas submissões neste desafio.
 *
 * Cada uma mostra veredito, casos, linguagem e quando, e abre o código que foi
 * submetido — para reabrir no editor a versão que passou. As aceitas podem ir
 * para o mural de soluções; o servidor julga de novo antes de aceitar, então o
 * botão não precisa (nem pode) ser a garantia.
 */
import { useState } from 'react';
import type { JSX } from 'react';

import type { IdDeLinguagem, Veredito } from './juiz.js';
import { linguagemDe } from './linguagens.js';
import { quando } from './ListaDeSolucoes.js';
import type { MinhaSubmissao } from './submissoes.js';

const NOME_DO_VEREDITO: Readonly<Record<Veredito, string>> = {
  aceito: 'aceito',
  'resposta-errada': 'resposta errada',
  'erro-de-execucao': 'erro de execução',
  'erro-de-compilacao': 'erro de compilação',
  'tempo-excedido': 'tempo excedido',
  'memoria-excedida': 'memória excedida',
};

type EstadoDaPublicacao = { readonly fase: 'enviando' } | { readonly fase: 'publicada' } | { readonly fase: 'erro'; readonly mensagem: string };

export interface MinhasSubmissoesProps {
  readonly lista: readonly MinhaSubmissao[];
  /** Nome da conta; sem conta (visitante) não há com que nome publicar. */
  readonly autor: string | undefined;
  readonly onAbrirNoEditor: (linguagem: IdDeLinguagem, codigo: string) => void;
  readonly onPublicar: (submissao: MinhaSubmissao) => Promise<void>;
}

export function MinhasSubmissoes({ lista, autor, onAbrirNoEditor, onPublicar }: MinhasSubmissoesProps): JSX.Element {
  const [publicacoes, setPublicacoes] = useState<Readonly<Record<string, EstadoDaPublicacao>>>({});

  if (lista.length === 0) {
    return <p className="problema-vazio">você ainda não submeteu neste desafio — o botão submeter julga com os casos ocultos</p>;
  }

  const publicar = (s: MinhaSubmissao): void => {
    setPublicacoes((p) => ({ ...p, [s.id]: { fase: 'enviando' } }));
    onPublicar(s).then(
      () => setPublicacoes((p) => ({ ...p, [s.id]: { fase: 'publicada' } })),
      (causa: unknown) =>
        setPublicacoes((p) => ({
          ...p,
          [s.id]: { fase: 'erro', mensagem: causa instanceof Error ? causa.message : 'não foi publicada' },
        })),
    );
  };

  return (
    <ul className="solucoes-lista">
      {lista.map((s) => {
        const publicacao = publicacoes[s.id];
        return (
          <li key={s.id}>
            <details className="solucao">
              <summary>
                <span className="submissao-veredito" data-aceito={s.veredito === 'aceito' ? 'sim' : 'nao'}>
                  {NOME_DO_VEREDITO[s.veredito]}
                </span>
                <span className="solucao-meta">
                  {s.aprovados}/{s.total} · {linguagemDe(s.linguagem).rotulo} · {s.tempoMs}ms · {quando(s.quando)}
                </span>
              </summary>
              <pre className="solucao-codigo">
                <code>{s.codigo}</code>
              </pre>
              <div className="solucao-acoes">
                <button type="button" className="botao" onClick={() => onAbrirNoEditor(s.linguagem, s.codigo)}>
                  abrir no editor
                </button>
                {s.veredito === 'aceito' && (
                  <button
                    type="button"
                    className="botao"
                    disabled={autor === undefined || publicacao?.fase === 'enviando' || publicacao?.fase === 'publicada'}
                    title={autor === undefined ? 'entre com uma conta para publicar com o seu nome' : undefined}
                    onClick={() => publicar(s)}
                  >
                    {publicacao?.fase === 'enviando'
                      ? 'o juiz está conferindo…'
                      : publicacao?.fase === 'publicada'
                        ? 'publicada no mural'
                        : 'publicar no mural'}
                  </button>
                )}
              </div>
              {publicacao?.fase === 'erro' && (
                <p className="problema-retorno" data-correta="nao" role="alert">
                  {publicacao.mensagem}
                </p>
              )}
            </details>
          </li>
        );
      })}
    </ul>
  );
}
