/**
 * O motor de partida.
 *
 * TypeScript puro, sem React, sem DOM, sem relógio próprio: quem chama
 * `avancar(dt)` é a UI. Três consequências que valem o incômodo:
 *
 * - a partida é **determinística** — mesma semente, mesma partida, sempre;
 * - dá para **testar** um confronto inteiro sem abrir um browser;
 * - o dia em que o servidor virar a autoridade, este mesmo arquivo roda lá, e o
 *   cliente vira só uma tela. Motor de jogo dentro de componente é a dívida que
 *   torna isso impossível depois.
 */
import { criarSorte, sementeLegivel, type Sorte } from './aleatorio.js';
import {
  orcamentoDoModo,
  proximoIntervalo,
  sortearEvento,
  type EventoAtivo,
  type Modo,
  type OrcamentoDeEventos,
} from './eventos.js';
import { atualizarRating, resumir, type Confronto, type ResumoDeRating } from './glicko.js';
import { chanceDeAcerto, tempoDeResolucao, type PerfilDeJogador } from './jogadores.js';
import {
  DANO_POR_DIFICULDADE,
  PONTOS_POR_DIFICULDADE,
  PROBLEMAS,
  type Problema,
} from './problemas.js';
import { DESAFIOS, type DesafioDeCodigo } from './desafios.js';

export type { Modo } from './eventos.js';

export interface Competidor {
  readonly perfil: PerfilDeJogador;
  pontos: number;
  resolvidos: number;
  erros: number;
  /** Acertos seguidos. Alimenta o multiplicador de combo. */
  combo: number;
  maiorCombo: number;
  /** Trick Towers: blocos restantes. */
  blocos: number;
  vivo: boolean;
  /** Bots: segundo em que a próxima submissão acontece. */
  proximaAcao: number;
  /** Bots: no que estão trabalhando agora — a tela mostra. */
  trabalhandoEm?: Problema;
  escudo: boolean;
  congeladoAte: number;
}

export interface LinhaDoLog {
  readonly em: number;
  readonly tipo: 'acerto' | 'erro' | 'evento' | 'ataque' | 'eliminado' | 'fim' | 'inicio';
  readonly texto: string;
  readonly autor?: string;
}

export interface ResultadoDaSubmissao {
  readonly correta: boolean;
  readonly pontos: number;
  readonly dano: number;
  readonly explicacao: string;
  readonly combo: number;
}

export interface ResultadoFinal {
  readonly posicao: number;
  readonly vencedor: Competidor;
  readonly voceVenceu: boolean;
  readonly rating: ResumoDeRating;
  readonly classificacao: readonly Competidor[];
}

export interface ConfiguracaoDePartida {
  readonly modo: Modo;
  readonly semente: number;
  readonly voce: PerfilDeJogador;
  readonly oponentes: readonly PerfilDeJogador[];
  readonly duracaoSegundos: number;
  readonly alturaDaTorre?: number;
}

/** Preset de cada modo — a diferença entre eles é de números, não de código. */
export const MODOS: Record<Modo, { nome: string; resumo: string; duracao: number; jogadores: number; torre: number }> = {
  rapida: {
    nome: 'Duelo rápido',
    resumo: '1 contra 1, cinco minutos, o placar decide.',
    duracao: 300,
    jogadores: 2,
    torre: 0,
  },
  maratona: {
    nome: 'Maratona',
    resumo: 'Oito pessoas, vinte minutos, dificuldade sobe com o tempo.',
    duracao: 1200,
    jogadores: 8,
    torre: 0,
  },
  torres: {
    nome: 'Trick Towers',
    resumo: 'Cada acerto derruba a torre do adversário. Última torre de pé vence.',
    duracao: 480,
    jogadores: 4,
    torre: 14,
  },
};

const MULTIPLICADOR_DE_COMBO = [1, 1, 1.25, 1.5, 1.75, 2] as const;

function competidor(perfil: PerfilDeJogador, blocos: number): Competidor {
  return {
    perfil,
    pontos: 0,
    resolvidos: 0,
    erros: 0,
    combo: 0,
    maiorCombo: 0,
    blocos,
    vivo: true,
    proximaAcao: 0,
    escudo: false,
    congeladoAte: 0,
  };
}

