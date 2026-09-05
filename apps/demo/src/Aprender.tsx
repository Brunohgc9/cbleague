/**
 * A área de aprendizado — a vitrine da biblioteca de visualização.
 *
 * Serve a três públicos ao mesmo tempo, de propósito:
 *
 * - **quem vai aprender** — escolhe um algoritmo, mexe na entrada, aposta;
 * - **quem vai integrar** — vê que o player é uma tag só e que o trace pode
 *   chegar de arquivo, sem nenhum runtime de linguagem no browser;
 * - **quem vai escrever conteúdo** — compara o código instrumentado com o que
 *   ele produz na tela.
 */
import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import { CATALOGO, type Algoritmo } from '@cbleague/algorithms';
import { parseTrace, type Trace } from '@cbleague/core';
import { CBLeaguePlayer } from '@cbleague/react';

import '@cbleague/react/cbleague.css';

type Fonte =
  | { readonly tipo: 'catalogo'; readonly algoritmo: Algoritmo }
  | { readonly tipo: 'arquivo'; readonly nome: string; readonly trace: Trace };

/**
 * Traces gerados fora do browser e servidos como arquivo estático.
 *
 * São a demonstração mais importante da página: nenhum runtime de C# ou de C
 * roda aqui. O programa rodou na máquina de quem escreveu, deixou um .ndjson,
 * e o mesmo player desenha.
 */
const DE_OUTRAS_LINGUAGENS = [
  { arquivo: 'csharp-subsets.ndjson', rotulo: '78. Subsets', lang: 'C#' },
  { arquivo: 'csharp-bst.ndjson', rotulo: 'Inserção em BST', lang: 'C#' },
  { arquivo: 'csharp-bubble-sort.ndjson', rotulo: 'Bubble sort', lang: 'C#' },
  { arquivo: 'c-quicksort.ndjson', rotulo: 'Quicksort', lang: 'C' },
] as const;

