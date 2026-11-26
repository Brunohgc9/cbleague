using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

using CBLeague.Api.Juiz;

using Xunit;

namespace CBLeague.Api.Testes;

/// <summary>
/// A prova de que o juiz julga de verdade nas seis linguagens: cada desafio do
/// catálogo, resolvido em C, C++, C#, Java e Python (<c>Gabaritos/</c>), é
/// submetido pela porta do browser e tem que voltar <c>aceito</c> em todos os
/// casos, ocultos inclusive. JavaScript já é coberto pelas soluções de
/// referência do próprio catálogo.
///
/// Foi este teste que mostrou, na primeira vez que rodou contra um Piston real,
/// três coisas que nenhum teste de unidade mostraria: o C# não compilava no
/// teto padrão de 10 s, o Java estourava o teto de CPU da execução porque
/// compila dentro dela, e o launcher do Java escolhia a classe errada como
/// principal.
///
/// Liga com a API e o motor de pé: <c>CBLEAGUE_API=http://localhost:8080 dotnet test apps/api</c>.
/// </summary>
public sealed class GabaritosNasCincoLinguagensTestes
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower) },
    };

    private static readonly Dictionary<string, string> Extensoes = new()
    {
        ["python"] = "py",
        ["c"] = "c",
        ["cpp"] = "cpp",
        ["csharp"] = "cs",
        ["java"] = "java",
    };

    public static TheoryData<string, string> Combinacoes()
    {
        var dados = new TheoryData<string, string>();
        foreach (var desafio in new CatalogoDeFuncoes().Desafios.Select(d => d.Id).Order(StringComparer.Ordinal))
        {
            foreach (var linguagem in Extensoes.Keys)
            {
                dados.Add(desafio, linguagem);
            }
        }

        return dados;
    }

    [Fact]
    public void Existe_um_gabarito_para_cada_desafio_em_cada_linguagem()
    {
        foreach (var desafio in new CatalogoDeFuncoes().Desafios)
        {
            foreach (var extensao in Extensoes.Values)
            {
                Assert.True(File.Exists(Caminho(desafio.Id, extensao)), $"falta Gabaritos/{desafio.Id}.{extensao}");
            }
        }
    }

    [TeoriaComCompose]
    [MemberData(nameof(Combinacoes))]
    public async Task O_gabarito_e_aceito_em_todos_os_casos(string desafio, string linguagem)
    {
        using var api = new HttpClient { BaseAddress = new Uri(ComposeDePe.Url!), Timeout = TimeSpan.FromMinutes(2) };
        var codigo = await File.ReadAllTextAsync(Caminho(desafio, Extensoes[linguagem]));

        var resposta = await api.PostAsJsonAsync($"/desafios/{desafio}/submissoes", new PedidoDeFuncao(codigo, linguagem), Json);
        resposta.EnsureSuccessStatusCode();
        var r = (await resposta.Content.ReadFromJsonAsync<ResultadoDaSubmissao>(Json))!;

        var falhas = r.Casos.Where(c => c.Veredito is not Veredito.Aceito).Select(c => $"#{c.Indice} {c.Veredito}: {c.Detalhe}");
        Assert.True(r.Veredito is Veredito.Aceito, $"{desafio} em {linguagem}: {string.Join(" | ", falhas)}");
        Assert.Equal(r.Total, r.Aprovados);
    }

    private static string Caminho(string desafio, string extensao) =>
        Path.Combine(AppContext.BaseDirectory, "Gabaritos", $"{desafio}.{extensao}");
}
