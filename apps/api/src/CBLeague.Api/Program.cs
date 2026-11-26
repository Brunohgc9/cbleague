using System.Text.Json;
using System.Text.Json.Serialization;

using CBLeague.Api.Juiz;

using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<LimitesDoJuiz>(builder.Configuration.GetSection(LimitesDoJuiz.Secao));

builder.Services.AddSingleton<CatalogoDeLinguagens>();
builder.Services.AddSingleton<CatalogoDeDesafios>();
builder.Services.AddSingleton<CatalogoDeFuncoes>();
builder.Services.AddScoped<ServicoDeJulgamento>();
builder.Services.AddSingleton(PoliticaDeGabaritos.DaConfiguracao(builder.Configuration));

// O `HttpClient` tipado é o que amarra o juiz ao motor. O timeout é o dos
// limites mais uma folga: se o Piston respeitar os próprios limites ele
// responde antes; se travar, quem corta é este relógio, e a submissão vira 502
// em vez de segurar uma conexão do browser até o navegador desistir.
builder.Services.AddHttpClient<IClienteDePiston, ClienteDePiston>((servicos, http) =>
{
    var limites = servicos.GetRequiredService<IOptions<LimitesDoJuiz>>().Value;
    // O relógio cobre a linguagem mais lenta de compilar (C#), não o padrão.
    var todas = servicos.GetRequiredService<CatalogoDeLinguagens>().Todas;
    var compilacao = todas.Max(l => l.TempoDeCompilacaoMs ?? limites.TempoDeCompilacaoMs);
    var execucao = todas.Max(l => l.TempoDeExecucaoMs ?? limites.TempoDeParedeMs);
    http.BaseAddress = new Uri(limites.UrlDoPiston);
    http.Timeout = TimeSpan.FromMilliseconds(compilacao + execucao + 5_000);
});

// O browser é o único cliente, e ele vem de outra origem em desenvolvimento
// (Vite na 5173) e possivelmente em produção. A lista fica em configuração
// porque origem liberada é decisão de operação, não de código.
const string PoliticaDoBrowser = "browser";
var origens = builder.Configuration.GetSection("OrigensPermitidas").Get<string[]>()
    ?? ["http://localhost:5173"];

builder.Services.AddCors(opcoes => opcoes.AddPolicy(
    PoliticaDoBrowser,
    politica => politica.WithOrigins(origens).AllowAnyHeader().AllowAnyMethod()));

builder.Services.ConfigureHttpJsonOptions(opcoes =>
{
    opcoes.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    // `RespostaErrada` sai como "resposta-errada". É o contrato combinado com o
    // cliente TypeScript, que declara exatamente essas seis strings.
    opcoes.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.KebabCaseLower));
});

var app = builder.Build();

app.UseCors(PoliticaDoBrowser);

app.MapGet("/saude", () => Results.Ok(new { estado = "vivo" }));

app.MapGet("/linguagens", (CatalogoDeLinguagens catalogo) =>
    Results.Ok(catalogo.Todas
        .Select(l => new LinguagemPublica(l.Id, l.Nome, l.Versao, l.Visualizavel))
        .ToArray()));

app.MapPost("/submissoes", async (
    PedidoDeSubmissao pedido,
    ServicoDeJulgamento juiz,
    ILoggerFactory logs,
    CancellationToken ct) =>
{
    try
    {
        return Results.Ok(await juiz.JulgarAsync(pedido, ct));
    }
    catch (PedidoInvalidoException erro)
    {
        return Results.ValidationProblem(
            new Dictionary<string, string[]> { [erro.Campo] = [erro.Message] },
            title: "submissão inválida");
    }
    catch (MotorIndisponivelException erro)
    {
        // 502 e não 500: quem está fora do ar é o motor, e essa diferença é o
        // que decide se o plantão olha a API ou o contêiner do juiz.
        logs.CreateLogger("Juiz").LogError(erro, "o motor de execução falhou");
        return Results.Problem(
            title: "o juiz está indisponível",
            detail: erro.Message,
            statusCode: StatusCodes.Status502BadGateway);
    }
});

