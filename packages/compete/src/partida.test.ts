/**
 * O motor de partida, testado com relógio falso.
 *
 * Nenhum `setTimeout` e nenhum `vi.useFakeTimers()`: a máquina recebe o tempo
 * por `avancar(segundo)`. É de propósito — teste de competição que depende de
 * relógio real falha na máquina lenta de outra pessoa, e o que precisamos
 * provar aqui é **sequência**, não duração.
 *
 * Onde os adversários importam, o teste passa os `cronogramas` prontos. Assim o
 * que está sob teste é a máquina de placar, não quanto o gerador sorteou.
 */
import { describe, expect, it } from 'vitest';

import { criarSorte } from './aleatorio.js';
import { JOGADORES, VOCE, type PerfilDeJogador } from './jogadores.js';
import {
  alturaDeTorre,
  criarPartida,
  cronogramaDoBot,
  ESPERA_ENTRE_SUBMISSOES,
  MINIMO_DE_CASOS,
  MODOS,
  type EstadoDoCompetidor,
  type EventoDaPartida,
  type Modo,
} from './partida.js';

const bot = (id: string, rating: number): PerfilDeJogador => ({
  ...(JOGADORES[0] as PerfilDeJogador),
  id,
  nome: id,
  ehBot: true,
  rating: { rating, rd: 60, volatilidade: 0.06 },
});

interface Opcoes {
  readonly modo?: Modo;
  readonly ratings?: readonly number[];
  readonly casos?: number;
  readonly duracao?: number;
  readonly semente?: number;
  readonly torre?: number;
  readonly cronogramas?: readonly (readonly number[])[];
  readonly estruturas?: readonly ({ classe: string; confianca: number } | null)[];
}

const partidaCom = (opcoes: Opcoes = {}) => {
  const ratings = opcoes.ratings ?? [1200];
  return criarPartida({
    modo: opcoes.modo ?? 'duelo',
    semente: opcoes.semente ?? 7,
    competidores: [VOCE, ...ratings.map((r, i) => bot(`bot${i + 1}`, r))],
    totalDeCasos: opcoes.casos ?? 7,
    duracaoMaxima: opcoes.duracao ?? 480,
    ...(opcoes.torre !== undefined ? { alturaDaTorre: opcoes.torre } : {}),
    ...(opcoes.cronogramas ? { cronogramas: opcoes.cronogramas } : {}),
    ...(opcoes.estruturas ? { estruturas: opcoes.estruturas } : {}),
  });
};

/** Adversários que não pontuam — para isolar o lado de quem está jogando. */
const calados = (quantos = 1): readonly (readonly number[])[] =>
  Array.from({ length: quantos }, () => [] as readonly number[]);

const soEu = (extra: Opcoes = {}) => partidaCom({ ...extra, cronogramas: calados() });

const degraus = (partida: ReturnType<typeof partidaCom>, quem?: string): number[] =>
  partida.registro
    .filter((e): e is Extract<EventoDaPartida, { tipo: 'caso-passou' }> => e.tipo === 'caso-passou')
    .filter((e) => quem === undefined || e.quem === quem)
    .map((e) => e.indice);

const quedas = (partida: ReturnType<typeof partidaCom>, quem: string): number[] =>
  partida.registro
    .filter((e): e is Extract<EventoDaPartida, { tipo: 'bloco-caiu' }> => e.tipo === 'bloco-caiu')
    .filter((e) => e.quem === quem)
    .map((e) => e.restantes);

