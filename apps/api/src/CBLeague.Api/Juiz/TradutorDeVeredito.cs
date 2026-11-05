using System.Text;

namespace CBLeague.Api.Juiz;

/// <summary>O que o tradutor conclui sobre um caso.</summary>
/// <param name="Obtido">A saída normalizada. Vazia quando o programa nem rodou.</param>
/// <param name="Detalhe">
/// A mensagem que explica um veredito ruim — stderr do compilador, exceção,
/// causa do limite. <c>null</c> quando passou.
/// </param>
public sealed record JulgamentoDoCaso(Veredito Veredito, string Obtido, string? Detalhe);

/// <summary>
/// Traduz a resposta do motor em veredito. Função pura: sem HTTP, sem relógio,
/// sem estado. É onde mora a decisão que mais afeta a nota do aluno, então é a
/// parte com mais teste do juiz inteiro.
/// </summary>
public static class TradutorDeVeredito
{
    /// <summary>
    /// Marcadores de falha de alocação, por linguagem.
    ///
    /// Por que heurística de texto e não um número: o Piston aplica o teto de
    /// memória com <c>prlimit</c>, e um processo que bate no teto quase nunca
    /// é morto — a alocação simplesmente falha e a linguagem lança o erro dela.
    /// O motor não devolve consumo de memória em lugar nenhum, então a única
    /// evidência disponível é essa mensagem. Sem isto, todo estouro de memória
    /// viraria "erro-de-execucao" e o aluno procuraria bug de lógica onde o
    /// problema é a estrutura que ele escolheu — exatamente a lição que este
    /// produto existe para ensinar.
    /// </summary>
    private static readonly string[] MarcadoresDeMemoria =
    [
        "memoryerror",             // Python
        "bad_alloc",               // C++
        "outofmemory",             // Java (Error) e C# (Exception)
        "cannot allocate memory",  // C, errno 12
        "out of memory",           // Go, e libc em geral
        "memory allocation of",    // Rust
    ];

    /// <summary>
    /// A ordem das perguntas é a decisão de projeto deste arquivo:
    ///
    /// <list type="number">
    ///   <item>compilou?</item>
    ///   <item>faltou memória? — evidência <em>direta</em>, vem do texto do erro</item>
    ///   <item>faltou tempo? — evidência <em>indireta</em>, vem do sinal e do relógio</item>
    ///   <item>terminou bem?</item>
    ///   <item>falou demais?</item>
    ///   <item>acertou?</item>
    /// </list>
    ///
    /// Memória vem antes de tempo porque um processo que estoura memória também
    /// costuma estourar tempo (ele passou a submissão inteira alocando), e a
    /// causa útil para quem vai consertar é a primeira, não a segunda.
    /// </summary>
    public static JulgamentoDoCaso Traduzir(
        RespostaDoPiston resposta,
        string esperado,
        int tempoDeParedeMs,
        LimitesDoJuiz limites) =>
        Traduzir(
            resposta,
            saida =>
            {
                var obtido = Normalizar(saida);
                return (Normalizar(esperado) == obtido, obtido);
            },
            tempoDeParedeMs,
            limites);