export class Partida {
  readonly config: ConfiguracaoDePartida;
  readonly sorte: Sorte;
  readonly competidores: Competidor[];
  readonly log: LinhaDoLog[] = [];

  /** Segundos decorridos. A UI passa `dt`; o motor não olha relógio. */
  tempo = 0;
  terminada = false;

  eventoAtivo: EventoAtivo | null = null;
  proximoEventoEm: number;
  readonly eventosQueJaSairam: string[] = [];
  private readonly orcamento: OrcamentoDeEventos;

  /** O problema de decisão que está na mão de quem joga. */
  problemaAtual: Problema | null = null;
  problemasVistos = new Set<string>();

  /** O desafio de código aberto no editor. */
  desafioAtual: DesafioDeCodigo | null = null;
  desafiosResolvidos = new Set<string>();

  /**
   * Acertos e erros por padrão (`hash map`, `grafo`, `programação dinâmica`…).
   *
   * É o que o assistente lê no fim para dizer o que estudar. Guardar por padrão
   * e não por problema é o ponto inteiro: errar `Two Sum` não diz nada; errar
   * três coisas de hash map diz tudo.
   */
  readonly desempenhoPorPadrao = new Map<string, { acertos: number; erros: number }>();

  private resultadoFinal: ResultadoFinal | null = null;

  constructor(config: ConfiguracaoDePartida) {
    this.config = config;
    this.sorte = criarSorte(config.semente);
    this.orcamento = orcamentoDoModo(config.modo);
    this.proximoEventoEm = proximoIntervalo(config.modo, this.sorte);

    const blocos = config.alturaDaTorre ?? MODOS[config.modo].torre;
    this.competidores = [
      competidor(config.voce, blocos),
      ...config.oponentes.map((perfil) => competidor(perfil, blocos)),
    ];

    for (const bot of this.competidores.slice(1)) this.agendarBot(bot);

    this.registrar('inicio', `partida ${sementeLegivel(config.semente)} começou`, undefined);
  }

  // ── consultas ────────────────────────────────────────────────────────────

  get voce(): Competidor {
    return this.competidores[0] as Competidor;
  }

  get segundosRestantes(): number {
    return Math.max(0, this.config.duracaoSegundos - this.tempo);
  }

  get vivos(): Competidor[] {
    return this.competidores.filter((c) => c.vivo);
  }

  /** Classificação corrente: pontos, desempate por acertos e por torre de pé. */
  get classificacao(): Competidor[] {
    return [...this.competidores].sort((a, b) => {
      if (a.vivo !== b.vivo) return a.vivo ? -1 : 1;
      if (b.pontos !== a.pontos) return b.pontos - a.pontos;
      if (b.resolvidos !== a.resolvidos) return b.resolvidos - a.resolvidos;
      return b.blocos - a.blocos;
    });
  }

  get resultado(): ResultadoFinal | null {
    return this.resultadoFinal;
  }

  /** `true` quando o nevoeiro está escondendo o placar do adversário. */
  get placarEscondido(): boolean {
    return this.eventoAtivo?.evento.efeito === 'nevoeiro';
  }

  // ── laço ─────────────────────────────────────────────────────────────────

  /** Avança o relógio da partida em `dt` segundos. */
  avancar(dt: number): void {
    if (this.terminada) return;

    this.tempo += dt;

    if (this.eventoAtivo !== null && this.tempo >= this.eventoAtivo.ate) {
      this.eventoAtivo = null;
    }

    // Nada de evento novo nos 20s finais: virar a mesa no apagar das luzes é o
    // tipo de coisa que faz o jogador desistir do modo inteiro.
    if (
      this.eventoAtivo === null &&
      this.tempo >= this.proximoEventoEm &&
      this.segundosRestantes > 20
    ) {
      this.dispararEvento();
    }

    for (const bot of this.competidores.slice(1)) this.rodarBot(bot);

    const acabouOTempo = this.segundosRestantes <= 0;
    const sobrouUm = this.config.modo === 'torres' && this.vivos.length <= 1;
    if (acabouOTempo || sobrouUm) this.encerrar();
  }

  // ── ação de quem joga ────────────────────────────────────────────────────

