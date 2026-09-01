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
 */
import type { Prediction, Trace, TraceEvent } from './protocol.js';
import { aplicar, clonarEstado, estadoVazio, type State } from './state.js';

export interface OpcoesDaTimeline {
  /** Um snapshot a cada k eventos. Medido: 50 dá o melhor custo/benefício até 10⁵. */
  readonly snapshotACada?: number;
  /** Duração de um passo em ms na velocidade 1×. */
  readonly duracaoDoPasso?: number;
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

export class Timeline {
  readonly trace: Trace;
  private readonly eventos: readonly TraceEvent[];
  private readonly snapshots: State[] = [];
  private readonly aCada: number;
  private readonly duracaoDoPasso: number;

  private indice = 0;
  private estadoAtual: State;
  private tocando = false;
  private velocidade = 1;
  private acumulado = 0;
  private readonly respondidas = new Map<number, RespostaDaPredicao>();
  private readonly ouvintes = new Set<OuvinteDaTimeline>();

  constructor(trace: Trace, opcoes: OpcoesDaTimeline = {}) {
    this.trace = trace;
    this.eventos = trace.events;
    this.aCada = opcoes.snapshotACada ?? SNAPSHOT_PADRAO;
    this.duracaoDoPasso = opcoes.duracaoDoPasso ?? DURACAO_PADRAO;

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
    if (this.respondidas.has(this.indice)) return undefined;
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

  /** Resposta já dada para a predição no índice atual, se houver. */
  get respostaAtual(): RespostaDaPredicao | undefined {
    return this.respondidas.get(this.indice);
  }

  // ─────────────────────────────────────────────────────────────── navegação

  seek(destino: number): void {
    const alvo = Math.max(0, Math.min(destino, this.eventos.length));

    if (alvo > this.indice) {
      const barreira = this.primeiraBarreira(this.indice, alvo);
      this.irPara(barreira ?? alvo);
    } else if (alvo < this.indice) {
      this.irPara(alvo);
    }
    this.acumulado = 0;
    this.avisar();
  }

  step(delta = 1): void {
    this.seek(this.indice + delta);
  }

  play(velocidade = this.velocidade): void {
    this.velocidade = velocidade;
    if (this.blockedByPrediction || this.terminou) return;
    this.tocando = true;
    this.avisar();
  }

  pause(): void {
    this.tocando = false;
    this.acumulado = 0;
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
      if (this.blockedByPrediction || this.terminou) {
        this.tocando = false;
        this.acumulado = 0;
        this.avisar();
        return;
      }
      this.irPara(this.indice + 1);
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
    this.avisar();
    return resposta;
  }

  subscribe(ouvinte: OuvinteDaTimeline): () => void {
    this.ouvintes.add(ouvinte);
    return () => this.ouvintes.delete(ouvinte);
  }

  // ─────────────────────────────────────────────────────────────── internos

  /** Primeiro `predict` não respondido em `(de, ate]`, se houver. */
  private primeiraBarreira(de: number, ate: number): number | undefined {
    for (let i = de; i < ate; i++) {
      if (this.eventos[i]?.e === 'predict' && !this.respondidas.has(i)) return i;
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
