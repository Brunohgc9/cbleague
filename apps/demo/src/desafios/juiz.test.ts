/**
 * O cliente do juiz, testado com um `fetch` falso.
 *
 * Não sobe servidor e não toca no `globalThis.fetch` — o cliente aceita o
 * `fetch` por parâmetro justamente para isto. Teste que mexe em global vaza
 * para o teste seguinte, e teste que vaza é teste que um dia falha sozinho.
 */
import { describe, expect, it, vi } from 'vitest';

import {
  criarClienteDoJuiz,
  criarSubmissao,
  ErroDoJuiz,
  type ResultadoDaSubmissao,
} from './juiz.js';

/** Um `fetch` que responde sempre a mesma coisa e guarda o que recebeu. */
const fetchFalso = (
  corpo: unknown,
  status = 200,
): { fetch: typeof globalThis.fetch; chamadas: { url: string; init?: RequestInit }[] } => {
  const chamadas: { url: string; init?: RequestInit }[] = [];

  const fetch = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
    chamadas.push({ url: String(entrada), ...(init ? { init } : {}) });
    return new Response(JSON.stringify(corpo), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  });

  return { fetch: fetch as unknown as typeof globalThis.fetch, chamadas };
};

const aceito: ResultadoDaSubmissao = {
  desafioId: 'duas-somas',
  linguagem: 'python',
  versao: '3.10.0',
  veredito: 'aceito',
  aprovados: 5,
  total: 5,
  tempoMsTotal: 420,
  casos: [
    {
      indice: 0,
      oculto: false,
      veredito: 'aceito',
      tempoMs: 80,
      memoriaKb: null,
      entrada: '2 7 11 15\n9\n',
      esperado: '0 1',
      obtido: '0 1',
      detalhe: null,
    },
  ],
};

describe('cliente do juiz', () => {
  it('lista as linguagens', async () => {
    const { fetch, chamadas } = fetchFalso([
      { id: 'python', nome: 'Python', versao: '3.10.0', visualizavel: true },
    ]);

    const linguagens = await criarClienteDoJuiz({ baseUrl: 'http://api', fetch }).linguagens();

    expect(chamadas[0]?.url).toBe('http://api/linguagens');
    expect(linguagens[0]?.id).toBe('python');
  });

  it('manda a submissão como JSON no corpo', async () => {
    const { fetch, chamadas } = fetchFalso(aceito);

    const resultado = await criarClienteDoJuiz({ baseUrl: 'http://api', fetch }).submeter({
      desafioId: 'duas-somas',
      linguagem: 'python',
      codigo: 'print(1)',
    });

    expect(chamadas[0]?.url).toBe('http://api/submissoes');
    expect(chamadas[0]?.init?.method).toBe('POST');
    expect(JSON.parse(String(chamadas[0]?.init?.body))).toEqual({
      desafioId: 'duas-somas',
      linguagem: 'python',
      codigo: 'print(1)',
    });
    expect(resultado.veredito).toBe('aceito');
  });

  it('tira a barra final da base para não pedir //submissoes', async () => {
    const { fetch, chamadas } = fetchFalso(aceito);

    await criarClienteDoJuiz({ baseUrl: 'http://api/', fetch }).submeter({
      desafioId: 'duas-somas',
      linguagem: 'c',
      codigo: 'int main(){}',
    });

    expect(chamadas[0]?.url).toBe('http://api/submissoes');
  });

  it('usa a mensagem do campo quando o juiz recusa o pedido', async () => {
    // É o 400 de linguagem desconhecida, como o ASP.NET Core o escreve.
    const { fetch } = fetchFalso(
      {
        title: 'submissão inválida',
        errors: { linguagem: ["linguagem desconhecida: 'ruby'. Aceitas: javascript, python, c, cpp, csharp, java"] },
      },
      400,
    );

    const erro = await criarClienteDoJuiz({ baseUrl: 'http://api', fetch })
      .submeter({ desafioId: 'duas-somas', linguagem: 'python', codigo: 'x' })
      .catch((causa: unknown) => causa);

    expect(erro).toBeInstanceOf(ErroDoJuiz);
    expect((erro as ErroDoJuiz).status).toBe(400);
    // O título genérico não ajudaria ninguém; a mensagem do campo, sim.
    expect((erro as ErroDoJuiz).message).toContain("'ruby'");
  });

  it('distingue 502 de 400 porque as telas são diferentes', async () => {
    const { fetch } = fetchFalso({ title: 'o juiz está indisponível' }, 502);

    const erro = await criarClienteDoJuiz({ baseUrl: 'http://api', fetch })
      .linguagens()
      .catch((causa: unknown) => causa);

    expect((erro as ErroDoJuiz).status).toBe(502);
    expect((erro as ErroDoJuiz).message).toBe('o juiz está indisponível');
  });

  it('sobrevive a resposta ruim sem corpo JSON', async () => {
    const fetch = (async () => new Response('<html>502</html>', { status: 502 })) as typeof globalThis.fetch;

    const erro = await criarClienteDoJuiz({ baseUrl: 'http://api', fetch })
      .linguagens()
      .catch((causa: unknown) => causa);

    expect((erro as ErroDoJuiz).message).toBe('o juiz respondeu 502');
  });

  it('rede fora vira erro com status 0', async () => {
    const fetch = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof globalThis.fetch;

    const erro = await criarClienteDoJuiz({ baseUrl: 'http://api', fetch })
      .linguagens()
      .catch((causa: unknown) => causa);

    expect((erro as ErroDoJuiz).status).toBe(0);
  });
});

