/**
 * A máquina da caça, com relógio falso.
 *
 * A escada vem pronta em quase todo teste: o que está sob prova é a mecânica
 * dos palpites e da penalidade, não quais códigos o sorteio escolheu.
 */
import { describe, expect, it } from 'vitest';

import { ACHADOS_POR_CODIGO, CACAS, CODIGOS_POR_PARTIDA, PENALIDADES, type DesafioDeCaca } from './caca.js';
import { criarCaca } from './cacaDePartida.js';
import { JOGADORES, VOCE, type PerfilDeJogador } from './jogadores.js';

const bot = (id: string, rating = 1200): PerfilDeJogador => ({
  ...(JOGADORES[0] as PerfilDeJogador),
  id,
  nome: id,
  ehBot: true,
  rating: { rating, rd: 60, volatilidade: 0.06 },
});

const umCodigo = CACAS[0] as DesafioDeCaca;
const outro = CACAS[1] as DesafioDeCaca;
const terceiro = CACAS[2] as DesafioDeCaca;

interface Opcoes {
  readonly escada?: readonly DesafioDeCaca[];
  readonly duracao?: number;
  readonly cronogramas?: readonly (readonly number[])[];
}

const caca = (opcoes: Opcoes = {}) =>
  criarCaca({
    semente: 7,
    voce: VOCE,
    oponentes: [bot('bot1')],
    escada: opcoes.escada ?? [umCodigo, outro, terceiro],
    duracao: 300,
    ...(opcoes.duracao !== undefined ? { duracaoMaxima: opcoes.duracao } : { duracaoMaxima: 300 }),
    cronogramas: opcoes.cronogramas ?? [[]],
  } as Parameters<typeof criarCaca>[0]);

/** Resolve o código em curso inteiro, acertando as três perguntas. */
const resolver = (jogo: ReturnType<typeof caca>): void => {
  const d = jogo.atual as DesafioDeCaca;
  jogo.palpitar('linha', d.linhaDoDefeito);
  jogo.palpitar('caso', d.casosQuebrados[0] as number);
  jogo.palpitar('causa', d.causaCerta);
  jogo.corrigir(d.casos.length, d.casos.length);
};

describe('a escada', () => {
  it('a partida tem três códigos e nove degraus', () => {
    const jogo = caca();

    expect(jogo.escada).toHaveLength(CODIGOS_POR_PARTIDA);
    expect(jogo.partida.totalDeCasos).toBe(CODIGOS_POR_PARTIDA * ACHADOS_POR_CODIGO);
  });

  it('sem escada dada, o sorteio não repete código', () => {
    const jogo = criarCaca({ semente: 42, voce: VOCE, oponentes: [bot('bot1')] });

    expect(new Set(jogo.escada.map((c) => c.id)).size).toBe(jogo.escada.length);
  });

  it('a mesma semente sorteia a mesma escada', () => {
    const a = criarCaca({ semente: 99, voce: VOCE, oponentes: [bot('bot1')] });
    const b = criarCaca({ semente: 99, voce: VOCE, oponentes: [bot('bot1')] });

    expect(a.escada.map((c) => c.id)).toEqual(b.escada.map((c) => c.id));
  });

  it('fechar um código leva ao seguinte, e a posição acompanha', () => {
    const jogo = caca();
    expect(jogo.posicao).toBe(1);

    resolver(jogo);

    expect(jogo.posicao).toBe(2);
    expect(jogo.atual?.id).toBe(outro.id);
  });
});

