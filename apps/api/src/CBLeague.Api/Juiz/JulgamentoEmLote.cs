using System.Text;

namespace CBLeague.Api.Juiz;

/// <summary>
/// Transforma <strong>uma</strong> resposta do motor — a do programa que rodou
/// todos os casos (<see cref="HarnessEmLote"/>) — em um veredito por caso.
///
/// A regra que não é óbvia é a do caso que não respondeu. O programa escreve
/// uma linha por caso, em ordem, com <c>flush</c>; se ele morreu, o primeiro
/// caso sem linha é o que estava rodando, e é a ele que vai o motivo da morte
/// (tempo, memória, sinal). Os seguintes não rodaram, e levam o mesmo veredito
/// com o detalhe dito às claras — omiti-los encolheria o total e mentiria a
/// porcentagem, pelo mesmo motivo do orçamento em <see cref="ServicoDeJulgamento"/>.
/// </summary>
public static partial class JulgamentoEmLote
{
    private static readonly string[] MarcadoresDeMemoria =
        ["memoryerror", "bad_alloc", "outofmemory", "cannot allocate memory", "out of memory"];

    public static IReadOnlyList<(JulgamentoDoCaso Julgamento, int TempoMs)> Traduzir(
        RespostaDoPiston resposta,
        IReadOnlyList<CasoDeTeste> casos,
        string marcador,
        Comparador comparador,
        LimitesDoJuiz limites,
        int? tempoDeExecucaoMs = null)
    {
        ArgumentNullException.ThrowIfNull(resposta);
        ArgumentNullException.ThrowIfNull(casos);
        ArgumentNullException.ThrowIfNull(limites);

        if (resposta.Compile is { } compilacao && (compilacao.Code is not (null or 0) || compilacao.Signal is { Length: > 0 }))
        {
            var detalhe = compilacao.Signal == "SIGKILL" || compilacao.Status == "TO"
                ? "a compilação passou do tempo"
                : ErroDoCompilador(compilacao) ?? "a compilação falhou sem dizer por quê";
            var erro = new JulgamentoDoCaso(Veredito.ErroDeCompilacao, string.Empty, detalhe);
            return casos.Select(_ => (erro, 0)).ToArray();
        }

        if (resposta.Run is not { } execucao)
        {
            var semExecucao = new JulgamentoDoCaso(Veredito.ErroDeExecucao, string.Empty, "o motor não devolveu o estágio de execução");
            return casos.Select(_ => (semExecucao, 0)).ToArray();
        }

        var stdout = execucao.Stdout ?? string.Empty;
        if (Encoding.UTF8.GetByteCount(stdout) > limites.SaidaMaximaBytes)
        {
            var longa = new JulgamentoDoCaso(
                Veredito.ErroDeExecucao,
                string.Empty,
                $"a saída passou de {limites.SaidaMaximaBytes} bytes — um print dentro de laço?");
            return casos.Select(_ => (longa, 0)).ToArray();
        }

        var saidas = HarnessEmLote.Ler(stdout, marcador);

        // Python não compila, e o Java do motor compila *dentro* da execução
        // (`java Main.java`): nos dois, o erro de compilação aparece na
        // execução, antes do primeiro caso. Para quem escreveu é a mesma coisa
        // que um erro de compilação, e a tela o trata igual.
        if (saidas.Count == 0
            && execucao.Stderr is { } erroDeSintaxe
            && (erroDeSintaxe.Contains("SyntaxError", StringComparison.Ordinal)
                || erroDeSintaxe.Contains("IndentationError", StringComparison.Ordinal)
                || erroDeSintaxe.Contains("TabError", StringComparison.Ordinal)
                || erroDeSintaxe.Contains("error: compilation failed", StringComparison.Ordinal)))
        {
            var sintaxe = new JulgamentoDoCaso(Veredito.ErroDeCompilacao, string.Empty, Resumir(Limpar(erroDeSintaxe)));
            return casos.Select(_ => (sintaxe, 0)).ToArray();
        }

        var julgados = new List<(JulgamentoDoCaso, int)>(casos.Count);
        JulgamentoDoCaso? parou = null;

        for (var i = 0; i < casos.Count; i++)
        {
            if (parou is not null)
            {
                julgados.Add((parou, 0));
                continue;
            }

            if (saidas.TryGetValue(i, out var saida))
            {
                julgados.Add((Julgar(casos[i], saida, comparador), saida.TempoMs));
                continue;
            }

            julgados.Add((MotivoDaParada(execucao, limites, tempoDeExecucaoMs ?? limites.TempoDeParedeMs), 0));
            var motivo = julgados[^1].Item1;
            parou = motivo with { Detalhe = $"não rodou: o programa parou no caso {i + 1}" };
        }

        return julgados;
    }

    private static JulgamentoDoCaso Julgar(CasoDeTeste caso, SaidaDoCaso saida, Comparador comparador)
    {
        if (saida.Json is not { } json)
        {
            return new JulgamentoDoCaso(Veredito.ErroDeExecucao, string.Empty, saida.Erro);
        }

        return HarnessDeJavaScript.Iguais(caso.Esperado, json, comparador)
            ? new JulgamentoDoCaso(Veredito.Aceito, json, null)
            : new JulgamentoDoCaso(Veredito.RespostaErrada, json, null);
    }

