/**
 * A timeline: navegar um trace grande sem custo perceptível.
 *
 * Snapshots a cada *k* eventos + reaplicação do resto. É o que faz rebobinar,
 * arrastar a barra e comparar execuções custarem o mesmo que avançar um passo.
 *
 * Duas regras que este arquivo protege:
 *
 * - **Tempo é índice de evento, não milissegundo.** Nada aqui lê relógio: quem
 *   chama `avancarTempo(delta)` é o laço de animação do host. Isso mantém o
 *   motor determinístico e testável sem timers falsos.
 * - **A trava da predição é do motor, não da UI.** Se a UI esquecer de
 *   desabilitar o botão, a timeline continua não avançando (P1).
 *
 * ── A cadência ─────────────────────────────────────────────────────────────
 * O P1 tem duas metades e só uma delas era código: a predição travava, mas nada
 * impedia a reprodução de correr 148 passos entre uma pergunta e a seguinte. A
 * segunda metade é a **cadência**: passados `passosPorAcao` passos automáticos
 * sem nenhuma ação de quem assiste, a reprodução para sozinha e pede uma.
 *
 * Ela mora aqui, e não na tela, pelo mesmo motivo que a trava da predição mora
 * aqui: uma regra pedagógica que depende da UI lembrar de aplicá-la é uma regra
 * que vai deixar de valer na primeira tela nova.
 *
 * Passo dado **à mão** nunca é bloqueado — quem clica em "próximo" já está
 * agindo. A cadência limita a reprodução automática, que é a única coisa que
 * transforma o estudante em plateia.
 */
import type { Prediction, Trace, TraceEvent } from './protocol.js';
import { aplicar, clonarEstado, estadoVazio, type State } from './state.js';

export interface OpcoesDaTimeline {
  /** Um snapshot a cada k eventos. Medido: 50 dá o melhor custo/benefício até 10⁵. */
  readonly snapshotACada?: number;
  /** Duração de um passo em ms na velocidade 1×. */
  readonly duracaoDoPasso?: number;
  /**
   * Teto de passos automáticos entre duas ações de quem assiste (P1).
   * `Infinity` desliga a cadência — é o último degrau do andaime.
   */
  readonly passosPorAcao?: number;
  /**
   * Decide se a n-ésima predição do trace vira pergunta. O ordinal conta as
   * predições **do trace**, não as que já apareceram: rebobinar tem que
   * perguntar as mesmas coisas. Padrão: todas perguntam.
   */
  readonly perguntar?: (ordinal: number) => boolean;
}

export interface RespostaDaPredicao {
  readonly correta: boolean;
  readonly escolhida: number;
  /** Explicação da opção errada. Errar não pune: errar abre a explicação. */
  readonly porque?: string;
}

export type OuvinteDaTimeline = (timeline: Timeline) => void;

const SNAPSHOT_PADRAO = 50;
const DURACAO_PADRAO = 280;
/** Os quatro passos do P1. Está escrito no contrato do produto, não é ajuste fino. */
const PASSOS_POR_ACAO_PADRAO = 4;

export class Timeline {
  readonly trace: Trace;
  private readonly eventos: readonly TraceEvent[];
  private readonly snapshots: State[] = [];
  private readonly aCada: number;
  private readonly duracaoDoPasso: number;
  private readonly passosPorAcao: number;
  private readonly perguntar: (ordinal: number) => boolean;
  /** Índice do evento → ordinal dele entre as predições do trace. */
  private readonly ordinalDaPredicao = new Map<number, number>();

  private indice = 0;
  private estadoAtual: State;
  private tocando = false;
  private velocidade = 1;
  private acumulado = 0;
  private passosDesdeAcao = 0;
  private readonly respondidas = new Map<number, RespostaDaPredicao>();
  private readonly ouvintes = new Set<OuvinteDaTimeline>();

  constructor(trace: Trace, opcoes: OpcoesDaTimeline = {}) {
    this.trace = trace;
    this.eventos = trace.events;
    this.aCada = opcoes.snapshotACada ?? SNAPSHOT_PADRAO;
    this.duracaoDoPasso = opcoes.duracaoDoPasso ?? DURACAO_PADRAO;
    this.passosPorAcao = Math.max(1, opcoes.passosPorAcao ?? PASSOS_POR_ACAO_PADRAO);
    this.perguntar = opcoes.perguntar ?? (() => true);
    this.numerarPredicoes();

    const inicial = estadoVazio();
    this.snapshots.push(clonarEstado(inicial));
    this.estadoAtual = inicial;
    this.construirSnapshots();

    // O primeiro quadro mostra a estrutura montada, não uma tela vazia.
    // Declarar o array é preparação, não passo do algoritmo: fazer a pessoa
    // apertar "próximo" seis vezes para ver a entrada aparecer é gastar a
    // atenção dela com contabilidade.
    this.irPara(this.fimDoPrologo());
  }

