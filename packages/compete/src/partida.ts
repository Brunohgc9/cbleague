/**
 * O motor de partida — pontuação por **caso de teste**.
 *
 * TypeScript puro, sem React, sem DOM, sem relógio próprio: quem chama
 * `avancar` é a UI. Isso é o que permite testar um confronto inteiro sem abrir
 * browser, e o que deixa este mesmo arquivo rodar no servidor no dia em que o
 * servidor virar a autoridade.
 *
 * ══ Por que esta máquina substituiu a anterior ════════════════════════════
 *
 * A anterior tinha um defeito que nenhum ajuste de número consertava: uma
 * partida de oito minutos produzia **um** evento de pontuação, a submissão
 * final. Oito minutos com um evento não é partida — é prova com plateia. A
 * pessoa escrevia em silêncio, submetia, e descobria o resultado quando já
 * tinha acabado.
 *
 * Aqui o placar anda a cada **caso que passa**. Um problema com sete casos vira
 * sete eventos em vez de um, o adversário vê subir, e a duração não mudou. O
 * diagnóstico está em `docs/specs/SPEC-002-competicao-de-codigo.md`: *o problema
 * não é a duração, é que não acontece nada durante ela*.
 *
 * ══ As quatro regras que não são ajuste fino ══════════════════════════════
 *
 * **1. O placar é monotônico.** Quebrar um caso que já passava não tira ponto.
 * O P1 do contrato é explícito — errar não pune — e placar que cai faz a pessoa
 * parar de experimentar, que é o contrário do que a competição deveria
 * provocar. Por isso `casosPassados` guarda o **melhor** conjunto já alcançado,
 * não o conjunto atual.
 *
 * **2. A partida acaba quando alguém passa tudo.** A duração é **teto**, não
 * duração. Ninguém espera o relógio com o problema já resolvido.
 *
 * **3. Caso oculto pontua, e continua oculto.** O estado que vai para a tela
 * tem a **contagem**, nunca a entrada nem o esperado — senão o adversário lê os
 * ocultos pela rede, o que o `CLAUDE.md` proíbe pelo mesmo motivo que proíbe
 * mandar o código do adversário ao cliente durante a partida.
 *
 * **4. Na torre, o que derruba bloco é o acerto de quem joga, nunca o erro de
 * quem erra.** Trick Towers é uma **pele** deste mesmo motor: cada caso que
 * você passa tira um bloco de cada adversário. Se o erro derrubasse a sua
 * própria torre, o modo contradiria o P1 e a pessoa pararia de tentar com a
 * torre baixa — exatamente quando mais precisa tentar.
 *
 * ══ Por que o bot avança em degraus ═══════════════════════════════════════
 *
 * Se o bot submetesse uma vez no fim, o placar voltaria a ter um evento só e
 * esta máquina não teria resolvido nada. Então o cronograma dele é **parcial e
 * determinístico**: passa o caso `k` no segundo `t`, sorteado da semente. Mesma
 * semente, mesma partida — é o que torna a partida reproduzível e o que permite
 * testar o placar sem relógio de verdade.
 */
import { criarSorte, type Sorte } from './aleatorio.js';
import type { PerfilDeJogador } from './jogadores.js';

/** `caca` entra na fatia C; o tipo já existe para a tela não mudar de forma. */
export type Modo = 'duelo' | 'torres' | 'caca';

/**
 * Quanto tempo depois de uma submissão a próxima é aceita, por padrão.
 *
 * O duelo precisa deste piso: sem ele, submeter vira força bruta contra os
 * casos, e o modo mede velocidade de clique em vez de leitura. A **caça ao
 * bug** passa `0` de propósito — lá o freio é a penalidade crescente por
 * palpite errado, e um palpite **certo** tem que registrar na hora, senão o
 * placar some justamente no momento em que a pessoa acertou.
 */
export const ESPERA_ENTRE_SUBMISSOES = 5;

