/**
 * Um problema, uma página.
 *
 * Enunciado à esquerda, editor à direita, e embaixo **um** painel por vez —
 * estrutura, memória ou pilha. Mostrar os três juntos foi a primeira ideia e
 * era ruim: três desenhos densos competindo pela mesma atenção viram ruído, e
 * a pessoa acaba não olhando nenhum.
 *
 * ── O que a régua de passos faz ────────────────────────────────────────────
 * Ela é o produto. Arrastar volta a estrutura ao estado de qualquer instante
 * da execução, e é aí que "a estrutura sendo construída" deixa de ser uma
 * frase e vira uma coisa que se vê. Em repouso ela fica no fim, que é o
 * resultado; quem quiser ver o processo puxa para trás.
 *
 * ── O que esta tela nunca faz ──────────────────────────────────────────────
 * Perguntar qual estrutura a pessoa vai usar. O enunciado é o enunciado; o
 * resto é descoberto do que o código construiu (ADR-010).
 */
import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { inferir, melhorForma } from '@cbleague/inferencia';
import { Estrutura, Memoria, Pilha } from '@cbleague/visual';
import type { DesafioDeCodigo } from '@cbleague/compete';

import { useInferencia } from './useInferencia.js';

type Painel = 'estrutura' | 'memoria' | 'pilha';

const PAINEIS: readonly { id: Painel; rotulo: string; dica: string }[] = [
  { id: 'estrutura', rotulo: 'estrutura', dica: 'o que o seu código construiu' },
  { id: 'memoria', rotulo: 'memória', dica: 'variáveis e objetos' },
  { id: 'pilha', rotulo: 'pilha', dica: 'as chamadas' },
];

export interface PaginaDeDesafioProps {
  readonly desafio: DesafioDeCodigo;
  readonly onVoltar: () => void;
}

export function PaginaDeDesafio({ desafio, onVoltar }: PaginaDeDesafioProps): JSX.Element {
  const [codigo, setCodigo] = useState(desafio.assinatura);
  const [painel, setPainel] = useState<Painel>('estrutura');
  const [passo, setPasso] = useState<number | null>(null);

  const { execucao, erro, rodando } = useInferencia(codigo);

  const instantes = execucao?.instantes ?? [];

  /**
   * O instante de repouso não é o último — é o mais expressivo.
   *
   * Numa solução de LeetCode a estrutura interessante é local de uma função, e
   * quando o programa termina aquele quadro já morreu. Parar no fim mostraria a
   * matriz que veio de presente no enunciado, e não o grafo que a pessoa montou
   * para resolvê-lo.
   */
  const melhor = useMemo(() => (execucao === null ? null : melhorForma(execucao)), [execucao]);

  // `null` na régua significa "me leve ao instante que importa": assim cada
  // execução nova reposiciona sozinha, em vez de ficar num índice que já não
  // quer dizer a mesma coisa.
  const indice =
    passo === null
      ? (melhor?.indice ?? Math.max(0, instantes.length - 1))
      : Math.min(passo, instantes.length - 1);
  const instante = instantes[indice];

  const inferencia = useMemo(
    () => (instante === undefined ? null : inferir(instante.heap)),
    [instante],
  );

  const linhas = codigo.split('\n');

  return (
    <article className="desafio-pagina">
      <header className="desafio-cabecalho">
        <button type="button" className="botao botao-discreto" onClick={onVoltar}>
          ← desafios
        </button>
        <h1 className="desafio-titulo">
          <span className="desafio-numero">#{desafio.numero}</span>
          {desafio.titulo}
        </h1>
        <span className="desafio-dificuldade" data-nivel={desafio.dificuldade}>
          {desafio.dificuldade}
        </span>
        <ul className="desafio-tags">
          {desafio.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </header>

      <div className="desafio-corpo">
        <section className="desafio-enunciado">
          <h2 className="desafio-secao">enunciado</h2>
          <p>{desafio.enunciado}</p>

          <h2 className="desafio-secao">exemplos</h2>
          <ul className="desafio-exemplos">
            {desafio.casos
              .filter((c) => c.oculto !== true)
              .slice(0, 3)
              .map((caso, i) => (
                <li key={i}>
                  <code>{JSON.stringify(caso.entrada).slice(1, -1)}</code>
                  <span aria-hidden="true">→</span>
                  <code>{JSON.stringify(caso.esperado)}</code>
                </li>
              ))}
          </ul>
        </section>

        <section className="desafio-editor">
          <header className="desafio-editor-topo">
            <h2 className="desafio-secao">seu código</h2>
            <span className="desafio-estado" data-rodando={rodando ? 'sim' : 'nao'}>
              {rodando ? 'analisando…' : `${instantes.length} instantes · ${execucao?.ms ?? 0}ms`}
            </span>
          </header>

          <div className="editor">
            <div className="editor-numeros" aria-hidden="true">
              {linhas.map((_, i) => (
                <span key={i} data-atual={instante?.linha === i + 1 ? 'sim' : 'nao'}>
                  {i + 1}
                </span>
              ))}
            </div>
            <textarea
              className="editor-texto"
              value={codigo}
              spellCheck={false}
              aria-label="seu código"
              onChange={(e) => {
                setCodigo(e.target.value);
                setPasso(null);
              }}
            />
          </div>

          {erro !== undefined && (
            <p className="diagnostico" role="alert">
              <span aria-hidden="true">●</span> linha {erro.linha}: {erro.mensagem}
            </p>
          )}
        </section>
      </div>

      <section className="desafio-vistas">
        <div className="frentes" role="tablist" aria-label="o que mostrar">
          {PAINEIS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              className="frente"
              data-ativa={painel === p.id ? 'sim' : 'nao'}
              aria-selected={painel === p.id}
              onClick={() => setPainel(p.id)}
            >
              {p.rotulo}
              <span className="frente-dica">{p.dica}</span>
            </button>
          ))}
        </div>

        {instantes.length > 1 && (
          <div className="regua">
            <label className="regua-rotulo" htmlFor="regua-passo">
              passo
            </label>
            <input
              id="regua-passo"
              type="range"
              min={0}
              max={instantes.length - 1}
              value={indice}
              className="regua-controle"
              onChange={(e) => setPasso(Number(e.target.value))}
            />
            <span className="regua-posicao">
              {indice + 1}/{instantes.length}
              {instante !== undefined && <span className="regua-linha">linha {instante.linha}</span>}
            </span>
            {passo !== null && (
              <button type="button" className="botao botao-discreto" onClick={() => setPasso(null)}>
                voltar ao instante principal
              </button>
            )}
          </div>
        )}

        <div className="desafio-painel">
          {painel === 'estrutura' &&
            (inferencia === null ? (
              <p className="desafio-espera">escreva algo que construa uma estrutura</p>
            ) : (
              <Estrutura inferencia={inferencia} />
            ))}

          {painel === 'memoria' &&
            (instante === undefined ? (
              <p className="desafio-espera">nada na memória ainda</p>
            ) : (
              <Memoria heap={instante.heap} quadro={instante.funcao} />
            ))}

          {painel === 'pilha' &&
            (execucao === null ? (
              <p className="desafio-espera">nenhuma chamada ainda</p>
            ) : (
              <Pilha recursao={execucao.recursao} />
            ))}
        </div>
      </section>
    </article>
  );
}
