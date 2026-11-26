using System.Diagnostics;
using System.Net.Http.Json;
using System.Text.Json;

using Microsoft.Extensions.Options;

namespace CBLeague.Api.Juiz;

/// <summary>Uma execução medida: o que o motor disse, e quanto tempo levou.</summary>
/// <param name="TempoDeParedeMs">
/// Medido aqui, na API, do envio à resposta. É <em>maior</em> que o tempo real
/// do processo — carrega ida e volta HTTP e a fila do motor — e está assim
/// porque o Piston não devolve tempo de CPU nenhum. É honesto chamar isto de
/// teto: serve para detectar estouro e para mostrar ordem de grandeza, não para
/// ranquear duas submissões que diferem em 5 ms.
/// </param>
public sealed record ExecucaoMedida(RespostaDoPiston Resposta, int TempoDeParedeMs);

/// <summary>
/// Erro do motor, não do aluno. Vira 502 na API.
/// </summary>
public sealed class MotorIndisponivelException(string mensagem, Exception? causa = null)
    : Exception(mensagem, causa);

/// <summary>
/// A porta de saída para o motor de execução.
///
/// Existe como interface por um motivo prático: o Piston precisa de
/// <c>isolate</c>, de contêiner privilegiado e de gigabytes de pacotes. Se o
/// teste de tradução de veredito dependesse dele, ninguém rodaria o teste.
/// </summary>
public interface IClienteDePiston
{
    Task<ExecucaoMedida> ExecutarAsync(
        Linguagem linguagem,
        string codigo,
        string entrada,
        CancellationToken ct);
}

/// <summary>
/// O cliente de verdade. É a única coisa nesta aplicação que fala com o motor —
/// e a única coisa que precisaria mudar se trocássemos de motor.
///
/// O que este arquivo <strong>não</strong> tem, de propósito: qualquer forma de
/// iniciar processo. O código do aluno nunca toca o servidor principal
/// (CLAUDE.md). Aqui ele é payload JSON e nada mais.
/// </summary>
public sealed class ClienteDePiston(HttpClient http, IOptions<LimitesDoJuiz> limites) : IClienteDePiston
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    private readonly LimitesDoJuiz _limites = limites.Value;

    public async Task<ExecucaoMedida> ExecutarAsync(
        Linguagem linguagem,
        string codigo,
        string entrada,
        CancellationToken ct)
    {
        var pedido = new PedidoAoPiston
        {
            Language = linguagem.RuntimeNoPiston,
            Version = linguagem.Versao,
            Files = [new ArquivoDoPiston { Name = linguagem.Arquivo, Content = codigo }],
            Stdin = entrada,
            CompileTimeout = linguagem.TempoDeCompilacaoMs ?? _limites.TempoDeCompilacaoMs,
            // CPU e não só parede: o build do C# é paralelo e estoura o teto de
            // CPU padrão do motor antes do de parede. Só vai quando a linguagem
            // pede mais que o padrão — senão o motor recusaria o pedido num
            // contêiner configurado com os valores de fábrica.
            CompileCpuTime = linguagem.TempoDeCompilacaoMs is { } teto ? teto * 3 / 2 : null,
            RunTimeout = linguagem.TempoDeExecucaoMs ?? _limites.TempoDeParedeMs,
            // A JVM compila em várias threads: a CPU passa de 2× a parede.
            RunCpuTime = linguagem.TempoDeExecucaoMs is { } execucao ? execucao * 5 / 2 : null,
            // O Piston fala em bytes; nós falamos em KiB porque é a unidade que
            // todo juiz de competição usa no enunciado.
            CompileMemoryLimit = _limites.MemoriaMaximaKb * 1024,
            RunMemoryLimit = _limites.MemoriaMaximaKb * 1024,
        };

        var relogio = Stopwatch.StartNew();
        HttpResponseMessage resposta;
        try
        {
            resposta = await http.PostAsJsonAsync("/api/v2/execute", pedido, Json, ct);
        }
        catch (Exception erro) when (erro is HttpRequestException or TaskCanceledException && !ct.IsCancellationRequested)
        {
            // `TaskCanceledException` sem cancelamento pedido é timeout do
            // HttpClient — ou seja, o motor engasgou além do que os próprios
            // limites dele permitiriam. Isso é infraestrutura, não veredito.
            throw new MotorIndisponivelException("o motor de execução não respondeu", erro);
        }

        relogio.Stop();

        if (!resposta.IsSuccessStatusCode)
        {
            var corpo = await resposta.Content.ReadAsStringAsync(ct);
            throw new MotorIndisponivelException(
                $"o motor de execução respondeu {(int)resposta.StatusCode}: {Truncar(corpo)}");
        }

        var corpoLido = await resposta.Content.ReadFromJsonAsync<RespostaDoPiston>(Json, ct)
            ?? throw new MotorIndisponivelException("o motor de execução respondeu com corpo vazio");

        if (corpoLido.Message is { Length: > 0 } recusa)
        {
            throw new MotorIndisponivelException($"o motor de execução recusou o pedido: {recusa}");
        }

        return new ExecucaoMedida(corpoLido, (int)relogio.ElapsedMilliseconds);
    }

    private static string Truncar(string texto) =>
        texto.Length <= 200 ? texto : texto[..200] + "…";
}
