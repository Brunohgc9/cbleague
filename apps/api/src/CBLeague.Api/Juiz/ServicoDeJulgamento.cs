using System.Diagnostics;
using System.Text;

using Microsoft.Extensions.Options;

namespace CBLeague.Api.Juiz;

/// <summary>
/// Julga uma submissão: valida, manda caso a caso para o motor, traduz.
///
/// O que ele deliberadamente <strong>não</strong> faz: paralelizar os casos.
/// Rodar dois casos ao mesmo tempo faria os dois disputarem o mesmo núcleo
/// dentro do <c>isolate</c>, e o tempo medido de cada um passaria a depender do
/// outro — o mesmo código daria tempos diferentes a cada submissão. Num juiz que
/// reprova por tempo, medida instável é veredito instável.
/// </summary>
public sealed class ServicoDeJulgamento(
    IClienteDePiston motor,
    CatalogoDeLinguagens linguagens,
    CatalogoDeDesafios desafios,
    IOptions<LimitesDoJuiz> limites)
{
    private readonly LimitesDoJuiz _limites = limites.Value;

    public async Task<ResultadoDaSubmissao> JulgarAsync(PedidoDeSubmissao pedido, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(pedido);

        var linguagem = linguagens.Buscar(pedido.Linguagem)
            ?? throw new PedidoInvalidoException(
                "linguagem",
                $"linguagem desconhecida: '{pedido.Linguagem}'. Aceitas: {string.Join(", ", linguagens.Todas.Select(l => l.Id))}");

        var desafio = desafios.Buscar(pedido.DesafioId)
            ?? throw new PedidoInvalidoException("desafioId", $"desafio desconhecido: '{pedido.DesafioId}'");

        var codigo = pedido.Codigo ?? string.Empty;

        if (string.IsNullOrWhiteSpace(codigo))
        {
            throw new PedidoInvalidoException("codigo", "o código está vazio");
        }

        var bytes = Encoding.UTF8.GetByteCount(codigo);
        if (bytes > _limites.CodigoMaximoBytes)
        {
            // Barrado aqui, antes de acordar contêiner nenhum.
            throw new PedidoInvalidoException(
                "codigo",
                $"o código tem {bytes} bytes e o limite é {_limites.CodigoMaximoBytes}");
        }

        return await JulgarCasosAsync(desafio, linguagem, codigo, ConferirTexto, ct);
    }

    /// <summary>
    /// Julga uma função JavaScript contra os casos do desafio — inclusive os
    /// ocultos, que só existem aqui. O código do aluno ganha um cabeçalho de
    /// leitura de argumentos e um rodapé que imprime o retorno atrás de um
    /// marcador sorteado (ver <see cref="HarnessDeJavaScript"/>).
    /// </summary>
    public async Task<ResultadoDaSubmissao> JulgarFuncaoAsync(
        DesafioDeFuncao desafio,
        string? codigo,
        CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(desafio);

        var fonte = codigo ?? string.Empty;

        if (string.IsNullOrWhiteSpace(fonte))
        {
            throw new PedidoInvalidoException("codigo", "o código está vazio");
        }

        var bytes = Encoding.UTF8.GetByteCount(fonte);
        if (bytes > _limites.CodigoMaximoBytes)
        {
            throw new PedidoInvalidoException(
                "codigo",
                $"o código tem {bytes} bytes e o limite é {_limites.CodigoMaximoBytes}");
        }

        var linguagem = linguagens.Buscar(HarnessDeJavaScript.LinguagemId)
            ?? throw new InvalidOperationException("o catálogo não tem javascript");

        var marcador = HarnessDeJavaScript.NovoMarcador();
        var programa = HarnessDeJavaScript.Montar(fonte, desafio.Funcao, marcador);

        return await JulgarCasosAsync(
            desafio.Julgavel,
            linguagem,
            programa,
            (caso, saida) => HarnessDeJavaScript.Conferir(saida, marcador, caso.Esperado, desafio.Comparador),
            ct);
    }

    private static (bool Confere, string Obtido) ConferirTexto(CasoDeTeste caso, string saida)
    {
        var obtido = TradutorDeVeredito.Normalizar(saida);
        return (TradutorDeVeredito.Normalizar(caso.Esperado) == obtido, obtido);
    }

    private async Task<ResultadoDaSubmissao> JulgarCasosAsync(
        Desafio desafio,
        Linguagem linguagem,
        string codigo,
        Func<CasoDeTeste, string, (bool Confere, string Obtido)> conferir,
        CancellationToken ct)
    {
        var julgados = new List<CasoJulgado>(desafio.Casos.Count);
        var orcamento = Stopwatch.StartNew();

        for (var i = 0; i < desafio.Casos.Count; i++)
        {
            var caso = desafio.Casos[i];

            if (orcamento.ElapsedMilliseconds >= _limites.OrcamentoDaSubmissaoMs)
            {
                // O que sobrou não roda. Marcar como tempo-excedido em vez de
                // omitir mantém a contagem `aprovados/total` verdadeira — um
                // total que encolhe quando a submissão é lenta mentiria a
                // porcentagem na tela.
                julgados.Add(NaoRodou(i, caso, $"o orçamento de {_limites.OrcamentoDaSubmissaoMs} ms da submissão acabou"));
                continue;
            }

            var execucao = await motor.ExecutarAsync(linguagem, codigo, caso.Entrada, ct);
            var julgamento = TradutorDeVeredito.Traduzir(
                execucao.Resposta,
                saida => conferir(caso, saida),
                execucao.TempoDeParedeMs,
                _limites);

            julgados.Add(Montar(i, caso, julgamento, execucao.TempoDeParedeMs));

            if (julgamento.Veredito is Veredito.ErroDeCompilacao)
            {
                // O código é o mesmo nos cinco casos. Recompilar quatro vezes
                // para ouvir o mesmo erro do compilador é queimar a fila do
                // motor para não dizer nada de novo.
                for (var resto = i + 1; resto < desafio.Casos.Count; resto++)
                {
                    julgados.Add(Montar(
                        resto,
                        desafio.Casos[resto],
                        julgamento with { Detalhe = "o código não compila" },
                        TempoMs: 0));
                }

                break;
            }
        }

        var aprovados = julgados.Count(c => c.Veredito is Veredito.Aceito);
        var geral = julgados.FirstOrDefault(c => c.Veredito is not Veredito.Aceito)?.Veredito ?? Veredito.Aceito;

        return new ResultadoDaSubmissao(
            desafio.Id,
            linguagem.Id,
            linguagem.Versao,
            geral,
            aprovados,
            julgados.Count,
            (int)orcamento.ElapsedMilliseconds,
            julgados);
    }

    /// <summary>
    /// Monta o DTO escondendo o que precisa ser escondido.
    ///
    /// Num caso oculto some a entrada, o esperado <em>e o obtido</em>. O obtido
    /// costuma ser esquecido e é justamente o mais perigoso: com ele em mãos dá
    /// para reconstruir a entrada por tentativa, submissão após submissão.
    /// </summary>
    private static CasoJulgado Montar(int indice, CasoDeTeste caso, JulgamentoDoCaso julgamento, int TempoMs) =>
        new(
            Indice: indice,
            Oculto: caso.Oculto,
            Veredito: julgamento.Veredito,
            TempoMs: TempoMs,
            MemoriaKb: null,
            Entrada: caso.Oculto ? null : caso.Entrada,
            Esperado: caso.Oculto ? null : TradutorDeVeredito.Normalizar(caso.Esperado),
            Obtido: caso.Oculto ? null : julgamento.Obtido,
            Detalhe: julgamento.Detalhe);

    private static CasoJulgado NaoRodou(int indice, CasoDeTeste caso, string motivo) =>
        Montar(indice, caso, new JulgamentoDoCaso(Veredito.TempoExcedido, string.Empty, motivo), TempoMs: 0);
}
