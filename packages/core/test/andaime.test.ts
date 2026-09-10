import { describe, expect, it } from 'vitest';

import {
  ACERTOS_PARA_SUBIR,
  ANDAIME_INICIAL,
  NIVEL_MAXIMO,
  Timeline,
  cadenciaDo,
  descreverAndaime,
  intervaloDo,
  lerAndaime,
  perguntaEsta,
  registrarResposta,
  type EstadoDoAndaime,
  type Trace,
  type TraceEvent,
} from '../src/index.js';

/** Sobe o andaime na marra, para testar os degraus de cima. */
function subir(quantos: number): EstadoDoAndaime {
  let estado = ANDAIME_INICIAL;
  for (let n = 0; n < quantos * ACERTOS_PARA_SUBIR; n++) {
    estado = registrarResposta(estado, true);
  }
  return estado;
}

describe('o andaime começa inteiro', () => {
  it('no nível zero a cadência é a do P1 e toda predição pergunta', () => {
    expect(cadenciaDo(ANDAIME_INICIAL)).toBe(4);
    expect(intervaloDo(ANDAIME_INICIAL)).toBe(1);
    for (const ordinal of [0, 1, 2, 3, 17]) {
      expect(perguntaEsta(ANDAIME_INICIAL, ordinal)).toBe(true);
    }
  });
});

describe('o andaime sobe devagar', () => {
  it('dois acertos não promovem; três promovem', () => {
    let estado = registrarResposta(ANDAIME_INICIAL, true);
    estado = registrarResposta(estado, true);
    expect(estado.nivel).toBe(0);
    expect(estado.acertosSeguidos).toBe(2);

    estado = registrarResposta(estado, true);
    expect(estado.nivel).toBe(1);
    expect(estado.acertosSeguidos).toBe(0);
  });

  it('cada degrau afrouxa a cadência E o intervalo de pergunta, juntos', () => {
    let cadenciaAnterior = cadenciaDo(ANDAIME_INICIAL);
    let intervaloAnterior = intervaloDo(ANDAIME_INICIAL);

    for (let nivel = 1; nivel <= NIVEL_MAXIMO; nivel++) {
      const estado = subir(nivel);
      expect(estado.nivel).toBe(nivel);
      expect(cadenciaDo(estado)).toBeGreaterThan(cadenciaAnterior);
      expect(intervaloDo(estado)).toBeGreaterThan(intervaloAnterior);
      cadenciaAnterior = cadenciaDo(estado);
      intervaloAnterior = intervaloDo(estado);
    }
  });

  it('no topo o andaime morre: sem cadência e sem pergunta', () => {
    const topo = subir(NIVEL_MAXIMO);
    expect(Number.isFinite(cadenciaDo(topo))).toBe(false);
    expect(perguntaEsta(topo, 0)).toBe(false);
    expect(perguntaEsta(topo, 999)).toBe(false);
    expect(descreverAndaime(topo)).toContain('sem apoio');
  });

  it('o topo não escorrega para um sexto degrau que não existe', () => {
    let estado = subir(NIVEL_MAXIMO);
    for (let n = 0; n < 30; n++) estado = registrarResposta(estado, true);
    expect(estado.nivel).toBe(NIVEL_MAXIMO);
  });
});

describe('o andaime desce rápido', () => {
  it('um erro rebaixa um degrau e zera a sequência', () => {
    const dois = subir(2);
    const depois = registrarResposta(dois, false);
    expect(depois.nivel).toBe(1);
    expect(depois.acertosSeguidos).toBe(0);
  });

  it('errar no nível zero não vai para nível negativo', () => {
    const depois = registrarResposta(ANDAIME_INICIAL, false);
    expect(depois.nivel).toBe(0);
  });

  it('errar no meio de uma sequência de acertos apaga a sequência', () => {
    let estado = registrarResposta(ANDAIME_INICIAL, true);
    estado = registrarResposta(estado, true);
    estado = registrarResposta(estado, false);
    estado = registrarResposta(estado, true);
    estado = registrarResposta(estado, true);
    expect(estado.nivel).toBe(0);
  });
});

describe('o filtro de pergunta é função do trace, não de um contador', () => {
  it('perguntar duas vezes o mesmo ordinal dá a mesma resposta', () => {
    const nivel = subir(1);
    const primeira = [0, 1, 2, 3, 4].map((n) => perguntaEsta(nivel, n));
    const segunda = [0, 1, 2, 3, 4].map((n) => perguntaEsta(nivel, n));
    expect(segunda).toEqual(primeira);
    expect(primeira).toEqual([true, false, true, false, true]);
  });
});

describe('o andaime volta do armazenamento sem confiar nele', () => {
  it('lixo vira o andaime inicial', () => {
    expect(lerAndaime(null)).toEqual(ANDAIME_INICIAL);
    expect(lerAndaime('nível 9')).toEqual(ANDAIME_INICIAL);
    expect(lerAndaime(42)).toEqual(ANDAIME_INICIAL);
  });

  it('nível fora da escada é grampeado, não aceito', () => {
    expect(lerAndaime({ nivel: 900, acertosSeguidos: 0 }).nivel).toBe(NIVEL_MAXIMO);
    expect(lerAndaime({ nivel: -7, acertosSeguidos: 0 }).nivel).toBe(0);
    expect(lerAndaime({ nivel: 1.9, acertosSeguidos: -3 })).toEqual({
      nivel: 1,
      acertosSeguidos: 0,
    });
  });

  it('um estado válido volta igual', () => {
    expect(lerAndaime({ nivel: 2, acertosSeguidos: 1 })).toEqual({ nivel: 2, acertosSeguidos: 1 });
  });
});