    /// <summary>
    /// A mesma tradução, com a última pergunta — "acertou?" — entregue a quem
    /// chama. É o que deixa o juiz de função comparar JSON em vez de texto sem
    /// duplicar as cinco perguntas que vêm antes.
    /// </summary>
    /// <param name="conferir">Recebe o stdout cru; devolve se confere e o que mostrar como obtido.</param>
    public static JulgamentoDoCaso Traduzir(
        RespostaDoPiston resposta,
        Func<string, (bool Confere, string Obtido)> conferir,
        int tempoDeParedeMs,
        LimitesDoJuiz limites)
    {
        ArgumentNullException.ThrowIfNull(resposta);
        ArgumentNullException.ThrowIfNull(conferir);
        ArgumentNullException.ThrowIfNull(limites);

        if (resposta.Compile is { } compilacao && compilacao.Code is not (null or 0))
        {
            return new JulgamentoDoCaso(
                Veredito.ErroDeCompilacao,
                Obtido: string.Empty,
                Detalhe: Resumir(compilacao.Stderr, compilacao.Stdout) ?? "a compilação falhou sem dizer por quê");
        }

        if (resposta.Run is not { } execucao)
        {
            // O motor prometeu um estágio de execução e não entregou. Não é
            // culpa do aluno, mas devolver 502 apagaria os casos já julgados;
            // então vira erro de execução com a causa às claras.
            return new JulgamentoDoCaso(
                Veredito.ErroDeExecucao,
                Obtido: string.Empty,
                Detalhe: "o motor não devolveu o estágio de execução");
        }

        var stderr = execucao.Stderr ?? string.Empty;

        if (PareceFaltaDeMemoria(stderr))
        {
            return new JulgamentoDoCaso(
                Veredito.MemoriaExcedida,
                Obtido: string.Empty,
                Detalhe: $"o programa passou do teto de {limites.MemoriaMaximaKb / 1024} MiB");
        }

        // SIGKILL é como o Piston mata quem passou de `run_timeout`. O segundo
        // teste — o relógio — pega o caso em que o motor devolveu antes de matar
        // mas a submissão já custou o limite inteiro.
        if (string.Equals(execucao.Signal, "SIGKILL", StringComparison.Ordinal)
            || tempoDeParedeMs >= limites.TempoDeParedeMs)
        {
            return new JulgamentoDoCaso(
                Veredito.TempoExcedido,
                Obtido: string.Empty,
                Detalhe: $"o programa passou de {limites.TempoDeParedeMs} ms");
        }

        if (execucao.Code is not (null or 0) || execucao.Signal is { Length: > 0 })
        {
            var causa = execucao.Signal is { Length: > 0 } sinal
                ? $"o programa morreu com {sinal}"
                : $"o programa terminou com código {execucao.Code}";

            return new JulgamentoDoCaso(
                Veredito.ErroDeExecucao,
                Obtido: string.Empty,
                Detalhe: Resumir(stderr) is { } detalhe ? $"{causa}: {detalhe}" : causa);
        }

        var stdout = execucao.Stdout ?? string.Empty;

        if (Encoding.UTF8.GetByteCount(stdout) > limites.SaidaMaximaBytes)
        {
            // Truncar e comparar diria "resposta-errada", e o aluno procuraria
            // bug de algoritmo onde o problema é um `print` esquecido no laço.
            return new JulgamentoDoCaso(
                Veredito.ErroDeExecucao,
                Obtido: string.Empty,
                Detalhe: $"a saída passou de {limites.SaidaMaximaBytes} bytes");
        }

        var (confere, obtido) = conferir(stdout);

        return confere
            ? new JulgamentoDoCaso(Veredito.Aceito, obtido, Detalhe: null)
            : new JulgamentoDoCaso(Veredito.RespostaErrada, obtido, Detalhe: null);
    }

    /// <summary>
    /// Normaliza a saída antes de comparar.
    ///
    /// A regra: um <c>\n</c> a mais no fim, um <c>\r</c> do Windows ou um espaço
    /// no fim da linha <strong>não</strong> são resposta errada — são acidente
    /// de <c>println</c>. Um espaço a mais <em>no meio</em> é, porque aí a
    /// formatação faz parte da resposta.
    /// </summary>
    internal static string Normalizar(string texto)
    {
        var linhas = texto.Replace("\r\n", "\n", StringComparison.Ordinal)
            .Replace('\r', '\n')
            .Split('\n')
            .Select(linha => linha.TrimEnd())
            .ToList();

        while (linhas.Count > 0 && linhas[^1].Length == 0)
        {
            linhas.RemoveAt(linhas.Count - 1);
        }

        return string.Join('\n', linhas);
    }

    private static bool PareceFaltaDeMemoria(string stderr)
    {
        if (stderr.Length == 0)
        {
            return false;
        }

        var minusculo = stderr.ToLowerInvariant();
        return Array.Exists(MarcadoresDeMemoria, marcador => minusculo.Contains(marcador, StringComparison.Ordinal));
    }

    /// <summary>
    /// Pega o primeiro texto não vazio e corta. O limite de 2 KiB existe porque
    /// um erro de template de C++ tem trinta linhas e a tela mostra três — o
    /// resto seria peso de rede para ninguém ler.
    /// </summary>
    private static string? Resumir(params string?[] candidatos)
    {
        foreach (var candidato in candidatos)
        {
            if (string.IsNullOrWhiteSpace(candidato))
            {
                continue;
            }

            var limpo = candidato.Trim();
            return limpo.Length <= 2048 ? limpo : limpo[..2048] + "…";
        }

        return null;
    }
}