describe('o placar anda durante a partida', () => {
  it('muda pelo menos 3 vezes antes de qualquer submissão final', () => {
    // Este é o critério de aceitação da SPEC-002, e era o defeito da máquina
    // anterior: oito minutos com um evento de pontuação só.
    const partida = partidaCom();
    partida.avancar(240);

    expect(degraus(partida).length).toBeGreaterThanOrEqual(3);
  });

  it('cada degrau é um caso, não uma submissão', () => {
    // Pular de 0 para 4 numa tacada são quatro degraus; a tela precisa dos
    // quatro para animar. Agregar aqui esconderia o que a spec quer mostrar.
    const partida = soEu();
    partida.submeter(4);

    expect(degraus(partida)).toEqual([1, 2, 3, 4]);
  });

  it('o degrau diz de quem é e quanto falta', () => {
    const partida = soEu({ casos: 7 });
    partida.submeter(1);

    expect(partida.registro.at(-2)).toEqual({
      tipo: 'caso-passou',
      em: 0,
      quem: VOCE.id,
      indice: 1,
      total: 7,
    });
  });

  it('a estrutura inferida entra no estado quando a submissão traz', () => {
    const partida = soEu();
    partida.submeter(2, { classe: 'arvore-binaria', confianca: 0.82 });

    expect(partida.voce.estrutura).toEqual({ classe: 'arvore-binaria', confianca: 0.82 });
  });

  it('sem inferência o estado fica nulo, não inventa classe', () => {
    const partida = soEu();
    partida.submeter(2);

    expect(partida.voce.estrutura).toBeNull();
  });
});

describe('o placar nunca cai', () => {
  it('submissão pior não tira o que já estava provado', () => {
    const partida = soEu();
    partida.submeter(5);
    partida.avancar(ESPERA_ENTRE_SUBMISSOES);

    expect(partida.submeter(2)).toMatchObject({ aceita: true, passados: 5, avancou: false });
    expect(partida.voce.casosPassados).toBe(5);
  });

  it('submissão pior não gera degrau nenhum', () => {
    const partida = soEu();
    partida.submeter(5);
    partida.avancar(ESPERA_ENTRE_SUBMISSOES);
    partida.submeter(0);

    expect(degraus(partida)).toEqual([1, 2, 3, 4, 5]);
  });

  it('conta a tentativa mesmo quando não avança', () => {
    // Tentativa é o critério de desempate no fim por tempo. Se a submissão
    // ruim não contasse, o desempate não diria nada sobre como a pessoa jogou.
    const partida = soEu();
    partida.submeter(3);
    partida.avancar(ESPERA_ENTRE_SUBMISSOES);
    partida.submeter(1);

    expect(partida.voce.tentativas).toBe(2);
  });

  it('número fora da faixa é aparado, não explode', () => {
    expect(soEu({ casos: 7 }).submeter(99)).toMatchObject({ passados: 7 });
  });
});

describe('a espera entre submissões', () => {
  it('recusa a segunda submissão antes dos 5 segundos', () => {
    const partida = soEu();
    partida.submeter(1);
    partida.avancar(2);

    expect(partida.submeter(7)).toEqual({ aceita: false, motivo: 'esperando', faltam: 3 });
  });

  it('a tela sabe quanto falta sem tentar submeter', () => {
    const partida = soEu();
    partida.submeter(1);
    partida.avancar(2);

    expect(partida.espera).toBe(3);
  });

  it('libera exatamente no quinto segundo', () => {
    const partida = soEu();
    partida.submeter(1);
    partida.avancar(ESPERA_ENTRE_SUBMISSOES);

    expect(partida.submeter(2)).toMatchObject({ aceita: true });
  });

  it('a primeira submissão não espera', () => {
    expect(soEu().submeter(1)).toMatchObject({ aceita: true });
    expect(soEu().espera).toBe(0);
  });
});

