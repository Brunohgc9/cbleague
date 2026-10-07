using System.Text.Json.Serialization;

namespace CBLeague.Api.Juiz;

/// <summary>
/// O corpo de <c>POST /api/v2/execute</c> do Piston.
///
/// Os nomes vêm anotados um a um em vez de confiar numa política de nomes
/// porque este é um contrato de terceiro: <c>compile_timeout</c> é
/// <c>compile_timeout</c> para sempre, e uma política global aplicada por engano
/// à serialização da nossa própria API renomearia isto em silêncio — e um campo
/// com nome errado no Piston não dá erro, ele cai no padrão. Um limite que o
/// juiz acha que aplicou e não aplicou é pior que não ter limite.
/// </summary>
internal sealed record PedidoAoPiston
{
    [JsonPropertyName("language")]
    public required string Language { get; init; }

    [JsonPropertyName("version")]
    public required string Version { get; init; }

    [JsonPropertyName("files")]
    public required IReadOnlyList<ArquivoDoPiston> Files { get; init; }

    [JsonPropertyName("stdin")]
    public required string Stdin { get; init; }

    [JsonPropertyName("compile_timeout")]
    public required int CompileTimeout { get; init; }

    [JsonPropertyName("run_timeout")]
    public required int RunTimeout { get; init; }

    /// <summary>Em bytes. <c>-1</c> desliga; nós nunca desligamos.</summary>
    [JsonPropertyName("compile_memory_limit")]
    public required long CompileMemoryLimit { get; init; }

    [JsonPropertyName("run_memory_limit")]
    public required long RunMemoryLimit { get; init; }
}

internal sealed record ArquivoDoPiston
{
    [JsonPropertyName("name")]
    public required string Name { get; init; }

    [JsonPropertyName("content")]
    public required string Content { get; init; }
}

/// <summary>
/// Um estágio do Piston — compilação ou execução.
///
/// Tudo é anulável porque tudo pode faltar: linguagem interpretada não tem
/// estágio de compilação, e <c>signal</c> só existe quando o processo morreu
/// por sinal. Fingir não-nulo aqui é assinar um <c>NullReferenceException</c>
/// no meio de uma submissão.
/// </summary>
public sealed record EstagioDoPiston
{
    [JsonPropertyName("stdout")]
    public string? Stdout { get; init; }

    [JsonPropertyName("stderr")]
    public string? Stderr { get; init; }

    [JsonPropertyName("code")]
    public int? Code { get; init; }

    [JsonPropertyName("signal")]
    public string? Signal { get; init; }
}

/// <summary>A resposta do Piston para uma execução.</summary>
public sealed record RespostaDoPiston
{
    [JsonPropertyName("language")]
    public string? Language { get; init; }

    [JsonPropertyName("version")]
    public string? Version { get; init; }

    [JsonPropertyName("compile")]
    public EstagioDoPiston? Compile { get; init; }

    [JsonPropertyName("run")]
    public EstagioDoPiston? Run { get; init; }

    /// <summary>
    /// Preenchido quando o Piston recusa o pedido (runtime inexistente, fila
    /// cheia). Não é veredito sobre o código do aluno — é falha nossa, e o
    /// cliente transforma isso em exceção em vez de "erro-de-execucao".
    /// </summary>
    [JsonPropertyName("message")]
    public string? Message { get; init; }
}
