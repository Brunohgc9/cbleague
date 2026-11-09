/**
 * A sala de partidas: o servidor segura o motor e o relógio.
 *
 * O que muda em relação ao navegador: quem chama `Partida.submeter` aqui é
 * sempre esta classe, e a contagem que ela passa vem do **juiz**, nunca do
 * pedido. Cliente adulterado manda código; não manda "passei 12 de 12".
 */
import { randomInt, randomUUID } from 'node:crypto';

import {
  DESAFIOS,
  VOCE,
  criarPartida,
  criarSorte,
  procurarOponentes,
  type DesafioDeCodigo,
  type EstadoDoCompetidor,
  type EventoDaPartida,
  type FimDePartida,
  type Partida,
  type RespostaDeSubmissao,
} from '@cbleague/compete';

import { ErroDoJuiz, type JuizRemoto } from './juiz.js';

/** Mesmo piso do duelo no demo: abaixo disso a partida vira tudo-ou-nada. */
const MINIMO_DE_CASOS = 3;

export type FalhaDaSala =
  | 'partida-desconhecida'
  | 'token-invalido'
  | 'desafio-desconhecido'
  | 'modo-nao-suportado'
  | 'em-julgamento'
  | 'juiz-indisponivel'
  | 'veredito-incoerente'
  | 'gabarito-fechado';

export class ErroDaSala extends Error {
  constructor(
    readonly falha: FalhaDaSala,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'ErroDaSala';
  }
}

/** O que o cliente enxerga da partida. Nada de gabarito, caso oculto ou semente. */
export interface VisaoDaPartida {
  readonly id: string;
  readonly desafioId: string;
  readonly segundo: number;
  readonly duracaoMaxima: number;
  readonly terminou: boolean;
  readonly resultado: FimDePartida | null;
  readonly espera: number;
  readonly voce: EstadoDoCompetidor;
  readonly placar: readonly EstadoDoCompetidor[];
  readonly registro: readonly EventoDaPartida[];
}

export interface PartidaCriada {
  readonly token: string;
  readonly partida: VisaoDaPartida;
  readonly desafio: Pick<DesafioDeCodigo, 'id' | 'titulo' | 'enunciado' | 'assinatura' | 'casos' | 'totalDeCasos'>;
}

export interface Submissao {
  readonly em: number;
  readonly aprovados: number;
  readonly total: number;
  /** De onde veio a contagem. Hoje só existe um valor honesto. */
  readonly origem: 'juiz';
}

interface Registro {
  readonly id: string;
  readonly token: string;
  readonly motor: Partida;
  readonly desafio: DesafioDeCodigo;
  readonly inicio: number;
  readonly submissoes: Submissao[];
  emJulgamento: boolean;
}

export interface OpcoesDaSala {
  readonly juiz: JuizRemoto;
  /** Relógio em milissegundos; injetável para o teste não dormir. */
  readonly agora?: () => number;
}

export class Sala {
  private readonly partidas = new Map<string, Registro>();
  private readonly juiz: JuizRemoto;
  private readonly agora: () => number;

  constructor({ juiz, agora }: OpcoesDaSala) {
    this.juiz = juiz;
    this.agora = agora ?? Date.now;
  }

  criar(pedido: { readonly modo: string; readonly desafioId?: string; readonly nome?: string }): PartidaCriada {
    if (pedido.modo !== 'duelo') {
      throw new ErroDaSala('modo-nao-suportado', 'só o duelo roda no servidor por enquanto');
    }

    const elegiveis = DESAFIOS.filter((d) => d.totalDeCasos >= MINIMO_DE_CASOS);
    const semente = randomInt(2 ** 32);
    const sorte = criarSorte(semente);
    const desafio =
      pedido.desafioId === undefined ? sorte.escolher(elegiveis) : elegiveis.find((d) => d.id === pedido.desafioId);
    if (desafio === undefined) throw new ErroDaSala('desafio-desconhecido', `desafio desconhecido: ${pedido.desafioId}`);

    // Rating não vem do pedido: até existir conta, todo mundo entra como VOCE.
    const perfil = { ...VOCE, id: randomUUID(), nome: (pedido.nome ?? VOCE.nome).slice(0, 24) };
    const oponentes = procurarOponentes(perfil, 1, 4, sorte);

    const registro: Registro = {
      id: randomUUID(),
      token: randomUUID(),
      desafio,
      inicio: this.agora(),
      submissoes: [],
      emJulgamento: false,
      motor: criarPartida({
        modo: 'duelo',
        semente,
        competidores: [perfil, ...oponentes],
        totalDeCasos: desafio.totalDeCasos,
        estruturas: oponentes.map(() => desafio.estruturaDaSolucao),
      }),
    };
    this.partidas.set(registro.id, registro);

    return {
      token: registro.token,
      partida: this.visao(registro),
      desafio: {
        id: desafio.id,
        titulo: desafio.titulo,
        enunciado: desafio.enunciado,
        assinatura: desafio.assinatura,
        casos: desafio.casos,
        totalDeCasos: desafio.totalDeCasos,
      },
    };
  }

