/**
 * A máquina da caça ao bug.
 *
 * Ela **dirige** uma `Partida`; não é outra partida. O motor continua contando
 * degraus e decidindo o fim, e isso importa: rating, placar, determinismo e o
 * registro de eventos valem igual nos três modos, sem um caminho paralelo que
 * amanhã diverge em silêncio.
 *
 * O que é só daqui mora aqui: a escada de códigos, os três achados por código,
 * e a penalidade que cresce.
 *
 * ── Como os degraus se traduzem ───────────────────────────────────────────
 *
 * Três códigos × três achados = **nove** degraus, que é o `totalDeCasos` que a
 * `Partida` recebe. Para o motor, acertar a linha de um código é indistinguível
 * de passar um caso de teste no duelo — e é exatamente por isso que a tela, o
 * placar e o rating funcionam sem saber que este modo existe.
 *
 * ── A ordem das três perguntas não é arbitrária ───────────────────────────
 *
 * Linha → caso → causa. É a hierarquia de Lopez et al. (2008): rastrear antes
 * de explicar. Perguntar "por quê" antes de a pessoa saber **onde** convida ao
 * chute, e um chute acertado ensina menos que um erro raciocinado.
 *
 * Por isso o caso e a causa só abrem depois da linha. Não é trava de interface:
 * é o desenho da pergunta.
 */
import {
  ACHADOS_POR_CODIGO,
  CACAS,
  CODIGOS_POR_PARTIDA,
  PENALIDADES,
  type DesafioDeCaca,
} from './caca.js';
import { criarSorte } from './aleatorio.js';
import type { PerfilDeJogador } from './jogadores.js';
import { criarPartida, Partida, type FimDePartida } from './partida.js';

/** O que já foi encontrado no código em curso. */
export interface Achados {
  readonly linha: boolean;
  readonly caso: boolean;
  readonly causa: boolean;
  readonly correcao: boolean;
}

export type Pergunta = 'linha' | 'caso' | 'causa' | 'correcao';

export interface RespostaDePalpite {
  readonly aceito: boolean;
  readonly certo: boolean;
  /** Segundos de espera aplicados por este palpite. 0 quando acertou. */
  readonly castigo: number;
  /** Faltam segundos para o próximo palpite — inclui castigo anterior. */
  readonly espera: number;
  readonly achados: Achados;
  /** Fechou os três achados deste código? */
  readonly fechou: boolean;
}

export interface ConfiguracaoDaCaca {
  readonly semente: number;
  readonly voce: PerfilDeJogador;
  readonly oponentes: readonly PerfilDeJogador[];
  readonly duracaoMaxima?: number;
  /** Sobrepõe o sorteio — usado pelo teste e pelo replay de um log. */
  readonly escada?: readonly DesafioDeCaca[];
  /** Cronogramas dos bots, em degraus. Ausente, saem do rating. */
  readonly cronogramas?: readonly (readonly number[])[];
}

export class CacaAoBug {
  readonly partida: Partida;
  readonly escada: readonly DesafioDeCaca[];

  private indice = 0;
  private achados: Achados = { linha: false, caso: false, causa: false, correcao: false };
  /** Palpites errados **neste** código. Zera a cada código novo. */
  private errosNoCodigo = 0;

  constructor(config: ConfiguracaoDaCaca) {
    const sorte = criarSorte(config.semente);
    this.escada =
      config.escada ?? sorte.embaralhar(CACAS).slice(0, CODIGOS_POR_PARTIDA);

    this.partida = criarPartida({
      modo: 'caca',
      semente: config.semente,
      competidores: [config.voce, ...config.oponentes],
      totalDeCasos: this.escada.length * ACHADOS_POR_CODIGO,
      // Zero de propósito: aqui o freio é a penalidade por palpite errado, e um
      // palpite **certo** tem que registrar na hora — senão o placar some no
      // momento exato em que a pessoa acertou.
      esperaEntreSubmissoes: 0,
      ...(config.duracaoMaxima !== undefined ? { duracaoMaxima: config.duracaoMaxima } : {}),
      ...(config.cronogramas ? { cronogramas: config.cronogramas } : {}),
    });
  }

  get atual(): DesafioDeCaca | null {
    return this.escada[this.indice] ?? null;
  }

  /** 1-indexado, para a tela dizer "código 2 de 3". */
  get posicao(): number {
    return Math.min(this.indice + 1, this.escada.length);
  }

  get encontrados(): Achados {
    return this.achados;
  }

  get espera(): number {
    return this.partida.espera;
  }

  get terminou(): boolean {
    return this.partida.terminou;
  }

  get resultado(): FimDePartida | null {
    return this.partida.resultado;
  }

  /** Qual pergunta está aberta. `null` quando o código já fechou. */
  get aberta(): Pergunta | null {
    if (!this.achados.linha) return 'linha';
    if (!this.achados.caso) return 'caso';
    if (!this.achados.causa) return 'causa';
    if (!this.achados.correcao) return 'correcao';
    return null;
  }

  avancar(ate: number): void {
    this.partida.avancar(ate);
  }

