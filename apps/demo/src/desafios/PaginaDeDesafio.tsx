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
import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import type { DesafioDeCodigo } from '@cbleague/compete';

import { doJuiz, doNavegador, useAvaliacao } from './avaliacaoDaIa.js';
import { BarraDeLinguagem } from './BarraDeLinguagem.js';
import { EditorDeDesafio } from './EditorDeDesafio.js';
import { PainelDoProblema } from './PainelDoProblema.js';
import { novaSubmissao, useSubmissoes } from './submissoes.js';
import { AbasDoEditor, type AbaDoEditor } from './AbasDoEditor.js';
import { PainelDeTestes } from './PainelDeTestes.js';
import { VistasDaExecucao } from './VistasDaExecucao.js';
import { LINGUAGEM_PADRAO, esqueleto, linguagemDe, type IdDeLinguagem } from './linguagens.js';
import { useInferencia } from './useInferencia.js';
import { useLinhaDoTempo } from './useLinhaDoTempo.js';
import { useTestes } from './useTestes.js';

/**
 * Por que as outras cinco linguagens não desenham a execução. Era um parágrafo
 * fixo de três linhas acima do editor; virou a dica do estado no topo, e o
 * painel de estrutura embaixo diz o mesmo quando está vazio.
 */
const RECADO_DO_SERVIDOR =
  'O programa compila e roda no juiz do servidor: rodar e submeter devolvem o veredito de cada caso, ' +
  'mas não a linha do tempo. Estrutura, memória e pilha saem de instrumentar o código enquanto ele roda, ' +
  'e essa instrumentação é de JavaScript (ADR-011).';

export interface PaginaDeDesafioProps {
  readonly desafio: DesafioDeCodigo;
  readonly onVoltar: () => void;
  /** Nome da conta, para publicar no mural de soluções. Visitante não publica. */
  readonly autor?: string | undefined;
}

