using CBLeague.Api.Juiz;

using Microsoft.Extensions.Options;

using Xunit;

namespace CBLeague.Api.Testes;

public sealed class ServicoDeJulgamentoTestes
{
    private static readonly LimitesDoJuiz Limites = new()
    {
        TempoDeParedeMs = 3_000,
        MemoriaMaximaKb = 262_144,
        SaidaMaximaBytes = 65_536,
        CodigoMaximoBytes = 200,
        OrcamentoDaSubmissaoMs = 30_000,
    };

    private static ServicoDeJulgamento Juiz(IClienteDePiston motor, LimitesDoJuiz? limites = null) =>
        new(
            motor,
            new CatalogoDeLinguagens(Options.Create(limites ?? Limites)),
            new CatalogoDeDesafios(),
            Options.Create(limites ?? Limites));

    private static PedidoDeSubmissao Pedido(string? linguagem = "python", string? desafio = "duas-somas", string? codigo = "print(1)") =>
        new(desafio, linguagem, codigo);

    [Theory]
    [InlineData("ruby")]
    [InlineData("PYTHON")]   // o id é minúsculo e a comparação é ordinal: maiúscula não passa
    [InlineData("")]
    [InlineData(null)]
    public async Task Linguagem_desconhecida_e_pedido_invalido(string? linguagem)
    {
        var erro = await Assert.ThrowsAsync<PedidoInvalidoException>(
            () => Juiz(MotorFalso.Sempre(MotorFalso.Saida("0 1\n"))).JulgarAsync(Pedido(linguagem: linguagem), default));

        Assert.Equal("linguagem", erro.Campo);
        // A mensagem lista as aceitas: quem chamou errado descobre o certo sem abrir a doc.
        Assert.Contains("csharp", erro.Message);
    }

    [Fact]
    public async Task As_seis_linguagens_do_contrato_sao_aceitas()
    {
        var motor = MotorFalso.Sempre(MotorFalso.Saida("0 1\n"));

        foreach (var id in new[] { "javascript", "python", "c", "cpp", "csharp", "java" })
        {
            var resultado = await Juiz(motor).JulgarAsync(Pedido(linguagem: id), default);
            Assert.Equal(id, resultado.Linguagem);
        }
    }

    [Fact]
    public async Task Desafio_desconhecido_e_pedido_invalido()
    {
        var erro = await Assert.ThrowsAsync<PedidoInvalidoException>(
            () => Juiz(MotorFalso.Sempre(MotorFalso.Saida(""))).JulgarAsync(Pedido(desafio: "nao-existe"), default));

        Assert.Equal("desafioId", erro.Campo);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   \n\t")]
    [InlineData(null)]
    public async Task Codigo_vazio_e_pedido_invalido(string? codigo)
    {
        var erro = await Assert.ThrowsAsync<PedidoInvalidoException>(
            () => Juiz(MotorFalso.Sempre(MotorFalso.Saida(""))).JulgarAsync(Pedido(codigo: codigo), default));

        Assert.Equal("codigo", erro.Campo);
    }

    [Fact]
    public async Task Codigo_maior_que_o_limite_morre_na_api_sem_acordar_o_motor()
    {
        var motor = MotorFalso.Sempre(MotorFalso.Saida(""));

        await Assert.ThrowsAsync<PedidoInvalidoException>(
            () => Juiz(motor).JulgarAsync(Pedido(codigo: new string('x', Limites.CodigoMaximoBytes + 1)), default));

        Assert.Empty(motor.Pedidos);
    }

    [Fact]
    public async Task Submissao_certa_roda_todos_os_casos_e_e_aceita()
    {
        // Um motor que responde o gabarito de cada caso, na ordem do catálogo.
        var esperados = new[] { "0 1\n", "1 2\n", "0 1\n", "2 4\n", "0 3\n" };
        var motor = new MotorFalso((n, _) => new ExecucaoMedida(MotorFalso.Saida(esperados[n]), 15));

        var resultado = await Juiz(motor).JulgarAsync(Pedido(), default);

        Assert.Equal(Veredito.Aceito, resultado.Veredito);
        Assert.Equal(5, resultado.Aprovados);
        Assert.Equal(5, resultado.Total);
        Assert.Equal(5, motor.Pedidos.Count);
        Assert.All(motor.Pedidos, p => Assert.Equal("main.py", p.Linguagem.Arquivo));
    }

    [Fact]
    public async Task O_veredito_geral_e_o_do_primeiro_caso_que_falhou()
    {
        var motor = new MotorFalso((n, _) => new ExecucaoMedida(MotorFalso.Saida(n == 0 ? "0 1\n" : "9 9\n"), 15));

        var resultado = await Juiz(motor).JulgarAsync(Pedido(), default);

        Assert.Equal(Veredito.RespostaErrada, resultado.Veredito);
        Assert.Equal(1, resultado.Aprovados);
    }

    [Fact]
    public async Task Caso_oculto_nao_vaza_entrada_esperado_nem_obtido()
    {
        var motor = MotorFalso.Sempre(MotorFalso.Saida("0 1\n"));

        var resultado = await Juiz(motor).JulgarAsync(Pedido(), default);

        var ocultos = resultado.Casos.Where(c => c.Oculto).ToList();
        Assert.NotEmpty(ocultos);
        Assert.All(ocultos, caso =>
        {
            Assert.Null(caso.Entrada);
            Assert.Null(caso.Esperado);
            // O obtido é o mais perigoso: com ele dá para reconstruir a entrada.
            Assert.Null(caso.Obtido);
        });

        Assert.All(resultado.Casos.Where(c => !c.Oculto), caso => Assert.NotNull(caso.Entrada));
    }

    [Fact]
    public async Task Erro_de_compilacao_para_na_primeira_e_nao_recompila_o_mesmo_codigo()
    {
        var quebrado = new RespostaDoPiston
        {
            Compile = new EstagioDoPiston { Code = 1, Stderr = "error: expected ';'" },
        };
        var motor = MotorFalso.Sempre(quebrado);

        var resultado = await Juiz(motor).JulgarAsync(Pedido(linguagem: "cpp"), default);

        Assert.Single(motor.Pedidos);
        Assert.Equal(Veredito.ErroDeCompilacao, resultado.Veredito);
        // O total continua sendo o do desafio: a porcentagem na tela não mente.
        Assert.Equal(5, resultado.Total);
        Assert.Equal(0, resultado.Aprovados);
        Assert.All(resultado.Casos, caso => Assert.Equal(Veredito.ErroDeCompilacao, caso.Veredito));
    }

    [Fact]
    public async Task Orcamento_da_submissao_corta_os_casos_que_sobraram()
    {
        var limites = new LimitesDoJuiz
        {
            TempoDeParedeMs = 3_000,
            MemoriaMaximaKb = 262_144,
            SaidaMaximaBytes = 65_536,
            CodigoMaximoBytes = 65_536,
            // Zero é o jeito determinístico de dizer "o orçamento já acabou":
            // o primeiro caso roda e nenhum outro chega a ser enviado.
            OrcamentoDaSubmissaoMs = 0,
        };
        var motor = MotorFalso.Sempre(MotorFalso.Saida("0 1\n"));

        var resultado = await Juiz(motor, limites).JulgarAsync(Pedido(), default);

        Assert.Empty(motor.Pedidos);
        Assert.Equal(5, resultado.Total);
        Assert.All(resultado.Casos, caso => Assert.Equal(Veredito.TempoExcedido, caso.Veredito));
        Assert.Contains("orçamento", resultado.Casos[0].Detalhe);
    }
}