describe('rastrear antes de explicar', () => {
  it('a primeira pergunta aberta é a linha', () => {
    expect(caca().aberta).toBe('linha');
  });

  it('não dá para responder a causa antes de achar a linha', () => {
    // Perguntar "por quê" antes de a pessoa saber **onde** convida ao chute, e
    // um chute acertado ensina menos que um erro raciocinado.
    const jogo = caca();

    expect(jogo.palpitar('causa', umCodigo.causaCerta).aceito).toBe(false);
    expect(jogo.partida.voce.casosPassados).toBe(0);
  });

  it('palpite fora de ordem não custa penalidade', () => {
    const jogo = caca();
    jogo.palpitar('causa', umCodigo.causaCerta);

    expect(jogo.espera).toBe(0);
  });

  it('a ordem abre uma pergunta por vez', () => {
    const jogo = caca();

    jogo.palpitar('linha', umCodigo.linhaDoDefeito);
    expect(jogo.aberta).toBe('caso');

    jogo.palpitar('caso', umCodigo.casosQuebrados[0] as number);
    expect(jogo.aberta).toBe('causa');

    jogo.palpitar('causa', umCodigo.causaCerta);
    expect(jogo.aberta).toBe('correcao');

    jogo.corrigir(umCodigo.casos.length, umCodigo.casos.length);
    expect(jogo.aberta).toBe('linha');
  });
});

describe('cada achado é um degrau', () => {
  it('acertar a linha sobe o placar na hora', () => {
    const jogo = caca();
    const resposta = jogo.palpitar('linha', umCodigo.linhaDoDefeito);

    expect(resposta.certo).toBe(true);
    expect(jogo.partida.voce.casosPassados).toBe(1);
  });

  it('qualquer um dos casos quebrados conta', () => {
    const jogo = caca();
    jogo.palpitar('linha', umCodigo.linhaDoDefeito);

    for (const indice of umCodigo.casosQuebrados) {
      const outroJogo = caca();
      outroJogo.palpitar('linha', umCodigo.linhaDoDefeito);
      expect(outroJogo.palpitar('caso', indice).certo).toBe(true);
    }
  });

  it('resolver os três códigos fecha a partida', () => {
    const jogo = caca();
    resolver(jogo);
    resolver(jogo);
    resolver(jogo);

    expect(jogo.partida.voce.casosPassados).toBe(CODIGOS_POR_PARTIDA * ACHADOS_POR_CODIGO);
    expect(jogo.resultado).toMatchObject({ tipo: 'resolvido', vencedor: VOCE.id });
  });

  it('o placar anda pelo menos 3 vezes antes do fim', () => {
    // A mesma régua do duelo. Foi ela que tirou a competição do tudo-ou-nada.
    const jogo = caca();
    resolver(jogo);

    const degraus = jogo.partida.registro.filter((e) => e.tipo === 'caso-passou');
    expect(degraus.length).toBeGreaterThanOrEqual(3);
  });
});

