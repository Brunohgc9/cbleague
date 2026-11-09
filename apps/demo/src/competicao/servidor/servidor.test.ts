import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ErroDoServidor,
  criarClienteDoServidor,
  type ClienteDoServidor,
  type PartidaCriada,
  type VisaoDaPartida,
} from './clienteDoServidor.js';
import { PartidaRemota } from './PartidaRemota.js';

function visao(sobre: Partial<VisaoDaPartida> = {}): VisaoDaPartida {
  return {
    id: 'p1',
    desafioId: 'd1',
    segundo: 10,
    duracaoMaxima: 100,
    terminou: false,
    resultado: null,
    espera: 5,
    voce: { casosPassados: 0, totalDeCasos: 6 },
    placar: [],
    registro: [],
    ...sobre,
  } as unknown as VisaoDaPartida;
}

const criada = (v = visao()): PartidaCriada => ({ token: 't', partida: v, desafio: {} as PartidaCriada['desafio'] });

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('PartidaRemota: o relógio é do servidor', () => {
  it('só corre a contagem entre respostas, sem passar do fim', () => {
    vi.useFakeTimers();
    const remota = new PartidaRemota(criada(visao({ segundo: 95 })), {} as ClienteDoServidor);

    vi.advanceTimersByTime(3000);
    expect(remota.agora).toBe(98);
    vi.advanceTimersByTime(60_000);
    expect(remota.agora).toBe(100);
  });

  it('desconta a espera conforme o tempo passa e nunca fica negativa', () => {
    vi.useFakeTimers();
    const remota = new PartidaRemota(criada(), {} as ClienteDoServidor);

    vi.advanceTimersByTime(2000);
    expect(remota.espera).toBe(3);
    vi.advanceTimersByTime(10_000);
    expect(remota.espera).toBe(0);
  });

  it('congela o relógio quando a partida terminou', () => {
    vi.useFakeTimers();
    const remota = new PartidaRemota(criada(visao({ terminou: true, segundo: 100 })), {} as ClienteDoServidor);

    vi.advanceTimersByTime(5000);
    expect(remota.agora).toBe(100);
  });

  it('adota o retrato novo e zera a contagem local', async () => {
    vi.useFakeTimers();
    const cliente = { estado: vi.fn().mockResolvedValue(visao({ segundo: 40, espera: 0 })) } as unknown as ClienteDoServidor;
    const remota = new PartidaRemota(criada(), cliente);

    vi.advanceTimersByTime(3000);
    await remota.consultar();

    expect(remota.agora).toBe(40);
    expect(remota.consultasPerdidas).toBe(0);
  });

  it('conta consultas perdidas e zera quando o servidor volta', async () => {
    const estado = vi.fn().mockRejectedValueOnce(new Error('x')).mockRejectedValueOnce(new Error('x')).mockResolvedValue(visao());
    const remota = new PartidaRemota(criada(), { estado } as unknown as ClienteDoServidor);

    await remota.consultar();
    await remota.consultar();
    expect(remota.consultasPerdidas).toBe(2);
    await remota.consultar();
    expect(remota.consultasPerdidas).toBe(0);
  });

  it('manda só o código ao submeter e aplica a partida devolvida', async () => {
    const submeter = vi.fn().mockResolvedValue({
      resposta: { aceita: true, passados: 3, total: 6, avancou: true, resolveu: false },
      partida: visao({ segundo: 12 }),
    });
    const remota = new PartidaRemota(criada(), { submeter } as unknown as ClienteDoServidor);

    await remota.submeter('function f() {}');

    expect(submeter).toHaveBeenCalledWith('p1', 't', 'function f() {}');
    expect(remota.agora).toBe(12);
  });

  it('avancar não faz nada', () => {
    const remota = new PartidaRemota(criada(), {} as ClienteDoServidor);
    remota.avancar();
    expect(remota.agora).toBe(10);
  });
});

describe('cliente HTTP', () => {
  const cliente = criarClienteDoServidor({ baseUrl: 'http://srv/' });

  it('manda o token no cabeçalho e o código no corpo', async () => {
    const fetchFalso = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: 1 }), { status: 200 }));
    vi.stubGlobal('fetch', fetchFalso);

    await cliente.submeter('p1', 'tok', 'codigo');

    const [url, init] = fetchFalso.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://srv/partidas/p1/submissoes');
    expect(init.headers).toMatchObject({ 'x-token': 'tok', 'content-type': 'application/json' });
    expect(JSON.parse(init.body as string)).toEqual({ codigo: 'codigo' });
  });

  it('traduz resposta de erro na mensagem do servidor', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ erro: 'juiz indisponível' }), { status: 502 })));

    await expect(cliente.estado('p1', 't')).rejects.toMatchObject({ message: 'juiz indisponível', status: 502 });
  });

  it('traduz falha de rede em erro sem status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')));

    const erro = await cliente.criar({}).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroDoServidor);
    expect((erro as ErroDoServidor).status).toBeNull();
  });
});