// ── a cadência, dentro da timeline ──────────────────────────────────────────

function traceDe(eventos: readonly TraceEvent[]): Trace {
  return { header: { v: 1, algo: 'teste' }, events: [...eventos], warnings: [] };
}

const PERGUNTA: TraceEvent = {
  e: 'predict',
  q: 'e agora?',
  options: ['a', 'b'],
  answer: 0,
  whyWrong: ['', 'não era essa'],
};

/** Vinte passos de execução, sem nenhuma pergunta no caminho. */
const VINTE_PASSOS: readonly TraceEvent[] = Array.from({ length: 20 }, (_, i) => ({
  e: 'line' as const,
  n: (i % 5) + 1,
}));

describe('a cadência é do motor (P1)', () => {
  it('a reprodução automática não anda mais de quatro passos sozinha', () => {
    const linha = new Timeline(traceDe(VINTE_PASSOS), { duracaoDoPasso: 10 });
    linha.play();
    linha.avancarTempo(10_000);

    expect(linha.index).toBe(4);
    expect(linha.playing).toBe(false);
    expect(linha.pedindoAcao).toBe(true);
  });

  it('mais tempo de relógio não fura a cadência — só uma ação destrava', () => {
    const linha = new Timeline(traceDe(VINTE_PASSOS), { duracaoDoPasso: 10 });
    linha.play();
    linha.avancarTempo(10_000);
    linha.avancarTempo(10_000);
    expect(linha.index).toBe(4);

    linha.continuar();
    expect(linha.playing).toBe(true);
    linha.avancarTempo(10_000);
    expect(linha.index).toBe(8);
  });

  it('passo dado à mão nunca é bloqueado: quem clica já está agindo', () => {
    const linha = new Timeline(traceDe(VINTE_PASSOS), { duracaoDoPasso: 10 });
    for (let n = 0; n < 20; n++) linha.step(1);
    expect(linha.index).toBe(20);
    expect(linha.pedindoAcao).toBe(false);
  });

  it('a pergunta ganha da cadência: não pede "continuar" em cima de uma predição', () => {
    const linha = new Timeline(traceDe([...VINTE_PASSOS.slice(0, 2), PERGUNTA, ...VINTE_PASSOS]), {
      duracaoDoPasso: 10,
    });
    linha.play();
    linha.avancarTempo(10_000);

    expect(linha.blockedByPrediction).toBe(true);
    expect(linha.pedindoAcao).toBe(false);
  });

  it('responder também zera a cadência', () => {
    const linha = new Timeline(traceDe([PERGUNTA, ...VINTE_PASSOS]), { duracaoDoPasso: 10 });
    linha.play();
    linha.avancarTempo(10_000);
    linha.responder(0);
    expect(linha.passosAteAcao).toBe(4);
  });

  it('cadência infinita — o andaime morto — deixa a lição correr até o fim', () => {
    const linha = new Timeline(traceDe(VINTE_PASSOS), {
      duracaoDoPasso: 10,
      passosPorAcao: Number.POSITIVE_INFINITY,
    });
    linha.play();
    linha.avancarTempo(10_000);
    expect(linha.index).toBe(20);
    expect(linha.pedindoAcao).toBe(false);
  });

  it('terminar não é pedir ação', () => {
    const linha = new Timeline(traceDe(VINTE_PASSOS.slice(0, 3)), { duracaoDoPasso: 10 });
    linha.play();
    linha.avancarTempo(10_000);
    expect(linha.terminou).toBe(true);
    expect(linha.pedindoAcao).toBe(false);
  });
});

describe('o filtro de predição da timeline', () => {
  const comDuas = traceDe([{ e: 'line', n: 1 }, PERGUNTA, { e: 'line', n: 2 }, PERGUNTA]);

  it('sem filtro, as duas perguntam', () => {
    const linha = new Timeline(comDuas);
    linha.seek(comDuas.events.length);
    expect(linha.index).toBe(1);
    linha.responder(0);
    linha.seek(comDuas.events.length);
    expect(linha.index).toBe(3);
  });

  it('com intervalo 2, a segunda predição passa batido', () => {
    const linha = new Timeline(comDuas, { perguntar: (ordinal) => ordinal % 2 === 0 });
    linha.seek(comDuas.events.length);
    expect(linha.index).toBe(1);
    linha.responder(0);
    linha.seek(comDuas.events.length);
    expect(linha.index).toBe(comDuas.events.length);
  });

  it('com o andaime no topo, nenhuma predição trava', () => {
    const topo = subir(NIVEL_MAXIMO);
    const linha = new Timeline(comDuas, { perguntar: (n) => perguntaEsta(topo, n) });
    linha.seek(comDuas.events.length);
    expect(linha.index).toBe(comDuas.events.length);
    expect(linha.blockedByPrediction).toBe(false);
  });
});