  /** Índice do primeiro evento que é de fato execução, e não montagem da cena. */
  private fimDoPrologo(): number {
    const MONTAGEM = new Set(['group', 'node', 'link', 'point', 'mark', 'say', 'inv']);
    let i = 0;
    while (i < this.eventos.length && MONTAGEM.has(this.eventos[i]?.e ?? '')) i++;
    return i;
  }

  /** Numera as predições uma vez, na construção: o filtro do andaime lê daqui. */
  private numerarPredicoes(): void {
    let ordinal = 0;
    for (let i = 0; i < this.eventos.length; i++) {
      if (this.eventos[i]?.e === 'predict') this.ordinalDaPredicao.set(i, ordinal++);
    }
  }

  /** A predição no índice `i` vira pergunta, ou passa batido pelo andaime? */
  private eBarreira(i: number): boolean {
    const ordinal = this.ordinalDaPredicao.get(i);
    if (ordinal === undefined) return false;
    if (this.respondidas.has(i)) return false;
    return this.perguntar(ordinal);
  }

  private construirSnapshots(): void {
    const estado = estadoVazio();
    for (let i = 0; i < this.eventos.length; i++) {
      aplicar(estado, this.eventos[i] as TraceEvent);
      if ((i + 1) % this.aCada === 0) this.snapshots.push(clonarEstado(estado));
    }
  }

  // ─────────────────────────────────────────────────────────────── leitura

  get length(): number {
    return this.eventos.length;
  }

  get index(): number {
    return this.indice;
  }

  get state(): State {
    return this.estadoAtual;
  }

  get playing(): boolean {
    return this.tocando;
  }

  get speed(): number {
    return this.velocidade;
  }

  /** Progresso dentro do passo atual, de 0 a 1. É o que a animação interpola. */
  get progressoDoPasso(): number {
    return Math.min(1, this.acumulado / (this.duracaoDoPasso / this.velocidade));
  }

  get evento(): TraceEvent | undefined {
    return this.indice > 0 ? this.eventos[this.indice - 1] : undefined;
  }

  get proximoEvento(): TraceEvent | undefined {
    return this.eventos[this.indice];
  }

  get terminou(): boolean {
    return this.indice >= this.eventos.length;
  }

  /**
   * A pergunta pendente, se houver. Enquanto ela existir, a reprodução não
   * anda — nem por play, nem por step, nem por seek para frente.
   */
  get predicaoPendente(): Prediction | undefined {
    const proximo = this.proximoEvento;
    if (proximo?.e !== 'predict') return undefined;
    if (!this.eBarreira(this.indice)) return undefined;
    return {
      q: proximo.q,
      options: proximo.options,
      answer: proximo.answer,
      ...(proximo.whyWrong !== undefined ? { whyWrong: proximo.whyWrong } : {}),
    };
  }

  get blockedByPrediction(): boolean {
    return this.predicaoPendente !== undefined;
  }

  /**
   * A reprodução automática parou porque já andou o bastante sozinha (P1).
   *
   * A pergunta ganha da cadência: quando há predição pendente, a ação que o
   * motor está pedindo é *aquela*, e não um "continuar" genérico.
   */
  get pedindoAcao(): boolean {
    if (this.terminou || this.blockedByPrediction) return false;
    return this.passosDesdeAcao >= this.passosPorAcao;
  }

  /** Quantos passos a reprodução ainda pode andar sozinha antes de parar. */
  get passosAteAcao(): number {
    return Math.max(0, this.passosPorAcao - this.passosDesdeAcao);
  }

  /** Resposta já dada para a predição no índice atual, se houver. */
  get respostaAtual(): RespostaDaPredicao | undefined {
    return this.respondidas.get(this.indice);
  }

  // ─────────────────────────────────────────────────────────────── navegação

  /**
   * Vai para um índice. Arrastar a barra, clicar em "próximo" e pular para o
   * fim entram todos por aqui — e todos **são** a ação que o P1 pede, então
   * zeram a cadência. O que a cadência limita é a reprodução andando sozinha.
   */
  seek(destino: number): void {
    const alvo = Math.max(0, Math.min(destino, this.eventos.length));

    if (alvo > this.indice) {
      const barreira = this.primeiraBarreira(this.indice, alvo);
      this.irPara(barreira ?? alvo);
    } else if (alvo < this.indice) {
      this.irPara(alvo);
    }
    this.acumulado = 0;
    this.passosDesdeAcao = 0;
    this.avisar();
  }

