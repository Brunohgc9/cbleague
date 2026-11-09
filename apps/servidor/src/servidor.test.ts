import type { AddressInfo } from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import { DESAFIOS } from '@cbleague/compete';

import { criarServidor } from './http.js';
import { ErroDoJuiz, type JuizRemoto } from './juiz.js';
import { ErroDaSala, Sala } from './sala.js';

const DESAFIO = DESAFIOS.find((d) => d.totalDeCasos >= 3)!;

/** Um juiz que responde o que o teste mandar, e conta quantas vezes foi chamado. */
function juizFalso(aprovados: number, total = DESAFIO.totalDeCasos) {
  const estado = { chamadas: 0, solucoes: 0 };
  const juiz: JuizRemoto = {
    julgarDesafio: async () => {
      estado.chamadas += 1;
      return { aprovados, total, tempoMs: 5 };
    },
    solucao: async () => {
      estado.solucoes += 1;
      return 'function resposta() {}';
    },
  };
  return { juiz, estado };
}

function relogio() {
  let ms = 1_000_000;
  return { agora: () => ms, passar: (s: number) => void (ms += s * 1000) };
}

describe('Sala: a contagem vem do juiz', () => {
  it('pontua com o que o juiz devolveu, e registra a origem', async () => {
    const { juiz } = juizFalso(2);
    const { agora } = relogio();
    const sala = new Sala({ juiz, agora });
    const { token, partida } = sala.criar({ modo: 'duelo', desafioId: DESAFIO.id });

    const { resposta } = await sala.submeter(partida.id, token, 'function f() {}');

    expect(resposta).toMatchObject({ aceita: true, passados: 2, total: DESAFIO.totalDeCasos });
    expect(sala.historico(partida.id, token)).toEqual([
      { em: 0, aprovados: 2, total: DESAFIO.totalDeCasos, origem: 'juiz' },
    ]);
  });

  it('recusa um veredito cujo total discorda do catálogo, sem pontuar', async () => {
    const { juiz } = juizFalso(DESAFIO.totalDeCasos + 5, DESAFIO.totalDeCasos + 5);
    const sala = new Sala({ juiz, agora: relogio().agora });
    const { token, partida } = sala.criar({ modo: 'duelo', desafioId: DESAFIO.id });

    await expect(sala.submeter(partida.id, token, 'x')).rejects.toMatchObject({ falha: 'veredito-incoerente' });
    expect(sala.estado(partida.id, token).voce.casosPassados).toBe(0);
  });

  it('traduz falha do juiz e não pontua', async () => {
    const juiz: JuizRemoto = {
      julgarDesafio: async () => {
        throw new ErroDoJuiz('fora do ar', 0);
      },
      solucao: async () => '',
    };
    const sala = new Sala({ juiz, agora: relogio().agora });
    const { token, partida } = sala.criar({ modo: 'duelo' });

    await expect(sala.submeter(partida.id, token, 'x')).rejects.toMatchObject({ falha: 'juiz-indisponivel' });
  });

  it('respeita a espera entre submissões sem gastar o juiz', async () => {
    const { juiz, estado } = juizFalso(1);
    const sala = new Sala({ juiz, agora: relogio().agora });
    const { token, partida } = sala.criar({ modo: 'duelo', desafioId: DESAFIO.id });

    await sala.submeter(partida.id, token, 'x');
    const segunda = await sala.submeter(partida.id, token, 'x');

    expect(segunda.resposta).toMatchObject({ aceita: false, motivo: 'esperando' });
    expect(estado.chamadas).toBe(1);
  });

  it('só aceita o token da partida', () => {
    const sala = new Sala({ juiz: juizFalso(0).juiz, agora: relogio().agora });
    const { partida } = sala.criar({ modo: 'duelo' });

    expect(() => sala.estado(partida.id, 'outro')).toThrow(ErroDaSala);
    expect(() => sala.estado('nao-existe', 'x')).toThrow(/desconhecida/);
  });

  it('não vaza semente, solução nem caso oculto para o cliente', () => {
    const sala = new Sala({ juiz: juizFalso(0).juiz, agora: relogio().agora });
    const criada = sala.criar({ modo: 'duelo', desafioId: DESAFIO.id });
    const json = JSON.stringify(criada);

    expect(json).not.toContain('semente');
    expect(json).not.toContain('solucao');
    expect(criada.desafio.casos.every((c) => c.oculto !== true)).toBe(true);
  });
});

