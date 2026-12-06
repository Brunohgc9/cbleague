import { describe, expect, it } from 'vitest';

import { DESAFIOS } from '../src/desafios.js';
import { acharDadosSensiveis } from '../src/dadosSensiveis.js';

describe('acharDadosSensiveis', () => {
  it.each([
    ['meu email é fulano.tal@pucminas.br', 'e-mail'],
    ['CPF 123.456.789-09', 'CPF'],
    ['liga no (31) 99876-5432', 'telefone'],
    ['cartão 4111 1111 1111 1111', 'cartão'],
    ['const chave = "sk-ant-api03-abcdefghijklmnopqrstuv"', 'chave de API'],
  ])('acha em %j', (texto, tipo) => {
    expect(acharDadosSensiveis(texto).map((d) => d.tipo)).toEqual([tipo]);
  });

  it('mascara o trecho em vez de repeti-lo', () => {
    const [achado] = acharDadosSensiveis('fulano.tal@pucminas.br');
    expect(achado?.trecho).not.toContain('pucminas');
  });

  it('não dispara com os números dos exemplos de nenhum desafio', () => {
    for (const d of DESAFIOS) {
      expect(acharDadosSensiveis(JSON.stringify(d.casos) + d.assinatura)).toEqual([]);
    }
  });
});
