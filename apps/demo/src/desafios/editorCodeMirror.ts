/**
 * O editor de verdade — e o único módulo que importa CodeMirror.
 *
 * ── Por que existe um arquivo só para isto ─────────────────────────────────
 * Ele é a **fronteira do chunk**. Nenhuma tela importa `@codemirror/*`
 * diretamente: `EditorDeDesafio.tsx` chega aqui por `import()`, e o Rollup
 * empacota este arquivo e tudo que ele alcança fora da rota principal. Se
 * alguém adicionar um `import` estático daqui num componente, o editor inteiro
 * volta para o pacote de entrada e o orçamento de 250 KB gzip cai — é o erro
 * que esta separação existe para impedir (ADR-013).
 *
 * O modo de cada linguagem vai um passo além: entra por `import()` de novo,
 * um chunk por linguagem. Quem escreve JavaScript não baixa o parser de C++.
 *
 * ── Por que `Tab` não indenta ──────────────────────────────────────────────
 * Prender o `Tab` dentro do editor tira do teclado a única forma de sair dele,
 * e a página tem botão de rodar e de submeter depois do editor. A indentação
 * automática cobre o caso comum (`indentOnInput` e o `Enter` do keymap padrão)
 * e `Ctrl-]` / `Ctrl-[` cobrem o resto, sem custar a navegação.
 */
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import type { CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, RangeSet, StateEffect, StateField } from '@codemirror/state';
import type { Extension, Text } from '@codemirror/state';
import {
  EditorView,
  GutterMarker,
  drawSelection,
  gutterLineClass,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';

import type { IdDeLinguagem } from './linguagens.js';
import { PALAVRAS } from './palavrasDeLinguagem.js';
import { realceDeSintaxe, temaDoEditor } from './temaCodeMirror.js';

/* ── A linha que a execução está pisando ──────────────────────────────────── */

class MarcaDeExecucao extends GutterMarker {
  override elementClass = 'cm-executando';
}

const MARCA = new MarcaDeExecucao();

const definirExecucao = StateEffect.define<number | null>();

function marcaEm(doc: Text, linha: number): RangeSet<GutterMarker> {
  if (linha < 1 || doc.lines < 1) return RangeSet.empty;
  const alvo = Math.min(linha, doc.lines);
  return RangeSet.of([MARCA.range(doc.line(alvo).from)]);
}

/**
 * Guardado em `StateField`, e não numa configuração fixa, por um motivo só:
 * assim a marca é **mapeada** pelas edições. Uma posição congelada apontaria
 * para fora do documento no instante em que a pessoa apagasse uma linha, e o
 * editor lançaria erro por causa de código certo do usuário.
 */
const campoDeExecucao = StateField.define<RangeSet<GutterMarker>>({
  create: () => RangeSet.empty,
  update(valor, transacao) {
    let atual = valor.map(transacao.changes);
    for (const efeito of transacao.effects) {
      if (efeito.is(definirExecucao)) {
        atual = efeito.value === null ? RangeSet.empty : marcaEm(transacao.state.doc, efeito.value);
      }
    }
    return atual;
  },
  provide: (campo) => gutterLineClass.from(campo),
});

/* ── Autocompletar ────────────────────────────────────────────────────────── */

const IDENTIFICADOR = /[A-Za-z_$][A-Za-z0-9_$]*/g;

/**
 * Completa com as palavras da linguagem **e** com o que já existe no arquivo.
 *
 * Só três das seis linguagens têm gramática Lezer aqui, e nenhuma delas tem
 * índice de biblioteca. O que resta é o que qualquer editor de terminal faz e
 * que resolve o caso real — terminar um nome de variável que a pessoa acabou
 * de declarar sem digitá-lo de novo por extenso.
 */
function completar(linguagem: IdDeLinguagem) {
  return (contexto: CompletionContext): CompletionResult | null => {
    const antes = contexto.matchBefore(/[A-Za-z_$][A-Za-z0-9_$]*/);
    if (antes === null || (antes.from === antes.to && !contexto.explicit)) return null;

    const texto = contexto.state.doc.toString();
    const vistas = new Set<string>();
    for (const casou of texto.matchAll(IDENTIFICADOR)) {
      if (casou[0].length > 1) vistas.add(casou[0]);
    }
    for (const palavra of PALAVRAS[linguagem]) vistas.add(palavra);
    vistas.delete(antes.text);

    return {
      from: antes.from,
      options: [...vistas].map((rotulo) => ({
        label: rotulo,
        type: PALAVRAS[linguagem].includes(rotulo) ? 'keyword' : 'variable',
      })),
      validFor: /^[A-Za-z0-9_$]*$/,
    };
  };
}

/* ── O modo da linguagem, um chunk por linguagem ──────────────────────────── */

async function gramaticaDe(id: IdDeLinguagem): Promise<Extension> {
  if (id === 'javascript') return (await import('@codemirror/lang-javascript')).javascript();
  if (id === 'python') return (await import('@codemirror/lang-python')).python();
  if (id === 'java') return (await import('@codemirror/lang-java')).java();
  if (id === 'c' || id === 'cpp') return (await import('@codemirror/lang-cpp')).cpp();
  // C# não tem pacote Lezer próprio; o modo `clike` legado entrega palavra
  // reservada, texto e comentário, que é o que a tela colore.
  const { StreamLanguage } = await import('@codemirror/language');
  const { csharp } = await import('@codemirror/legacy-modes/mode/clike');
  return StreamLanguage.define(csharp);
}

/** Python indenta com quatro; o resto do repositório escreve com dois. */
const RECUO: Readonly<Record<IdDeLinguagem, string>> = {
  csharp: '    ',
  c: '    ',
  cpp: '    ',
  java: '    ',
  python: '    ',
  javascript: '  ',
};

async function modoDe(id: IdDeLinguagem): Promise<Extension> {
  return [
    await gramaticaDe(id),
    indentUnit.of(RECUO[id]),
    autocompletion({ override: [completar(id)], icons: false }),
  ];
}

/* ── A montagem ───────────────────────────────────────────────────────────── */

export interface OpcoesDoEditor {
  readonly pai: HTMLElement;
  readonly valor: string;
  readonly linguagem: IdDeLinguagem;
  readonly rotulo: string;
  readonly aoMudar: (valor: string) => void;
  /** `Ctrl`/`Cmd` + `Enter`: o mesmo gesto do botão de rodar. */
  readonly aoRodar: () => void;
}

export interface EditorMontado {
  readonly definirValor: (valor: string) => void;
  readonly definirLinguagem: (id: IdDeLinguagem) => Promise<void>;
  readonly definirLinhaAtual: (linha: number | undefined) => void;
  readonly destruir: () => void;
}

export async function montar(opcoes: OpcoesDoEditor): Promise<EditorMontado> {
  const modo = new Compartment();

  const vista = new EditorView({
    parent: opcoes.pai,
    state: EditorState.create({
      doc: opcoes.valor,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        campoDeExecucao,
        syntaxHighlighting(realceDeSintaxe),
        temaDoEditor,
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': opcoes.rotulo }),
        keymap.of([
          {
            key: 'Mod-Enter',
            preventDefault: true,
            run: () => {
              opcoes.aoRodar();
              return true;
            },
          },
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...historyKeymap,
          ...completionKeymap,
        ]),
        modo.of(await modoDe(opcoes.linguagem)),
        EditorView.updateListener.of((atualizacao) => {
          if (atualizacao.docChanged) opcoes.aoMudar(atualizacao.state.doc.toString());
        }),
      ],
    }),
  });

  return {
    definirValor(valor) {
      // Sem esta comparação o editor se sobrescreveria a cada tecla e o cursor
      // saltaria para o fim: quem escreve é a fonte da verdade enquanto digita.
      if (valor === vista.state.doc.toString()) return;
      vista.dispatch({ changes: { from: 0, to: vista.state.doc.length, insert: valor } });
    },
    async definirLinguagem(id) {
      vista.dispatch({ effects: modo.reconfigure(await modoDe(id)) });
    },
    definirLinhaAtual(linha) {
      vista.dispatch({ effects: definirExecucao.of(linha ?? null) });
    },
    destruir() {
      vista.destroy();
    },
  };
}