describe('o fim do duelo', () => {
  it('passar todos os casos encerra na hora — a duração é teto, não duração', () => {
    const partida = soEu({ casos: 7 });

    expect(partida.submeter(7)).toMatchObject({ resolveu: true });
    expect(partida.resultado).toEqual({ tipo: 'resolvido', vencedor: VOCE.id, em: 0 });
    expect(partida.terminou).toBe(true);
  });

  it('depois do fim não entra submissão', () => {
    const partida = soEu();
    partida.submeter(7);

    expect(partida.submeter(7)).toEqual({ aceita: false, motivo: 'terminou', faltam: 0 });
  });

  it('o relógio para quando alguém resolve', () => {
    const partida = soEu();
    partida.submeter(7);
    partida.avancar(400);

    expect(partida.agora).toBe(0);
  });

  it('no fim por tempo o placar vem ordenado, mais casos na frente', () => {
    const partida = partidaCom({ duracao: 60, cronogramas: [[10, 20, 30]] });
    partida.submeter(4);
    partida.avancar(60);

    const fim = partida.resultado as { tipo: 'tempo'; placar: readonly EstadoDoCompetidor[] };
    expect(fim.tipo).toBe('tempo');
    expect(fim.placar.map((c) => c.perfil.id)).toEqual([VOCE.id, 'bot1']);
  });

  it('empate em casos desempata por menos tentativas', () => {
    // O bot acerta os três de uma vez; eu gasto duas tentativas pelos mesmos
    // três, e fico atrás por isso.
    const partida = partidaCom({ duracao: 60, cronogramas: [[10, 10, 10]] });
    partida.submeter(2);
    partida.avancar(ESPERA_ENTRE_SUBMISSOES);
    partida.submeter(3);
    partida.avancar(60);

    expect(partida.voce.tentativas).toBe(2);
    const fim = partida.resultado as { placar: readonly EstadoDoCompetidor[] };
    expect(fim.placar.map((c) => c.perfil.id)).toEqual(['bot1', VOCE.id]);
  });

  it('desistir encerra e registra quem desistiu', () => {
    const partida = soEu();
    partida.avancar(30);
    partida.desistir();

    expect(partida.resultado).toEqual({ tipo: 'desistencia', quem: VOCE.id });
    expect(partida.registro.at(-1)).toEqual({ tipo: 'fim', em: 30, motivo: 'desistencia' });
  });

  it('desistir duas vezes não registra duas vezes', () => {
    const partida = soEu();
    partida.desistir();
    partida.desistir();

    expect(partida.registro.filter((e) => e.tipo === 'fim')).toHaveLength(1);
  });
});

describe('a torre é uma pele do mesmo motor', () => {
  it('o caso que você passa tira um bloco de cada adversário', () => {
    const partida = partidaCom({
      modo: 'torres',
      ratings: [1200, 1200],
      torre: 5,
      cronogramas: calados(2),
    });
    partida.submeter(2);

    expect(quedas(partida, 'bot1')).toEqual([4, 3]);
    expect(quedas(partida, 'bot2')).toEqual([4, 3]);
  });

  it('o seu erro não derruba a sua torre — o P1 vale aqui também', () => {
    const partida = partidaCom({ modo: 'torres', torre: 5, cronogramas: calados() });
    partida.submeter(0);
    partida.avancar(ESPERA_ENTRE_SUBMISSOES);
    partida.submeter(0);

    expect(partida.voce.blocosDePe).toBe(5);
    expect(quedas(partida, VOCE.id)).toEqual([]);
  });

  it('torre zerada sai da partida', () => {
    const partida = partidaCom({
      modo: 'torres',
      ratings: [1200, 1200],
      torre: 2,
      cronogramas: calados(2),
    });
    partida.submeter(2);

    expect(partida.placar.filter((c) => c.vivo).map((c) => c.perfil.id)).toEqual([VOCE.id]);
  });

  it('última torre de pé vence, e não é "resolvido"', () => {
    // Na torre o problema resolvido não é o critério: você ganha porque sobrou.
    const partida = partidaCom({ modo: 'torres', torre: 3, cronogramas: calados() });
    partida.submeter(3);

    expect(partida.resultado).toEqual({ tipo: 'torre', vencedor: VOCE.id, em: 0 });
  });

  it('a partida para no bloco que derruba, sem contar casos a mais', () => {
    // Submeti 7 com torre de 2: a torre cai no segundo caso e os outros cinco
    // não acontecem. Placar que continua depois do fim é placar mentiroso.
    const partida = partidaCom({ modo: 'torres', torre: 2, cronogramas: calados() });
    partida.submeter(7);

    expect(degraus(partida, VOCE.id)).toEqual([1, 2]);
    expect(partida.voce.casosPassados).toBe(2);
  });

  it('quem caiu não pontua mais', () => {
    const partida = partidaCom({
      modo: 'torres',
      ratings: [1200, 1200],
      torre: 1,
      cronogramas: [[1, 2, 3], [1, 2, 3]],
    });
    partida.submeter(1);
    partida.avancar(30);

    expect(degraus(partida, 'bot1')).toEqual([]);
  });

  it('fora da torre ninguém tem bloco para contar', () => {
    expect(soEu({ modo: 'duelo' }).voce.blocosDePe).toBeUndefined();
  });
});

