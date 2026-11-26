using System.Text.Json;

namespace CBLeague.Api.Juiz;

/// <summary>O tipo escalar no fundo de um valor de teste.</summary>
public enum BaseDoTipo
{
    Int,
    Double,
    Bool,
    String,
}

/// <summary>
/// O tipo de um parâmetro ou do retorno, num vocabulário que as seis linguagens
/// conseguem escrever: um escalar e quantas listas encaixadas há em volta dele
/// (<c>int</c>, <c>int[]</c>, <c>string[][]</c>).
///
/// É declarado no dado do desafio, e não inferido dos casos, porque inferir
/// erra justamente onde dói: um caso <c>[[]]</c> não diz o tipo de dentro, e
/// uma assinatura que muda conforme o caso oculto denunciaria o caso oculto.
/// O lado público (<c>packages/compete</c>) declara o mesmo texto, e o teste de
/// deriva cobra que os dois batam.
/// </summary>
public sealed record TipoDeValor(BaseDoTipo Base, int Listas)
{
    public static TipoDeValor Ler(string texto)
    {
        ArgumentNullException.ThrowIfNull(texto);

        var listas = 0;
        var resto = texto.Trim();
        while (resto.EndsWith("[]", StringComparison.Ordinal))
        {
            listas++;
            resto = resto[..^2];
        }

        var base_ = resto switch
        {
            "int" => BaseDoTipo.Int,
            "double" => BaseDoTipo.Double,
            "bool" => BaseDoTipo.Bool,
            "string" => BaseDoTipo.String,
            _ => throw new FormatException($"tipo desconhecido: '{texto}'"),
        };

        return listas > 2
            ? throw new FormatException($"'{texto}' tem mais de duas listas encaixadas; nenhum harness sabe escrever isso")
            : new TipoDeValor(base_, listas);
    }

    /// <summary>Um nível de lista a menos: o tipo de cada elemento.</summary>
    public TipoDeValor Elemento => Listas == 0
        ? throw new InvalidOperationException("escalar não tem elemento")
        : this with { Listas = Listas - 1 };

    /// <summary>Se o valor JSON tem esta forma. É o que valida o dado na subida.</summary>
    public bool Aceita(JsonElement valor) => Listas > 0
        ? valor.ValueKind == JsonValueKind.Array && valor.EnumerateArray().All(Elemento.Aceita)
        : Base switch
        {
            BaseDoTipo.Int => valor.ValueKind == JsonValueKind.Number && valor.TryGetInt32(out _),
            BaseDoTipo.Double => valor.ValueKind == JsonValueKind.Number,
            BaseDoTipo.Bool => valor.ValueKind is JsonValueKind.True or JsonValueKind.False,
            _ => valor.ValueKind == JsonValueKind.String,
        };

    public override string ToString() =>
        Base.ToString().ToLowerInvariant() + string.Concat(Enumerable.Repeat("[]", Listas));
}

public sealed record Parametro(string Nome, TipoDeValor Tipo);

/// <summary>A assinatura da função que o aluno escreve, em termos neutros de linguagem.</summary>
public sealed record Assinatura(string Funcao, IReadOnlyList<Parametro> Parametros, TipoDeValor Retorno);
