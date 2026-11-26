using System.Text.Json;
using System.Text.RegularExpressions;

using CBLeague.Api.Juiz;

using Microsoft.Extensions.Options;

using Xunit;

namespace CBLeague.Api.Testes;

/// <summary>
/// O julgamento de C, C++, C#, Java e Python: um programa com todos os casos,
/// uma execução, uma linha por caso. O motor aqui é falso; a prova com o
/// Piston de verdade está em <see cref="GabaritosNasCincoLinguagensTestes"/>.
/// </summary>
public sealed class JulgamentoEmLoteTestes
{
    private const string Marcador = "@@cb:00000000000000000000000000000000:";

    private static readonly LimitesDoJuiz Limites = new() { TempoDeParedeMs = 3_000, CodigoMaximoBytes = 65_536 };

    // O esperado é um número que não aparece em nenhuma entrada: se ele surgir
    // no programa montado, o harness vazou o gabarito para dentro do sandbox.
    private static DesafioDeFuncao Soma() =>
        new("soma", "soma", Comparador.Exato, "function soma(a,b){return a+b}",
            new Desafio("soma", "soma", string.Empty, string.Empty,
            [
                new CasoDeTeste("[1,2]", "3"),
                new CasoDeTeste("[40,2]", "42"),
                new CasoDeTeste("[987600,54]", "987654", Oculto: true),
                new CasoDeTeste("[5,5]", "10", Oculto: true),
            ]),
            new Assinatura("soma", [new("a", TipoDeValor.Ler("int")), new("b", TipoDeValor.Ler("int"))], TipoDeValor.Ler("int")));

    /// <summary>Um motor que lê o marcador do programa e responde com as linhas que o teste mandar.</summary>
    private sealed class MotorEmLote(Func<string, RespostaDoPiston> responder) : IClienteDePiston
    {
        public List<(Linguagem Linguagem, string Codigo, string Entrada)> Pedidos { get; } = [];

        public Task<ExecucaoMedida> ExecutarAsync(Linguagem linguagem, string codigo, string entrada, CancellationToken ct)
        {
            Pedidos.Add((linguagem, codigo, entrada));
            var marcador = Regex.Match(codigo, @"@@cb:[0-9a-f]{32}:").Value;
            return Task.FromResult(new ExecucaoMedida(responder(marcador), 12_000));
        }

        public static MotorEmLote Linhas(params string[] linhas) =>
            new(m => MotorFalso.Saida(string.Concat(linhas.Select(l => $"\n{m}{l}\n"))));
    }

    private static ServicoDeJulgamento Juiz(IClienteDePiston motor) =>
        new(motor, new CatalogoDeLinguagens(Options.Create(Limites)), new CatalogoDeDesafios(), Options.Create(Limites));

    /* ── Tipos ─────────────────────────────────────────────────────────── */

    [Theory]
    [InlineData("int", BaseDoTipo.Int, 0)]
    [InlineData("string[]", BaseDoTipo.String, 1)]
    [InlineData("int[][]", BaseDoTipo.Int, 2)]
    [InlineData(" bool ", BaseDoTipo.Bool, 0)]
    public void Tipos_sao_lidos(string texto, BaseDoTipo base_, int listas)
    {
        Assert.Equal(new TipoDeValor(base_, listas), TipoDeValor.Ler(texto));
    }

    [Theory]
    [InlineData("long")]
    [InlineData("int[][][]")]
    [InlineData("")]
    public void Tipo_que_nenhum_harness_escreve_e_recusado(string texto)
    {
        Assert.Throws<FormatException>(() => TipoDeValor.Ler(texto));
    }

    [Fact]
    public void Todo_desafio_do_catalogo_tem_assinatura_e_toda_caca_nao()
    {
        var catalogo = new CatalogoDeFuncoes();

        Assert.All(catalogo.Desafios, d => Assert.NotNull(d.Assinatura));
        Assert.All(catalogo.Cacas, c => Assert.Null(c.Assinatura));
    }

    /* ── O programa montado ────────────────────────────────────────────── */