/**
 * Mínimo de casos para um problema entrar numa partida.
 *
 * Abaixo disso o placar tem poucos degraus e a partida volta a ser tudo-ou-nada
 * — exatamente o que esta máquina existe para resolver.
 */
export const MINIMO_DE_CASOS = 6;

export interface PresetDeModo {
  readonly nome: string;
  readonly resumo: string;
  readonly duracao: number;
  readonly jogadores: number;
  readonly torre: boolean;
}

export const MODOS: Record<Modo, PresetDeModo> = {
  duelo: {
    nome: 'Duelo',
    resumo: 'Um problema, oito minutos. Cada caso que passa aparece no placar.',
    duracao: 480,
    jogadores: 2,
    torre: false,
  },
  torres: {
    nome: 'Trick Towers',
    resumo: 'Cada caso que você passa tira um bloco das outras torres.',
    duracao: 480,
    jogadores: 4,
    torre: true,
  },
  caca: {
    nome: 'Caça ao bug',
    resumo: 'O código já está escrito e está errado. Ache o defeito e conserte — sem rodar para procurar.',
    // 10 min, e não 5: a quarta etapa é **escrever a correção**, que custa mais
    // que apontar. Como a duração é teto, quem fecha os três códigos antes
    // encerra a partida de qualquer jeito.
    duracao: 600,
    jogadores: 2,
    torre: false,
  },
};

/**
 * Altura da torre, derivada do número de casos.
 *
 * Não é número redondo escolhido a dedo, e tem que ser assim: o **dano máximo
 * que alguém consegue dar é o número de casos do problema** — cada caso que
 * você passa tira um bloco, e os casos acabam. Uma torre de 14 blocos num
 * problema de 7 casos é uma torre que ninguém derruba, e aí o modo vira um
 * duelo com desenho de tijolo em volta. Era exatamente o que acontecia: a
 * altura 14 tinha sido calibrada para o quiz, que não tinha fim.
 *
 * Com 70% dos casos, passar 5 de 7 derruba as outras torres — e a corrida passa
 * a ser por chegar lá primeiro, que é o que o Trick Towers sempre foi.
 */
export function alturaDeTorre(totalDeCasos: number): number {
  return Math.max(3, Math.ceil(totalDeCasos * 0.7));
}

/**
 * O que a inferência leu da execução — só o rótulo, **nunca o código**.
 *
 * É este tipo que torna possível mostrar a estrutura do adversário sem violar a
 * regra do `CLAUDE.md`: a tela recebe "árvore binária, 0,82 de confiança", e não
 * tem como reconstruir a solução dele a partir disso. A diferença entre espiar
 * e saber o que o outro está construindo é exatamente esta linha.
 */
export interface EstruturaLida {
  readonly classe: string;
  /** 0 a 1. Abaixo de 0,5 a tela mostra, mas não afirma. */
  readonly confianca: number;
}

export interface EstadoDoCompetidor {
  readonly perfil: PerfilDeJogador;
  /** Casos da **melhor** submissão até agora. Nunca diminui. */
  readonly casosPassados: number;
  readonly totalDeCasos: number;
  readonly tentativas: number;
  readonly estrutura: EstruturaLida | null;
  /** Só na torre; `undefined` nos outros modos. */
  readonly blocosDePe?: number;
  readonly vivo: boolean;
  /** Segundo em que passou todos os casos; `null` enquanto não passou. */
  readonly resolvidoEm: number | null;
}

export type EventoDaPartida =
  | { readonly tipo: 'inicio'; readonly em: number }
  | {
      readonly tipo: 'caso-passou';
      readonly em: number;
      readonly quem: string;
      readonly indice: number;
      readonly total: number;
    }
  | { readonly tipo: 'bloco-caiu'; readonly em: number; readonly quem: string; readonly restantes: number }
  | { readonly tipo: 'caiu'; readonly em: number; readonly quem: string }
  | { readonly tipo: 'submissao'; readonly em: number; readonly quem: string; readonly avancou: boolean }
  | { readonly tipo: 'fim'; readonly em: number; readonly motivo: FimDePartida['tipo'] };

