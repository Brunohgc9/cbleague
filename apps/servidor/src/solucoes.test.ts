/**
 * O mural de soluções com um juiz falso e um arquivo temporário.
 */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { criarServidor } from './http.js';
import type { JuizRemoto } from './juiz.js';
import type { Sala } from './sala.js';
import { MuralDeSolucoes, referenciasDoRepositorio, type SolucaoPublicada } from './solucoes.js';

let pasta: string;
beforeEach(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'mural-'));
});
afterEach(async () => {
  await rm(pasta, { recursive: true, force: true });
});

function juiz(aprovados = 7, total = 7): JuizRemoto & { julgarDesafio: ReturnType<typeof vi.fn> } {
  return {
    julgarDesafio: vi.fn().mockResolvedValue({ aprovados, total, tempoMs: 10 }),
    solucao: vi.fn().mockResolvedValue('function duasSomas() {}'),
  };
}

const pedido = { autor: 'diogo', linguagem: 'python', codigo: 'def duasSomas(nums, alvo): ...' };

describe('MuralDeSolucoes', () => {
  it('publica solução aceita, perguntando ao juiz na linguagem certa', async () => {
    const j = juiz();
    const mural = new MuralDeSolucoes(join(pasta, 's.json'), j);

    const publicada = await mural.publicar('duas-somas', pedido);

    expect(j.julgarDesafio).toHaveBeenCalledWith('duas-somas', pedido.codigo, 'python');
    expect(publicada).toMatchObject({ autor: 'diogo', linguagem: 'python', referencia: false });
    expect(await mural.listar('duas-somas')).toEqual([publicada]);
  });

  it('recusa com 422 solução que não passa em todos os casos, e não grava nada', async () => {
    const mural = new MuralDeSolucoes(join(pasta, 's.json'), juiz(5, 7));

    await expect(mural.publicar('duas-somas', pedido)).rejects.toMatchObject({ status: 422 });
    expect(await mural.listar('duas-somas')).toEqual([]);
  });

  it('a mesma pessoa publicando de novo na mesma linguagem substitui a anterior', async () => {
    const mural = new MuralDeSolucoes(join(pasta, 's.json'), juiz());

    await mural.publicar('duas-somas', pedido);
    await mural.publicar('duas-somas', { ...pedido, codigo: 'def duasSomas(nums, alvo): return []' });
    await mural.publicar('duas-somas', { ...pedido, linguagem: 'c', codigo: 'int* duasSomas();' });

    const lista = await mural.listar('duas-somas');
    expect(lista).toHaveLength(2);
    expect(lista.find((s) => s.linguagem === 'python')?.codigo).toContain('return []');
  });

  it('sobrevive a reiniciar: o que foi publicado volta do arquivo', async () => {
    const arquivo = join(pasta, 'sub', 's.json');
    await new MuralDeSolucoes(arquivo, juiz()).publicar('duas-somas', pedido);

    const deNovo = new MuralDeSolucoes(arquivo, juiz());
    expect(await deNovo.listar('duas-somas')).toHaveLength(1);
    expect(JSON.parse(await readFile(arquivo, 'utf8'))).toHaveLength(1);
  });

  it.each([
    [{ ...pedido, autor: '  ' }, 400],
    [{ ...pedido, linguagem: 'cobol' }, 400],
    [{ ...pedido, codigo: '' }, 400],
  ])('pedido inválido é 400 antes de chegar ao juiz (%#)', async (p, status) => {
    const j = juiz();
    await expect(new MuralDeSolucoes(join(pasta, 's.json'), j).publicar('duas-somas', p)).rejects.toMatchObject({ status });
    expect(j.julgarDesafio).not.toHaveBeenCalled();
  });

  it('desafio desconhecido é 404', async () => {
    await expect(new MuralDeSolucoes(join(pasta, 's.json'), juiz()).listar('nao-existe')).rejects.toMatchObject({ status: 404 });
  });

  it('as referências vêm depois das de gente, marcadas, e só as do desafio pedido', async () => {
    const referencia: SolucaoPublicada = {
      id: 'r', desafioId: 'duas-somas', autor: 'referência do CBLeague', linguagem: 'c', codigo: 'x', quando: new Date(0).toISOString(), referencia: true,
    };
    const mural = new MuralDeSolucoes(join(pasta, 's.json'), juiz(), async () => [referencia, { ...referencia, desafioId: 'ilhas' }]);
    await mural.publicar('duas-somas', pedido);

    const lista = await mural.listar('duas-somas');
    expect(lista.map((s) => s.referencia)).toEqual([false, true]);
  });
});

describe('referenciasDoRepositorio', () => {
  it('lê o JavaScript do gabarito e as outras linguagens da pasta; o que falta não aparece', async () => {
    await writeFile(join(pasta, 'duas-somas.py'), 'def duasSomas(): pass');
    const lista = await referenciasDoRepositorio(juiz(), pasta)();

    const doDesafio = lista.filter((s) => s.desafioId === 'duas-somas');
    expect(doDesafio.map((s) => s.linguagem).sort()).toEqual(['javascript', 'python']);
    expect(doDesafio.every((s) => s.referencia)).toBe(true);
  });
});

describe('rotas /desafios/:id/solucoes', () => {
  let servidor: Server | undefined;
  afterEach(() => servidor?.close());

  async function subir(mural?: MuralDeSolucoes): Promise<string> {
    servidor = criarServidor({} as Sala, [], undefined, mural);
    await new Promise<void>((ok) => servidor!.listen(0, '127.0.0.1', ok));
    return `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  }

  it('publica (201) e lista (200)', async () => {
    const url = await subir(new MuralDeSolucoes(join(pasta, 's.json'), juiz()));

    const post = await fetch(`${url}/desafios/duas-somas/solucoes`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(pedido),
    });
    expect(post.status).toBe(201);

    const lista = (await (await fetch(`${url}/desafios/duas-somas/solucoes`)).json()) as SolucaoPublicada[];
    expect(lista).toHaveLength(1);
  });

  it('recusa do juiz sai com status e mensagem', async () => {
    const url = await subir(new MuralDeSolucoes(join(pasta, 's.json'), juiz(1, 7)));
    const post = await fetch(`${url}/desafios/duas-somas/solucoes`, { method: 'POST', body: JSON.stringify(pedido) });
    expect(post.status).toBe(422);
    expect(((await post.json()) as { erro: string }).erro).toContain('passou em 1 de 7');
  });

  it('sem mural, 503', async () => {
    const url = await subir();
    expect((await fetch(`${url}/desafios/duas-somas/solucoes`)).status).toBe(503);
  });
});