  step(delta = 1): void {
    this.seek(this.indice + delta);
  }

  play(velocidade = this.velocidade): void {
    this.velocidade = velocidade;
    if (this.blockedByPrediction || this.terminou) return;
    // Apertar play é uma ação: a contagem recomeça do zero aqui, e não de onde
    // a parada anterior deixou — senão o segundo play andaria um passo só.
    this.passosDesdeAcao = 0;
    this.tocando = true;
    this.avisar();
  }

  /**
   * "Entendi, siga" — a ação mínima quando a cadência para e não há pergunta.
   *
   * Existe separada de `play` porque diz outra coisa para quem lê o código da
   * tela: aqui a pessoa não está iniciando a reprodução, está **respondendo**
   * a um pedido de atenção do motor.
   */
  continuar(): void {
    this.passosDesdeAcao = 0;
    if (!this.blockedByPrediction && !this.terminou) this.tocando = true;
    this.avisar();
  }

  pause(): void {
    this.tocando = false;
    this.acumulado = 0;
    this.passosDesdeAcao = 0;
    this.avisar();
  }

  setSpeed(velocidade: number): void {
    this.velocidade = Math.max(0.1, velocidade);
    this.avisar();
  }

  /**
   * Avança o relógio da reprodução. Chamado pelo laço de `requestAnimationFrame`
   * do host — o motor não tem relógio próprio de propósito.
   */
  avancarTempo(deltaMs: number): void {
    if (!this.tocando) return;

    this.acumulado += deltaMs;
    const duracao = this.duracaoDoPasso / this.velocidade;

    while (this.acumulado >= duracao) {
      this.acumulado -= duracao;
      if (this.blockedByPrediction || this.terminou || this.pedindoAcao) {
        this.tocando = false;
        this.acumulado = 0;
        this.avisar();
        return;
      }
      this.irPara(this.indice + 1);
      this.passosDesdeAcao++;
    }
    this.avisar();
  }

  /**
   * Responde a predição pendente e destrava a reprodução.
   *
   * Errar **não** volta atrás e não penaliza: a explicação abre e o algoritmo
   * segue. A pessoa precisa ver o que de fato aconteceu logo depois de ter
   * apostado — é aí que a predição ensina.
   */
  responder(opcao: number): RespostaDaPredicao {
    const pendente = this.predicaoPendente;
    if (pendente === undefined) {
      throw new Error('não há predição pendente neste ponto do trace');
    }

    const correta = opcao === pendente.answer;
    const porque = correta ? undefined : pendente.whyWrong?.[opcao];
    const resposta: RespostaDaPredicao = {
      correta,
      escolhida: opcao,
      ...(porque !== undefined && porque !== '' ? { porque } : {}),
    };

    this.respondidas.set(this.indice, resposta);
    this.irPara(this.indice + 1);
    this.passosDesdeAcao = 0;
    this.avisar();
    return resposta;
  }

  subscribe(ouvinte: OuvinteDaTimeline): () => void {
    this.ouvintes.add(ouvinte);
    return () => this.ouvintes.delete(ouvinte);
  }

  // ─────────────────────────────────────────────────────────────── internos

  /** Primeira pergunta ainda de pé em `(de, ate]`, se houver. */
  private primeiraBarreira(de: number, ate: number): number | undefined {
    for (let i = de; i < ate; i++) {
      if (this.eBarreira(i)) return i;
    }
    return undefined;
  }

  private irPara(alvo: number): void {
    const doSnapshot = Math.floor(alvo / this.aCada);
    const base = this.snapshots[Math.min(doSnapshot, this.snapshots.length - 1)];
    const inicio = Math.min(doSnapshot, this.snapshots.length - 1) * this.aCada;

    // Reaplicar do snapshot mais próximo custa no máximo `aCada` eventos —
    // é o que segura o seek em tempo constante num trace de 10.000 passos.
    const estado = base !== undefined ? clonarEstado(base) : estadoVazio();
    for (let i = inicio; i < alvo; i++) {
      aplicar(estado, this.eventos[i] as TraceEvent);
    }

    this.estadoAtual = estado;
    this.indice = alvo;
  }

  private avisar(): void {
    for (const ouvinte of this.ouvintes) ouvinte(this);
  }
}
