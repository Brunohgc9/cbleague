using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace CBLeague.Api.Juiz;

/// <summary>O que o programa disse sobre um caso: quanto tempo levou e o retorno (JSON) ou a exceção.</summary>
public sealed record SaidaDoCaso(int TempoMs, string? Json, string? Erro);

/// <summary>O programa que vai ao motor e o stdin que o alimenta.</summary>
public sealed record ProgramaEmLote(string Codigo, string Entrada);

/// <summary>
/// O juiz das linguagens que não são JavaScript: C, C++, C#, Java e Python.
///
/// ══ Por que em lote ════════════════════════════════════════════════════════
///
/// O JavaScript manda um pedido ao motor por caso (<see cref="HarnessDeJavaScript"/>).
/// Aqui não dá: o Piston não guarda compilação entre pedidos, e o C# leva ~10 s
/// para compilar um "olá" (medido; ver <see cref="Linguagem.TempoDeCompilacaoMs"/>).
/// Sete casos seriam sete compilações e mais de um minuto por submissão.
///
/// Então é uma execução só: o código do aluno, seguido de um <c>main</c> gerado
/// que lê os argumentos de <strong>todos</strong> os casos do stdin, chama a
/// função caso a caso e imprime, para cada um, uma linha
///
/// <code>{marcador}{indice}:{ms}={retorno em JSON}</code>
///
/// ou, quando a chamada lança, <c>{marcador}{indice}:{ms}!{mensagem}</c>. Cada
/// linha sai com <c>flush</c>: se o processo morrer no caso 4 (segfault, pilha
/// estourada, tempo), os casos 0–3 já estão na saída e continuam julgados.
///
/// ══ Por que os argumentos vão pelo stdin, e não no fonte ═══════════════════
///
/// A primeira versão escrevia os argumentos como literais no programa. Rodando
/// contra o motor de verdade apareceu o problema: o compilador <em>cita a linha</em>
/// do erro, e um <c>}</c> esquecido pelo aluno fazia o <c>gcc</c> ou o
/// <c>javac</c> citar linhas do harness — com as entradas dos casos ocultos
/// dentro, direto para a tela. E o aluno podia simplesmente ler o próprio
/// arquivo-fonte e devolver o conteúdo num caso visível. No stdin, o fonte não
/// tem dado nenhum, e o harness consome a entrada inteira antes de chamar a
/// função do aluno. O <strong>esperado</strong> nunca sai da API: a comparação
/// é aqui, com <see cref="HarnessDeJavaScript.Iguais"/>.
///
/// O stdin é JSON para o Python (que o lê sozinho) e, para C, C++, C# e Java,
/// uma sequência de números separados por espaço que um <c>scanf</c> lê sem
/// biblioteca: inteiro e decimal como são, booleano como 0/1, texto como
/// tamanho seguido dos bytes UTF-8, lista como tamanho seguido dos elementos.
/// </summary>
public static class HarnessEmLote
{
    private static readonly HashSet<string> Atendidas = ["python", "c", "cpp", "csharp", "java"];

    public static bool Atende(string linguagemId) => Atendidas.Contains(linguagemId);

    /// <param name="casos">Um elemento por caso: o array JSON dos argumentos.</param>
    public static ProgramaEmLote Montar(
        string linguagemId,
        string codigoDoAluno,
        Assinatura assinatura,
        IReadOnlyList<JsonElement> casos,
        string marcador)
    {
        ArgumentNullException.ThrowIfNull(codigoDoAluno);
        ArgumentNullException.ThrowIfNull(assinatura);
        ArgumentNullException.ThrowIfNull(casos);

        foreach (var caso in casos)
        {
            if (caso.GetArrayLength() != assinatura.Parametros.Count)
            {
                throw new InvalidOperationException(
                    $"{assinatura.Funcao}: um caso tem {caso.GetArrayLength()} argumentos e a assinatura, {assinatura.Parametros.Count}");
            }
        }

        // O rodapé vem *depois* do código do aluno para os números de linha
        // do compilador continuarem batendo com o que a pessoa vê.
        var rodape = linguagemId switch
        {
            "python" => HarnessPython.Rodape(assinatura, marcador),
            "java" => HarnessJava.Rodape(assinatura, casos.Count, marcador),
            "csharp" => HarnessCSharp.Rodape(assinatura, casos.Count, marcador),
            "cpp" => HarnessCpp.Rodape(assinatura, casos.Count, marcador),
            "c" => HarnessC.Rodape(assinatura, casos.Count, marcador),
            _ => throw new ArgumentException($"o lote não atende '{linguagemId}'", nameof(linguagemId)),
        };

        var codigo = linguagemId == "java"
            ? HarnessJava.Montar(codigoDoAluno, rodape)
            : codigoDoAluno + "\n" + rodape;

        var entrada = linguagemId == "python"
            ? JsonSerializer.Serialize(casos)
            : Numeros(assinatura, casos);

        return new ProgramaEmLote(codigo, entrada);
    }

