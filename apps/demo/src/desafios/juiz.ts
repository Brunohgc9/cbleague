/**
 * O cliente do juiz server-side.
 *
 * Ele existe porque a ADR-003 parte a execução em duas: JavaScript e Python
 * rodam aqui no browser, instrumentados, e viram trace passo a passo; C, C++,
 * C#, Java, Go e Rust rodam **só** no juiz e voltam como veredito. Este arquivo
 * é a segunda metade — e é por isso que ele não tem nada de trace: não existe
 * animação de C++, e fingir que existe seria mentir sobre a arquitetura.
 *
 * O que ele deliberadamente **não** faz: tocar em React, guardar estado global,
 * ou decidir o que a tela mostra. É `fetch` tipado mais uma máquina de estados
 * de quatro casos. Quem liga isso numa tela é `juizDaApi.ts` e as telas de
 * desafio e de caça.
 */

/** As seis linguagens do contrato. Bate com `CatalogoDeLinguagens` no backend. */
export type IdDeLinguagem = 'javascript' | 'python' | 'c' | 'cpp' | 'csharp' | 'java';

/**
 * Os seis vereditos. A união literal é o ponto: se o backend passar a devolver
 * uma sétima string, o `switch` de quem consome deixa de ser exaustivo e o
 * TypeScript avisa — em vez de a tela mostrar um rótulo em branco.
 */
export type Veredito =
  | 'aceito'
  | 'resposta-errada'
  | 'erro-de-execucao'
  | 'erro-de-compilacao'
  | 'tempo-excedido'
  | 'memoria-excedida';

export interface LinguagemDoJuiz {
  readonly id: IdDeLinguagem;
  readonly nome: string;
  readonly versao: string;
  /** Se também roda no browser com trace passo a passo (ADR-003). */
  readonly visualizavel: boolean;
}

export interface CasoJulgado {
  readonly indice: number;
  readonly oculto: boolean;
  readonly veredito: Veredito;
  /**
   * Tempo de parede medido pela API, não tempo de CPU: o motor não devolve
   * tempo nenhum. Serve para ordem de grandeza, não para desempate.
   */
  readonly tempoMs: number;
  /**
   * Sempre `null` hoje — o motor limita memória mas não a mede. O campo existe
   * para dizer "não foi medido" em vez de "esqueci".
   */
  readonly memoriaKb: number | null;
  /** `null` em caso oculto. Os três abaixo também. */
  readonly entrada: string | null;
  readonly esperado: string | null;
  readonly obtido: string | null;
  /** O que explica um veredito ruim: erro do compilador, exceção, limite. */
  readonly detalhe: string | null;
}

export interface ResultadoDaSubmissao {
  readonly desafioId: string;
  readonly linguagem: IdDeLinguagem;
  readonly versao: string;
  readonly veredito: Veredito;
  readonly aprovados: number;
  readonly total: number;
  readonly tempoMsTotal: number;
  readonly casos: readonly CasoJulgado[];
}

export interface PedidoDeSubmissao {
  readonly desafioId: string;
  readonly linguagem: IdDeLinguagem;
  readonly codigo: string;
}

/**
 * O estado de uma submissão, do ponto de vista de quem desenha.
 *
 * Quatro casos e não três: `ocioso` é diferente de `carregando` porque a tela
 * antes do primeiro clique não é a tela de espera. É o vocabulário dos 5 estados
 * do contrato aplicado a uma operação — o quinto, "parcial", não existe aqui
 * porque o juiz responde de uma vez ou não responde.
 */
export type EstadoDaSubmissao =
  | { readonly fase: 'ocioso' }
  | { readonly fase: 'carregando' }
  | { readonly fase: 'pronto'; readonly resultado: ResultadoDaSubmissao }
  | { readonly fase: 'erro'; readonly mensagem: string };

/**
 * Falha do juiz, já traduzida para uma frase que pode aparecer na tela.
 *
 * Carrega o `status` porque a diferença entre 400 e 502 é a diferença entre
 * "conserte seu pedido" e "não é você, é a gente" — e essas duas coisas pedem
 * telas diferentes.
 */
export class ErroDoJuiz extends Error {
  constructor(
    mensagem: string,
    readonly status: number,
  ) {
    super(mensagem);
    this.name = 'ErroDoJuiz';
  }
}