describe('estado da submissão', () => {
  it('vai de ocioso a carregando a pronto', async () => {
    const { fetch } = fetchFalso(aceito);
    const submissao = criarSubmissao(criarClienteDoJuiz({ baseUrl: 'http://api', fetch }));

    const fases: string[] = [];
    submissao.observar((estado) => fases.push(estado.fase));

    expect(submissao.estado.fase).toBe('ocioso');
    await submissao.enviar({ desafioId: 'duas-somas', linguagem: 'python', codigo: 'print(1)' });

    expect(fases).toEqual(['carregando', 'pronto']);
    expect(submissao.estado).toEqual({ fase: 'pronto', resultado: aceito });
  });

  it('falha do juiz vira estado de erro com a mensagem', async () => {
    const { fetch } = fetchFalso({ detail: 'o motor de execução não respondeu' }, 502);
    const submissao = criarSubmissao(criarClienteDoJuiz({ baseUrl: 'http://api', fetch }));

    await submissao.enviar({ desafioId: 'duas-somas', linguagem: 'java', codigo: 'class Main {}' });

    expect(submissao.estado).toEqual({
      fase: 'erro',
      mensagem: 'o motor de execução não respondeu',
    });
  });

  it('a resposta velha não escreve por cima da nova', async () => {
    // Duas submissões no ar; a primeira volta depois da segunda. Sem o
    // contador, a tela mostraria o veredito do código já corrigido.
    // `!` em vez de `| null`: a atribuição acontece dentro do mock, e a análise
    // de fluxo do TypeScript não enxerga escrita feita dentro de closure — ela
    // mantém o tipo estreitado em `null` no ponto de uso, e `libera?.()` vira
    // `never`. A asserção de atribuição definida é a forma idiomática aqui.
    let libera!: (r: Response) => void;

    const fetch = vi
      .fn()
      .mockImplementationOnce(() => new Promise<Response>((resolver) => { libera = resolver; }))
      .mockImplementationOnce(
        async () =>
          new Response(JSON.stringify({ ...aceito, veredito: 'aceito' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ) as unknown as typeof globalThis.fetch;

    const submissao = criarSubmissao(criarClienteDoJuiz({ baseUrl: 'http://api', fetch }));

    const primeira = submissao.enviar({ desafioId: 'duas-somas', linguagem: 'c', codigo: 'velho' });
    const segunda = submissao.enviar({ desafioId: 'duas-somas', linguagem: 'c', codigo: 'novo' });

    await segunda;
    expect(submissao.estado.fase).toBe('pronto');

    libera(
      new Response(JSON.stringify({ ...aceito, veredito: 'resposta-errada' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    await primeira;

    expect(submissao.estado).toEqual({ fase: 'pronto', resultado: aceito });
  });

  it('limpar volta a ocioso e desliga quem está no ar', async () => {
    const { fetch } = fetchFalso(aceito);
    const submissao = criarSubmissao(criarClienteDoJuiz({ baseUrl: 'http://api', fetch }));

    const enviando = submissao.enviar({ desafioId: 'duas-somas', linguagem: 'python', codigo: 'print(1)' });
    submissao.limpar();
    await enviando;

    expect(submissao.estado.fase).toBe('ocioso');
  });

  it('desinscrever para de notificar', async () => {
    const { fetch } = fetchFalso(aceito);
    const submissao = criarSubmissao(criarClienteDoJuiz({ baseUrl: 'http://api', fetch }));

    const vistos: string[] = [];
    const parar = submissao.observar((estado) => vistos.push(estado.fase));
    parar();

    await submissao.enviar({ desafioId: 'duas-somas', linguagem: 'python', codigo: 'print(1)' });

    expect(vistos).toEqual([]);
  });
});

describe('desafios de função e caça', () => {
  it('submeterDesafio manda só o código, para o desafio certo', async () => {
    const { fetch, chamadas } = fetchFalso(aceito);
    const juiz = criarClienteDoJuiz({ baseUrl: 'http://api/', fetch });

    const resultado = await juiz.submeterDesafio('duas-somas', 'function f(){}');

    expect(resultado).toEqual(aceito);
    expect(chamadas[0]?.url).toBe('http://api/desafios/duas-somas/submissoes');
    expect(chamadas[0]?.init?.method).toBe('POST');
    expect(JSON.parse(String(chamadas[0]?.init?.body))).toEqual({ codigo: 'function f(){}' });
  });

  it('com linguagem, submeter e rodar levam a linguagem e usam rotas diferentes', async () => {
    const { fetch, chamadas } = fetchFalso(aceito);
    const juiz = criarClienteDoJuiz({ baseUrl: 'http://api', fetch });

    await juiz.submeterDesafio('duas-somas', 'def f(): pass', { linguagem: 'python' });
    await juiz.rodarDesafio('duas-somas', 'int f();', { linguagem: 'c' });

    expect(chamadas[0]?.url).toBe('http://api/desafios/duas-somas/submissoes');
    expect(JSON.parse(String(chamadas[0]?.init?.body))).toEqual({ codigo: 'def f(): pass', linguagem: 'python' });
    expect(chamadas[1]?.url).toBe('http://api/desafios/duas-somas/execucoes');
    expect(JSON.parse(String(chamadas[1]?.init?.body))).toEqual({ codigo: 'int f();', linguagem: 'c' });
  });

  it('corrigirCaca usa a rota de correções', async () => {
    const { fetch, chamadas } = fetchFalso(aceito);
    const juiz = criarClienteDoJuiz({ baseUrl: 'http://api', fetch });

    await juiz.corrigirCaca('caca-moedas', 'x');

    expect(chamadas[0]?.url).toBe('http://api/cacas/caca-moedas/correcoes');
  });

  it('solucao e correto são GET e escapam o id', async () => {
    const { fetch, chamadas } = fetchFalso({ id: 'a b', codigo: 'c' });
    const juiz = criarClienteDoJuiz({ baseUrl: 'http://api', fetch });

    expect(await juiz.solucao('a b')).toEqual({ id: 'a b', codigo: 'c' });
    await juiz.correto('a b');

    expect(chamadas[0]?.url).toBe('http://api/desafios/a%20b/solucao');
    expect(chamadas[1]?.url).toBe('http://api/cacas/a%20b/correto');
    expect(chamadas.every((c) => c.init?.method === 'GET')).toBe(true);
  });

  it('id desconhecido vira ErroDoJuiz com o status', async () => {
    const { fetch } = fetchFalso({ detail: 'desafio desconhecido' }, 404);
    const juiz = criarClienteDoJuiz({ baseUrl: 'http://api', fetch });

    await expect(juiz.solucao('nao-existe')).rejects.toMatchObject({
      name: 'ErroDoJuiz',
      status: 404,
    });
  });
});