export function PaginaDeDesafio({ desafio, onVoltar, autor }: PaginaDeDesafioProps): JSX.Element {
  const [linguagem, setLinguagem] = useState<IdDeLinguagem>(LINGUAGEM_PADRAO);
  // No lugar do editor: o código, ou a avaliação da IA (AbasDoEditor).
  const [aba, setAba] = useState<AbaDoEditor>('codigo');
  useEffect(() => setAba('codigo'), [desafio.id]);

  // Um rascunho por linguagem: trocar a aba e voltar não pode apagar o que a
  // pessoa escreveu. Ausente significa "ainda é o esqueleto gerado".
  const [rascunhos, setRascunhos] = useState<Partial<Record<IdDeLinguagem, string>>>({});
  useEffect(() => setRascunhos({}), [desafio.id]);

  const codigo = rascunhos[linguagem] ?? esqueleto(desafio, linguagem);
  const escolhida = linguagemDe(linguagem);
  const aoVivo = escolhida.instrumentavel;

  const testes = useTestes(desafio);
  const avaliacao = useAvaliacao(desafio);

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
    avaliacao.limpar();
    setAba('codigo');
  };

  // Toda submissão julgada entra no histórico (aba "submissões") com o código
  // que foi mandado — não com o que está no editor quando a resposta volta.
  const submissoes = useSubmissoes(desafio.id);
  const codigoSubmetido = useRef('');
  const submeter = (): void => {
    codigoSubmetido.current = codigo;
    testes.disparar(codigo, 'todos', linguagem);
  };
  const { registrar } = submissoes;
  useEffect(() => {
    if (testes.veredito !== null && testes.alcance === 'todos') {
      registrar(novaSubmissao(testes.veredito, codigoSubmetido.current));
    }
  }, [testes.veredito, testes.alcance, registrar]);

  // Solução do mural ou submissão antiga: vai para o editor, na linguagem dela.
  const abrirNoEditor = (id: IdDeLinguagem, codigoAberto: string): void => {
    setRascunhos((antes) => ({ ...antes, [id]: codigoAberto }));
    trocarLinguagem(id);
  };

  // Rodar e submeter valem nas seis linguagens: JavaScript roda os exemplos
  // aqui no Worker; as outras cinco vão ao juiz do servidor (useTestes).
  // A IA recebe o último resultado dos testes, se houver: com ele, ela explica
  // por que um caso falhou em vez de adivinhar se o código funciona.
  const avaliarComIa = (): void => {
    const ultimo = testes.veredito !== null ? doJuiz(testes.veredito) : testes.resultado !== null ? doNavegador(testes.resultado) : undefined;
    avaliacao.avaliar({ linguagem, codigo, ...(ultimo !== undefined ? { resultado: ultimo } : {}) });
    setAba('avaliacao');
  };

  const rodarVisiveis = (): void => {
    if (!testes.rodando) testes.disparar(codigo, 'visiveis', linguagem);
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
        <PainelDoProblema
          desafio={desafio}
          submissoes={submissoes.lista}
          autor={autor}
          onAbrirNoEditor={abrirNoEditor}
        />

        <section className="desafio-editor">
          {/* Título, linguagens e estado numa linha só: o espaço vertical é do editor. */}
          <header className="desafio-editor-topo">
            <h2 className="desafio-secao">seu código</h2>
            <BarraDeLinguagem atual={linguagem} onTrocar={trocarLinguagem} />
            <span
              className="desafio-estado"
              data-rodando={rodando ? 'sim' : 'nao'}
              title={aoVivo ? undefined : RECADO_DO_SERVIDOR}
            >
              {!aoVivo && `roda no servidor · sem linha do tempo${linguagem === 'csharp' ? ' · compila em ~10 s' : ''}`}
              {aoVivo && rodando && 'analisando…'}
              {aoVivo &&
                !rodando &&
                `${tempo.instantes.length} instantes · ${execucao?.ms ?? 0}ms`}
            </span>
          </header>

          <AbasDoEditor aba={aba} onTrocar={setAba} avaliacao={avaliacao.estado}>
            <EditorDeDesafio
              valor={codigo}
              onChange={escrever}
              onRodar={rodarVisiveis}
              linguagem={linguagem}
              linhaAtual={tempo.instante?.linha}
              rotulo={`sua solução para ${desafio.titulo}`}
            />
          </AbasDoEditor>

          <div className="desafio-acoes">
            <button
              type="button"
              className="botao"
              disabled={testes.rodando}
              onClick={rodarVisiveis}
            >
              {testes.rodando && testes.alcance === 'visiveis' ? 'rodando…' : 'rodar'}
              <kbd className="desafio-atalho">Ctrl+↵</kbd>
            </button>

            <button
              type="button"
              className="botao botao-submeter"
              disabled={testes.rodando}
              onClick={submeter}
            >
              {testes.rodando && testes.alcance === 'todos' ? 'submetendo…' : 'submeter'}
              <kbd className="desafio-atalho">com os ocultos</kbd>
            </button>

            <button
              type="button"
              className="botao botao-avaliar"
              disabled={avaliacao.estado.fase === 'carregando' || codigo.trim() === ''}
              onClick={avaliarComIa}
            >
              {avaliacao.estado.fase === 'carregando' ? 'avaliando…' : 'avaliar com IA'}
            </button>
          </div>

          {/* Em tela grande, os resultados rolam aqui dentro e o editor fica com o resto. */}
          <div className="desafio-resultados">
            <PainelDeTestes
              resultado={testes.resultado}
              veredito={testes.veredito}
              falha={testes.falha}
              alcance={testes.alcance}
              rodando={testes.rodando}
              desligado={false}
            />

            {erro !== undefined && (
              <p className="diagnostico" role="alert">
                <span aria-hidden="true">●</span> linha {erro.linha}: {erro.mensagem}
              </p>
            )}
          </div>
        </section>

        {/* Na coluna do enunciado, embaixo dele: o editor fica com a coluna inteira. */}
        <VistasDaExecucao
          execucao={execucao}
          tempo={tempo}
          aoVivo={aoVivo}
          rotuloDaLinguagem={escolhida.rotulo}
        />
      </div>
    </article>
  );
}
