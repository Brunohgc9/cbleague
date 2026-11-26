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
    /// Julga a função do aluno contra os casos do desafio — inclusive os
    /// ocultos, que só existem aqui.
    ///
    /// JavaScript vai um caso por pedido ao motor, com os argumentos no stdin
    /// (<see cref="HarnessDeJavaScript"/>). As outras cinco vão num pedido só,
    /// com todos os casos dentro do programa (<see cref="HarnessEmLote"/>): o
    /// motor não guarda compilação, e o C# leva ~10 s para compilar.
    /// </summary>
    /// <param name="linguagemId"><c>null</c> é JavaScript — o que o cliente antigo mandava sem dizer.</param>
    /// <param name="apenasVisiveis">
    /// O "rodar" da tela: só os exemplos do enunciado. Em JavaScript ele roda no
    /// browser; nas outras linguagens não há como, e é este caminho.
    /// </param>
    public async Task<ResultadoDaSubmissao> JulgarFuncaoAsync(
        DesafioDeFuncao desafio,
        string? linguagemId,
        string? codigo,
        bool apenasVisiveis,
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

        var id = string.IsNullOrWhiteSpace(linguagemId) ? HarnessDeJavaScript.LinguagemId : linguagemId;
        var linguagem = linguagens.Buscar(id)
            ?? throw new PedidoInvalidoException(
                "linguagem",
                $"linguagem desconhecida: '{id}'. Aceitas: {string.Join(", ", linguagens.Todas.Select(l => l.Id))}");

        var julgavel = apenasVisiveis
            ? desafio.Julgavel with { Casos = desafio.Julgavel.Casos.Where(c => !c.Oculto).ToArray() }
            : desafio.Julgavel;

        var marcador = HarnessDeJavaScript.NovoMarcador();

        if (linguagem.Id == HarnessDeJavaScript.LinguagemId)
        {
            var programa = HarnessDeJavaScript.Montar(fonte, desafio.Funcao, marcador);

            return await JulgarCasosAsync(
                julgavel,
                linguagem,
                programa,
                (caso, saida) => HarnessDeJavaScript.Conferir(saida, marcador, caso.Esperado, desafio.Comparador),
                ct);
        }

        if (desafio.Assinatura is not { } assinatura || !HarnessEmLote.Atende(linguagem.Id))
        {
            throw new PedidoInvalidoException("linguagem", $"'{desafio.Id}' só é julgado em JavaScript");
        }

        return await JulgarEmLoteAsync(julgavel, linguagem, fonte, assinatura, desafio.Comparador, marcador, ct);
    }

    private async Task<ResultadoDaSubmissao> JulgarEmLoteAsync(
        Desafio desafio,
        Linguagem linguagem,
        string fonte,
        Assinatura assinatura,
        Comparador comparador,
        string marcador,
        CancellationToken ct)
    {
        var relogio = Stopwatch.StartNew();
        var argumentos = desafio.Casos
            .Select(c => System.Text.Json.JsonDocument.Parse(c.Entrada).RootElement.Clone())
            .ToArray();
        var programa = HarnessEmLote.Montar(linguagem.Id, fonte, assinatura, argumentos, marcador);

        var execucao = await motor.ExecutarAsync(linguagem, programa.Codigo, programa.Entrada, ct);
        var julgamentos = JulgamentoEmLote.Traduzir(
            execucao.Resposta, desafio.Casos, marcador, comparador, _limites, linguagem.TempoDeExecucaoMs);

        var julgados = julgamentos
            .Select((j, i) => Montar(i, desafio.Casos[i], j.Julgamento, j.TempoMs))
            .ToArray();

        return Resultado(desafio, linguagem, julgados, (int)relogio.ElapsedMilliseconds);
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

        return Resultado(desafio, linguagem, julgados, (int)orcamento.ElapsedMilliseconds);
    }

    private static ResultadoDaSubmissao Resultado(
        Desafio desafio,
        Linguagem linguagem,
        IReadOnlyList<CasoJulgado> julgados,
        int tempoMs)
    {
        var aprovados = julgados.Count(c => c.Veredito is Veredito.Aceito);
        var geral = julgados.FirstOrDefault(c => c.Veredito is not Veredito.Aceito)?.Veredito ?? Veredito.Aceito;

        return new ResultadoDaSubmissao(
            desafio.Id,
            linguagem.Id,
            linguagem.Versao,
            geral,
            aprovados,
            julgados.Count,
            tempoMs,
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
            Detalhe: caso.Oculto && julgamento.Veredito is Veredito.ErroDeExecucao
                ? DetalheOculto
                : julgamento.Detalhe);

    /// <summary>
    /// O stderr e a mensagem da exceção são escritos pelo código do aluno — e
    /// o código do aluno tem os argumentos do caso em mãos. Devolver o detalhe
    /// de um caso oculto é deixar <c>throw new Exception(entrada)</c> ler o
    /// caso oculto pela rede. O veredito continua; o texto, não.
    /// </summary>
    private const string DetalheOculto = "falhou num caso oculto; o detalhe fica escondido para não revelar a entrada";

    private static CasoJulgado NaoRodou(int indice, CasoDeTeste caso, string motivo) =>
        Montar(indice, caso, new JulgamentoDoCaso(Veredito.TempoExcedido, string.Empty, motivo), TempoMs: 0);
}