describe('os bots', () => {
  it('a mesma semente dá a mesma partida', () => {
    const a = partidaCom({ semente: 99, ratings: [1400, 1100] });
    const b = partidaCom({ semente: 99, ratings: [1400, 1100] });
    a.avancar(200);
    b.avancar(200);

    expect(a.registro).toEqual(b.registro);
  });

  it('semente diferente dá cronograma diferente', () => {
    expect(cronogramaDoBot(7, 480, 1200, criarSorte(1))).not.toEqual(
      cronogramaDoBot(7, 480, 1200, criarSorte(2)),
    );
  });

  it('o cronograma é crescente — o placar deles também não cai', () => {
    const marcos = cronogramaDoBot(7, 480, 1500, criarSorte(5));

    for (let i = 1; i < marcos.length; i += 1) {
      expect(marcos[i] as number).toBeGreaterThanOrEqual(marcos[i - 1] as number);
    }
  });

  it('bot de rating alto chega ao fim antes de um de rating baixo', () => {
    const forte = cronogramaDoBot(7, 480, 2400, criarSorte(5));
    const fraco = cronogramaDoBot(7, 480, 800, criarSorte(5));

    expect(forte.at(-1) as number).toBeLessThan(fraco.at(-1) as number);
  });

  it('avançar de uma vez não cola dois casos num evento só', () => {
    // O risco de pular o relógio de dez em dez: dois marcos dentro do mesmo
    // salto virariam um degrau. Aqui dois marcos caem no mesmo segundo.
    const partida = partidaCom({ duracao: 60, cronogramas: [[10, 10, 25]] });
    partida.avancar(30);

    expect(degraus(partida, 'bot1')).toEqual([1, 2, 3]);
  });

  it('o bot também encerra a partida quando resolve', () => {
    const partida = partidaCom({ duracao: 60, cronogramas: [[1, 2, 3, 4, 5, 6, 7]] });
    partida.avancar(60);

    expect(partida.resultado).toEqual({ tipo: 'resolvido', vencedor: 'bot1', em: 7 });
  });

  it('cada submissão do bot aparece no log, não só o placar', () => {
    const partida = partidaCom({ duracao: 60, cronogramas: [[10, 20, 30]] });
    partida.avancar(40);

    expect(partida.registro.filter((e) => e.tipo === 'submissao')).toHaveLength(3);
  });

  it('vários bots pontuam no mesmo relógio', () => {
    const partida = partidaCom({
      duracao: 60,
      ratings: [1200, 1200],
      cronogramas: [[5, 15], [8]],
    });
    partida.avancar(20);

    expect(degraus(partida, 'bot1')).toEqual([1, 2]);
    expect(degraus(partida, 'bot2')).toEqual([1]);
  });
});