    /// <summary>Os argumentos de todos os casos, em ordem, no formato de números.</summary>
    private static string Numeros(Assinatura assinatura, IReadOnlyList<JsonElement> casos)
    {
        var b = new StringBuilder();
        foreach (var caso in casos)
        {
            var i = 0;
            foreach (var argumento in caso.EnumerateArray())
            {
                Numeros(b, assinatura.Parametros[i++].Tipo, argumento);
            }

            b.Append('\n');
        }

        return b.ToString();
    }

    private static void Numeros(StringBuilder b, TipoDeValor tipo, JsonElement valor)
    {
        if (tipo.Listas > 0)
        {
            b.Append(valor.GetArrayLength().ToString(CultureInfo.InvariantCulture)).Append(' ');
            foreach (var item in valor.EnumerateArray())
            {
                Numeros(b, tipo.Elemento, item);
            }

            return;
        }

        switch (tipo.Base)
        {
            case BaseDoTipo.Bool:
                b.Append(valor.GetBoolean() ? '1' : '0');
                break;
            case BaseDoTipo.Double:
                b.Append(valor.GetDouble().ToString("R", CultureInfo.InvariantCulture));
                break;
            case BaseDoTipo.String:
                var octetos = Encoding.UTF8.GetBytes(valor.GetString() ?? string.Empty);
                b.Append(octetos.Length.ToString(CultureInfo.InvariantCulture));
                foreach (var octeto in octetos)
                {
                    b.Append(' ').Append(octeto.ToString(CultureInfo.InvariantCulture));
                }

                break;
            default:
                b.Append(valor.GetRawText());
                break;
        }

        b.Append(' ');
    }

    /// <summary>
    /// Lê a saída inteira e devolve o que cada caso disse. Vale a <em>última</em>
    /// linha de cada índice, pelo mesmo motivo do JavaScript: lixo impresso
    /// depois não apaga o que o rodapé escreveu.
    /// </summary>
    public static IReadOnlyDictionary<int, SaidaDoCaso> Ler(string stdout, string marcador)
    {
        var padrao = new Regex("^" + Regex.Escape(marcador) + @"(\d+):(\d+)([=!])(.*)$", RegexOptions.CultureInvariant);
        var lidos = new Dictionary<int, SaidaDoCaso>();

        foreach (var linha in (stdout ?? string.Empty).Replace("\r\n", "\n", StringComparison.Ordinal).Split('\n'))
        {
            var casou = padrao.Match(linha);
            if (!casou.Success)
            {
                continue;
            }

            var indice = int.Parse(casou.Groups[1].Value, CultureInfo.InvariantCulture);
            var ms = int.TryParse(casou.Groups[2].Value, CultureInfo.InvariantCulture, out var lido) ? lido : 0;
            var resto = casou.Groups[4].Value;

            lidos[indice] = casou.Groups[3].Value == "="
                ? new SaidaDoCaso(ms, resto, null)
                : new SaidaDoCaso(ms, null, resto.Length == 0 ? "a chamada lançou uma exceção" : resto);
        }

        return lidos;
    }

    /* ── Literais de texto ─────────────────────────────────────────────── */

    /// <summary>
    /// String de C e C++. Fora do ASCII imprimível vai em octal de três dígitos
    /// — octal e não <c>\x</c>, porque <c>\x</c> come quantos dígitos hex vierem
    /// depois e <c>"\xC3a"</c> seria um byte só. <c>?</c> vira <c>\?</c> porque
    /// o gcc em <c>-std=c11</c> ainda processa trígrafos (<c>??(</c> é <c>[</c>).
    /// </summary>
    public static string TextoC(string valor)
    {
        var b = new StringBuilder("\"");
        foreach (var octeto in Encoding.UTF8.GetBytes(valor))
        {
            _ = octeto switch
            {
                (byte)'"' => b.Append("\\\""),
                (byte)'\\' => b.Append("\\\\"),
                (byte)'?' => b.Append("\\?"),
                < 0x20 or >= 0x7F => b.Append('\\').Append(Convert.ToString(octeto, 8).PadLeft(3, '0')),
                _ => b.Append((char)octeto),
            };
        }

        return b.Append('"').ToString();
    }

    /// <summary>
    /// String de C# e Java. Fora do ASCII vai como <c>\uXXXX</c>: o fonte do
    /// Java é lido no encoding da plataforma do contêiner, que não é UTF-8.
    /// Controle vai em octal no Java e em <c>\u</c> no C#: no Java o <c>\u</c>
    /// é traduzido <em>antes</em> do léxico, e um <c>\u000a</c> quebraria a
    /// linha no meio da string.
    /// </summary>
    public static string TextoJvmOuClr(string valor, bool java)
    {
        var b = new StringBuilder("\"");
        foreach (var c in valor)
        {
            _ = c switch
            {
                '"' => b.Append("\\\""),
                '\\' => b.Append("\\\\"),
                < ' ' when java => b.Append('\\').Append(Convert.ToString(c, 8).PadLeft(3, '0')),
                < ' ' or >= (char)0x7F => b.Append("\\u").Append(((int)c).ToString("x4", CultureInfo.InvariantCulture)),
                _ => b.Append(c),
            };
        }

        return b.Append('"').ToString();
    }
}
