using System.Text.RegularExpressions;

using CBLeague.Api.Juiz;

using Microsoft.Extensions.Options;

using Xunit;

namespace CBLeague.Api.Testes;

public sealed class HarnessDeJavaScriptTestes
{
    private const string Marcador = "@@cb:00000000000000000000000000000000:";

    [Fact]
    public void Marcadores_sao_diferentes_a_cada_submissao()
    {
        var a = HarnessDeJavaScript.NovoMarcador();
        var b = HarnessDeJavaScript.NovoMarcador();

        Assert.NotEqual(a, b);
        Assert.Matches(@"^@@cb:[0-9a-f]{32}:$", a);
    }

    [Fact]
    public void O_programa_montado_carrega_o_codigo_o_marcador_e_nunca_um_esperado()
    {
        var programa = HarnessDeJavaScript.Montar("function soma(a, b) { return a + b; }", "soma", Marcador);

        Assert.StartsWith("function soma(a, b) { return a + b; }", programa);
        Assert.Contains(Marcador, programa);
        Assert.Contains("readFileSync(0", programa);
    }

    [Fact]
    public void Confere_usa_a_ultima_linha_com_o_marcador()
    {
        var saida = $"lixo do aluno\n{Marcador}999\nmais lixo\n{Marcador}42\n";

        var (confere, obtido) = HarnessDeJavaScript.Conferir(saida, Marcador, "42", Comparador.Exato);

        Assert.True(confere);
        Assert.Equal("42", obtido);
    }

    [Fact]
    public void Sem_marcador_nao_ha_resposta()
    {
        var (confere, obtido) = HarnessDeJavaScript.Conferir("42\n", Marcador, "42", Comparador.Exato);

        Assert.False(confere);
        Assert.Equal(string.Empty, obtido);
    }

    [Fact]
    public void Um_marcador_de_outra_submissao_nao_vale()
    {
        var (confere, _) = HarnessDeJavaScript.Conferir(
            "@@cb:ffffffffffffffffffffffffffffffff:42\n", Marcador, "42", Comparador.Exato);

        Assert.False(confere);
    }

    [Theory]
    [InlineData("[1,2,3]", "[1, 2, 3]", true)]            // espaço não importa: igualdade é estrutural
    [InlineData("[1,2,3]", "[3,2,1]", false)]             // Exato respeita a ordem
    [InlineData("{\"a\":1,\"b\":2}", "{\"b\":2,\"a\":1}", true)]
    [InlineData("1", "1.0", true)]
    [InlineData("\"1\"", "1", false)]
    [InlineData("null", "null", true)]
    public void Exato_compara_estrutura_e_nao_texto(string esperado, string obtido, bool iguais) =>
        Assert.Equal(iguais, HarnessDeJavaScript.Iguais(esperado, obtido, Comparador.Exato));

    [Theory]
    [InlineData("[1,2,3]", "[3,2,1]", true)]
    [InlineData("[[1,2],[3]]", "[[3],[2,1]]", true)]      // em profundidade
    [InlineData("[1,2,3]", "[1,2]", false)]
    [InlineData("[1,1,2]", "[1,2,2]", false)]             // multiplicidade conta
    public void Conjunto_ignora_a_ordem_em_qualquer_nivel(string esperado, string obtido, bool iguais) =>
        Assert.Equal(iguais, HarnessDeJavaScript.Iguais(esperado, obtido, Comparador.Conjunto));

    [Fact]
    public void Json_invalido_do_aluno_e_resposta_errada_e_nao_excecao() =>
        Assert.False(HarnessDeJavaScript.Iguais("1", "{nao-e-json", Comparador.Exato));
}

public sealed class JulgamentoDeFuncaoTestes
{
    private static readonly LimitesDoJuiz Limites = new()
    {
        TempoDeParedeMs = 3_000,
        MemoriaMaximaKb = 262_144,
        SaidaMaximaBytes = 65_536,
        CodigoMaximoBytes = 500,
        OrcamentoDaSubmissaoMs = 30_000,
    };

    /// <summary>
    /// Um motor que enxerga o programa montado, extrai o marcador dele e devolve
    /// o que o rodapé devolveria — é o que o Node faria com uma solução correta,
    /// sem precisar do Node.
    /// </summary>
    private sealed class MotorQueResponde(Func<string, string> retorno) : IClienteDePiston
    {
        public List<string> Entradas { get; } = [];

        public Task<ExecucaoMedida> ExecutarAsync(Linguagem linguagem, string codigo, string entrada, CancellationToken ct)
        {
            Entradas.Add(entrada);
            var marcador = Regex.Match(codigo, @"@@cb:[0-9a-f]{32}:").Value;
            var saida = $"\n{marcador}{retorno(entrada)}\n";
            return Task.FromResult(new ExecucaoMedida(MotorFalso.Saida(saida), 5));
        }
    }