describe('o contrato de entrada', () => {
  it('problema com poucos casos não entra em partida', () => {
    // Abaixo do mínimo o placar tem poucos degraus e a partida volta a ser
    // tudo-ou-nada — justamente o que esta máquina existe para resolver.
    expect(() => partidaCom({ casos: MINIMO_DE_CASOS - 1 })).toThrow(/ao menos 6 casos/);
  });

  it('partida de um só não é partida', () => {
    expect(() =>
      criarPartida({ modo: 'duelo', semente: 1, competidores: [VOCE], totalDeCasos: 7 }),
    ).toThrow(/ao menos 2 competidores/);
  });

  it('cada modo tem duração e lotação declaradas', () => {
    for (const preset of Object.values(MODOS)) {
      expect(preset.duracao).toBeGreaterThan(0);
      expect(preset.jogadores).toBeGreaterThanOrEqual(2);
    }
  });

  it('sem duração explícita vale o preset do modo', () => {
    const partida = criarPartida({
      modo: 'torres',
      semente: 1,
      competidores: [VOCE, bot('bot1', 1200)],
      totalDeCasos: 7,
    });

    expect(partida.duracaoMaxima).toBe(MODOS.torres.duracao);
    expect(partida.voce.blocosDePe).toBe(alturaDeTorre(7));
  });

  it('a torre é sempre menor que o número de casos, senão ninguém a derruba', () => {
    // O dano máximo que alguém consegue dar é o número de casos do problema.
    // Torre mais alta que isso é torre decorativa — e foi o que aconteceu
    // enquanto a altura era 14 fixo, herdada do quiz, que não tinha fim.
    for (let casos = MINIMO_DE_CASOS; casos <= 20; casos += 1) {
      expect(alturaDeTorre(casos)).toBeLessThan(casos);
    }
  });

  it('a torre nunca é tão baixa que o primeiro acerto encerre', () => {
    expect(alturaDeTorre(MINIMO_DE_CASOS)).toBeGreaterThanOrEqual(3);
  });

  it('modo sem torre ignora a altura pedida', () => {
    const partida = criarPartida({
      modo: 'duelo',
      semente: 1,
      competidores: [VOCE, bot('bot1', 1200)],
      totalDeCasos: 7,
      alturaDaTorre: 9,
      cronogramas: [[]],
    });

    expect(partida.voce.blocosDePe).toBeUndefined();
  });

  it('o log não carrega entrada nem esperado de caso nenhum', () => {
    // O caso oculto pontua e continua oculto. Se a entrada vazasse daqui, o
    // adversário leria os ocultos pela rede.
    const partida = soEu();
    partida.submeter(4);

    const texto = JSON.stringify(partida.registro);
    expect(texto).not.toContain('esperado');
    expect(texto).not.toContain('entrada');
  });

  it('o estado do adversário não carrega código nem casos', () => {
    // O `CLAUDE.md` proíbe mandar o código do adversário ao cliente durante a
    // partida. Este teste existe para a proibição não depender de memória.
    const partida = partidaCom({ duracao: 60, cronogramas: [[5]] });
    partida.avancar(10);

    const adversario = partida.placar[1] as EstadoDoCompetidor;
    const chaves = Object.keys(adversario);
    expect(chaves).not.toContain('codigo');
    expect(chaves).not.toContain('casos');
    expect(chaves).not.toContain('solucao');
  });
});

