/**
 * A partida vista de fora: um retrato que o servidor atualiza.
 *
 * Tem a mesma superfície de leitura do `Partida` local, então a tela de partida
 * não sabe qual dos dois está desenhando. A diferença está no que ela **não**
 * faz: não conta, não sorteia, não avança regra. `avancar` não faz nada, porque
 * o relógio é do servidor; o que corre aqui entre uma resposta e a próxima é só
 * a contagem para a tela não andar aos soquinhos.
 */
import type { Partida } from '@cbleague/compete';

import type { ClienteDoServidor, PartidaCriada, RespostaDaSubmissao, VisaoDaPartida } from './clienteDoServidor.js';

/** O que a tela de partida lê. `Partida` cumpre; `PartidaRemota` também. */
export type VistaDaPartida = Pick<
  Partida,
  | 'modo'
  | 'duracaoMaxima'
  | 'alturaDaTorre'
  | 'agora'
  | 'voce'
  | 'placar'
  | 'resultado'
  | 'registro'
  | 'espera'
  | 'eventoAtivo'
  | 'eventoAnunciado'
  | 'nevoeiro'
  | 'terminou'
  | 'avancar'
>;

const INTERVALO_DA_CONSULTA = 750;

export class PartidaRemota implements VistaDaPartida {
  readonly modo = 'duelo' as const;
  readonly alturaDaTorre = 0;
  readonly eventoAtivo = null;
  readonly eventoAnunciado = null;
  readonly nevoeiro = false;

  private visao: VisaoDaPartida;
  private recebidoEm = performance.now();
  private falhas = 0;

  constructor(
    private readonly criada: PartidaCriada,
    private readonly cliente: ClienteDoServidor,
  ) {
    this.visao = criada.partida;
  }

  get id(): string {
    return this.visao.id;
  }

  /** Segundos que correram desde a última resposta, sem passar do fim. */
  private get decorrido(): number {
    if (this.visao.terminou) return 0;
    return Math.floor((performance.now() - this.recebidoEm) / 1000);
  }

  get duracaoMaxima(): number {
    return this.visao.duracaoMaxima;
  }

  get agora(): number {
    return Math.min(this.visao.duracaoMaxima, this.visao.segundo + this.decorrido);
  }

  get voce(): VisaoDaPartida['voce'] {
    return this.visao.voce;
  }

  get placar(): VisaoDaPartida['placar'] {
    return this.visao.placar;
  }

  get resultado(): VisaoDaPartida['resultado'] {
    return this.visao.resultado;
  }

  get registro(): VisaoDaPartida['registro'] {
    return this.visao.registro;
  }

  get terminou(): boolean {
    return this.visao.terminou;
  }

  get espera(): number {
    return Math.max(0, this.visao.espera - this.decorrido);
  }

  /** Quantas consultas seguidas falharam; a tela avisa quando passa de zero. */
  get consultasPerdidas(): number {
    return this.falhas;
  }

  /** O relógio é do servidor: não há o que avançar aqui. */
  avancar(): void {
    return;
  }

  /** Só o código sobe. A contagem do veredito volta pelo estado da partida. */
  async submeter(codigo: string): Promise<RespostaDaSubmissao> {
    const resposta = await this.cliente.submeter(this.visao.id, this.criada.token, codigo);
    this.aplicar(resposta.partida);
    return resposta;
  }

  async consultar(): Promise<void> {
    try {
      this.aplicar(await this.cliente.estado(this.visao.id, this.criada.token));
      this.falhas = 0;
    } catch {
      this.falhas += 1;
    }
  }

  /** Consulta a cada intervalo até a partida acabar. Devolve quem para. */
  acompanhar(): () => void {
    const relogio = setInterval(() => {
      if (this.visao.terminou) return clearInterval(relogio);
      void this.consultar();
    }, INTERVALO_DA_CONSULTA);
    return () => clearInterval(relogio);
  }

  private aplicar(visao: VisaoDaPartida): void {
    this.visao = visao;
    this.recebidoEm = performance.now();
  }
}