  desistir(): void {
    this.partida.desistir();
  }

  /**
   * Um palpite.
   *
   * `valor` é a linha 1-indexada, o índice do caso, ou o índice da causa —
   * conforme a pergunta aberta. A máquina não aceita responder fora de ordem:
   * ver o comentário de cabeçalho sobre rastrear antes de explicar.
   */
  palpitar(pergunta: Pergunta, valor: number): RespostaDePalpite {
    const desafio = this.atual;
    const recusa = (): RespostaDePalpite => ({
      aceito: false,
      certo: false,
      castigo: 0,
      espera: this.partida.espera,
      achados: this.achados,
      fechou: false,
    });

    if (desafio === null || this.partida.terminou) return recusa();
    if (pergunta !== this.aberta) return recusa();
    if (pergunta === 'correcao') return recusa(); // a correção entra por `corrigir`
    if (this.partida.espera > 0) return recusa();

    return this.resolver(pergunta, this.conferir(desafio, pergunta, valor));
  }

  /**
   * O tronco comum de `palpitar` e `corrigir`.
   *
   * A penalidade e o placar têm **um** caminho só de propósito: duas rotas para
   * a mesma regra é como a espera cresce num lugar e não no outro, e ninguém
   * descobre até alguém reclamar que a correção é de graça.
   */
  private resolver(pergunta: Pergunta, certo: boolean): RespostaDePalpite {
    if (!certo) {
      // Errar não tira ponto (P1). Custa tempo, que é o recurso que a partida
      // já disputa — e o custo cresce para varrer as linhas não compensar.
      const castigo = PENALIDADES[Math.min(this.errosNoCodigo, PENALIDADES.length - 1)] as number;
      this.errosNoCodigo += 1;
      this.partida.penalizar(castigo);

      return {
        aceito: true,
        certo: false,
        castigo,
        espera: this.partida.espera,
        achados: this.achados,
        fechou: false,
      };
    }

    this.achados = { ...this.achados, [pergunta]: true };
    this.partida.submeter(this.degraus());

    const fechou = this.aberta === null;
    if (fechou) this.proximoCodigo();

    return {
      aceito: true,
      certo: true,
      castigo: 0,
      espera: this.partida.espera,
      achados: this.achados,
      fechou,
    };
  }

  /**
   * A quarta etapa: a correção, já executada **fora** daqui.
   *
   * `aprovados` e `total` vêm do Worker — este pacote é TypeScript puro e o
   * `CLAUDE.md` exige Worker para código de usuário. A máquina não vê o código
   * que a pessoa escreveu, e não precisa: ela só sabe contar.
   *
   * Correção que ainda falha custa a mesma espera crescente de qualquer palpite
   * errado. É o que impede submeter variações até acertar — que seria o botão
   * de rodar de volta, com passos extras.
   */
  corrigir(aprovados: number, total: number): RespostaDePalpite {
    const recusa = (): RespostaDePalpite => ({
      aceito: false,
      certo: false,
      castigo: 0,
      espera: this.partida.espera,
      achados: this.achados,
      fechou: false,
    });

    if (this.atual === null || this.partida.terminou) return recusa();
    if (this.aberta !== 'correcao') return recusa();
    if (this.partida.espera > 0) return recusa();

    // Todos os casos, não só os que o defeito quebrava: uma "correção" que
    // conserta um caso e quebra outro não é correção.
    const passou = total > 0 && aprovados === total;
    return this.resolver('correcao', passou);
  }

  /**
   * Desiste deste código e vai para o próximo.
   *
   * Existe porque travar num código e não poder sair transforma o resto da
   * partida em espera. O que já foi achado **fica no placar** — o placar é
   * monotônico aqui pelo mesmo motivo que no duelo.
   */
  pular(): void {
    if (this.partida.terminou || this.atual === null) return;
    this.proximoCodigo();
  }

  private proximoCodigo(): void {
    this.indice += 1;
    this.achados = { linha: false, caso: false, causa: false, correcao: false };
    // A penalidade zera: ela desencoraja varredura **dentro** de um código, e
    // carregá-la adiante puniria quem travou num e seguiu em frente.
    this.errosNoCodigo = 0;
  }

  /** Degraus já conquistados ao todo — o que o motor conhece como "casos". */
  private degraus(): number {
    const neste = Object.values(this.achados).filter(Boolean).length;
    return this.indice * ACHADOS_POR_CODIGO + neste;
  }

  private conferir(desafio: DesafioDeCaca, pergunta: Pergunta, valor: number): boolean {
    switch (pergunta) {
      case 'linha':
        return valor === desafio.linhaDoDefeito;
      case 'caso':
        return desafio.casosQuebrados.includes(valor);
      case 'causa':
        return valor === desafio.causaCerta;
      case 'correcao':
        // Nunca chega aqui: a correção entra por `corrigir`, que já sabe o
        // resultado da execução. O ramo existe para o `switch` ser exaustivo.
        return false;
    }
  }
}

export function criarCaca(config: ConfiguracaoDaCaca): CacaAoBug {
  return new CacaAoBug(config);
}
