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
 *
 * ── O layout ───────────────────────────────────────────────────────────────
 * Árvore à esquerda, palco à direita: é o `neo-tree` e o buffer do LazyVim. A
 * versão anterior empilhava tudo numa coluna só — catálogo, traces, controles,
 * palco — e obrigava a rolar a página inteira para trocar de algoritmo e
 * voltar. Numa tela onde o gesto principal é **comparar** dois algoritmos, o
 * catálogo tem que ficar parado enquanto o palco muda.
 */
import { useEffect, useMemo, useState } from 'react';
import type { JSX } from 'react';
import { CATALOGO, type Algoritmo } from '@cbleague/algorithms';
import { parseTrace, type Trace } from '@cbleague/core';
import { CBLeaguePlayer } from '@cbleague/react';

import { Catalogo, type Pasta } from './Catalogo.js';
import { escreverRota } from '../casca/rota.js';
import { BarraDeLinguagem } from '../desafios/BarraDeLinguagem.js';
import { LINGUAGEM_PADRAO, type IdDeLinguagem } from '../desafios/linguagens.js';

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

/**
 * Qual estrutura dá nome à pasta de um algoritmo.
 *
 * A ordem importa e não é alfabética: um algoritmo declara várias estruturas, e
 * a que **organiza** ele é a mais específica, não a primeira. `Fibonacci com
 * memo` declara `recursão`, `hash map` e `pilha de chamadas` — ele mora em
 * `recursão`, porque é disso que a lição trata; o hash é acessório.
 */
const PRIORIDADE: readonly string[] = [
  'árvore',
  'grafo',
  'lista ligada',
  'matriz',
  'recursão',
  'hash map',
  'array',
];

function pastaDe(algoritmo: Algoritmo): string {
  return PRIORIDADE.find((e) => algoritmo.estruturas.includes(e)) ?? 'array';
}

export interface AprenderProps {
  /**
   * O algoritmo que a URL pede (`#/aprender/<estrutura>/<algoritmo>`).
   *
   * Sem isto a tela sempre abria no primeiro do catálogo: o hash era escrito
   * certo ao clicar numa lição e **ignorado** ao recarregar. Todo link de lição
   * compartilhado abria o Bubble sort, sem erro em lugar nenhum.
   */
  readonly algoritmo?: string;
}

/** Texto da entrada padrão de um algoritmo, ou o padrão geral da tela. */
function entradaDe(algoritmo: Algoritmo): string {
  return Array.isArray(algoritmo.entradaPadrao)
    ? (algoritmo.entradaPadrao as unknown[]).join(', ')
    : '5, 2, 9, 1, 7, 3';
}

