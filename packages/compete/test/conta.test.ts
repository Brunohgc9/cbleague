import { describe, expect, it } from 'vitest';

import {
  NOME_MAXIMO,
  RATING_INICIAL,
  aplicarResultado,
  conquistasDe,
  criarConta,
  lerConta,
  rankDoRating,
  serializarConta,
  siglaDe,
  validarNome,
} from '../src/index.js';

describe('nome de conta', () => {
  it('aceita o que uma pessoa realmente digita', () => {
    for (const nome of ['bea.sorts', 'ZhBiel', 'joão_1', 'mod-1e9', 'ana']) {
      expect({ nome, ok: validarNome(nome).ok }).toEqual({ nome, ok: true });
    }
  });

  it('recusa vazio, curto demais, longo demais e caractere estranho', () => {
    expect(validarNome('')).toMatchObject({ ok: false });
    expect(validarNome('ab')).toMatchObject({ ok: false, motivo: /pelo menos/ });
    expect(validarNome('a'.repeat(NOME_MAXIMO + 1))).toMatchObject({ ok: false, motivo: /máximo/ });
    expect(validarNome('bea sorts')).toMatchObject({ ok: false, motivo: /letras, números/ });
    expect(validarNome('<script>')).toMatchObject({ ok: false });
  });

  it('a mensagem diz o que fazer, não só que deu errado', () => {
    const erro = validarNome('a');
    if (erro.ok) throw new Error('deveria recusar');
    expect(erro.motivo.length).toBeGreaterThan(10);
  });
});

describe('sigla do crachá', () => {
  it('usa as iniciais quando há duas partes', () => {
    expect(siglaDe('bea.sorts')).toBe('BS');
    expect(siglaDe('joao_silva')).toBe('JS');
  });

  it('usa as duas primeiras letras quando há uma parte só', () => {
    expect(siglaDe('ZhBiel')).toBe('ZH');
    expect(siglaDe('ana')).toBe('AN');
  });
});

describe('criação de conta', () => {
  const conta = criarConta('  bea.sorts  ');

  it('limpa o nome e deriva id e sigla', () => {
    expect(conta.nome).toBe('bea.sorts');
    expect(conta.id).toBe('local:bea.sorts');
    expect(conta.sigla).toBe('BS');
    expect(conta.ehBot).toBe(false);
  });

  it('começa com incerteza alta — o sistema ainda não sabe quem é', () => {
    expect(conta.rating.rating).toBe(RATING_INICIAL.rating);
    expect(conta.rating.rd).toBe(RATING_INICIAL.rd);
    expect(rankDoRating(conta.rating.rating).faixa.id).toBe('ouro');
  });

  it('não nasce com conquista nenhuma', () => {
    expect(conquistasDe(conta)).toHaveLength(0);
  });

  it('não é admin, e não dá para virar admin digitando o nome de um', () => {
    expect(criarConta('Brunohgc9').admin).toBeUndefined();
    expect(conquistasDe(criarConta('Brunohgc9'))).toHaveLength(0);
  });
});

describe('persistência', () => {
  it('ida e volta preserva o perfil', () => {
    const conta = criarConta('bea.sorts');
    const guardada = lerConta(serializarConta(conta, 7));

    expect(guardada?.perfil).toEqual(conta);
    expect(guardada?.partidas).toBe(7);
  });

  it('armazenamento corrompido devolve null em vez de quebrar a inicialização', () => {
    expect(lerConta(null)).toBeNull();
    expect(lerConta('')).toBeNull();
    expect(lerConta('{')).toBeNull();
    expect(lerConta('{"versao":99}')).toBeNull();
    expect(lerConta('{"versao":1}')).toBeNull();
    expect(lerConta('{"versao":1,"perfil":{"nome":"x"}}')).toBeNull();
  });
});

describe('resultado de partida na conta', () => {
  it('vitória soma vitória e leva o rating novo', () => {
    const conta = criarConta('ana');
    const depois = aplicarResultado(conta, true, { rating: 1560, rd: 120, volatilidade: 0.06 }, {
      maiorCombo: 5,
      resolvidos: 9,
    });

    expect(depois.vitorias).toBe(1);
    expect(depois.derrotas).toBe(0);
    expect(depois.rating.rating).toBe(1560);
    expect(depois.maiorCombo).toBe(5);
    expect(depois.resolvidos).toBe(9);
  });

  it('acumula ao longo das partidas e o maior combo só sobe', () => {
    let conta = criarConta('ana');
    conta = aplicarResultado(conta, true, conta.rating, { maiorCombo: 6, resolvidos: 4 });
    conta = aplicarResultado(conta, false, conta.rating, { maiorCombo: 2, resolvidos: 3 });

    expect(conta.vitorias).toBe(1);
    expect(conta.derrotas).toBe(1);
    expect(conta.maiorCombo).toBe(6);
    expect(conta.resolvidos).toBe(7);
  });

  it('a primeira vitória já rende a primeira conquista', () => {
    const conta = aplicarResultado(criarConta('ana'), true, RATING_INICIAL);
    expect(conquistasDe(conta).map((c) => c.id)).toContain('primeira-vitoria');
  });
});