  /**
   * Sorteia um problema para o jogador. Evita repetir enquanto houver
   * problema novo, e puxa a dificuldade para cima conforme a partida avança —
   * a maratona precisa terminar mais difícil do que começou.
   */
  sortearProblema(): Problema {
    const progresso = this.tempo / this.config.duracaoSegundos;
    const alvo = progresso < 0.3 ? 'facil' : progresso < 0.7 ? 'medio' : 'dificil';

    const novos = PROBLEMAS.filter((p) => !this.problemasVistos.has(p.id));
    const candidatos = novos.length > 0 ? novos : PROBLEMAS;

    const problema = this.sorte.ponderado(candidatos, (p) => (p.dificuldade === alvo ? 4 : 1));

    this.problemasVistos.add(problema.id);
    this.problemaAtual = problema;
    return problema;
  }

  /** Responde o problema em mãos. Errar não elimina: zera o combo e explica. */
  responder(opcao: number): ResultadoDaSubmissao {
    const problema = this.problemaAtual;
    if (problema === null) throw new Error('nenhum problema sorteado');

    const correta = opcao === problema.pergunta.resposta;
    this.problemaAtual = null;
    const eu = this.voce;

    if (!correta) {
      eu.combo = 0;
      eu.erros++;
      this.anotarPadroes(problema.tags, false);
      this.registrar('erro', `errou ${problema.titulo}`, eu.perfil.nome);
      return { correta: false, pontos: 0, dano: 0, explicacao: problema.pergunta.explicacao, combo: 0 };
    }

    eu.combo++;
    eu.maiorCombo = Math.max(eu.maiorCombo, eu.combo);
    eu.resolvidos++;
    this.anotarPadroes(problema.tags, true);

    const pontos = this.calcularPontos(eu, problema);
    eu.pontos += pontos;

    const dano = this.aplicarAtaque(eu, problema);
    this.registrar('acerto', `resolveu ${problema.titulo} · +${pontos}`, eu.perfil.nome);

    return { correta: true, pontos, dano, explicacao: problema.pergunta.explicacao, combo: eu.combo };
  }

  /**
   * Sorteia um desafio de código. Prefere o que ainda não foi resolvido e puxa
   * a dificuldade conforme a partida avança, igual ao sorteio de decisão.
   */
  sortearDesafio(): DesafioDeCodigo {
    const progresso = this.tempo / this.config.duracaoSegundos;
    const alvo = progresso < 0.35 ? 'facil' : progresso < 0.75 ? 'medio' : 'dificil';

    const novos = DESAFIOS.filter((d) => !this.desafiosResolvidos.has(d.id));
    const candidatos = novos.length > 0 ? novos : DESAFIOS;

    const desafio = this.sorte.ponderado(candidatos, (d) => (d.dificuldade === alvo ? 4 : 1));
    this.desafioAtual = desafio;
    return desafio;
  }

  /**
   * Submete o código. Vale ponto **só com todos os casos passando** — é o
   * contrato de um juiz, e passar em metade dos testes não resolve o problema
   * de ninguém. O que muda em relação a um juiz de verdade é o que acontece
   * depois: aqui a tela mostra qual caso quebrou, com entrada e saída.
   */
  submeterCodigo(aprovados: number, total: number): ResultadoDaSubmissao {
    const desafio = this.desafioAtual;
    if (desafio === null) throw new Error('nenhum desafio aberto');

    const eu = this.voce;
    const passouTudo = total > 0 && aprovados === total;

    if (!passouTudo) {
      eu.combo = 0;
      eu.erros++;
      this.anotarPadroes(desafio.tags, false);
      this.registrar('erro', `${desafio.titulo}: ${aprovados}/${total} casos`, eu.perfil.nome);
      return {
        correta: false,
        pontos: 0,
        dano: 0,
        combo: 0,
        explicacao: `${aprovados} de ${total} casos passaram. ${desafio.dica}`,
      };
    }

    this.desafiosResolvidos.add(desafio.id);
    this.desafioAtual = null;
    this.anotarPadroes(desafio.tags, true);
    eu.combo++;
    eu.maiorCombo = Math.max(eu.maiorCombo, eu.combo);
    eu.resolvidos++;

    // Código resolvido vale mais que decisão: escrever o algoritmo é o trabalho
    // completo, e a pontuação precisa dizer isso.
    const base = this.calcularPontos(eu, { dificuldade: desafio.dificuldade } as Problema);
    const pontos = Math.round(base * 1.6);
    eu.pontos += pontos;

    const dano = this.aplicarAtaque(eu, { dificuldade: desafio.dificuldade } as Problema);
    this.registrar('acerto', `resolveu ${desafio.titulo} em código · +${pontos}`, eu.perfil.nome);

    return { correta: true, pontos, dano, combo: eu.combo, explicacao: desafio.dica };
  }

