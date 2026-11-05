/**
 * Os eventos aleatórios **dentro** da partida (PR06).
 *
 * `eventos.test.ts` prova o catálogo e o orçamento isolados; o defeito que a
 * PR06 fechou era justamente o resto: a `Partida` nunca sorteava nem aplicava
 * nada. Aqui o que está sob teste é a ligação — quando anuncia, quando começa,
 * quem é o alvo, o que muda no placar e o que o motor se recusa a fazer.
 *
 * Sem relógio real: o tempo entra por `avancar`. Para testar um efeito
 * específico procuramos, entre as sementes, a primeira partida em que ele sai;
 * o sorteio é determinístico, então a busca também é.
 */
import { describe, expect, it } from 'vitest';

import { criarSorte } from '../src/aleatorio.js';
import { EVENTOS, orcamentoDoModo } from '../src/eventos.js';
import { JOGADORES, VOCE, type PerfilDeJogador } from '../src/jogadores.js';
import {
  AVISO_DO_EVENTO,
  SEM_EVENTO_NO_FIM,
  criarPartida,
  cronogramaDoBot,
  type EventoDaPartida,
  type Modo,
  type Partida,
} from '../src/partida.js';

const bot = (id: string, rating = 1200): PerfilDeJogador => ({
  ...(JOGADORES[0] as PerfilDeJogador),
  id,
  nome: id,
  ehBot: true,
  rating: { rating, rd: 60, volatilidade: 0.06 },
});

interface Opcoes {
  readonly modo?: Modo;
  readonly duracao?: number;
  readonly torre?: number;
  readonly cronogramas?: readonly (readonly number[])[];
}

const nova = (semente: number, opcoes: Opcoes = {}): Partida =>
  criarPartida({
    modo: opcoes.modo ?? 'torres',
    semente,
    competidores: [VOCE, bot('bot1')],
    totalDeCasos: 7,
    duracaoMaxima: opcoes.duracao ?? 480,
    ...(opcoes.torre !== undefined ? { alturaDaTorre: opcoes.torre } : {}),
    cronogramas: opcoes.cronogramas ?? [[]],
  });

type Evento = Extract<EventoDaPartida, { tipo: 'evento' }>;
const doEvento = (p: Partida): Evento[] =>
  p.registro.filter((e): e is Evento => e.tipo === 'evento');

/**
 * Primeira semente em que o evento `id` está **em vigor**, com a partida parada
 * nesse instante. `preparar` roda no segundo 1 (ex.: pôr quem joga na frente).
 */
const ateOEvento = (id: string, preparar?: (p: Partida) => void): Partida => {
  for (let semente = 1; semente <= 800; semente += 1) {
    const partida = nova(semente);
    partida.avancar(1);
    preparar?.(partida);
    while (partida.agora < 400 && !partida.terminou) {
      partida.avancar(partida.agora + 1);
      if (partida.eventoAtivo?.evento.id === id) return partida;
    }
  }
  throw new Error(`nenhuma semente de 1 a 800 sorteou ${id}`);
};

const euNaFrente = (p: Partida): void => {
  p.submeter(1);
};

describe('o sorteio dentro da partida', () => {
  it('é determinístico: mesma semente, mesmos eventos nos mesmos segundos', () => {
    const a = nova(11);
    const b = nova(11);
    a.avancar(400);
    b.avancar(400);

    expect(doEvento(a)).toEqual(doEvento(b));
    expect(doEvento(a).length).toBeGreaterThan(0);
  });

  it('não mexe nos adversários: sem evento possível, o cronograma é o de sempre', () => {
    // O primeiro evento só pode sair depois de ~33s; até lá a partida com
    // eventos tem de pontuar igual à que o gerador de bots prevê sozinho.
    const total = 7;
    const esperado = cronogramaDoBot(total, 480, 1200, criarSorte(5));
    const partida = criarPartida({
      modo: 'torres',
      semente: 5,
      competidores: [VOCE, bot('bot1')],
      totalDeCasos: total,
      duracaoMaxima: 480,
    });
    partida.avancar(30);

    expect(partida.placar[1]?.casosPassados).toBe(esperado.filter((m) => m <= 30).length);
  });

  it('respeita o orçamento de impacto', () => {
    const teto = orcamentoDoModo('torres').teto;

    for (let semente = 1; semente <= 60; semente += 1) {
      const partida = nova(semente);
      partida.avancar(480);
      const ids = doEvento(partida).filter((e) => e.fase === 'anunciado').map((e) => e.id);
      const gasto = ids.reduce((s, id) => s + (EVENTOS.find((e) => e.id === id)?.impacto ?? 0), 0);

      // Repetir é permitido (o catálogo só dá peso menor a quem já saiu); o teto não.
      expect(gasto).toBeLessThanOrEqual(teto);
    }
  });

  it('anuncia, avisa AVISO_DO_EVENTO segundos antes e só então começa e acaba', () => {
    const partida = ateOEvento('nevoeiro');
    const eventos = doEvento(partida);
    const anunciou = eventos.find((e) => e.id === 'nevoeiro' && e.fase === 'anunciado');
    const comecou = eventos.find((e) => e.id === 'nevoeiro' && e.fase === 'comecou');

    expect(comecou?.em).toBe((anunciou?.em ?? 0) + AVISO_DO_EVENTO);

    const duracao = EVENTOS.find((e) => e.id === 'nevoeiro')?.duracaoSegundos ?? 0;
    partida.avancar(partida.agora + duracao);
    const acabou = doEvento(partida).find((e) => e.id === 'nevoeiro' && e.fase === 'acabou');
    expect(acabou?.em).toBe((comecou?.em ?? 0) + duracao);
    expect(partida.eventoAtivo).toBeNull();
  });

  it('expõe o anúncio enquanto o aviso corre', () => {
    for (let semente = 1; semente <= 50; semente += 1) {
      const partida = nova(semente);
      while (partida.agora < 300 && partida.eventoAnunciado === null) {
        partida.avancar(partida.agora + 1);
      }
      const anunciado = partida.eventoAnunciado;
      if (anunciado === null) continue;

      expect(partida.eventoAtivo).toBeNull();
      expect(anunciado.comecaEm - partida.agora).toBe(AVISO_DO_EVENTO);
      return;
    }
    throw new Error('nenhum anúncio observado');
  });

  it('nunca deixa um evento tocar os últimos 20 segundos', () => {
    const duracao = 150;
    let comecaram = 0;

    for (let semente = 1; semente <= 80; semente += 1) {
      const partida = nova(semente, { duracao });
      partida.avancar(duracao);

      for (const e of doEvento(partida).filter((x) => x.fase === 'comecou')) {
        comecaram += 1;
        const dura = EVENTOS.find((x) => x.id === e.id)?.duracaoSegundos ?? 0;
        expect(e.em + dura).toBeLessThanOrEqual(duracao - SEM_EVENTO_NO_FIM);
      }
    }
    // Sem isto o teste passaria vazio se o sorteio nunca saísse.
    expect(comecaram).toBeGreaterThan(0);
  });

  it('a caça ao bug não tem eventos', () => {
    const partida = nova(3, { modo: 'caca' });
    partida.avancar(480);

    expect(doEvento(partida)).toEqual([]);
  });
});