  estado(id: string, token: string): VisaoDaPartida {
    return this.visao(this.achar(id, token));
  }

  /** Os vereditos que sustentam o placar: a origem verificável de cada contagem. */
  historico(id: string, token: string): readonly Submissao[] {
    return this.achar(id, token).submissoes.slice();
  }

  async submeter(
    id: string,
    token: string,
    codigo: string,
  ): Promise<{ resposta: RespostaDeSubmissao; partida: VisaoDaPartida }> {
    const r = this.achar(id, token);
    if (r.emJulgamento) throw new ErroDaSala('em-julgamento', 'já existe uma submissão sendo julgada');

    // Recusa antes de gastar o juiz: fim e espera valem para quem tenta.
    this.sincronizar(r);
    if (r.motor.terminou || r.motor.espera > 0) return { resposta: r.motor.submeter(0), partida: this.visao(r) };

    r.emJulgamento = true;
    try {
      const veredito = await this.julgar(r, codigo);
      this.sincronizar(r);
      const resposta = r.motor.submeter(veredito.aprovados);
      if (resposta.aceita) {
        r.submissoes.push({ em: r.motor.agora, aprovados: veredito.aprovados, total: veredito.total, origem: 'juiz' });
      }
      return { resposta, partida: this.visao(r) };
    } finally {
      r.emJulgamento = false;
    }
  }

  /** A solução só sai depois do fim, e só para quem tem o token da partida. */
  async gabarito(id: string, token: string): Promise<string> {
    const r = this.achar(id, token);
    this.sincronizar(r);
    if (!r.motor.terminou) throw new ErroDaSala('gabarito-fechado', 'o gabarito só abre depois do fim da partida');
    return this.noJuiz(() => this.juiz.solucao(r.desafio.id));
  }

  private async julgar(r: Registro, codigo: string): Promise<{ aprovados: number; total: number }> {
    const v = await this.noJuiz(() => this.juiz.julgarDesafio(r.desafio.id, codigo));
    // O catálogo existe em TypeScript e em C#. Se discordarem sobre o total, a
    // contagem não é confiável: melhor recusar do que pontuar.
    if (v.total !== r.desafio.totalDeCasos || v.aprovados < 0 || v.aprovados > v.total) {
      throw new ErroDaSala('veredito-incoerente', 'o juiz e o catálogo discordam sobre o total de casos');
    }
    return v;
  }

  private async noJuiz<T>(chamada: () => Promise<T>): Promise<T> {
    try {
      return await chamada();
    } catch (erro) {
      if (erro instanceof ErroDoJuiz) throw new ErroDaSala('juiz-indisponivel', erro.message);
      throw erro;
    }
  }

  private achar(id: string, token: string): Registro {
    const r = this.partidas.get(id);
    if (r === undefined) throw new ErroDaSala('partida-desconhecida', 'partida desconhecida');
    if (r.token !== token) throw new ErroDaSala('token-invalido', 'token inválido');
    return r;
  }

  /** Leva o motor até o segundo real. O relógio é do servidor, não de quem pergunta. */
  private sincronizar(r: Registro): void {
    r.motor.avancar(Math.floor((this.agora() - r.inicio) / 1000));
  }

  private visao(r: Registro): VisaoDaPartida {
    this.sincronizar(r);
    return {
      id: r.id,
      desafioId: r.desafio.id,
      segundo: r.motor.agora,
      duracaoMaxima: r.motor.duracaoMaxima,
      terminou: r.motor.terminou,
      resultado: r.motor.resultado,
      espera: r.motor.espera,
      voce: r.motor.voce,
      placar: r.motor.placar,
      registro: r.motor.registro,
    };
  }
}