  /** Troca de problema sem responder. Custa o combo — desistir tem preço. */
  pular(): void {
    if (this.problemaAtual === null && this.desafioAtual === null) return;
    this.voce.combo = 0;
    this.problemaAtual = null;
    this.desafioAtual = null;
  }

  // ── pontuação e ataque ───────────────────────────────────────────────────

  /** Registra o resultado por padrão, para o assistente ter o que ler depois. */
  private anotarPadroes(tags: readonly string[], acertou: boolean): void {
    for (const tag of tags) {
      const atual = this.desempenhoPorPadrao.get(tag) ?? { acertos: 0, erros: 0 };
      if (acertou) atual.acertos++;
      else atual.erros++;
      this.desempenhoPorPadrao.set(tag, atual);
    }
  }

  private calcularPontos(quem: Competidor, problema: Problema): number {
    const base = PONTOS_POR_DIFICULDADE[problema.dificuldade];
    const combo = MULTIPLICADOR_DE_COMBO[Math.min(quem.combo, MULTIPLICADOR_DE_COMBO.length - 1)] ?? 1;

    let multiplicador = combo;
    const efeito = this.eventoAtivo?.evento.efeito;

    if (efeito === 'pontos-dobrados') multiplicador *= 2;
    if (efeito === 'relampago') multiplicador *= 1.5;
    if (efeito === 'caca-ao-lider' && this.classificacao[0]?.perfil.id === quem.perfil.id) {
      multiplicador *= 0.5;
    }

    return Math.round(base * multiplicador);
  }

  /** Trick Towers: transforma acerto em blocos derrubados. */
  private aplicarAtaque(quem: Competidor, problema: Problema): number {
    if (this.config.modo !== 'torres') return 0;

    const efeito = this.eventoAtivo?.evento.efeito;
    let dano = DANO_POR_DIFICULDADE[problema.dificuldade];
    if (efeito === 'dano-dobrado') dano *= 2;
    if (quem.combo >= 3) dano += 1;

    let derrubados = 0;

    for (const alvo of this.competidores) {
      if (alvo.perfil.id === quem.perfil.id || !alvo.vivo) continue;

      let danoNoAlvo = dano;
      if (efeito === 'caca-ao-lider' && this.classificacao[0]?.perfil.id === alvo.perfil.id) {
        danoNoAlvo *= 2;
      }

      if (alvo.escudo) {
        alvo.escudo = false;
        this.registrar('ataque', `${alvo.perfil.nome} bloqueou o ataque com o escudo`, quem.perfil.nome);
        continue;
      }

      alvo.blocos = Math.max(0, alvo.blocos - danoNoAlvo);
      derrubados += danoNoAlvo;
      this.registrar('ataque', `derrubou ${danoNoAlvo} bloco(s) de ${alvo.perfil.nome}`, quem.perfil.nome);

      if (alvo.blocos === 0 && alvo.vivo) {
        alvo.vivo = false;
        this.registrar('eliminado', `${alvo.perfil.nome} teve a torre derrubada`, quem.perfil.nome);
      }
    }

    return derrubados;
  }

  // ── bots ─────────────────────────────────────────────────────────────────

  private agendarBot(bot: Competidor): void {
    const problema = this.sorte.ponderado(PROBLEMAS, (p) =>
      p.dificuldade === 'facil' ? 3 : p.dificuldade === 'medio' ? 2 : 1,
    );
    bot.trabalhandoEm = problema;
    bot.proximaAcao =
      this.tempo + tempoDeResolucao(bot.perfil, problema.tempoTipico, this.sorte, this.tempo === 0);
  }

