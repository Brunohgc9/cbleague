using System.Net;
using System.Text;
using System.Text.Json;

using CBLeague.Api.Juiz;

using Microsoft.Extensions.Options;

using Xunit;

namespace CBLeague.Api.Testes;

/// <summary>
/// Prova que os limites configurados chegam ao motor.
///
/// Isto não é zelo: um campo com nome errado no corpo do Piston não dá erro —
/// ele é ignorado e o motor cai no padrão dele. O juiz acharia que aplicou
/// 3 segundos e teria aplicado o que o motor quisesse. O único jeito de saber é
/// ler o JSON que saiu pela rede, que é exatamente o que este teste faz.
/// </summary>
public sealed class ClienteDePistonTestes
{
    private sealed class EspiaoHttp(Func<HttpRequestMessage, HttpResponseMessage> responder) : HttpMessageHandler
    {
        public string CorpoEnviado { get; private set; } = string.Empty;
        public Uri? Destino { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage pedido, CancellationToken ct)
        {
            CorpoEnviado = pedido.Content is null ? string.Empty : await pedido.Content.ReadAsStringAsync(ct);
            Destino = pedido.RequestUri;
            return responder(pedido);
        }
    }

    private static readonly LimitesDoJuiz Limites = new()
    {
        UrlDoPiston = "http://piston:2000",
        TempoDeParedeMs = 1_234,
        TempoDeCompilacaoMs = 9_876,
        MemoriaMaximaKb = 1_024,
    };

    private static (ClienteDePiston Cliente, EspiaoHttp Espiao) Montar(string corpo, HttpStatusCode status = HttpStatusCode.OK)
    {
        var espiao = new EspiaoHttp(_ => new HttpResponseMessage(status)
        {
            Content = new StringContent(corpo, Encoding.UTF8, "application/json"),
        });

        var http = new HttpClient(espiao) { BaseAddress = new Uri(Limites.UrlDoPiston) };
        return (new ClienteDePiston(http, Options.Create(Limites)), espiao);
    }

    private static readonly Linguagem Java = new("java", "Java", "java", "15.0.2", "Main.java", Visualizavel: false);

    [Fact]
    public async Task Os_limites_configurados_viajam_no_corpo_do_pedido()
    {
        var (cliente, espiao) = Montar("""{"run":{"stdout":"ok\n","stderr":"","code":0}}""");

        await cliente.ExecutarAsync(Java, "class Main {}", "5\n", default);

        using var enviado = JsonDocument.Parse(espiao.CorpoEnviado);
        var raiz = enviado.RootElement;

        Assert.Equal("/api/v2/execute", espiao.Destino?.AbsolutePath);
        Assert.Equal(1_234, raiz.GetProperty("run_timeout").GetInt32());
        Assert.Equal(9_876, raiz.GetProperty("compile_timeout").GetInt32());
        // KiB na configuração, bytes no motor.
        Assert.Equal(1_024L * 1024, raiz.GetProperty("run_memory_limit").GetInt64());
        Assert.Equal(1_024L * 1024, raiz.GetProperty("compile_memory_limit").GetInt64());
    }

    [Fact]
    public async Task O_nome_do_runtime_e_do_arquivo_sao_os_do_catalogo_e_nao_os_nossos()
    {
        var cpp = new Linguagem("cpp", "C++", "c++", "10.2.0", "main.cpp", Visualizavel: false);
        var (cliente, espiao) = Montar("""{"run":{"stdout":"","stderr":"","code":0}}""");

        await cliente.ExecutarAsync(cpp, "int main(){}", "", default);

        using var enviado = JsonDocument.Parse(espiao.CorpoEnviado);
        Assert.Equal("c++", enviado.RootElement.GetProperty("language").GetString());
        Assert.Equal("10.2.0", enviado.RootElement.GetProperty("version").GetString());
        Assert.Equal("main.cpp", enviado.RootElement.GetProperty("files")[0].GetProperty("name").GetString());
    }

    [Fact]
    public async Task Entrada_do_caso_vai_como_stdin()
    {
        var (cliente, espiao) = Montar("""{"run":{"stdout":"","stderr":"","code":0}}""");

        await cliente.ExecutarAsync(Java, "class Main {}", "2 7 11 15\n9\n", default);

        using var enviado = JsonDocument.Parse(espiao.CorpoEnviado);
        Assert.Equal("2 7 11 15\n9\n", enviado.RootElement.GetProperty("stdin").GetString());
    }

    [Fact]
    public async Task Motor_fora_do_ar_vira_excecao_de_infraestrutura_e_nao_veredito()
    {
        var (cliente, _) = Montar("piston caiu", HttpStatusCode.ServiceUnavailable);

        var erro = await Assert.ThrowsAsync<MotorIndisponivelException>(
            () => cliente.ExecutarAsync(Java, "class Main {}", "", default));

        Assert.Contains("503", erro.Message);
    }

    [Fact]
    public async Task Recusa_do_motor_nao_e_erro_do_aluno()
    {
        // O Piston devolve 200 com `message` quando o runtime pedido não existe.
        // Tratar isso como "erro-de-execucao" reprovaria o aluno por uma falha
        // de provisionamento nossa.
        var (cliente, _) = Montar("""{"message":"csharp.net-9.9.9 runtime is unknown"}""");

        await Assert.ThrowsAsync<MotorIndisponivelException>(
            () => cliente.ExecutarAsync(Java, "class Main {}", "", default));
    }
}