    private static ServicoDeJulgamento Juiz(IClienteDePiston motor) =>
        new(
            motor,
            new CatalogoDeLinguagens(Options.Create(Limites)),
            new CatalogoDeDesafios(),
            Options.Create(Limites));

    private static DesafioDeFuncao Soma(Comparador comparador = Comparador.Exato) =>
        new("soma", "soma", comparador, "function soma(a,b){return a+b}",
            new Desafio("soma", "soma", string.Empty, string.Empty,
            [
                new CasoDeTeste("[1,2]", "3"),
                new CasoDeTeste("[5,5]", "10", Oculto: true),
            ]));

    [Fact]
    public async Task Solucao_correta_e_aceita_e_o_esperado_nunca_vai_para_o_motor()
    {
        var motor = new MotorQueResponde(entrada => entrada == "[1,2]" ? "3" : "10");

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), null, "function soma(a,b){return a+b}", apenasVisiveis: false, default);

        Assert.Equal(Veredito.Aceito, r.Veredito);
        Assert.Equal(2, r.Aprovados);
        // O stdin é só a lista de argumentos.
        Assert.Equal(["[1,2]", "[5,5]"], motor.Entradas);
    }

    [Fact]
    public async Task Resposta_errada_em_caso_oculto_nao_vaza_entrada_esperado_nem_obtido()
    {
        var motor = new MotorQueResponde(entrada => entrada == "[1,2]" ? "3" : "11");

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), null, "function soma(a,b){return a+b+1}", apenasVisiveis: false, default);

        Assert.Equal(Veredito.RespostaErrada, r.Veredito);
        Assert.Equal(1, r.Aprovados);

        var oculto = r.Casos.Single(c => c.Oculto);
        Assert.Null(oculto.Entrada);
        Assert.Null(oculto.Esperado);
        Assert.Null(oculto.Obtido);

        var visivel = r.Casos.Single(c => !c.Oculto);
        Assert.Equal("[1,2]", visivel.Entrada);
    }

    [Fact]
    public async Task Conjunto_aceita_a_mesma_lista_em_outra_ordem()
    {
        var desafio = new DesafioDeFuncao("c", "c", Comparador.Conjunto, "",
            new Desafio("c", "c", string.Empty, string.Empty, [new CasoDeTeste("[]", "[1,2,3]")]));

        var r = await Juiz(new MotorQueResponde(_ => "[3,1,2]")).JulgarFuncaoAsync(desafio, null, "function c(){}", apenasVisiveis: false, default);

        Assert.Equal(Veredito.Aceito, r.Veredito);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Codigo_vazio_e_pedido_invalido(string? codigo)
    {
        var erro = await Assert.ThrowsAsync<PedidoInvalidoException>(
            () => Juiz(new MotorQueResponde(_ => "3")).JulgarFuncaoAsync(Soma(), null, codigo, apenasVisiveis: false, default));

        Assert.Equal("codigo", erro.Campo);
    }

    [Fact]
    public async Task Codigo_grande_demais_e_pedido_invalido()
    {
        var erro = await Assert.ThrowsAsync<PedidoInvalidoException>(
            () => Juiz(new MotorQueResponde(_ => "3")).JulgarFuncaoAsync(Soma(), null, new string('x', 501), apenasVisiveis: false, default));

        Assert.Equal("codigo", erro.Campo);
    }

    [Fact]
    public async Task Programa_que_nao_imprime_o_marcador_e_resposta_errada()
    {
        // Um console.log solto do aluno não vira resposta.
        var motor = MotorFalso.Sempre(MotorFalso.Saida("3\n"));

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), null, "console.log(3)", apenasVisiveis: false, default);

        Assert.Equal(Veredito.RespostaErrada, r.Veredito);
    }
}

public sealed class CatalogoDeFuncoesTestes
{
    private static readonly CatalogoDeFuncoes Catalogo = new();

    [Fact]
    public void Carrega_os_vinte_e_tres_desafios_e_as_seis_cacas()
    {
        Assert.Equal(23, Catalogo.Desafios.Count);
        Assert.Equal(6, Catalogo.Cacas.Count);
    }

    [Fact]
    public void Os_desafios_tem_casos_ocultos_e_as_cacas_nao()
    {
        Assert.All(Catalogo.Desafios, d => Assert.Contains(d.Julgavel.Casos, c => c.Oculto));
        Assert.All(Catalogo.Cacas, d => Assert.DoesNotContain(d.Julgavel.Casos, c => c.Oculto));
    }

    [Fact]
    public void Todo_desafio_tem_funcao_referencia_e_casos_com_json_valido()
    {
        foreach (var d in Catalogo.Desafios.Concat(Catalogo.Cacas))
        {
            Assert.False(string.IsNullOrWhiteSpace(d.Funcao));
            Assert.False(string.IsNullOrWhiteSpace(d.Referencia));
            Assert.NotEmpty(d.Julgavel.Casos);

            foreach (var c in d.Julgavel.Casos)
            {
                System.Text.Json.JsonDocument.Parse(c.Entrada).Dispose();
                System.Text.Json.JsonDocument.Parse(c.Esperado).Dispose();
            }
        }
    }