describe('o chute custa', () => {
  it('o primeiro erro trava por 10 segundos', () => {
    const jogo = caca();
    const resposta = jogo.palpitar('linha', umCodigo.linhaDoDefeito + 1);

    expect(resposta.certo).toBe(false);
    expect(resposta.castigo).toBe(PENALIDADES[0]);
    expect(jogo.espera).toBe(PENALIDADES[0]);
  });

  it('a espera cresce: 10, 20, 40', () => {
    const jogo = caca();
    const errado = umCodigo.linhaDoDefeito === 1 ? 2 : 1;
    const vistos: number[] = [];

    for (const penalidade of PENALIDADES) {
      vistos.push(jogo.palpitar('linha', errado).castigo);
      jogo.avancar(jogo.partida.agora + penalidade);
    }

    expect(vistos).toEqual([...PENALIDADES]);
  });

  it('do quarto erro em diante a espera não passa de 40', () => {
    // Crescer para sempre vira desistência disfarçada: a pessoa fica dois
    // minutos olhando um botão desligado e sai do produto.
    const jogo = caca();
    const errado = umCodigo.linhaDoDefeito === 1 ? 2 : 1;

    for (const penalidade of PENALIDADES) {
      jogo.palpitar('linha', errado);
      jogo.avancar(jogo.partida.agora + penalidade);
    }

    expect(jogo.palpitar('linha', errado).castigo).toBe(40);
  });

  it('errar não tira degrau nenhum', () => {
    const jogo = caca();
    jogo.palpitar('linha', umCodigo.linhaDoDefeito);
    jogo.palpitar('caso', 999);

    expect(jogo.partida.voce.casosPassados).toBe(1);
  });

  it('enquanto a espera corre, o palpite não entra', () => {
    const jogo = caca();
    jogo.palpitar('linha', umCodigo.linhaDoDefeito + 1);

    expect(jogo.palpitar('linha', umCodigo.linhaDoDefeito).aceito).toBe(false);
    expect(jogo.partida.voce.casosPassados).toBe(0);
  });

  it('passada a espera, o palpite certo vale', () => {
    const jogo = caca();
    jogo.palpitar('linha', umCodigo.linhaDoDefeito + 1);
    jogo.avancar(PENALIDADES[0]);

    expect(jogo.palpitar('linha', umCodigo.linhaDoDefeito).certo).toBe(true);
  });

  it('acertar não impõe espera nenhuma', () => {
    // O piso de 5 s do duelo não vale aqui: dois acertos seguidos têm que
    // aparecer no placar sem intervalo.
    const jogo = caca();
    jogo.palpitar('linha', umCodigo.linhaDoDefeito);

    expect(jogo.espera).toBe(0);
    expect(jogo.palpitar('caso', umCodigo.casosQuebrados[0] as number).certo).toBe(true);
  });

  it('a penalidade zera ao trocar de código', () => {
    // Ela desencoraja varredura **dentro** de um código. Carregá-la adiante
    // puniria quem travou num e seguiu em frente.
    const jogo = caca();
    jogo.palpitar('linha', umCodigo.linhaDoDefeito + 1);
    jogo.avancar(PENALIDADES[0]);
    resolver(jogo);

    jogo.palpitar('linha', outro.linhaDoDefeito === 1 ? 2 : 1);

    expect(jogo.espera).toBe(PENALIDADES[0]);
  });
});

describe('pular', () => {
  it('leva ao código seguinte', () => {
    const jogo = caca();
    jogo.pular();

    expect(jogo.atual?.id).toBe(outro.id);
  });

  it('o que já foi achado fica no placar', () => {
    const jogo = caca();
    jogo.palpitar('linha', umCodigo.linhaDoDefeito);
    jogo.pular();

    expect(jogo.partida.voce.casosPassados).toBe(1);
  });

  it('pular os três acaba a escada sem travar', () => {
    const jogo = caca();
    jogo.pular();
    jogo.pular();
    jogo.pular();

    expect(jogo.atual).toBeNull();
    expect(jogo.aberta).toBe('linha');
    expect(jogo.palpitar('linha', 1).aceito).toBe(false);
  });

  it('depois da escada acabar, o relógio ainda decide a partida', () => {
    const jogo = caca({ duracao: 30 });
    jogo.pular();
    jogo.pular();
    jogo.pular();
    jogo.avancar(30);

    expect(jogo.resultado).toMatchObject({ tipo: 'tempo' });
  });
});

describe('a partida continua sendo uma partida', () => {
  it('o bot pontua pelo cronograma, em degraus', () => {
    const jogo = caca({ duracao: 60, cronogramas: [[5, 10, 15]] });
    jogo.avancar(20);

    expect(jogo.partida.placar[1]?.casosPassados).toBe(3);
  });

  it('o bot que fecha os nove encerra a partida', () => {
    const jogo = caca({ duracao: 60, cronogramas: [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]] });
    jogo.avancar(60);

    expect(jogo.resultado).toMatchObject({ tipo: 'resolvido', vencedor: 'bot1' });
  });

  it('desistir encerra', () => {
    const jogo = caca();
    jogo.desistir();

    expect(jogo.resultado).toEqual({ tipo: 'desistencia', quem: VOCE.id });
    expect(jogo.palpitar('linha', umCodigo.linhaDoDefeito).aceito).toBe(false);
  });

  it('o registro não vaza a resposta', () => {
    // O log vai para a tela, e a tela é compartilhada. Se o número da linha
    // certa aparecesse aqui, bastava ler o registro do adversário.
    const jogo = caca();
    resolver(jogo);

    const texto = JSON.stringify(jogo.partida.registro);
    expect(texto).not.toContain('linhaDoDefeito');
    expect(texto).not.toContain('causaCerta');
  });
});

