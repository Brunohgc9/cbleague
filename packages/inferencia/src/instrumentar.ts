/**
 * A instrumentação do código do aluno.
 *
 * Reescreve o texto que a pessoa escreveu inserindo três ganchos, e é isso que
 * dá a evidência para todo o resto:
 *
 * - `__entra(fn, args, linha)` e `__sai(fn, linha)` — a pilha de chamadas real,
 *   de onde a recursão é inferida;
 * - `__passo(linha, locais)` — a fotografia da memória naquele ponto, de onde a
 *   estrutura é inferida.
 *
 * ── Por que reescrever o texto, e não gerar código do zero ─────────────────
 * A transformação é uma **emenda por deslocamento**: o AST diz onde inserir, e
 * as inserções são aplicadas de trás para frente para os deslocamentos
 * anteriores continuarem válidos. Nada é reimpresso. O código que roda é o
 * código que a pessoa escreveu, com pedaços enxertados — então a linha 7 do
 * erro é a linha 7 que ela vê no editor, e nenhum gerador de código pode
 * introduzir uma diferença sutil de semântica.
 *
 * ── Por que os locais são listados por nome ────────────────────────────────
 * `__passo` não enxerga o escopo de quem o chamou — JavaScript não tem isso. A
 * única forma de fotografar as variáveis é passá-las, e a única forma de
 * passá-las é saber os nomes. O AST sabe.
 *
 * E só entram nomes **declarados antes** do ponto de inserção, no mesmo escopo
 * ou acima. Um `let` citado antes da própria declaração lançaria `Cannot access
 * before initialization` — a instrumentação quebraria o programa que ela existe
 * para observar.
 */
import { parse } from 'acorn';

/** Nós do AST que este arquivo toca. O resto é percorrido genericamente. */
interface NoAst {
  type: string;
  start: number;
  end: number;
  [chave: string]: unknown;
}

export interface ResultadoDaInstrumentacao {
  readonly codigo: string;
  /** Funções encontradas, na ordem em que aparecem. */
  readonly funcoes: readonly string[];
  /** O parser recusou: sintaxe inválida enquanto a pessoa digita é o normal. */
  readonly erro?: { readonly mensagem: string; readonly linha: number };
}

interface Emenda {
  readonly em: number;
  readonly texto: string;
  /** Empate no mesmo deslocamento: quem tem ordem maior entra mais para dentro. */
  readonly ordem: number;
}

interface Escopo {
  /** Nome → deslocamento onde a declaração termina. */
  readonly nomes: Map<string, number>;
}

const FUNCOES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

/**
 * Nós que abrem escopo de bloco.
 *
 * Precisa ser exato, e não "só função": o `i` de um `for` morre quando o laço
 * acaba, e o `const` dentro do corpo morre a cada volta. Se eles fossem
 * registrados no escopo de fora, a fotografia final do módulo tentaria lê-los
 * depois de mortos e o programa quebraria com `ReferenceError` — a
 * instrumentação derrubaria justamente o código que ela existe para observar.
 */
const ABREM_ESCOPO = new Set([
  'BlockStatement',
  'ForStatement',
  'ForInStatement',
  'ForOfStatement',
]);

const ehNo = (v: unknown): v is NoAst =>
  typeof v === 'object' && v !== null && typeof (v as NoAst).type === 'string';

/** Nomes ligados por um padrão de destruturação, ou o identificador simples. */
function nomesDe(alvo: unknown, saida: string[]): void {
  if (!ehNo(alvo)) return;
  if (alvo.type === 'Identifier') {
    saida.push(alvo['name'] as string);
    return;
  }
  if (alvo.type === 'ObjectPattern') {
    for (const p of (alvo['properties'] as unknown[]) ?? []) {
      if (ehNo(p)) nomesDe(p['value'] ?? p['argument'], saida);
    }
    return;
  }
  if (alvo.type === 'ArrayPattern') {
    for (const e of (alvo['elements'] as unknown[]) ?? []) nomesDe(e, saida);
    return;
  }
  if (alvo.type === 'AssignmentPattern') {
    nomesDe(alvo['left'], saida);
    return;
  }
  if (alvo.type === 'RestElement') nomesDe(alvo['argument'], saida);
}

function nomeDaFuncao(no: NoAst, pai: NoAst | null): string {
  const id = no['id'];
  if (ehNo(id) && typeof id['name'] === 'string') return id['name'];
  // Arrow atribuída a `const busca = (g) => …` herda o nome de quem a segura;
  // é como a pessoa se refere a ela, e é o que deve aparecer na pilha.
  if (pai !== null) {
    if (pai.type === 'VariableDeclarator') {
      const nome = pai['id'];
      if (ehNo(nome) && typeof nome['name'] === 'string') return nome['name'];
    }
    if (pai.type === 'Property') {
      const chave = pai['key'];
      if (ehNo(chave) && typeof chave['name'] === 'string') return chave['name'];
    }
  }
  return '⟨anônima⟩';
}

const escapar = (s: string): string => JSON.stringify(s);

/**
 * Instrumenta o código.
 *
 * Sintaxe inválida devolve o código **original** e o erro. Enquanto a pessoa
 * digita, metade dos estados intermediários não compila; a tela mostra o
 * diagnóstico na linha e mantém o último desenho válido, em vez de piscar.
 */