    public static TheoryData<string, string> CodigoDeCadaLinguagem => new()
    {
        { "python", "def soma(a, b):\n    return a + b\n" },
        { "c", "int soma(int a, int b) { return a + b; }\n" },
        { "cpp", "int soma(int a, int b) { return a + b; }\n" },
        { "csharp", "public class Solucao { public int soma(int a, int b) => a + b; }\n" },
        { "java", "import java.util.*;\n\npublic class Solucao {\n  public int soma(int a, int b) { return a + b; }\n}\n" },
    };

    [Theory]
    [MemberData(nameof(CodigoDeCadaLinguagem))]
    public void Os_argumentos_vao_pelo_stdin_o_fonte_nao_tem_dado_e_o_esperado_nao_vai_a_lugar_nenhum(string linguagem, string codigo)
    {
        var casos = Soma().Julgavel.Casos.Select(c => JsonDocument.Parse(c.Entrada).RootElement.Clone()).ToArray();

        var programa = HarnessEmLote.Montar(linguagem, codigo, Soma().Assinatura!, casos, Marcador);

        // No fonte, o compilador cita linhas no erro e o aluno pode ler o
        // arquivo: nenhum argumento de caso pode estar lá.
        Assert.DoesNotContain("987600", programa.Codigo);
        Assert.Contains("987600", programa.Entrada);
        Assert.DoesNotContain("987654", programa.Codigo + programa.Entrada);
        Assert.Contains(Marcador, programa.Codigo);
    }

    [Fact]
    public void No_formato_de_numeros_texto_e_tamanho_mais_bytes_utf8_e_lista_e_tamanho_mais_elementos()
    {
        var assinatura = new Assinatura("f", [new("s", TipoDeValor.Ler("string")), new("m", TipoDeValor.Ler("int[][]")), new("b", TipoDeValor.Ler("bool"))], TipoDeValor.Ler("int"));
        var caso = JsonDocument.Parse("""["é a", [[1, 2], []], true]""").RootElement.Clone();

        var programa = HarnessEmLote.Montar("c", "int f();", assinatura, [caso], Marcador);

        Assert.Equal("4 195 169 32 97 2 2 1 2 0 1 \n", programa.Entrada);
    }

    [Theory]
    [MemberData(nameof(CodigoDeCadaLinguagem))]
    public void Cada_linha_do_aluno_continua_no_mesmo_numero_de_linha(string linguagem, string codigo)
    {
        var casos = Soma().Julgavel.Casos.Select(c => JsonDocument.Parse(c.Entrada).RootElement.Clone()).ToArray();

        var linhas = HarnessEmLote.Montar(linguagem, codigo, Soma().Assinatura!, casos, Marcador).Codigo.Split('\n');
        var doAluno = codigo.Split('\n');

        // O Java ganha a `Main` colada no fim da linha do último import; as
        // outras ganham o rodapé depois. Nas duas, a linha N do aluno é a N.
        // No Java o `public` de `public class Solucao` sai (o javac recusa duas
        // classes públicas), na mesma linha.
        for (var i = 0; i < doAluno.Length - 1; i++)
        {
            var esperado = linguagem == "java"
                ? doAluno[i].Replace("public class Solucao", "class Solucao", StringComparison.Ordinal)
                : doAluno[i];
            Assert.StartsWith(esperado.TrimStart(), linhas[i].TrimStart(), StringComparison.Ordinal);
        }
    }

    [Fact]
    public void No_java_a_main_vem_antes_da_solucao_porque_o_launcher_usa_a_primeira_classe()
    {
        var casos = Soma().Julgavel.Casos.Select(c => JsonDocument.Parse(c.Entrada).RootElement.Clone()).ToArray();

        var programa = HarnessEmLote.Montar("java", "public class Solucao { public int soma(int a, int b) { return a + b; } }",
            Soma().Assinatura!, casos, Marcador).Codigo;

        Assert.True(programa.IndexOf("public class Main", StringComparison.Ordinal) < programa.IndexOf("class Solucao", StringComparison.Ordinal));
        Assert.DoesNotContain("public class Solucao", programa);
    }