export function Aprender({ algoritmo: idDaRota }: AprenderProps = {}): JSX.Element {
  // Id desconhecido na URL cai no primeiro do catálogo em vez de tela quebrada.
  const inicial =
    (idDaRota !== undefined ? CATALOGO.find((a: Algoritmo) => a.id === idDaRota) : undefined) ??
    (CATALOGO[0] as Algoritmo);

  const [fonte, setFonte] = useState<Fonte>({ tipo: 'catalogo', algoritmo: inicial });
  const [entrada, setEntrada] = useState(() => entradaDe(inicial));
  const [erro, setErro] = useState<string | undefined>(undefined);
  const [nivel, setNivel] = useState<0 | 1 | 2>(2);
  const [linguagem, setLinguagem] = useState<IdDeLinguagem>(LINGUAGEM_PADRAO);

  const pastas = useMemo<readonly Pasta[]>(() => {
    const porEstrutura = new Map<string, Algoritmo[]>();
    for (const algoritmo of CATALOGO) {
      const chave = pastaDe(algoritmo);
      porEstrutura.set(chave, [...(porEstrutura.get(chave) ?? []), algoritmo]);
    }

    const doCatalogo: Pasta[] = PRIORIDADE.filter((e) => porEstrutura.has(e)).map((e) => ({
      nome: e,
      estrutura: e,
      itens: (porEstrutura.get(e) ?? []).map((a) => ({
        id: a.id,
        titulo: a.titulo,
        meta: a.complexidade,
      })),
    }));

    return [
      ...doCatalogo,
      {
        // Os traces de outras linguagens são uma pasta como qualquer outra: o
        // player não distingue quem escreveu o .ndjson, e a árvore também não.
        nome: 'traces',
        estrutura: 'pilha de chamadas',
        itens: DE_OUTRAS_LINGUAGENS.map((e) => ({
          id: e.arquivo,
          titulo: e.rotulo,
          meta: e.lang,
        })),
      },
    ];
  }, []);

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
      return usarEntrada ? algoritmo.executar(numeros as never) : algoritmo.executar();
    } catch (problema) {
      // Entrada estranha não pode quebrar a tela: cai para o padrão e avisa.
      setErro(problema instanceof Error ? problema.message : String(problema));
      return algoritmo.executar();
    }
  }, [fonte, entrada]);

  // A URL mudou por fora — botão voltar/avançar, link colado com a aba aberta.
  // Se ela já aponta para o que está na tela (o caso de um clique, que escreve o
  // hash e depois volta aqui), não há nada a fazer: é isso que impede o laço
  // clique → hash → rota → efeito → clique.
  useEffect(() => {
    if (idDaRota === undefined) return;
    if (fonte.tipo === 'catalogo' && fonte.algoritmo.id === idDaRota) return;
    const alvo = CATALOGO.find((a: Algoritmo) => a.id === idDaRota);
    if (alvo === undefined) return;

    setFonte({ tipo: 'catalogo', algoritmo: alvo });
    setErro(undefined);
    setEntrada(entradaDe(alvo));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage à URL
  }, [idDaRota]);

  const escolher = async (id: string): Promise<void> => {
    const algoritmo = CATALOGO.find((a: Algoritmo) => a.id === id);
    if (algoritmo !== undefined) {
      setFonte({ tipo: 'catalogo', algoritmo });
      setErro(undefined);
      if (Array.isArray(algoritmo.entradaPadrao)) {
        setEntrada(entradaDe(algoritmo));
      }
      // Hash routing: escrever #/aprender/{estrutura}/{algoritmo}
      const estrutura = pastaDe(algoritmo);
      window.location.hash = escreverRota({ nome: 'aprender', estrutura, algoritmo: algoritmo.id });
      return;
    }

    try {
      const resposta = await fetch('traces/' + id);
      if (!resposta.ok) throw new Error('não achei traces/' + id);
      setFonte({ tipo: 'arquivo', nome: id, trace: parseTrace(await resposta.text()) });
      setErro(undefined);
    } catch (problema) {
      setErro(problema instanceof Error ? problema.message : String(problema));
    }
  };

  const editavel = fonte.tipo === 'catalogo' && Array.isArray(fonte.algoritmo.entradaPadrao);
  const ativo = fonte.tipo === 'arquivo' ? fonte.nome : fonte.algoritmo.id;

  return (
    <div className="aprender">
      <aside className="aprender-lateral">
        <Catalogo pastas={pastas} ativo={ativo} onEscolher={(id) => void escolher(id)} />

        <section className="aprender-nota">
          <h2 className="aprender-nota-titulo">o mesmo player, outra linguagem</h2>
          <p className="comentario">
            A pasta <code>traces/</code> desenha .ndjson gerado por <code>dotnet run</code> e por{' '}
            <code>gcc</code>. Nenhum runtime roda no browser.
          </p>
        </section>
      </aside>

      <div className="aprender-palco">
        <div className="aprender-controles">
          <BarraDeLinguagem atual={linguagem} onTrocar={setLinguagem} />

          {editavel && (
            <label className="controle">
              <span>entrada</span>
              <input
                value={entrada}
                onChange={(e) => {
                  setEntrada(e.target.value);
                  setErro(undefined);
                }}
                spellCheck={false}
              />
            </label>
          )}

          <label className="controle">
            <span>narração</span>
            <select value={nivel} onChange={(e) => setNivel(Number(e.target.value) as 0 | 1 | 2)}>
              <option value={2}>iniciante</option>
              <option value={1}>curta</option>
              <option value={0}>nenhuma</option>
            </select>
          </label>

          <label className="controle controle-arquivo">
            <span>abrir .ndjson</span>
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
          </label>
        </div>

        {/* Diagnóstico na própria linha, com `●`, como o LSP faz no editor. */}
        {erro !== undefined && (
          <p className="diagnostico" role="alert">
            <span aria-hidden="true">●</span> {erro}
          </p>
        )}

        <CBLeaguePlayer
          key={`${ativo}-${linguagem}`}
          trace={trace}
          {...(fonte.tipo === 'catalogo'
            ? { fonte: fonte.algoritmo.fontes?.[linguagem] ?? fonte.algoritmo.fonte }
            : {})}
          tema="dark"
          nivelDeNarracao={nivel}
          titulo={fonte.tipo === 'arquivo' ? fonte.nome : fonte.algoritmo.titulo}
        />

        {fonte.tipo === 'catalogo' && (
          <footer className="aprender-rodape comentario">
            {fonte.algoritmo.fonte.split('\n').length} linhas de pseudocódigo e zero de
            renderização · {fonte.algoritmo.padroes.join(' · ')}
          </footer>
        )}
      </div>
    </div>
  );
}