    [Fact]
    public void Busca_por_id_desconhecido_devolve_nulo()
    {
        Assert.Null(Catalogo.BuscarDesafio("nao-existe"));
        Assert.Null(Catalogo.BuscarDesafio(null));
        Assert.Null(Catalogo.BuscarCaca("nao-existe"));
    }
}

/// <summary>Pula quando não há <c>node</c> no PATH, com o motivo escrito.</summary>
public sealed class FatoComNodeAttribute : FactAttribute
{
    public FatoComNodeAttribute()
    {
        if (NodeNoPath.Caminho is null)
        {
            Skip = "precisa de `node` no PATH";
        }
    }
}

internal static class NodeNoPath
{
    public static string? Caminho { get; } = Procurar();

    private static string? Procurar()
    {
        var nomes = OperatingSystem.IsWindows() ? new[] { "node.exe" } : new[] { "node" };
        return (Environment.GetEnvironmentVariable("PATH") ?? string.Empty)
            .Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries)
            .SelectMany(dir => nomes.Select(n => Path.Combine(dir, n)))
            .FirstOrDefault(File.Exists);
    }
}

public sealed class HarnessComNodeDeVerdadeTestes
{
    /// <summary>Um motor que roda o programa no Node local, com o stdin do caso.</summary>
    private sealed class MotorNode : IClienteDePiston
    {
        public async Task<ExecucaoMedida> ExecutarAsync(Linguagem linguagem, string codigo, string entrada, CancellationToken ct)
        {
            var arquivo = Path.Combine(Path.GetTempPath(), $"cb-{Guid.NewGuid():N}.js");
            await File.WriteAllTextAsync(arquivo, codigo, ct);
            try
            {
                var info = new System.Diagnostics.ProcessStartInfo(NodeNoPath.Caminho!, $"\"{arquivo}\"")
                {
                    RedirectStandardInput = true,
                    RedirectStandardOutput = true,
                    RedirectStandardError = true,
                };
                using var p = System.Diagnostics.Process.Start(info)!;
                await p.StandardInput.WriteAsync(entrada);
                p.StandardInput.Close();
                var stdout = await p.StandardOutput.ReadToEndAsync(ct);
                var stderr = await p.StandardError.ReadToEndAsync(ct);
                await p.WaitForExitAsync(ct);
                return new ExecucaoMedida(
                    new RespostaDoPiston { Run = new EstagioDoPiston { Stdout = stdout, Stderr = stderr, Code = p.ExitCode } }, 1);
            }
            finally
            {
                File.Delete(arquivo);
            }
        }
    }

    private static ServicoDeJulgamento Juiz()
    {
        var limites = new LimitesDoJuiz { CodigoMaximoBytes = 100_000 };
        return new(new MotorNode(), new CatalogoDeLinguagens(Options.Create(limites)), new CatalogoDeDesafios(), Options.Create(limites));
    }

    [FatoComNode]
    public async Task A_solucao_de_referencia_de_cada_desafio_e_aceita_em_todos_os_casos()
    {
        var catalogo = new CatalogoDeFuncoes();

        foreach (var d in catalogo.Desafios)
        {
            var r = await Juiz().JulgarFuncaoAsync(d, null, d.Referencia, apenasVisiveis: false, default);
            Assert.True(r.Veredito == Veredito.Aceito, $"{d.Id}: {r.Veredito} ({r.Aprovados}/{r.Total})");
        }
    }

    [FatoComNode]
    public async Task O_codigo_correto_de_cada_caca_e_aceito_nos_casos_da_caca()
    {
        var catalogo = new CatalogoDeFuncoes();

        foreach (var d in catalogo.Cacas)
        {
            var r = await Juiz().JulgarFuncaoAsync(d, null, d.Referencia, apenasVisiveis: false, default);
            Assert.True(r.Veredito == Veredito.Aceito, $"{d.Id}: {r.Veredito} ({r.Aprovados}/{r.Total})");
        }
    }

    [FatoComNode]
    public async Task Funcao_ausente_e_erro_de_execucao_com_mensagem()
    {
        var d = new CatalogoDeFuncoes().Desafios.First();

        var r = await Juiz().JulgarFuncaoAsync(d, null, "const x = 1;", apenasVisiveis: false, default);

        Assert.Equal(Veredito.ErroDeExecucao, r.Veredito);
    }

    [FatoComNode]
    public async Task Resposta_errada_e_rejeitada()
    {
        var d = new CatalogoDeFuncoes().Desafios.First();

        var r = await Juiz().JulgarFuncaoAsync(d, null, $"function {d.Funcao}() {{ return -12345; }}", apenasVisiveis: false, default);

        Assert.Equal(Veredito.RespostaErrada, r.Veredito);
    }
}