export function instrumentar(fonte: string): ResultadoDaInstrumentacao {
  let raiz: NoAst;
  try {
    raiz = parse(fonte, {
      ecmaVersion: 2022,
      sourceType: 'script',
      locations: true,
      allowReturnOutsideFunction: true,
    }) as unknown as NoAst;
  } catch (problema) {
    const e = problema as { message?: string; loc?: { line?: number } };
    return {
      codigo: fonte,
      funcoes: [],
      erro: { mensagem: e.message ?? 'código inválido', linha: e.loc?.line ?? 1 },
    };
  }

  const emendas: Emenda[] = [];
  const funcoes: string[] = [];
  const linhaDe = (no: NoAst): number => {
    const loc = no['loc'] as { start?: { line?: number } } | undefined;
    return loc?.start?.line ?? 1;
  };

  const percorrer = (no: NoAst, pai: NoAst | null, pilha: readonly Escopo[]): void => {
    let escopos = pilha;

    if (FUNCOES.has(no.type)) {
      const nome = nomeDaFuncao(no, pai);
      funcoes.push(nome);

      const proprio: Escopo = { nomes: new Map() };
      const params: string[] = [];
      for (const p of (no['params'] as unknown[]) ?? []) nomesDe(p, params);
      for (const p of params) proprio.nomes.set(p, no.start);
      escopos = [...pilha, proprio];

      const corpo = no['body'];
      if (ehNo(corpo) && corpo.type === 'BlockStatement') {
        // O bloco do corpo não abre um segundo escopo por cima dos parâmetros:
        // marcado aqui para o percurso genérico não empilhar outro.
        corpo['__corpoDeFuncao'] = true;
        const args = params.length === 0 ? '[]' : `[${params.join(',')}]`;
        // `try/finally` e não um `__sai` no fim: `return` no meio, exceção e
        // `break` fora do laço todos saem do quadro, e só o `finally` pega os três.
        emendas.push({
          em: corpo.start + 1,
          texto: `__entra(${escapar(nome)},${args},${linhaDe(no)});try{`,
          ordem: 1,
        });
        emendas.push({
          em: corpo.end - 1,
          texto: `}finally{__sai(${escapar(nome)},${linhaDe(no)});}`,
          ordem: -1,
        });
      }
    }

    if (ABREM_ESCOPO.has(no.type) && no['__corpoDeFuncao'] !== true) {
      escopos = [...escopos, { nomes: new Map() }];
    }

    // Declarações do escopo atual, para o `__passo` saber o que fotografar.
    if (no.type === 'VariableDeclaration') {
      const atual = escopos[escopos.length - 1];
      if (atual !== undefined) {
        const nomes: string[] = [];
        for (const d of (no['declarations'] as unknown[]) ?? []) {
          if (ehNo(d)) nomesDe(d['id'], nomes);
        }
        for (const n of nomes) atual.nomes.set(n, no.end);
      }
    }

    if (no.type === 'BlockStatement' || no.type === 'Program') {
      for (const filho of (no['body'] as unknown[]) ?? []) {
        if (!ehNo(filho)) continue;
        const visiveis: string[] = [];
        for (const escopo of escopos) {
          for (const [nome, ate] of escopo.nomes) {
            if (ate <= filho.start) visiveis.push(nome);
          }
        }
        const mapa = visiveis.map((n) => `${escapar(n)}:${n}`).join(',');
        emendas.push({
          em: filho.start,
          texto: `__passo(${linhaDe(filho)},{${mapa}});`,
          ordem: 0,
        });
      }
    }

    for (const chave of Object.keys(no)) {
      if (chave === 'loc' || chave === 'type' || chave === 'start' || chave === 'end') continue;
      const valor = no[chave];
      if (Array.isArray(valor)) {
        for (const item of valor) if (ehNo(item)) percorrer(item, no, escopos);
      } else if (ehNo(valor)) {
        percorrer(valor, no, escopos);
      }
    }
  };

  const escopoDoModulo: Escopo = { nomes: new Map() };
  percorrer(raiz, null, [escopoDoModulo]);

  /**
   * A fotografia final, depois da última instrução do módulo.
   *
   * Sem ela o último instante seria o de dentro da última função chamada — que
   * mostra os locais **daquele quadro**, e não a estrutura que o programa
   * acabou de terminar de montar. É o instante que a tela mostra em repouso.
   */
  if (escopoDoModulo.nomes.size > 0) {
    const mapa = [...escopoDoModulo.nomes.keys()].map((n) => `${escapar(n)}:${n}`).join(',');
    const ultimaLinha = fonte.split('\n').length;
    emendas.push({ em: fonte.length, texto: `\n;__passo(${ultimaLinha},{${mapa}});`, ordem: 0 });
  }

  // De trás para frente: assim cada inserção não desloca as anteriores.
  emendas.sort((a, b) => (b.em - a.em) || (a.ordem - b.ordem));
  let codigo = fonte;
  for (const emenda of emendas) {
    codigo = codigo.slice(0, emenda.em) + emenda.texto + codigo.slice(emenda.em);
  }

  return { codigo, funcoes };
}