    [Fact]
    public void Texto_de_c_escapa_trigrafo_aspas_e_utf8_em_octal()
    {
        Assert.Equal("\"a\\?\\?(\\\"\\303\\251\"", HarnessEmLote.TextoC("a??(\"é"));
    }

    [Fact]
    public void Texto_de_java_nunca_usa_barra_u_para_quebra_de_linha()
    {
        // No Java o \u é traduzido antes do léxico: \u000a quebraria a string.
        Assert.Equal("\"a\\012\\u00e9\"", HarnessEmLote.TextoJvmOuClr("a\né", java: true));
        Assert.Equal("\"a\\u000a\\u00e9\"", HarnessEmLote.TextoJvmOuClr("a\né", java: false));
    }

    /* ── Lendo a saída ─────────────────────────────────────────────────── */

    [Fact]
    public void A_saida_e_lida_por_caso_e_a_ultima_linha_de_cada_indice_vale()
    {
        var saida = $"lixo\n{Marcador}0:3=[1]\n{Marcador}1:7!ValueError: x\nprint do aluno\n{Marcador}0:4=[2]\n@@cb:ffffffffffffffffffffffffffffffff:2:1=9\n";

        var lidos = HarnessEmLote.Ler(saida, Marcador);

        Assert.Equal(2, lidos.Count);
        Assert.Equal(new SaidaDoCaso(4, "[2]", null), lidos[0]);
        Assert.Equal(new SaidaDoCaso(7, null, "ValueError: x"), lidos[1]);
    }

    /* ── Julgando ──────────────────────────────────────────────────────── */

    [Fact]
    public async Task Uma_execucao_so_julga_todos_os_casos_com_os_argumentos_no_stdin()
    {
        var motor = MotorEmLote.Linhas("0:1=3", "1:1=42", "2:2=987654", "3:1=10");

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "c", "int soma(int a, int b) { return a + b; }", apenasVisiveis: false, default);

