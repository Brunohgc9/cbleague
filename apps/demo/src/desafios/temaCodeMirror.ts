/**
 * O tema do editor — feito aqui, não importado pronto.
 *
 * Nenhum tema de prateleira do CodeMirror serve, e não por gosto: todos trazem
 * cor em hexadecimal congelada no pacote, e este produto tem quatro variantes
 * (`storm`, `night`, `moon`, `day`) que trocam trocando `--tn-*`. Um tema
 * pronto continuaria escuro na sala com projetor, no meio de uma tela clara.
 * Escrito com token, o editor vira do avesso junto com o resto.
 *
 * Vale a lei da moldura do `docs/interno/estetica-lazyvim.md`: superfície chapada,
 * fio de 1px, **nenhuma** borda de 2px e nenhuma sombra — e o flutuante do
 * autocompletar é mais **escuro** que o editor, nunca mais claro.
 *
 * Este arquivo importa `@codemirror/*` de verdade, então nunca deve ser
 * importado estaticamente por um componente de tela: ele só entra pelo
 * `import()` de `editorCodeMirror.ts` (ADR-013).
 */
import { HighlightStyle } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

/**
 * A altura de linha é a mesma do gutter e do conteúdo de propósito: qualquer
 * diferença entre as duas desalinha o número da linha do passo atual — que é
 * justamente o que esta tela usa para ligar código e execução (P3).
 */
const ALTURA_DE_LINHA = '1.55';

export const temaDoEditor = EditorView.theme({
  '&': {
    color: 'var(--tr-chalk)',
    backgroundColor: 'var(--tr-ink)',
    fontSize: 'var(--tr-t-sm)',
  },

  // O foco acende o fio do painel inteiro (regra do `.editor`), então o
  // contorno próprio do CodeMirror sobraria e viraria uma segunda moldura.
  '&.cm-focused': { outline: 'none' },

  '.cm-scroller': {
    fontFamily: 'var(--tr-font-codigo)',
    lineHeight: ALTURA_DE_LINHA,
    overflow: 'auto',
  },

  '.cm-content': {
    padding: 'var(--tr-s2) 0',
    caretColor: 'var(--tr-fio-vivo)',
  },

  '.cm-line': { padding: '0 var(--tr-s2)' },

  '&.cm-focused .cm-cursor, .cm-cursor': {
    borderLeftColor: 'var(--tr-fio-vivo)',
  },

  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
    backgroundColor: 'var(--tr-panel-2)',
  },

  // O gutter do LazyVim: número apagado, linha atual clara sobre `bg_highlight`.
  '.cm-gutters': {
    minWidth: 'var(--tr-gutter)',
    padding: 'var(--tr-s2) 0',
    border: 'none',
    borderRight: 'var(--tr-border) solid var(--tr-fio)',
    backgroundColor: 'var(--tr-panel)',
    color: 'var(--tr-fio)',
    fontSize: 'var(--tr-t-xs)',
  },

  '.cm-lineNumbers .cm-gutterElement': { padding: '0 var(--tr-s2) 0 var(--tr-s1)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--tr-panel-2)', color: 'var(--tr-chalk)' },
  '.cm-activeLine': { backgroundColor: 'var(--tr-panel-2)' },

  /**
   * A linha do passo atual da execução.
   *
   * Antes era `data-atual` num `<span>` do gutter feito à mão; o comportamento
   * é o mesmo — âmbar, que no produto inteiro quer dizer "é isto que está
   * acontecendo agora". O que mudou foi só quem desenha o número.
   */
  '.cm-executando': { color: 'var(--tr-compare)', fontWeight: '600' },
  '.cm-executando .cm-gutterElement, .cm-gutterElement.cm-executando': {
    color: 'var(--tr-compare)',
  },

  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': {
    backgroundColor: 'transparent',
    color: 'var(--tr-read)',
    outline: 'var(--tr-border) solid var(--tr-read)',
  },

  // O flutuante é mais escuro que o editor — a elevação no terminal é para
  // dentro. Único lugar do produto com canto arredondado, e só de 4px.
  '.cm-tooltip': {
    border: 'var(--tr-border) solid var(--tr-fio)',
    borderRadius: 'var(--tr-radius-float)',
    backgroundColor: 'var(--tr-float)',
    color: 'var(--tr-chalk)',
  },

  '.cm-tooltip.cm-tooltip-autocomplete > ul': {
    fontFamily: 'var(--tr-font-codigo)',
    fontSize: 'var(--tr-t-xs)',
    maxHeight: '14em',
  },

  '.cm-tooltip.cm-tooltip-autocomplete > ul > li': {
    padding: 'var(--tr-s1) var(--tr-s2)',
    color: 'var(--tr-graphite-light)',
  },

  '.cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]': {
    backgroundColor: 'var(--tr-panel-2)',
    color: 'var(--tr-chalk)',
  },

  '.cm-completionIcon': { color: 'var(--tr-graphite)' },
  '.cm-completionDetail': { color: 'var(--tr-graphite)', fontStyle: 'italic' },

  '.cm-placeholder': { color: 'var(--tr-graphite)', fontStyle: 'italic' },
});

/**
 * O realce de sintaxe.
 *
 * Cada papel aponta para um `--tr-sintaxe-*`, e nenhum escreve cor. Comentário
 * em itálico é assinatura do tokyonight (`docs/interno/estetica-lazyvim.md` §2.4) e o
 * que mais muda a personalidade da tela por menos esforço.
 */
export const realceDeSintaxe = HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.controlKeyword, tags.moduleKeyword], color: 'var(--tr-sintaxe-palavra)' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: 'var(--tr-sintaxe-texto)' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--tr-sintaxe-numero)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'var(--tr-sintaxe-comentario)', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--tr-sintaxe-funcao)' },
  { tag: [tags.typeName, tags.className, tags.namespace, tags.standard(tags.typeName)], color: 'var(--tr-sintaxe-tipo)' },
  { tag: [tags.propertyName, tags.attributeName], color: 'var(--tr-sintaxe-campo)' },
  { tag: [tags.operator, tags.operatorKeyword, tags.definitionKeyword], color: 'var(--tr-sintaxe-operador)' },
  { tag: [tags.variableName, tags.definition(tags.variableName)], color: 'var(--tr-sintaxe-nome)' },
  { tag: [tags.punctuation, tags.bracket, tags.separator], color: 'var(--tr-sintaxe-pontuacao)' },
  { tag: [tags.invalid], color: 'var(--tr-sintaxe-invalido)' },
]);