describe('a correção — o quarto degrau', () => {
  const ateCorrecao = (jogo: ReturnType<typeof caca>): void => {
    const d = jogo.atual as DesafioDeCaca;
    jogo.palpitar('linha', d.linhaDoDefeito);
    jogo.palpitar('caso', d.casosQuebrados[0] as number);
    jogo.palpitar('causa', d.causaCerta);
  };

  it('só abre depois do diagnóstico', () => {
    // Rastrear, explicar, **escrever** — nesta ordem. Deixar consertar antes de
    // diagnosticar devolveria o modo à tentativa e erro.
    const jogo = caca();

    expect(jogo.corrigir(umCodigo.casos.length, umCodigo.casos.length).aceito).toBe(false);
    expect(jogo.partida.voce.casosPassados).toBe(0);
  });

  it('passar em todos os casos fecha o código', () => {
    const jogo = caca();
    ateCorrecao(jogo);

    const resposta = jogo.corrigir(umCodigo.casos.length, umCodigo.casos.length);

    expect(resposta.certo).toBe(true);
    expect(resposta.fechou).toBe(true);
    expect(jogo.partida.voce.casosPassados).toBe(ACHADOS_POR_CODIGO);
  });

  it('consertar um caso e quebrar outro não é consertar', () => {
    const jogo = caca();
    ateCorrecao(jogo);

    const resposta = jogo.corrigir(umCodigo.casos.length - 1, umCodigo.casos.length);

    expect(resposta.certo).toBe(false);
    expect(jogo.aberta).toBe('correcao');
  });

  it('correção que falha custa a mesma espera crescente', () => {
    // É o que impede submeter variações até acertar — o botão de rodar de
    // volta, com passos extras.
    const jogo = caca();
    ateCorrecao(jogo);

    expect(jogo.corrigir(0, umCodigo.casos.length).castigo).toBe(PENALIDADES[0]);
    expect(jogo.espera).toBe(PENALIDADES[0]);
  });

  it('enquanto a espera corre, a correção não entra', () => {
    const jogo = caca();
    ateCorrecao(jogo);
    jogo.corrigir(0, umCodigo.casos.length);

    expect(jogo.corrigir(umCodigo.casos.length, umCodigo.casos.length).aceito).toBe(false);
  });

  it('total zero não conta como correção', () => {
    // Execução que não rodou caso nenhum (falha de compilação, erro de sintaxe)
    // não pode valer degrau por `0 === 0`.
    const jogo = caca();
    ateCorrecao(jogo);

    expect(jogo.corrigir(0, 0).certo).toBe(false);
  });

  it('errar o diagnóstico não impede consertar depois', () => {
    const jogo = caca();
    jogo.palpitar('linha', umCodigo.linhaDoDefeito === 1 ? 2 : 1);
    jogo.avancar(PENALIDADES[0]);
    ateCorrecao(jogo);

    expect(jogo.corrigir(umCodigo.casos.length, umCodigo.casos.length).certo).toBe(true);
  });

  it('a máquina nunca vê o código que a pessoa escreveu', () => {
    // `corrigir` recebe dois números. É o que mantém a execução no Worker, onde
    // o `CLAUDE.md` exige que código de usuário rode.
    const jogo = caca();
    ateCorrecao(jogo);
    jogo.corrigir(umCodigo.casos.length, umCodigo.casos.length);

    expect(JSON.stringify(jogo.partida.registro)).not.toContain('function');
  });

  it('pular pula a correção junto', () => {
    const jogo = caca();
    ateCorrecao(jogo);
    jogo.pular();

    expect(jogo.partida.voce.casosPassados).toBe(ACHADOS_POR_CODIGO - 1);
    expect(jogo.atual?.id).toBe(outro.id);
  });
});
