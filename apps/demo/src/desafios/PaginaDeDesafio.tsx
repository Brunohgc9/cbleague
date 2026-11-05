/**
 * Um problema, uma página.
 *
 * Enunciado à esquerda, editor à direita, e as vistas da execução embaixo.
 *
 * ══ Duas coisas acontecem com o código, e só uma é automática ══════════════
 *
 * A **análise de estrutura** roda sozinha, 400 ms depois da última tecla
 * (`useInferencia`). É o produto: a estrutura aparecendo enquanto se escreve é
 * o que faz "achei que tinha feito uma árvore" virar uma coisa visível. Ela
 * desenha, não julga — por isso pode ser contínua.
 *
 * O **veredito dos casos de teste** é explícito: botão, ou `Ctrl+Enter`
 * (`useTestes`). Julgamento a cada tecla ensina a escrever para agradar o
 * teste, e enche a tela de reprovação em código pela metade.
 *
 * ⚠ Automatize a análise à vontade. O veredito, não — já foi assim, e mudou
 * por isso. O porquê inteiro está em `useTestes.ts`.
 *
 * ── O que esta tela nunca faz ──────────────────────────────────────────────
 * Perguntar qual estrutura a pessoa vai usar. O enunciado é o enunciado; o
 * resto é descoberto do que o código construiu (ADR-010).
 */
import { useEffect, useState } from 'react';
import type { JSX } from 'react';
import type { DesafioDeCodigo } from '@cbleague/compete';

import { BarraDeLinguagem } from './BarraDeLinguagem.js';
import { EditorDeDesafio } from './EditorDeDesafio.js';
import { Enunciado } from './Enunciado.js';
import { PainelDeTestes } from './PainelDeTestes.js';
import { VistasDaExecucao } from './VistasDaExecucao.js';
import { LINGUAGEM_PADRAO, esqueleto, linguagemDe, type IdDeLinguagem } from './linguagens.js';
import { useInferencia } from './useInferencia.js';
import { useLinhaDoTempo } from './useLinhaDoTempo.js';
import { useTestes } from './useTestes.js';

export interface PaginaDeDesafioProps {
  readonly desafio: DesafioDeCodigo;
  readonly onVoltar: () => void;
}

export function PaginaDeDesafio({ desafio, onVoltar }: PaginaDeDesafioProps): JSX.Element {
  const [linguagem, setLinguagem] = useState<IdDeLinguagem>(LINGUAGEM_PADRAO);

  // Um rascunho por linguagem: trocar a aba e voltar não pode apagar o que a
  // pessoa escreveu. Ausente significa "ainda é o esqueleto gerado".
  const [rascunhos, setRascunhos] = useState<Partial<Record<IdDeLinguagem, string>>>({});
  useEffect(() => setRascunhos({}), [desafio.id]);

  const codigo = rascunhos[linguagem] ?? esqueleto(desafio, linguagem);
  const escolhida = linguagemDe(linguagem);
  const aoVivo = escolhida.instrumentavel;

  const testes = useTestes(desafio);

  // A análise ao vivo só existe onde a instrumentação existe (ADR-011). Passar
  // vazio nas outras cinco desliga o Worker — melhor que mostrar o erro de um
  // parser de JavaScript tentando ler C#.
  /**
   * O primeiro exemplo do enunciado vira a chamada da execucao ao vivo.
   *
   * Sem isso a funcao so era **declarada** e nunca chamada — nenhum exercicio
   * de LeetCode escreve a chamada —, entao nada executava e os tres paineis
   * ficavam mudos com uma solucao correta na tela.
   *
   * E o exemplo do enunciado, e nao um valor inventado, porque e a entrada que
   * a pessoa esta lendo do lado: o desenho passa a ser sobre o caso que ela ja
   * tem na cabeca.
   */
  const exemplo = desafio.casos.find((caso) => caso.oculto !== true) ?? desafio.casos[0];
  const chamada =
    exemplo === undefined ? undefined : { funcao: desafio.funcao, argumentos: exemplo.entrada };

  const { execucao, erro, rodando } = useInferencia(aoVivo ? codigo : '', chamada);
  const tempo = useLinhaDoTempo(execucao);

  const escrever = (novo: string): void => {
    setRascunhos((antes) => ({ ...antes, [linguagem]: novo }));
    tempo.irPara(null);
  };

  const trocarLinguagem = (id: IdDeLinguagem): void => {
    setLinguagem(id);
    tempo.irPara(null);
    testes.limpar();
  };

  const rodarVisiveis = (): void => {
    if (aoVivo && !testes.rodando) testes.disparar(codigo, 'visiveis');
  };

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
        <Enunciado desafio={desafio} />

        <section className="desafio-editor">
          <header className="desafio-editor-topo">
            <h2 className="desafio-secao">seu código</h2>
            <span className="desafio-estado" data-rodando={rodando ? 'sim' : 'nao'}>
              {!aoVivo && 'análise ao vivo só em JavaScript'}
              {aoVivo && rodando && 'analisando…'}
              {aoVivo &&
                !rodando &&
                `${tempo.instantes.length} instantes · ${execucao?.ms ?? 0}ms`}
            </span>
          </header>

          <BarraDeLinguagem atual={linguagem} onTrocar={trocarLinguagem} />

          <EditorDeDesafio
            valor={codigo}
            onChange={escrever}
            onRodar={rodarVisiveis}
            linguagem={linguagem}
            linhaAtual={tempo.instante?.linha}
            rotulo={`sua solução para ${desafio.titulo}`}
          />

          <div className="desafio-acoes">
            <button
              type="button"
              className="botao"
              disabled={!aoVivo || testes.rodando}
              onClick={rodarVisiveis}
            >
              {testes.rodando && testes.alcance === 'visiveis' ? 'rodando…' : 'rodar'}
              <kbd className="desafio-atalho">Ctrl+↵</kbd>
            </button>

            <button
              type="button"
              className="botao botao-submeter"
              disabled={!aoVivo || testes.rodando}
              onClick={() => testes.disparar(codigo, 'todos')}
            >
              {testes.rodando && testes.alcance === 'todos' ? 'submetendo…' : 'submeter'}
              <kbd className="desafio-atalho">com os ocultos</kbd>
            </button>
          </div>

          <PainelDeTestes
            resultado={testes.resultado}
            veredito={testes.veredito}
            falha={testes.falha}
            alcance={testes.alcance}
            rodando={testes.rodando}
            desligado={!aoVivo}
          />

          {erro !== undefined && (
            <p className="diagnostico" role="alert">
              <span aria-hidden="true">●</span> linha {erro.linha}: {erro.mensagem}
            </p>
          )}
        </section>
      </div>

      <VistasDaExecucao
        execucao={execucao}
        tempo={tempo}
        aoVivo={aoVivo}
        rotuloDaLinguagem={escolhida.rotulo}
      />
    </article>
  );
}
