using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace CBLeague.Api.Juiz;

/// <summary>Como dois resultados são comparados. Espelha o <c>Comparador</c> de <c>packages/compete</c>.</summary>
public enum Comparador
{
    Exato,
    Conjunto,
}

/// <summary>
/// Transforma "a função do aluno" em "um programa que o motor sabe rodar" e
/// transforma a saída dele de volta em veredito.
///
/// O contrato com o motor é este: o <c>stdin</c> carrega <strong>só os
/// argumentos</strong> do caso, nunca o esperado; o <c>stdout</c> devolve o
/// retorno da função numa linha que começa por um marcador sorteado a cada
/// submissão. A comparação acontece aqui, fora do processo do aluno. Assim o
/// valor esperado de um caso oculto nunca entra no lugar onde o código do aluno
/// executa.
///
/// O risco que sobra, dito às claras: o código do aluno roda no mesmo processo
/// que o rodapé, então um código malicioso pode imprimir uma linha com o
/// marcador (ele consegue lê-lo no próprio arquivo). Isso só serve a quem já
/// conhece a resposta de um caso — o que ele não tem para os ocultos. O que o
/// marcador impede é a falsificação barata: um <c>console.log</c> perdido do
/// aluno não vira "resposta" por acidente. Ver ADR-018.
/// </summary>
public static class HarnessDeJavaScript
{
    public const string LinguagemId = "javascript";

    /// <summary>16 bytes do gerador criptográfico: não dá para adivinhar de uma submissão para outra.</summary>
    public static string NovoMarcador() =>
        $"@@cb:{Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant()}:";

    /// <summary>O código do aluno, seguido do rodapé que lê os argumentos, chama a função e imprime o retorno.</summary>
    public static string Montar(string codigoDoAluno, string funcao, string marcador)
    {
        ArgumentNullException.ThrowIfNull(codigoDoAluno);

        // O ";" e as quebras protegem contra um último comentário de linha ou
        // uma expressão sem ponto e vírgula no código do aluno.
        var rodape = string.Join(
            '\n',
            ";",
            "(() => {",
            $"  const __alvo = typeof {funcao} === 'function' ? {funcao} : null;",
            "  if (__alvo === null) {",
            $"    process.stderr.write('não encontrei a função {funcao}(...)');",
            "    process.exit(1);",
            "  }",
            "  const __args = JSON.parse(require('fs').readFileSync(0, 'utf8'));",
            "  const __r = __alvo.apply(null, __args);",
            $"  process.stdout.write('\\n{marcador}' + JSON.stringify(__r === undefined ? null : __r) + '\\n');",
            "})();");

        return codigoDoAluno + "\n" + rodape + "\n";
    }

    /// <summary>
    /// Procura a <em>última</em> linha com o marcador — se o aluno imprimir
    /// lixo depois, a do rodapé continua sendo a que vale — e compara.
    /// </summary>
    public static (bool Confere, string Obtido) Conferir(string stdout, string marcador, string esperadoJson, Comparador comparador)
    {
        string? json = null;

        foreach (var linha in stdout.Replace("\r\n", "\n", StringComparison.Ordinal).Split('\n'))
        {
            if (linha.StartsWith(marcador, StringComparison.Ordinal))
            {
                json = linha[marcador.Length..];
            }
        }

        return json is null ? (false, string.Empty) : (Iguais(esperadoJson, json, comparador), json);
    }

    /// <summary>
    /// Igualdade estrutural de JSON. <c>Conjunto</c> ordena as listas em
    /// profundidade antes de comparar, como o <c>canonico</c> do cliente.
    /// </summary>
    public static bool Iguais(string esperadoJson, string obtidoJson, Comparador comparador)
    {
        JsonNode? esperado;
        JsonNode? obtido;

        try
        {
            esperado = JsonNode.Parse(esperadoJson);
            obtido = JsonNode.Parse(obtidoJson);
        }
        catch (JsonException)
        {
            return false;
        }

        if (comparador is Comparador.Conjunto)
        {
            esperado = Canonico(esperado);
            obtido = Canonico(obtido);
        }

        return JsonNode.DeepEquals(esperado, obtido);
    }

    private static JsonNode? Canonico(JsonNode? no) =>
        no is JsonArray lista
            ? new JsonArray(lista
                // DeepClone: um nó só pode ter um pai, e estes ainda pertencem à lista original.
                .Select(item => Canonico(item?.DeepClone()))
                .OrderBy(item => item?.ToJsonString() ?? "null", StringComparer.Ordinal)
                .ToArray())
            : no;
}
