using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;

using CBLeague.Api.Juiz;

using Xunit;

namespace CBLeague.Api.Testes;

/// <summary>
/// O teste de integração: HTTP de verdade, API de verdade, Piston de verdade.
///
/// Desligado por padrão; liga com o compose de pé:
///
/// <code>
///   docker compose -f infra/docker-compose.yml up -d --build
///   bash infra/provisionar-piston.sh              # só na primeira vez
///   CBLEAGUE_API=http://localhost:8080 dotnet test apps/api
/// </code>
///
/// Ele entra pela porta do browser em vez de falar direto com o Piston, e isso é
/// de propósito por duas razões. A primeira é que o Piston <em>não tem porta
/// publicada</em> — ele vive numa rede sem saída, e um teste que precisasse
/// alcançá-lo obrigaria a abrir um furo que existiria só para o teste. A segunda
/// é que este é o único teste que exercita o caminho inteiro, serialização
/// incluída: se <c>RespostaErrada</c> parar de virar <c>"resposta-errada"</c> no
/// JSON, os testes de unidade continuam verdes e só este quebra.
/// </summary>
public sealed class JuizDeVerdadeTestes
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower) },
    };

    private static HttpClient Api() =>
        new() { BaseAddress = new Uri(ComposeDePe.Url!), Timeout = TimeSpan.FromMinutes(2) };

    private static async Task<ResultadoDaSubmissao> Submeter(string linguagem, string codigo, string desafio = "duas-somas")
    {
        using var api = Api();
        var resposta = await api.PostAsJsonAsync(
            "/submissoes",
            new PedidoDeSubmissao(desafio, linguagem, codigo),
            Json);

        resposta.EnsureSuccessStatusCode();
        return (await resposta.Content.ReadFromJsonAsync<ResultadoDaSubmissao>(Json))!;
    }

    [FatoComCompose]
    public async Task Linguagens_devolve_as_seis_com_versao()
    {
        using var api = Api();

        var linguagens = await api.GetFromJsonAsync<LinguagemPublica[]>("/linguagens", Json);

        Assert.NotNull(linguagens);
        Assert.Equal(6, linguagens.Length);
        Assert.All(linguagens, l => Assert.False(string.IsNullOrWhiteSpace(l.Versao)));
    }

    // Uma solução certa por linguagem interpretada: prova que o motor roda, que
    // o nome do arquivo bate com o que o runtime espera e que a normalização de
    // saída aguenta dois jeitos diferentes de imprimir a mesma linha.
    [TeoriaComCompose]
    [InlineData("python", """
                          nums = [int(x) for x in input().split()]
                          alvo = int(input())
                          visto = {}
                          for i, n in enumerate(nums):
                              if alvo - n in visto:
                                  print(visto[alvo - n], i)
                                  break
                              visto[n] = i
                          """)]
    [InlineData("javascript", """
                              const linhas = require('fs').readFileSync(0, 'utf8').split('\n');
                              const nums = linhas[0].trim().split(/\s+/).map(Number);
                              const alvo = Number(linhas[1]);
                              const visto = new Map();
                              for (let i = 0; i < nums.length; i++) {
                                if (visto.has(alvo - nums[i])) { console.log(visto.get(alvo - nums[i]), i); break; }
                                visto.set(nums[i], i);
                              }
                              """)]
    public async Task Uma_solucao_certa_e_aceita(string linguagem, string codigo)
    {
        var resultado = await Submeter(linguagem, codigo);

        Assert.Equal(Veredito.Aceito, resultado.Veredito);
        Assert.Equal(resultado.Total, resultado.Aprovados);
    }

    [FatoComCompose]
    public async Task Laco_infinito_e_tempo_excedido()
    {
        Assert.Equal(Veredito.TempoExcedido, (await Submeter("python", "while True: pass")).Veredito);
    }

    [FatoComCompose]
    public async Task Codigo_que_nao_compila_e_erro_de_compilacao()
    {
        Assert.Equal(Veredito.ErroDeCompilacao, (await Submeter("cpp", "int main() { return 0 }")).Veredito);
    }

    [FatoComCompose]
    public async Task O_codigo_do_aluno_nao_alcanca_a_internet()
    {
        // A prova da rede sem gateway. Se este teste passar a devolver "aceito"
        // ou "resposta-errada", alguém tirou o `internal: true` do compose e o
        // juiz virou um proxy aberto com nosso IP.
        var resultado = await Submeter("python", """
            import urllib.request
            print(urllib.request.urlopen('http://example.com', timeout=5).status)
            """);

        Assert.NotEqual(Veredito.Aceito, resultado.Veredito);
        Assert.True(
            resultado.Veredito is Veredito.ErroDeExecucao or Veredito.TempoExcedido,
            $"esperava falha de rede, veio {resultado.Veredito}");
    }

    [FatoComCompose]
    public async Task Linguagem_desconhecida_e_400()
    {
        using var api = Api();

        var resposta = await api.PostAsJsonAsync(
            "/submissoes",
            new PedidoDeSubmissao("duas-somas", "cobol", "IDENTIFICATION DIVISION."),
            Json);

        Assert.Equal(System.Net.HttpStatusCode.BadRequest, resposta.StatusCode);
    }
}