export type FimDePartida =
  | { readonly tipo: 'resolvido'; readonly vencedor: string; readonly em: number }
  | { readonly tipo: 'tempo'; readonly placar: readonly EstadoDoCompetidor[] }
  | { readonly tipo: 'torre'; readonly vencedor: string; readonly em: number }
  | { readonly tipo: 'desistencia'; readonly quem: string };

export interface RecusaDeSubmissao {
  readonly aceita: false;
  readonly motivo: 'esperando' | 'terminou' | 'fora';
  /** Segundos que faltam para a próxima submissão ser aceita. */
  readonly faltam: number;
}

export interface SubmissaoAceita {
  readonly aceita: true;
  readonly passados: number;
  readonly total: number;
  /** Melhorou o placar? Falso quando empatou ou piorou. */
  readonly avancou: boolean;
  readonly resolveu: boolean;
}

export type RespostaDeSubmissao = SubmissaoAceita | RecusaDeSubmissao;

export interface ConfiguracaoDaPartida {
  readonly modo: Modo;
  readonly semente: number;
  /** O primeiro é quem está jogando; o resto são adversários. */
  readonly competidores: readonly PerfilDeJogador[];
  readonly totalDeCasos: number;
  readonly duracaoMaxima?: number;
  /** Só vale nos modos com torre; o padrão sai de `alturaDeTorre`. */
  readonly alturaDaTorre?: number;
  /** Piso entre submissões. `0` entrega o freio a quem chama (ver a constante). */
  readonly esperaEntreSubmissoes?: number;
  /**
   * Cronogramas dos adversários, em segundos, já prontos — um por adversário.
   *
   * Existe para **repetir uma partida a partir do log**: é o que permite
   * responder "o evento me ferrou" mostrando o replay em vez de discutindo. O
   * teste usa o mesmo caminho para controlar os adversários sem depender de
   * quanto o gerador sorteou. Ausente, sai de `cronogramaDoBot`.
   */
  readonly cronogramas?: readonly (readonly number[])[];
  /**
   * O que a inferência leu da solução de cada adversário — uma por adversário.
   *
   * Entra no estado dele **só quando ele pontua pela primeira vez**, e não no
   * começo da partida. É a regra da evidência: antes de rodar alguma coisa não
   * há o que inferir, e anunciar a estrutura de quem não executou nada seria a
   * tela afirmando o que ela não sabe.
   */
  readonly estruturas?: readonly (EstruturaLida | null | undefined)[];
}

/** O competidor por dentro: os mesmos campos, mutáveis, mais o relógio dele. */
interface Interno {
  readonly perfil: PerfilDeJogador;
  readonly totalDeCasos: number;
  casosPassados: number;
  tentativas: number;
  estrutura: EstruturaLida | null;
  blocosDePe?: number;
  vivo: boolean;
  resolvidoEm: number | null;
  /** `-Infinity` antes da primeira submissão. */
  ultimaSubmissao: number;
  /** Segundo a partir do qual uma penalidade deixa de valer. */
  liberadoEm: number;
}

/**
 * O cronograma de um bot: em que segundo ele passa cada caso.
 *
 * Exportada porque o teste precisa dela sem relógio e a tela pode querer
 * mostrar o ritmo esperado. O rating aperta o ritmo: um Desafiante chega aos
 * sete casos antes de um Prata, e é assim que a partida fica difícil sem
 * número escondido em lugar nenhum.
 */
export function cronogramaDoBot(
  totalDeCasos: number,
  duracaoMaxima: number,
  rating: number,
  sorte: Sorte,
): readonly number[] {
  // 1200 é o meio da tabela. Acima disso o bot comprime o cronograma; abaixo,
  // estica. O teto de 1,8 impede que um Desafiante resolva em dez segundos e
  // transforme a partida em nada.
  const ritmo = Math.min(1.8, Math.max(0.5, rating / 1200));
  const janela = duracaoMaxima * 0.85;

  const marcos: number[] = [];
  let quando = 0;
  for (let i = 0; i < totalDeCasos; i += 1) {
    // Cada caso custa uma fatia da janela, com variação — bot de passo exato
    // parece metrônomo, e metrônomo não dá tensão.
    quando += ((janela / totalDeCasos) * (0.6 + sorte.real() * 0.8)) / ritmo;
    marcos.push(Math.round(quando));
  }
  return marcos;
}