export interface OpcoesDoCliente {
  /** Onde a API atende. Sem barra no fim. */
  readonly baseUrl: string;
  /**
   * Injetável para o teste não precisar de servidor nem de mock global.
   * Em produção é o `fetch` do browser.
   */
  readonly fetch?: typeof globalThis.fetch;
}

/**
 * O formato de erro do ASP.NET Core (RFC 7807). Vem parcial de propósito: um
 * 502 gerado pelo proxy no meio do caminho não tem nada disto, e o cliente
 * precisa sobreviver a isso sem estourar.
 */
interface ProblemaHttp {
  readonly title?: string;
  readonly detail?: string;
  readonly errors?: Readonly<Record<string, readonly string[]>>;
}

const semBarraFinal = (url: string): string => url.replace(/\/+$/, '');

/**
 * Opções de quem manda código de desafio. Sem `linguagem`, o corpo é só
 * `{ codigo }` e a API entende JavaScript — o contrato de antes das seis
 * linguagens, que a partida e a caça continuam usando.
 */
export interface OpcoesDoEnvio {
  readonly linguagem?: IdDeLinguagem;
  readonly sinal?: AbortSignal;
}

const enviarCodigo = (codigo: string, { linguagem, sinal }: OpcoesDoEnvio = {}): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(linguagem === undefined ? { codigo } : { codigo, linguagem }),
  ...(sinal ? { signal: sinal } : {}),
});

const ler = (sinal?: AbortSignal): RequestInit => ({
  method: 'GET',
  ...(sinal ? { signal: sinal } : {}),
});

/**
 * Transforma a resposta ruim numa frase legível.
 *
 * Um 400 de validação traz a mensagem por campo em `errors`; é ela que interessa
 * ("linguagem desconhecida: 'ruby'"), não o título genérico. Se nada disso
 * existir, sobra o status — que ainda é melhor que "erro desconhecido".
 */
const explicar = async (resposta: Response): Promise<ErroDoJuiz> => {
  let problema: ProblemaHttp | null = null;
  try {
    problema = (await resposta.json()) as ProblemaHttp;
  } catch {
    // Corpo vazio ou não-JSON. Acontece com 502 de proxy e não é excepcional.
    problema = null;
  }

  const doCampo = problema?.errors
    ? Object.values(problema.errors).flat().filter(Boolean)[0]
    : undefined;

  const mensagem = doCampo ?? problema?.detail ?? problema?.title ?? `o juiz respondeu ${resposta.status}`;

  return new ErroDoJuiz(mensagem, resposta.status);
};

/**
 * A solução de referência de um desafio, ou o código correto de uma caça.
 *
 * Mora no servidor desde a PR03: o que estava no bundle estava na mão de quem
 * abrisse o DevTools. Quem pede é o piloto automático e o rastro da caça, e a
 * barreira de quem pode pedir é regra de partida (PR04, ADR-018).
 */
export interface Gabarito {
  readonly id: string;
  readonly codigo: string;
}

export interface ClienteDoJuiz {
  linguagens(sinal?: AbortSignal): Promise<readonly LinguagemDoJuiz[]>;
  submeter(pedido: PedidoDeSubmissao, sinal?: AbortSignal): Promise<ResultadoDaSubmissao>;
  /** Julga contra **todos** os casos do desafio, os ocultos inclusive — o "submeter". */
  submeterDesafio(id: string, codigo: string, opcoes?: OpcoesDoEnvio): Promise<ResultadoDaSubmissao>;
  /** Só os exemplos do enunciado — o "rodar" das linguagens que não rodam no browser. */
  rodarDesafio(id: string, codigo: string, opcoes?: OpcoesDoEnvio): Promise<ResultadoDaSubmissao>;
  /** Julga a correção de uma caça contra os casos dela. */
  corrigirCaca(id: string, codigo: string, sinal?: AbortSignal): Promise<ResultadoDaSubmissao>;
  solucao(id: string, sinal?: AbortSignal): Promise<Gabarito>;
  correto(id: string, sinal?: AbortSignal): Promise<Gabarito>;
}