    private static JulgamentoDoCaso MotivoDaParada(EstagioDoPiston execucao, LimitesDoJuiz limites, int tetoMs)
    {
        var stderr = execucao.Stderr ?? string.Empty;
        var minusculo = stderr.ToLowerInvariant();

        if (Array.Exists(MarcadoresDeMemoria, m => minusculo.Contains(m, StringComparison.Ordinal)))
        {
            return new JulgamentoDoCaso(
                Veredito.MemoriaExcedida, string.Empty, $"o programa passou do teto de {limites.MemoriaMaximaKb / 1024} MiB");
        }

        // O motor mata quem passa do teto de saída dele com SIGKILL — o mesmo
        // sinal do tempo. O status separa as duas coisas; sem olhar para ele,
        // um erro de compilação longo do Java (que compila dentro da
        // execução) aparecia como "tempo excedido" em 0,8 s.
        if (execucao.Status is "OL" or "EL")
        {
            return new JulgamentoDoCaso(
                Veredito.ErroDeExecucao,
                string.Empty,
                execucao.Status == "OL"
                    ? "a saída passou do limite do juiz — um print dentro de laço?"
                    : "as mensagens de erro passaram do limite do juiz");
        }

        // Aqui só vale o que o motor diz da execução: o relógio da API mede a
        // compilação junto, e o C# sozinho já passa de 10 s compilando.
        if (execucao.Signal == "SIGKILL" || execucao.Status == "TO")
        {
            return new JulgamentoDoCaso(
                Veredito.TempoExcedido, string.Empty, $"a execução passou de {tetoMs} ms");
        }

        var causa = execucao.Signal is { Length: > 0 } sinal
            ? $"o programa morreu com {sinal}"
            : execucao.Code is not (null or 0)
                ? $"o programa terminou com código {execucao.Code}"
                : "o programa terminou antes de responder este caso";

        // O gcc do motor morre dentro de um script, e o stderr que sobra é a
        // linha do bash ("run: line 6: Segmentation fault ./a.out") — caminho
        // interno do motor, que não ensina nada a quem escreveu o código.
        if (stderr.Contains("Segmentation fault", StringComparison.Ordinal) || execucao.Code == 139)
        {
            return new JulgamentoDoCaso(
                Veredito.ErroDeExecucao,
                string.Empty,
                "falha de segmentação: o programa acessou memória que não era dele (índice fora do vetor? ponteiro nulo?)");
        }

        var resumo = Resumir(stderr);
        return new JulgamentoDoCaso(Veredito.ErroDeExecucao, string.Empty, resumo is null ? causa : $"{causa}: {resumo}");
    }

    /// <summary>
    /// A mensagem do compilador, sem a moldura do motor. O build do C# escreve
    /// no stdout e cerca o erro com o log do MSBuild ("Getting ready...",
    /// "Determining projects to restore..."); dele ficam só as linhas de erro.
    /// </summary>
    private static string? ErroDoCompilador(EstagioDoPiston compilacao)
    {
        var bruto = string.IsNullOrWhiteSpace(compilacao.Stderr) ? compilacao.Stdout : compilacao.Stderr;
        if (string.IsNullOrWhiteSpace(bruto))
        {
            return null;
        }

        var linhas = bruto.Replace("\r\n", "\n", StringComparison.Ordinal).Split('\n');
        var deErro = linhas.Where(l => l.Contains(": error ", StringComparison.Ordinal)).Distinct().ToArray();
        return Resumir(Limpar(deErro.Length > 0 ? string.Join('\n', deErro) : bruto));
    }

    /// <summary>
    /// Tira da mensagem do compilador o que é do harness, não do aluno.
    ///
    /// No Java a <c>Main</c> inteira mora na linha 1 (ver <see cref="HarnessJava"/>),
    /// e o <c>javac</c> cita a linha do erro: um erro do aluno na linha 1 vinha
    /// com duzentos caracteres de harness e a seta apontando para o meio dele.
    /// Sai a citação (e a linha da seta); ficam arquivo, linha e a mensagem.
    /// E o motor renomeia o arquivo (<c>main.c</c> vira <c>main.c.c</c>), o que
    /// só confunde quem lê.
    /// </summary>
    private static string Limpar(string mensagem)
    {
        var linhas = mensagem.Replace("\r\n", "\n", StringComparison.Ordinal).Split('\n').ToList();
        for (var i = 0; i < linhas.Count; i++)
        {
            if (!linhas[i].Contains("__cb", StringComparison.Ordinal))
            {
                continue;
            }

            linhas.RemoveAt(i);
            if (i < linhas.Count && linhas[i].Trim().All(c => c is '^' or '~' or '|' || char.IsWhiteSpace(c) || char.IsDigit(c)))
            {
                linhas.RemoveAt(i);
            }

            i--;
        }

        return ArquivoDuplicado().Replace(string.Join('\n', linhas), "$1");
    }

    [System.Text.RegularExpressions.GeneratedRegex(@"\b(\w+\.(java|cpp|cs|c|py))\.\2\b")]
    private static partial System.Text.RegularExpressions.Regex ArquivoDuplicado();

    private static string? Resumir(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto))
        {
            return null;
        }

        var limpo = texto.Trim();
        return limpo.Length <= 2048 ? limpo : limpo[..2048] + "…";
    }
}