        Assert.Equal(Veredito.Aceito, r.Veredito);
        Assert.Equal(4, r.Aprovados);
        var pedido = Assert.Single(motor.Pedidos);
        Assert.Equal("1 2 \n40 2 \n987600 54 \n5 5 \n", pedido.Entrada);
        Assert.Equal("c", pedido.Linguagem.Id);
    }

    [Fact]
    public async Task O_processo_que_morre_culpa_o_caso_em_andamento_e_os_seguintes_nao_rodaram()
    {
        var motor = new MotorEmLote(m => new RespostaDoPiston
        {
            Run = new EstagioDoPiston { Stdout = $"\n{m}0:1=3\n{m}1:1=41\n", Signal = "SIGKILL", Status = "TO" },
        });

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "cpp", "x", apenasVisiveis: false, default);

        Assert.Equal(
            [Veredito.Aceito, Veredito.RespostaErrada, Veredito.TempoExcedido, Veredito.TempoExcedido],
            r.Casos.Select(c => c.Veredito));
        Assert.Equal("41", r.Casos[1].Obtido);
        Assert.Contains("não rodou", r.Casos[3].Detalhe, StringComparison.Ordinal);
        Assert.Equal(4, r.Total);
    }

    [Fact]
    public async Task O_relogio_da_api_nao_decide_tempo_excedido_porque_ele_mede_a_compilacao()
    {
        // O motor falso leva "12 s" (a compilação do C#); a execução foi normal.
        var motor = MotorEmLote.Linhas("0:1=3", "1:1=42", "2:2=987654", "3:1=10");

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "csharp", "x", apenasVisiveis: false, default);

        Assert.Equal(Veredito.Aceito, r.Veredito);
    }

    [Fact]
    public async Task Erro_de_compilacao_vale_para_todos_os_casos_e_traz_so_as_linhas_de_erro()
    {
        var motor = new MotorEmLote(_ => new RespostaDoPiston
        {
            Compile = new EstagioDoPiston
            {
                Code = 1,
                Stdout = "Getting ready...\nDetermining projects to restore...\nmain.cs(3,5): error CS1002: ; expected\nBuild FAILED.\n",
            },
        });

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "csharp", "x", apenasVisiveis: false, default);

        Assert.All(r.Casos, c => Assert.Equal(Veredito.ErroDeCompilacao, c.Veredito));
        Assert.Equal("main.cs(3,5): error CS1002: ; expected", r.Casos[0].Detalhe);
    }

    [Fact]
    public async Task Erro_de_sintaxe_do_python_e_tratado_como_erro_de_compilacao()
    {
        var motor = new MotorEmLote(_ => new RespostaDoPiston
        {
            Run = new EstagioDoPiston { Code = 1, Stderr = "  File \"main.py\", line 1\nSyntaxError: expected ':'" },
        });

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "python", "def soma(a, b)\n", apenasVisiveis: false, default);

        Assert.All(r.Casos, c => Assert.Equal(Veredito.ErroDeCompilacao, c.Veredito));
    }

    [Fact]
    public async Task O_erro_de_compilacao_do_java_vem_na_execucao_e_e_tratado_como_compilacao()
    {
        var motor = new MotorEmLote(_ => new RespostaDoPiston
        {
            Run = new EstagioDoPiston
            {
                Code = 1,
                Status = "RE",
                Stderr = "Main.java.java:1: error: cannot find symbol\npublic class Main { static String[] __cbT; static int __cbP; class Solucao { int soma() { return x; } }\n                                                                                    ^\n  symbol:   variable x\n1 error\nerror: compilation failed\n",
            },
        });

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "java", "x", apenasVisiveis: false, default);

        Assert.All(r.Casos, c => Assert.Equal(Veredito.ErroDeCompilacao, c.Veredito));
        // A citação da linha 1 é o harness inteiro: sai, e com ela a seta.
        Assert.StartsWith("Main.java:1: error: cannot find symbol\n  symbol:   variable x", r.Casos[0].Detalhe, StringComparison.Ordinal);
        Assert.DoesNotContain("__cb", r.Casos[0].Detalhe, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Saida_longa_demais_nao_e_confundida_com_tempo_mesmo_com_o_mesmo_sinal()
    {
        var motor = new MotorEmLote(m => new RespostaDoPiston
        {
            Run = new EstagioDoPiston { Stdout = $"\n{m}0:1=3\n", Signal = "SIGKILL", Status = "OL" },
        });

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "c", "x", apenasVisiveis: false, default);

        Assert.Equal(Veredito.Aceito, r.Casos[0].Veredito);
        Assert.Equal(Veredito.ErroDeExecucao, r.Casos[1].Veredito);
        Assert.Contains("saída", r.Casos[1].Detalhe, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_mensagem_de_erro_de_um_caso_oculto_nao_volta_porque_o_aluno_a_escreve()
    {
        var motor = MotorEmLote.Linhas("0:1=3", "1:1=42", "2:1!Exception: [987600,54]", "3:1=10");

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "java", "x", apenasVisiveis: false, default);

        Assert.Equal(Veredito.ErroDeExecucao, r.Casos[2].Veredito);
        Assert.DoesNotContain("987600", r.Casos[2].Detalhe, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Rodar_usa_so_os_casos_visiveis()
    {
        var motor = MotorEmLote.Linhas("0:1=3", "1:1=42");

        var r = await Juiz(motor).JulgarFuncaoAsync(Soma(), "python", "x", apenasVisiveis: true, default);

        Assert.Equal(2, r.Total);
        Assert.All(r.Casos, c => Assert.False(c.Oculto));
        Assert.DoesNotContain("987600", motor.Pedidos[0].Entrada, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Sem_assinatura_so_javascript_e_aceito()
    {
        var semAssinatura = Soma() with { Assinatura = null };

        var erro = await Assert.ThrowsAsync<PedidoInvalidoException>(
            () => Juiz(MotorEmLote.Linhas()).JulgarFuncaoAsync(semAssinatura, "c", "x", apenasVisiveis: false, default));

        Assert.Equal("linguagem", erro.Campo);
    }
}
