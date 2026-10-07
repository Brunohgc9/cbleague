using CBLeague.Api.Juiz;

using Xunit;

namespace CBLeague.Api.Testes;

/// <summary>
/// A tradução de veredito é a função que decide a nota. Estes testes existem
/// para que mudar a ordem das perguntas do tradutor quebre alguma coisa aqui
/// antes de quebrar a nota de alguém.
/// </summary>
public sealed class TradutorDeVereditoTestes
{
    private static readonly LimitesDoJuiz Limites = new()
    {
        TempoDeParedeMs = 3_000,
        MemoriaMaximaKb = 262_144,
        SaidaMaximaBytes = 64,
    };

    private static RespostaDoPiston Rodou(string stdout, string stderr = "", int code = 0, string? signal = null) =>
        new() { Run = new EstagioDoPiston { Stdout = stdout, Stderr = stderr, Code = code, Signal = signal } };

    [Fact]
    public void Saida_igual_ao_esperado_e_aceito()
    {
        var j = TradutorDeVeredito.Traduzir(Rodou("0 1\n"), "0 1\n", 12, Limites);

        Assert.Equal(Veredito.Aceito, j.Veredito);
        Assert.Equal("0 1", j.Obtido);
        Assert.Null(j.Detalhe);
    }

    [Theory]
    // A promessa: acidente de `println` não reprova.
    [InlineData("0 1", "0 1\n")]
    [InlineData("0 1\n\n\n", "0 1\n")]
    [InlineData("0 1   \n", "0 1\n")]
    [InlineData("0 1\r\n", "0 1\n")]
    public void Espaco_e_quebra_no_fim_nao_reprovam(string obtido, string esperado)
    {
        Assert.Equal(Veredito.Aceito, TradutorDeVeredito.Traduzir(Rodou(obtido), esperado, 10, Limites).Veredito);
    }

    [Fact]
    public void Espaco_no_meio_reprova_porque_a_formatacao_e_parte_da_resposta()
    {
        Assert.Equal(
            Veredito.RespostaErrada,
            TradutorDeVeredito.Traduzir(Rodou("0  1\n"), "0 1\n", 10, Limites).Veredito);
    }

    [Fact]
    public void Compilacao_com_codigo_diferente_de_zero_e_erro_de_compilacao()
    {
        var resposta = new RespostaDoPiston
        {
            Compile = new EstagioDoPiston { Code = 1, Stderr = "main.cpp:3:1: error: expected ';'" },
            Run = new EstagioDoPiston { Code = 0, Stdout = "" },
        };

        var j = TradutorDeVeredito.Traduzir(resposta, "0 1\n", 40, Limites);

        Assert.Equal(Veredito.ErroDeCompilacao, j.Veredito);
        Assert.Contains("expected ';'", j.Detalhe);
    }

    [Fact]
    public void Compilacao_com_codigo_zero_nao_atrapalha()
    {
        // Aviso de compilador é comum e não é veredito.
        var resposta = new RespostaDoPiston
        {
            Compile = new EstagioDoPiston { Code = 0, Stderr = "warning: unused variable 'x'" },
            Run = new EstagioDoPiston { Code = 0, Stdout = "5\n" },
        };

        Assert.Equal(Veredito.Aceito, TradutorDeVeredito.Traduzir(resposta, "5\n", 30, Limites).Veredito);
    }

    [Fact]
    public void Sigkill_e_tempo_excedido()
    {
        var j = TradutorDeVeredito.Traduzir(Rodou("", signal: "SIGKILL", code: 137), "5\n", 3_010, Limites);

        Assert.Equal(Veredito.TempoExcedido, j.Veredito);
        Assert.Contains("3000 ms", j.Detalhe);
    }

    [Fact]
    public void Relogio_no_limite_e_tempo_excedido_mesmo_sem_sinal()
    {
        // O motor devolveu sozinho, mas gastou o limite inteiro.
        Assert.Equal(
            Veredito.TempoExcedido,
            TradutorDeVeredito.Traduzir(Rodou("5\n"), "5\n", 3_000, Limites).Veredito);
    }

    [Theory]
    [InlineData("MemoryError")]
    [InlineData("terminate called after throwing an instance of 'std::bad_alloc'")]
    [InlineData("Exception in thread \"main\" java.lang.OutOfMemoryError: Java heap space")]
    [InlineData("Unhandled exception. System.OutOfMemoryException")]
    [InlineData("malloc: Cannot allocate memory")]
    [InlineData("memory allocation of 9999999999 bytes failed")]
    public void Marcador_de_alocacao_vira_memoria_excedida(string stderr)
    {
        var j = TradutorDeVeredito.Traduzir(Rodou("", stderr, code: 1), "5\n", 900, Limites);

        Assert.Equal(Veredito.MemoriaExcedida, j.Veredito);
        Assert.Contains("256 MiB", j.Detalhe);
    }

    [Fact]
    public void Memoria_ganha_de_tempo_porque_a_causa_util_e_a_alocacao()
    {
        // O programa passou a submissão inteira alocando: estourou os dois.
        // O que o aluno precisa ler é "faltou memória".
        var j = TradutorDeVeredito.Traduzir(
            Rodou("", "MemoryError", code: 1, signal: "SIGKILL"),
            "5\n",
            3_500,
            Limites);

        Assert.Equal(Veredito.MemoriaExcedida, j.Veredito);
    }

    [Fact]
    public void Codigo_de_saida_diferente_de_zero_e_erro_de_execucao()
    {
        var j = TradutorDeVeredito.Traduzir(
            Rodou("", "IndexError: list index out of range", code: 1),
            "5\n",
            50,
            Limites);

        Assert.Equal(Veredito.ErroDeExecucao, j.Veredito);
        Assert.Contains("IndexError", j.Detalhe);
    }

    [Fact]
    public void Sinal_sem_sigkill_e_erro_de_execucao()
    {
        var j = TradutorDeVeredito.Traduzir(Rodou("", "", code: 139, signal: "SIGSEGV"), "5\n", 50, Limites);

        Assert.Equal(Veredito.ErroDeExecucao, j.Veredito);
        Assert.Contains("SIGSEGV", j.Detalhe);
    }

    [Fact]
    public void Saida_maior_que_o_limite_e_erro_de_execucao_e_nao_resposta_errada()
    {
        var enxurrada = new string('x', Limites.SaidaMaximaBytes + 1);

        var j = TradutorDeVeredito.Traduzir(Rodou(enxurrada), "5\n", 50, Limites);

        Assert.Equal(Veredito.ErroDeExecucao, j.Veredito);
        Assert.Contains("saída passou de", j.Detalhe);
    }

    [Fact]
    public void Sem_estagio_de_execucao_nao_estoura()
    {
        var j = TradutorDeVeredito.Traduzir(new RespostaDoPiston(), "5\n", 10, Limites);

        Assert.Equal(Veredito.ErroDeExecucao, j.Veredito);
    }
}
