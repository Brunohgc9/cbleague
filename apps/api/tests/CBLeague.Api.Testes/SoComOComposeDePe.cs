using Xunit;

namespace CBLeague.Api.Testes;

/// <summary>
/// Marca um teste que só roda com o compose de pé.
///
/// Existe em vez de <c>Xunit.SkippableFact</c> — que faria exatamente isto —
/// porque o contrato cobra justificativa por dependência nova, e não há
/// justificativa: o pacote inteiro resolve um problema que aqui cabe em quinze
/// linhas. O xunit lê <c>Skip</c> na descoberta, então basta preenchê-lo no
/// construtor.
///
/// O efeito prático é o que importa: sem a variável de ambiente, o teste aparece
/// no relatório como <em>pulado, com o motivo escrito</em>. Um teste excluído
/// por categoria simplesmente sumiria, e o que some é o que ninguém lembra de
/// rodar.
/// </summary>
public static class ComposeDePe
{
    public const string Variavel = "CBLEAGUE_API";

    public static string? Url => Environment.GetEnvironmentVariable(Variavel);

    public static string? MotivoParaPular => string.IsNullOrWhiteSpace(Url)
        ? $"suba `docker compose -f infra/docker-compose.yml up -d` e defina {Variavel}=http://localhost:8080"
        : null;
}

public sealed class FatoComComposeAttribute : FactAttribute
{
    public FatoComComposeAttribute()
    {
        if (ComposeDePe.MotivoParaPular is { } motivo)
        {
            Skip = motivo;
        }
    }
}

public sealed class TeoriaComComposeAttribute : TheoryAttribute
{
    public TeoriaComComposeAttribute()
    {
        if (ComposeDePe.MotivoParaPular is { } motivo)
        {
            Skip = motivo;
        }
    }
}