export class Partida {
  readonly modo: Modo;
  readonly totalDeCasos: number;
  readonly duracaoMaxima: number;
  readonly esperaEntreSubmissoes: number;
  /**
   * Altura inicial da torre; 0 nos modos sem torre.
   *
   * A tela precisa dela para desenhar os **espaços vazios** acima dos blocos de
   * pé — é a diferença entre ver a torre encolher e ver uma barra curta. Ler
   * isso do estado atual não funciona: o estado atual é justamente o que caiu.
   */
  readonly alturaDaTorre: number;

  private readonly competidores: readonly Interno[];
  private readonly cronogramas: readonly (readonly number[])[];
  private readonly estruturas: readonly (EstruturaLida | null | undefined)[];
  private readonly eventos: EventoDaPartida[] = [];
  private segundo = 0;
  private fim: FimDePartida | null = null;

  constructor(config: ConfiguracaoDaPartida) {
    if (config.totalDeCasos < MINIMO_DE_CASOS) {
      throw new Error(`partida exige ao menos ${MINIMO_DE_CASOS} casos; recebeu ${config.totalDeCasos}`);
    }
    if (config.competidores.length < 2) {
      throw new Error('partida exige ao menos 2 competidores');
    }

    const preset = MODOS[config.modo];
    this.modo = config.modo;
    this.totalDeCasos = config.totalDeCasos;
    this.duracaoMaxima = config.duracaoMaxima ?? preset.duracao;
    this.esperaEntreSubmissoes = config.esperaEntreSubmissoes ?? ESPERA_ENTRE_SUBMISSOES;

    this.alturaDaTorre = preset.torre
      ? (config.alturaDaTorre ?? alturaDeTorre(config.totalDeCasos))
      : 0;
    this.competidores = config.competidores.map((p) =>
      nascer(p, config.totalDeCasos, this.alturaDaTorre),
    );

    const sorte = criarSorte(config.semente);
    this.cronogramas = config.competidores
      .slice(1)
      .map(
        (perfil, i) =>
          config.cronogramas?.[i] ??
          cronogramaDoBot(config.totalDeCasos, this.duracaoMaxima, perfil.rating.rating, sorte),
      );

    this.estruturas = config.estruturas ?? [];

    this.eventos.push({ tipo: 'inicio', em: 0 });
  }

  get agora(): number {
    return this.segundo;
  }

  /** Quem está jogando — sempre o primeiro competidor. */
  get voce(): EstadoDoCompetidor {
    return this.competidores[0] as EstadoDoCompetidor;
  }

  get placar(): readonly EstadoDoCompetidor[] {
    return this.competidores;
  }

  get resultado(): FimDePartida | null {
    return this.fim;
  }

  get registro(): readonly EventoDaPartida[] {
    return this.eventos;
  }

  get terminou(): boolean {
    return this.fim !== null;
  }

  /** Quantos segundos faltam para você poder submeter de novo. */
  get espera(): number {
    return this.esperaDe(this.eu);
  }

  /**
   * Registra uma submissão sua.
   *
   * `passados` é quantos casos a execução aprovou — vem do Worker em
   * JavaScript, ou do juiz nas outras linguagens. Esta máquina não executa
   * código e não sabe qual linguagem é; ela só sabe contar.
   */
  submeter(passados: number, estrutura?: EstruturaLida): RespostaDeSubmissao {
    if (this.fim !== null) return { aceita: false, motivo: 'terminou', faltam: 0 };
    if (!this.eu.vivo) return { aceita: false, motivo: 'fora', faltam: 0 };

    const faltam = this.esperaDe(this.eu);
    if (faltam > 0) return { aceita: false, motivo: 'esperando', faltam };

    if (estrutura !== undefined) this.eu.estrutura = estrutura;
    return this.registrar(this.eu, passados);
  }