  private rodarBot(bot: Competidor): void {
    if (!bot.vivo || this.tempo < bot.proximaAcao) return;
    if (this.tempo < bot.congeladoAte) return;

    const problema = bot.trabalhandoEm;
    if (problema === undefined) {
      this.agendarBot(bot);
      return;
    }

    // O bot erra de acordo com a habilidade dele. Bot infalível não é
    // adversário: é um cronômetro com nome de gente.
    if (this.sorte.chance(chanceDeAcerto(bot.perfil, problema.dificuldade))) {
      bot.combo++;
      bot.maiorCombo = Math.max(bot.maiorCombo, bot.combo);
      bot.resolvidos++;
      bot.pontos += this.calcularPontos(bot, problema);
      this.registrar('acerto', `resolveu ${problema.titulo}`, bot.perfil.nome);
      this.aplicarAtaque(bot, problema);
    } else {
      bot.combo = 0;
      bot.erros++;
      this.registrar('erro', `errou ${problema.titulo}`, bot.perfil.nome);
    }

    this.agendarBot(bot);
  }

  // ── eventos ──────────────────────────────────────────────────────────────

  private dispararEvento(): void {
    const evento = sortearEvento(this.config.modo, this.orcamento, this.eventosQueJaSairam, this.sorte);
    this.proximoEventoEm = this.tempo + proximoIntervalo(this.config.modo, this.sorte);
    if (evento === null) return;

    this.eventosQueJaSairam.push(evento.id);
    this.eventoAtivo = {
      evento,
      desde: this.tempo,
      ate: this.tempo + evento.duracaoSegundos,
      alvo: null,
    };

    if (evento.efeito === 'terremoto') {
      for (const quem of this.competidores) {
        if (!quem.vivo) continue;
        quem.blocos = Math.max(0, quem.blocos - 1);
        if (quem.blocos === 0) {
          quem.vivo = false;
          this.registrar('eliminado', `${quem.perfil.nome} caiu no terremoto`);
        }
      }
    }

    if (evento.efeito === 'escudo') this.voce.escudo = true;

    if (evento.efeito === 'congelamento') {
      for (const bot of this.competidores.slice(1)) {
        bot.congeladoAte = this.tempo + evento.duracaoSegundos;
      }
    }

    this.registrar('evento', `${evento.nome} — ${evento.descricao}`);
  }

  // ── fim ──────────────────────────────────────────────────────────────────

  private encerrar(): void {
    if (this.terminada) return;
    this.terminada = true;
    this.problemaAtual = null;

    const classificacao = this.classificacao;
    const vencedor = classificacao[0] as Competidor;
    const posicao = classificacao.findIndex((c) => c.perfil.id === this.config.voce.id) + 1;

    // Um confronto por adversário: em partida de oito, ficar em 3º é vencer
    // cinco e perder dois. Somar tudo num placar só esconderia isso do rating.
    const confrontos: Confronto[] = this.competidores.slice(1).map((outro) => {
      const meu = classificacao.findIndex((c) => c.perfil.id === this.config.voce.id);
      const dele = classificacao.findIndex((c) => c.perfil.id === outro.perfil.id);
      return { oponente: outro.perfil.rating, placar: meu < dele ? 1 : meu > dele ? 0 : 0.5 };
    });

    const depois = atualizarRating(this.config.voce.rating, confrontos);

    this.resultadoFinal = {
      posicao,
      vencedor,
      voceVenceu: vencedor.perfil.id === this.config.voce.id,
      rating: resumir(this.config.voce.rating, depois),
      classificacao,
    };

    this.registrar('fim', `${vencedor.perfil.nome} venceu`);
  }

  private registrar(tipo: LinhaDoLog['tipo'], texto: string, autor?: string): void {
    this.log.push({ em: Math.round(this.tempo), tipo, texto, ...(autor !== undefined ? { autor } : {}) });
    if (this.log.length > 200) this.log.shift();
  }
}

/** Cria uma partida já configurada pelo preset do modo. */
export function criarPartida(
  modo: Modo,
  voce: PerfilDeJogador,
  oponentes: readonly PerfilDeJogador[],
  semente: number,
): Partida {
  const preset = MODOS[modo];
  return new Partida({
    modo,
    semente,
    voce,
    oponentes: oponentes.slice(0, preset.jogadores - 1),
    duracaoSegundos: preset.duracao,
    alturaDaTorre: preset.torre,
  });
}