describe('Sala: o gabarito', () => {
  it('fica fechado enquanto a partida corre e abre depois do fim', async () => {
    const { juiz, estado } = juizFalso(0);
    const relogioDoTeste = relogio();
    const sala = new Sala({ juiz, agora: relogioDoTeste.agora });
    const { token, partida } = sala.criar({ modo: 'duelo', desafioId: DESAFIO.id });

    await expect(sala.gabarito(partida.id, token)).rejects.toMatchObject({ falha: 'gabarito-fechado' });
    expect(estado.solucoes).toBe(0);

    relogioDoTeste.passar(partida.duracaoMaxima + 1);

    await expect(sala.gabarito(partida.id, token)).resolves.toContain('resposta');
    expect(sala.estado(partida.id, token).terminou).toBe(true);
  });
});

describe('HTTP: o cliente não escolhe a contagem', () => {
  let fechar: (() => Promise<void>) | undefined;
  afterEach(async () => fechar?.());

  const subir = async (aprovados: number) => {
    const { juiz } = juizFalso(aprovados);
    const servidor = criarServidor(new Sala({ juiz, agora: relogio().agora }));
    await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
    fechar = () => new Promise((ok) => servidor.close(() => ok()));
    return `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  };

  it('ignora "aprovados" no corpo e usa o veredito do juiz', async () => {
    const base = await subir(1);
    const criada = (await (
      await fetch(`${base}/partidas`, {
        method: 'POST',
        body: JSON.stringify({ modo: 'duelo', desafioId: DESAFIO.id }),
      })
    ).json()) as { token: string; partida: { id: string } };

    const r = await fetch(`${base}/partidas/${criada.partida.id}/submissoes`, {
      method: 'POST',
      headers: { 'x-token': criada.token },
      body: JSON.stringify({ codigo: 'function f() {}', aprovados: DESAFIO.totalDeCasos, passados: 999 }),
    });
    const corpo = (await r.json()) as { resposta: { aceita: boolean; passados: number } };

    expect(r.status).toBe(200);
    expect(corpo.resposta).toMatchObject({ aceita: true, passados: 1 });
  });

  it('responde 403 sem o token e 400 sem código', async () => {
    const base = await subir(0);
    const criada = (await (await fetch(`${base}/partidas`, { method: 'POST' })).json()) as {
      token: string;
      partida: { id: string };
    };

    const semToken = await fetch(`${base}/partidas/${criada.partida.id}`);
    const semCodigo = await fetch(`${base}/partidas/${criada.partida.id}/submissoes`, {
      method: 'POST',
      headers: { 'x-token': criada.token },
      body: JSON.stringify({ aprovados: 3 }),
    });

    expect(semToken.status).toBe(403);
    expect(semCodigo.status).toBe(400);
  });

  it('responde 403 ao gabarito de partida em curso', async () => {
    const base = await subir(0);
    const criada = (await (await fetch(`${base}/partidas`, { method: 'POST' })).json()) as {
      token: string;
      partida: { id: string };
    };

    const r = await fetch(`${base}/partidas/${criada.partida.id}/gabarito`, { headers: { 'x-token': criada.token } });

    expect(r.status).toBe(403);
  });
});

describe('HTTP: CORS só para origem listada', () => {
  let fechar: (() => Promise<void>) | undefined;
  afterEach(async () => fechar?.());

  const subir = async () => {
    const servidor = criarServidor(new Sala({ juiz: juizFalso(0).juiz, agora: relogio().agora }), ['http://app.local']);
    await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
    fechar = () => new Promise((ok) => servidor.close(() => ok()));
    return `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  };

  it('responde o preflight da origem permitida e libera o cabeçalho do token', async () => {
    const base = await subir();
    const r = await fetch(`${base}/partidas`, { method: 'OPTIONS', headers: { origin: 'http://app.local' } });

    expect(r.status).toBe(204);
    expect(r.headers.get('access-control-allow-origin')).toBe('http://app.local');
    expect(r.headers.get('access-control-allow-headers')).toContain('x-token');
  });

  it('não devolve cabeçalho de CORS a origem fora da lista', async () => {
    const base = await subir();
    const r = await fetch(`${base}/saude`, { headers: { origin: 'http://outra.coisa' } });

    expect(r.status).toBe(200);
    expect(r.headers.get('access-control-allow-origin')).toBeNull();
  });
});