  /**
   * Avança o relógio até `ate`, segundo a segundo.
   *
   * Segundo a segundo de propósito: os cronogramas têm marcos em segundos
   * inteiros, e pular de dez em dez faria dois casos virarem um evento só —
   * o defeito que esta máquina existe para corrigir.
   */
  avancar(ate: number): void {
    while (this.segundo < ate && this.fim === null) {
      this.segundo += 1;
      this.passoDosBots();
      if (this.segundo >= this.duracaoMaxima && this.fim === null) {
        this.encerrar({ tipo: 'tempo', placar: this.ordenado() });
      }
    }
  }

  desistir(): void {
    if (this.fim !== null) return;
    this.encerrar({ tipo: 'desistencia', quem: this.eu.perfil.id });
  }

  private get eu(): Interno {
    return this.competidores[0] as Interno;
  }

  /**
   * A inferência terminou e leu isto do **seu** código.
   *
   * Separado de `submeter` por uma questão de tempo, não de gosto: a inferência
   * roda no Worker com um atraso, e quem submete rápido — o piloto automático,
   * ou alguém colando uma solução pronta — submete antes de ela terminar. Com a
   * estrutura só entrando pela submissão, o cartão de quem joga ficava **em
   * branco para sempre** enquanto o do adversário mostrava a dele. Foi o que
   * aconteceu na primeira versão.
   *
   * Não mexe no placar e não conta tentativa: é leitura, não jogada.
   *
   * E **vale depois do fim**, ao contrário de todo o resto. É contraintuitivo
   * até você ver acontecer: quem resolve o problema de uma vez encerra a
   * partida no mesmo instante em que submete, e a inferência só termina alguns
   * centésimos depois. Com a trava de fim, o cartão de quem **ganhou** era o
   * único sem rótulo — e a tela de resultado, que é justamente onde se compara
   * a sua estrutura com a do adversário, ficava pela metade.
   *
   * É seguro porque é display: placar, rating e classificação já estão
   * fechados, e nenhum deles lê este campo.
   */
  lerEstrutura(estrutura: EstruturaLida): void {
    this.eu.estrutura = estrutura;
  }

  /**
   * Castiga quem está jogando: ele só pode submeter daqui a `segundos`.
   *
   * Existe para a caça ao bug, onde o freio é a penalidade crescente por
   * palpite errado (10 s, 20 s, 40 s) — sem ela, clicar em todas as linhas
   * ganha a partida, e o modo mede velocidade de clique em vez de leitura.
   *
   * Fica no motor, e não na tela, porque é **regra de partida**: uma tela que
   * se policia sozinha é uma tela que o próximo cliente não policia.
   */
  penalizar(segundos: number): void {
    if (this.fim !== null || segundos <= 0) return;
    this.eu.liberadoEm = Math.max(this.eu.liberadoEm, this.segundo + segundos);
  }

  private esperaDe(quem: Interno): number {
    const porPiso = quem.ultimaSubmissao + this.esperaEntreSubmissoes;
    return Math.max(0, Math.ceil(Math.max(porPiso, quem.liberadoEm) - this.segundo));
  }

  private passoDosBots(): void {
    for (let i = 1; i < this.competidores.length && this.fim === null; i += 1) {
      const bot = this.competidores[i] as Interno;
      if (!bot.vivo) continue;

      const marcos = this.cronogramas[i - 1] as readonly number[];
      const alvo = marcos.filter((m) => m <= this.segundo).length;
      if (alvo <= bot.casosPassados) continue;

      // A estrutura entra na **primeira** pontuação dele, não antes: até rodar
      // alguma coisa não há evidência, e anunciar a estrutura de quem não
      // executou nada seria a tela afirmando o que não sabe.
      if (bot.estrutura === null) bot.estrutura = this.estruturas[i - 1] ?? null;
      this.registrar(bot, alvo);
    }
  }