// Desafios de função, nas seis linguagens: o juiz que guarda os casos ocultos.
// `submissoes` julga todos os casos; `execucoes` é o "rodar" da tela — só os
// exemplos do enunciado, com entrada e saída à mostra.
app.MapPost("/desafios/{id}/submissoes", (string id, PedidoDeFuncao pedido, CatalogoDeFuncoes catalogo, ServicoDeJulgamento juiz, ILoggerFactory logs, CancellationToken ct) =>
    JulgarFuncao(catalogo.BuscarDesafio(id), id, "desafio", pedido, apenasVisiveis: false, juiz, logs, ct));

app.MapPost("/desafios/{id}/execucoes", (string id, PedidoDeFuncao pedido, CatalogoDeFuncoes catalogo, ServicoDeJulgamento juiz, ILoggerFactory logs, CancellationToken ct) =>
    JulgarFuncao(catalogo.BuscarDesafio(id), id, "desafio", pedido, apenasVisiveis: true, juiz, logs, ct));

// A correção da caça: o aluno conserta o código com defeito e roda nos casos da caça.
app.MapPost("/cacas/{id}/correcoes", (string id, PedidoDeFuncao pedido, CatalogoDeFuncoes catalogo, ServicoDeJulgamento juiz, ILoggerFactory logs, CancellationToken ct) =>
    JulgarFuncao(catalogo.BuscarCaca(id), id, "caça", pedido, apenasVisiveis: false, juiz, logs, ct));

// Gabaritos. Fechados por padrão (ver `PoliticaDeGabaritos`): a regra de partida
// — só depois do fim, só para quem jogou — espera a sessão de partida do
// servidor (PR04, ADR-015). Responde 403 e não 404 de propósito: a tela precisa
// dizer "fechado", e a existência do recurso não é segredo.
app.MapGet("/desafios/{id}/solucao", (string id, CatalogoDeFuncoes catalogo, PoliticaDeGabaritos politica) =>
    !politica.Aberto ? GabaritoFechado()
    : catalogo.BuscarDesafio(id) is { } d ? Results.Ok(new Gabarito(d.Id, d.Referencia)) : Results.NotFound());

app.MapGet("/cacas/{id}/correto", (string id, CatalogoDeFuncoes catalogo, PoliticaDeGabaritos politica) =>
    !politica.Aberto ? GabaritoFechado()
    : catalogo.BuscarCaca(id) is { } d ? Results.Ok(new Gabarito(d.Id, d.Referencia)) : Results.NotFound());

static IResult GabaritoFechado() => Results.Problem(
    title: "gabarito fechado",
    detail: "a solução de referência só abre numa partida encerrada; neste servidor ela está fechada",
    statusCode: StatusCodes.Status403Forbidden);

static async Task<IResult> JulgarFuncao(
    DesafioDeFuncao? desafio,
    string id,
    string tipo,
    PedidoDeFuncao pedido,
    bool apenasVisiveis,
    ServicoDeJulgamento juiz,
    ILoggerFactory logs,
    CancellationToken ct)
{
    if (desafio is null)
    {
        return Results.NotFound(new { detail = $"{tipo} desconhecido: '{id}'" });
    }

    try
    {
        return Results.Ok(await juiz.JulgarFuncaoAsync(desafio, pedido.Linguagem, pedido.Codigo, apenasVisiveis, ct));
    }
    catch (PedidoInvalidoException erro)
    {
        return Results.ValidationProblem(
            new Dictionary<string, string[]> { [erro.Campo] = [erro.Message] },
            title: "submissão inválida");
    }
    catch (MotorIndisponivelException erro)
    {
        logs.CreateLogger("Juiz").LogError(erro, "o motor de execução falhou");
        return Results.Problem(
            title: "o juiz está indisponível",
            detail: erro.Message,
            statusCode: StatusCodes.Status502BadGateway);
    }
}

app.Run();

/// <summary>
/// Existe só para os testes poderem referenciar o assembly da API.
/// Um `Program` de minimal API é `internal` por padrão.
/// </summary>
public partial class Program;