describe('o que cada evento faz com a partida', () => {
  it('nevoeiro esconde o placar de quem está atrás, e só enquanto dura', () => {
    // Empate em zero: quem joga é o alvo.
    const partida = ateOEvento('nevoeiro');
    expect(partida.eventoAtivo?.alvo).toBe(partida.voce.perfil.id);
    expect(partida.nevoeiro).toBe(true);

    partida.avancar(partida.agora + 40);
    expect(partida.nevoeiro).toBe(false);
  });

  it('escudo absorve o próximo ataque ao alvo e se desfaz', () => {
    const partida = ateOEvento('escudo', euNaFrente);
    const adversario = partida.placar[1];
    expect(partida.eventoAtivo?.alvo).toBe('bot1');

    const antes = adversario?.blocosDePe;
    partida.avancar(partida.agora + 5);
    partida.submeter(2);

    expect(adversario?.blocosDePe).toBe(antes);
    expect(partida.eventoAtivo).toBeNull();
    expect(doEvento(partida).some((e) => e.id === 'escudo' && e.fase === 'acabou')).toBe(true);

    partida.avancar(partida.agora + 5);
    partida.submeter(3);
    expect(adversario?.blocosDePe).toBe((antes ?? 0) - 1);
  });

  it('dano dobrado derruba dois blocos por caso', () => {
    const partida = ateOEvento('dano-dobrado', euNaFrente);
    const adversario = partida.placar[1];
    const antes = adversario?.blocosDePe ?? 0;

    partida.avancar(partida.agora + 5);
    partida.submeter(2);

    expect(adversario?.blocosDePe).toBe(antes - 2);
  });

  it('terremoto tira um bloco de cada torre, mas nunca a última', () => {
    const partida = ateOEvento('terremoto');
    const aposTerremoto = partida.placar.map((c) => c.blocosDePe);
    const inicial = partida.alturaDaTorre;

    expect(aposTerremoto).toEqual([inicial - 1, inicial - 1]);

    // Torres de 1 bloco ficam de pé: o piso evita partida sem vencedor.
    for (let semente = 1; semente <= 800; semente += 1) {
      const baixa = nova(semente, { torre: 1 });
      while (baixa.agora < 400 && baixa.eventoAtivo?.evento.id !== 'terremoto') {
        baixa.avancar(baixa.agora + 1);
      }
      if (baixa.eventoAtivo?.evento.id !== 'terremoto') continue;

      expect(baixa.placar.map((c) => c.blocosDePe)).toEqual([1, 1]);
      expect(baixa.terminou).toBe(false);
      return;
    }
    throw new Error('nenhum terremoto em torre de 1 bloco');
  });

  it('congelamento trava quem não é o alvo', () => {
    const partida = ateOEvento('congelamento', euNaFrente);

    // Bot atrás é o alvo; quem joga fica 12s sem poder submeter.
    expect(partida.eventoAtivo?.alvo).toBe('bot1');
    expect(partida.espera).toBeGreaterThanOrEqual(11);
    expect(partida.submeter(2)).toMatchObject({ aceita: false, motivo: 'esperando' });
  });
});

describe('caça ao líder com cronograma conhecido', () => {
  it('o líder perde dois blocos por acerto de quem joga', () => {
    for (let semente = 1; semente <= 800; semente += 1) {
      // O adversário abre com um caso no segundo 2 e fica na frente.
      const partida = nova(semente, { cronogramas: [[2]] });
      while (partida.agora < 400 && partida.eventoAtivo?.evento.id !== 'caca-ao-lider') {
        partida.avancar(partida.agora + 1);
      }
      if (partida.eventoAtivo?.evento.id !== 'caca-ao-lider') continue;

      expect(partida.eventoAtivo.alvo).toBe('bot1');
      const adversario = partida.placar[1];
      const antes = adversario?.blocosDePe ?? 0;
      partida.avancar(partida.agora + 5);
      partida.submeter(1);

      expect(adversario?.blocosDePe).toBe(antes - 2);
      return;
    }
    throw new Error('nenhuma semente sorteou caça ao líder');
  });
});
