using CBLeague.Api.Juiz;

using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

using Xunit;

namespace CBLeague.Api.Testes;

public sealed class PoliticaDeGabaritosTestes
{
    private static PoliticaDeGabaritos Com(params (string, string?)[] pares) =>
        PoliticaDeGabaritos.DaConfiguracao(new ConfigurationBuilder()
            .AddInMemoryCollection(pares.Select(p => new KeyValuePair<string, string?>(p.Item1, p.Item2)))
            .Build());

    [Fact]
    public void Sem_a_chave_o_gabarito_esta_fechado() =>
        Assert.False(Com().Aberto);

    [Theory]
    [InlineData("false")]
    [InlineData("")]
    [InlineData("talvez")]
    public void Valor_que_nao_e_verdadeiro_deixa_fechado(string valor) =>
        Assert.False(Com((PoliticaDeGabaritos.Chave, valor)).Aberto);

    [Fact]
    public void So_a_chave_explicitamente_verdadeira_abre() =>
        Assert.True(Com((PoliticaDeGabaritos.Chave, "true")).Aberto);

    [Fact]
    public void O_catalogo_resolvido_pelo_conteiner_nao_vem_vazio()
    {
        // Mesmo registro do Program.cs. Os outros testes usam `new` e nunca
        // passariam pela escolha de construtor do contêiner.
        using var servicos = new ServiceCollection().AddSingleton<CatalogoDeFuncoes>().BuildServiceProvider();
        var catalogo = servicos.GetRequiredService<CatalogoDeFuncoes>();

        Assert.NotNull(catalogo.BuscarDesafio("duas-somas"));
        Assert.NotNull(catalogo.BuscarCaca("caca-duas-somas"));
    }

    [Fact]
    public void O_appsettings_de_producao_nao_abre_o_gabarito()
    {
        var configuracao = new ConfigurationBuilder()
            .SetBasePath(AppContext.BaseDirectory)
            .AddJsonFile("appsettings.json", optional: false)
            .Build();

        Assert.False(PoliticaDeGabaritos.DaConfiguracao(configuracao).Aberto);
    }
}