export const criarClienteDoJuiz = ({ baseUrl, fetch: buscar }: OpcoesDoCliente): ClienteDoJuiz => {
  const raiz = semBarraFinal(baseUrl);
  // Guardado na criação para o teste poder passar o dele sem mexer no global.
  const requisitar = buscar ?? globalThis.fetch.bind(globalThis);

  const pedir = async <T>(caminho: string, init: RequestInit): Promise<T> => {
    let resposta: Response;
    try {
      resposta = await requisitar(`${raiz}${caminho}`, init);
    } catch (causa) {
      // `fetch` só rejeita por rede — servidor fora, DNS, CORS, abort. Status
      // ruim não rejeita, e é por isso que o `if` abaixo existe separado.
      if (causa instanceof DOMException && causa.name === 'AbortError') throw causa;
      throw new ErroDoJuiz('não foi possível falar com o juiz', 0);
    }

    if (!resposta.ok) throw await explicar(resposta);

    return (await resposta.json()) as T;
  };

  return {
    linguagens: (sinal) =>
      pedir<readonly LinguagemDoJuiz[]>('/linguagens', {
        method: 'GET',
        ...(sinal ? { signal: sinal } : {}),
      }),

    submeter: (pedido, sinal) =>
      pedir<ResultadoDaSubmissao>('/submissoes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(pedido),
        ...(sinal ? { signal: sinal } : {}),
      }),

    submeterDesafio: (id, codigo, opcoes) =>
      pedir<ResultadoDaSubmissao>(`/desafios/${encodeURIComponent(id)}/submissoes`, enviarCodigo(codigo, opcoes)),

    rodarDesafio: (id, codigo, opcoes) =>
      pedir<ResultadoDaSubmissao>(`/desafios/${encodeURIComponent(id)}/execucoes`, enviarCodigo(codigo, opcoes)),

    corrigirCaca: (id, codigo, sinal) =>
      pedir<ResultadoDaSubmissao>(`/cacas/${encodeURIComponent(id)}/correcoes`, enviarCodigo(codigo, sinal ? { sinal } : {})),

    solucao: (id, sinal) =>
      pedir<Gabarito>(`/desafios/${encodeURIComponent(id)}/solucao`, ler(sinal)),

    correto: (id, sinal) =>
      pedir<Gabarito>(`/cacas/${encodeURIComponent(id)}/correto`, ler(sinal)),
  };
};

/**
 * A máquina de estados em volta de uma submissão.
 *
 * Ela existe separada do cliente porque o cliente é uma promessa e a tela é uma
 * sequência de estados — e quem junta as duas coisas dentro de um componente
 * acaba com `useState` de carregando, `useState` de erro e um `useEffect` que
 * grava resultado velho por cima do novo. Este objeto resolve isso com um
 * contador: só a submissão mais recente tem permissão de escrever.
 */
export interface SubmissaoObservavel {
  readonly estado: EstadoDaSubmissao;
  /** Devolve a função que cancela a inscrição. */
  observar(ouvinte: (estado: EstadoDaSubmissao) => void): () => void;
  enviar(pedido: PedidoDeSubmissao): Promise<void>;
  limpar(): void;
}

export const criarSubmissao = (cliente: ClienteDoJuiz): SubmissaoObservavel => {
  let estado: EstadoDaSubmissao = { fase: 'ocioso' };
  let ultima = 0;
  const ouvintes = new Set<(estado: EstadoDaSubmissao) => void>();

  const ir = (novo: EstadoDaSubmissao): void => {
    estado = novo;
    for (const ouvinte of ouvintes) ouvinte(estado);
  };

  return {
    get estado() {
      return estado;
    },

    observar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => {
        ouvintes.delete(ouvinte);
      };
    },

    async enviar(pedido) {
      const minha = ++ultima;
      ir({ fase: 'carregando' });

      try {
        const resultado = await cliente.submeter(pedido);
        // Quem clicou duas vezes tem duas submissões no ar. A primeira a voltar
        // pode ser a mais velha, e deixá-la escrever mostraria na tela o
        // veredito do código que a pessoa já corrigiu.
        if (minha === ultima) ir({ fase: 'pronto', resultado });
      } catch (causa) {
        if (minha !== ultima) return;
        ir({
          fase: 'erro',
          mensagem: causa instanceof Error ? causa.message : 'o juiz falhou de um jeito não previsto',
        });
      }
    },

    limpar() {
      // Invalida o que estiver no ar: voltar para "ocioso" com uma resposta a
      // caminho e deixá-la chegar seria ressuscitar a tela sozinha.
      ultima++;
      ir({ fase: 'ocioso' });
    },
  };
};