export function Aprender(): JSX.Element {
  const [fonte, setFonte] = useState<Fonte>({ tipo: 'catalogo', algoritmo: CATALOGO[0] as Algoritmo });
  const [entrada, setEntrada] = useState('5, 2, 9, 1, 7, 3');
  const [erro, setErro] = useState<string | undefined>(undefined);
  const [tema, setTema] = useState<'dark' | 'light'>('dark');
  const [nivel, setNivel] = useState<0 | 1 | 2>(2);

  const trace = useMemo<Trace>(() => {
    if (fonte.tipo === 'arquivo') return fonte.trace;

    const algoritmo = fonte.algoritmo;
    const numeros = entrada
      .split(/[,\s]+/)
      .filter((parte) => parte !== '')
      .map(Number);

    const usarEntrada =
      Array.isArray(algoritmo.entradaPadrao) &&
      numeros.length > 0 &&
      numeros.every((n) => Number.isFinite(n));

    try {
      return usarEntrada
        ? algoritmo.executar(numeros as never)
        : algoritmo.executar();
    } catch (problema) {
      // Entrada estranha não pode quebrar a tela: cai para o padrão e avisa.
      setErro(problema instanceof Error ? problema.message : String(problema));
      return algoritmo.executar();
    }
  }, [fonte, entrada]);

  const editavel = fonte.tipo === 'catalogo' && Array.isArray(fonte.algoritmo.entradaPadrao);

  return (
    <div className="aprender" data-tema={tema}>
      <header className="topo">
        <p className="subtitulo">
          A biblioteca desenha a execução de um algoritmo a partir de um <strong>trace</strong> —
          venha ele de C#, C, Java, Python ou do próprio browser.
        </p>

        <div className="ajustes">
          <label>
            tema
            <select value={tema} onChange={(e) => setTema(e.target.value as 'dark' | 'light')}>
              <option value="dark">escuro</option>
              <option value="light">claro</option>
            </select>
          </label>
          <label>
            narração
            <select value={nivel} onChange={(e) => setNivel(Number(e.target.value) as 0 | 1 | 2)}>
              <option value={2}>iniciante</option>
              <option value={1}>curta</option>
              <option value={0}>nenhuma</option>
            </select>
          </label>
        </div>
      </header>

      <nav className="catalogo" aria-label="algoritmos">
        {CATALOGO.map((algoritmo: Algoritmo) => {
          const ativo = fonte.tipo === 'catalogo' && fonte.algoritmo.id === algoritmo.id;
          return (
            <button
              key={algoritmo.id}
              type="button"
              className="item"
              data-ativo={ativo ? 'sim' : 'nao'}
              onClick={() => {
                setFonte({ tipo: 'catalogo', algoritmo });
                setErro(undefined);
                if (Array.isArray(algoritmo.entradaPadrao)) {
                  setEntrada((algoritmo.entradaPadrao as unknown[]).join(', '));
                }
              }}
            >
              <span className="item-titulo">{algoritmo.titulo}</span>
              <span className="item-meta">
                {algoritmo.estruturas.join(' · ')} — {algoritmo.complexidade}
              </span>
            </button>
          );
        })}
      </nav>

      <section className="poliglota">
        <h2>
          o mesmo player, traces de outra linguagem
          <span className="poliglota-nota">
            gerados por <code>dotnet run</code> e por <code>gcc</code> — nenhum runtime no browser
          </span>
        </h2>
        <div className="poliglota-itens">
          {DE_OUTRAS_LINGUAGENS.map((exemplo) => (
            <button
              key={exemplo.arquivo}
              type="button"
              className="item item-lang"
              data-ativo={fonte.tipo === 'arquivo' && fonte.nome === exemplo.arquivo ? 'sim' : 'nao'}
              onClick={async () => {
                try {
                  const resposta = await fetch('traces/' + exemplo.arquivo);
                  if (!resposta.ok) throw new Error('não achei traces/' + exemplo.arquivo);
                  const texto = await resposta.text();
                  setFonte({ tipo: 'arquivo', nome: exemplo.arquivo, trace: parseTrace(texto) });
                  setErro(undefined);
                } catch (problema) {
                  setErro(problema instanceof Error ? problema.message : String(problema));
                }
              }}
            >
              <span className="item-titulo">{exemplo.rotulo}</span>
              <span className="item-meta">{exemplo.lang}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="barra">
        {editavel && (
          <label className="entrada">
            entrada
            <input
              value={entrada}
              onChange={(e) => {
                setEntrada(e.target.value);
                setErro(undefined);
              }}
              spellCheck={false}
              aria-describedby="dica-entrada"
            />
            <span id="dica-entrada" className="dica">
              números separados por vírgula — a visualização refaz sozinha
            </span>
          </label>
        )}

        <label className="arquivo">
          carregar trace de outra linguagem
          <input
            type="file"
            accept=".ndjson,.jsonl,.txt,.json"
            onChange={async (evento) => {
              const arquivo = evento.target.files?.[0];
              if (arquivo === undefined) return;
              try {
                const texto = await arquivo.text();
                setFonte({ tipo: 'arquivo', nome: arquivo.name, trace: parseTrace(texto) });
                setErro(undefined);
              } catch (problema) {
                setErro(problema instanceof Error ? problema.message : String(problema));
              }
            }}
          />
          <span className="dica">
            o mesmo player desenha o .ndjson que o emissor de C# ou C escreveu
          </span>
        </label>
      </section>

      {erro !== undefined && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}

      <main>
        <CBLeaguePlayer
          key={fonte.tipo === 'arquivo' ? fonte.nome : fonte.algoritmo.id}
          trace={trace}
          tema={tema}
          nivelDeNarracao={nivel}
          titulo={fonte.tipo === 'arquivo' ? fonte.nome : fonte.algoritmo.titulo}
        />
      </main>

      {fonte.tipo === 'catalogo' && (
        <footer className="rodape">
          <h2>o que custou este algoritmo</h2>
          <p>
            <strong>{fonte.algoritmo.fonte.split('\n').length} linhas</strong> de pseudocódigo
            exibido e <strong>zero</strong> linhas de renderização. Padrões:{' '}
            {fonte.algoritmo.padroes.join(', ')}.
          </p>
        </footer>
      )}
    </div>
  );
}