  private registrar(quem: Interno, passados: number): RespostaDeSubmissao {
    quem.tentativas += 1;
    quem.ultimaSubmissao = this.segundo;

    const limpo = Math.max(0, Math.min(this.totalDeCasos, Math.trunc(passados)));
    // O coração da regra 1: só sobe. Submissão que piora não desfaz o que a
    // pessoa já tinha provado que sabia fazer.
    const avancou = limpo > quem.casosPassados;

    if (avancou) {
      // Um evento por caso, não um por submissão: passar de 2 para 5 numa
      // tacada são três degraus de placar, e a tela precisa dos três para
      // animar. Agregar aqui esconderia justamente o que a spec quer mostrar.
      for (let i = quem.casosPassados + 1; i <= limpo; i += 1) {
        quem.casosPassados = i;
        this.eventos.push({
          tipo: 'caso-passou',
          em: this.segundo,
          quem: quem.perfil.id,
          indice: i,
          total: this.totalDeCasos,
        });
        if (this.modo === 'torres') this.derrubarBlocos(quem);
        if (this.fim !== null) break;
      }
    }

    this.eventos.push({ tipo: 'submissao', em: this.segundo, quem: quem.perfil.id, avancou });

    const resolveu = quem.casosPassados === this.totalDeCasos;
    if (resolveu && quem.resolvidoEm === null) {
      quem.resolvidoEm = this.segundo;
      // Na torre a vitória é a última torre de pé, não o problema resolvido:
      // quem acaba o problema já derrubou todos os blocos pelo caminho.
      if (this.fim === null && this.modo !== 'torres') {
        this.encerrar({ tipo: 'resolvido', vencedor: quem.perfil.id, em: this.segundo });
      }
    }

    return { aceita: true, passados: quem.casosPassados, total: this.totalDeCasos, avancou, resolveu };
  }

  /** Regra 4: o acerto de quem joga tira um bloco de cada adversário vivo. */
  private derrubarBlocos(autor: Interno): void {
    for (const outro of this.competidores) {
      if (outro === autor || !outro.vivo || outro.blocosDePe === undefined) continue;

      outro.blocosDePe -= 1;
      this.eventos.push({
        tipo: 'bloco-caiu',
        em: this.segundo,
        quem: outro.perfil.id,
        restantes: outro.blocosDePe,
      });

      if (outro.blocosDePe <= 0) {
        outro.vivo = false;
        this.eventos.push({ tipo: 'caiu', em: this.segundo, quem: outro.perfil.id });
      }
    }

    const vivos = this.competidores.filter((c) => c.vivo);
    if (vivos.length === 1 && this.fim === null) {
      this.encerrar({ tipo: 'torre', vencedor: (vivos[0] as Interno).perfil.id, em: this.segundo });
    }
  }

  /**
   * Ordem do placar: mais casos ganha; empate desempata por **menos
   * tentativas**, porque chegar ao mesmo lugar com menos submissões é ter lido
   * melhor o problema.
   */
  private ordenado(): readonly EstadoDoCompetidor[] {
    return [...this.competidores].sort(
      (a, b) => b.casosPassados - a.casosPassados || a.tentativas - b.tentativas,
    ) as readonly EstadoDoCompetidor[];
  }

  private encerrar(fim: FimDePartida): void {
    this.fim = fim;
    this.eventos.push({ tipo: 'fim', em: this.segundo, motivo: fim.tipo });
  }
}

function nascer(perfil: PerfilDeJogador, totalDeCasos: number, torre: number): Interno {
  return {
    perfil,
    totalDeCasos,
    casosPassados: 0,
    tentativas: 0,
    estrutura: null,
    ...(torre > 0 ? { blocosDePe: torre } : {}),
    vivo: true,
    resolvidoEm: null,
    ultimaSubmissao: Number.NEGATIVE_INFINITY,
    liberadoEm: Number.NEGATIVE_INFINITY,
  };
}

export function criarPartida(config: ConfiguracaoDaPartida): Partida {
  return new Partida(config);
}