describe('a estrutura do adversário', () => {
  const ARVORE = { classe: 'arvore-binaria', confianca: 0.82 };

  it('não aparece antes de ele pontuar — sem evidência, nada se afirma', () => {
    const partida = partidaCom({ duracao: 60, cronogramas: [[20]], estruturas: [ARVORE] });
    partida.avancar(10);

    expect(partida.placar[1]?.estrutura).toBeNull();
  });

  it('aparece na primeira pontuação dele', () => {
    const partida = partidaCom({ duracao: 60, cronogramas: [[5]], estruturas: [ARVORE] });
    partida.avancar(10);

    expect(partida.placar[1]?.estrutura).toEqual(ARVORE);
  });

  it('adversário sem inferência fica nulo, e a tela some com o rótulo', () => {
    // A linguagem pode não ter emissor, ou a execução pode não ter construído
    // nada. `null` é um estado legítimo, não uma falha.
    const partida = partidaCom({ duracao: 60, cronogramas: [[5]], estruturas: [null] });
    partida.avancar(10);

    expect(partida.placar[1]?.estrutura).toBeNull();
  });

  it('cada adversário tem a sua', () => {
    const mapa = { classe: 'mapa', confianca: 0.7 };
    const partida = partidaCom({
      duracao: 60,
      ratings: [1200, 1200],
      cronogramas: [[5], [5]],
      estruturas: [ARVORE, mapa],
    });
    partida.avancar(10);

    expect(partida.placar[1]?.estrutura).toEqual(ARVORE);
    expect(partida.placar[2]?.estrutura).toEqual(mapa);
  });

  it('o rótulo não carrega o código do adversário', () => {
    // É a regra do `CLAUDE.md`. "árvore binária, 0,82" não reconstrói solução
    // nenhuma — é essa a diferença entre espiar e saber o que o outro constrói.
    const partida = partidaCom({ duracao: 60, cronogramas: [[5]], estruturas: [ARVORE] });
    partida.avancar(10);

    expect(Object.keys(partida.placar[1]?.estrutura ?? {})).toEqual(['classe', 'confianca']);
  });

  it('a sua entra pela submissão, não pela configuração', () => {
    const partida = soEu();
    partida.submeter(3, { classe: 'mapa', confianca: 0.9 });

    expect(partida.voce.estrutura).toEqual({ classe: 'mapa', confianca: 0.9 });
  });
});

describe('a leitura da sua estrutura chega fora da submissão', () => {
  it('a inferência avisa, e o cartão passa a ter rótulo sem jogada nenhuma', () => {
    // A inferência roda com atraso. Quem submete rápido submete antes dela, e
    // sem este caminho o cartão de quem joga ficava em branco para sempre.
    const partida = soEu();
    partida.lerEstrutura({ classe: 'mapa', confianca: 0.9 });

    expect(partida.voce.estrutura).toEqual({ classe: 'mapa', confianca: 0.9 });
  });

  it('não conta tentativa nem move o placar — é leitura, não jogada', () => {
    const partida = soEu();
    partida.lerEstrutura({ classe: 'mapa', confianca: 0.9 });

    expect(partida.voce.tentativas).toBe(0);
    expect(partida.voce.casosPassados).toBe(0);
    expect(partida.registro.filter((e) => e.tipo === 'submissao')).toHaveLength(0);
  });

  it('uma leitura nova substitui a anterior', () => {
    const partida = soEu();
    partida.lerEstrutura({ classe: 'sequencia', confianca: 0.6 });
    partida.lerEstrutura({ classe: 'mapa', confianca: 0.95 });

    expect(partida.voce.estrutura).toEqual({ classe: 'mapa', confianca: 0.95 });
  });

  it('vale depois do fim — é justamente quando chega', () => {
    // Quem resolve de uma vez encerra a partida no mesmo instante em que
    // submete, e a inferência termina alguns centésimos depois. Com trava de
    // fim, o cartão de quem ganhou era o único sem rótulo.
    const partida = soEu();
    partida.submeter(7);
    partida.lerEstrutura({ classe: 'mapa', confianca: 0.9 });

    expect(partida.voce.estrutura).toEqual({ classe: 'mapa', confianca: 0.9 });
  });

  it('e mesmo assim não mexe no que já foi fechado', () => {
    const partida = soEu();
    partida.submeter(7);
    const antes = partida.voce.casosPassados;
    partida.lerEstrutura({ classe: 'mapa', confianca: 0.9 });

    expect(partida.voce.casosPassados).toBe(antes);
    expect(partida.resultado).toMatchObject({ tipo: 'resolvido' });
  });
});
