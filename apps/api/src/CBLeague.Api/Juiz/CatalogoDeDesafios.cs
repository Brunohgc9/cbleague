namespace CBLeague.Api.Juiz;

/// <summary>Um caso de teste: entra por <c>stdin</c>, sai por <c>stdout</c>.</summary>
/// <param name="Oculto">
/// Caso escondido. A entrada, o esperado e o obtido não voltam para o cliente —
/// só o veredito. É o que impede alguém de descobrir os casos por tentativa e
/// escrever um `if` para cada um.
/// </param>
public sealed record CasoDeTeste(string Entrada, string Esperado, bool Oculto = false);

/// <summary>
/// Um desafio julgável pelo juiz server-side.
/// </summary>
/// <remarks>
/// A diferença para <c>packages/compete/src/desafios.ts</c> é o formato do caso,
/// e ela é obrigatória: lá o caso é uma lista de argumentos de JavaScript porque
/// o browser chama uma função; aqui o caso é texto porque o motor executa um
/// <em>programa inteiro</em> e a única coisa que C, Java e Python têm em comum é
/// ler de <c>stdin</c> e escrever em <c>stdout</c>. Tentar compartilhar o mesmo
/// formato entre os dois lados obrigaria a inventar uma serialização de
/// argumentos para seis linguagens — muito mais caro que escrever o caso duas
/// vezes.
/// </remarks>
public sealed record Desafio(
    string Id,
    string Titulo,
    string FormatoDaEntrada,
    string FormatoDaSaida,
    IReadOnlyList<CasoDeTeste> Casos);

/// <summary>
/// O catálogo de desafios do juiz.
///
/// Em memória e em código nesta fatia. Quando o conteúdo sair de
/// <c>content/</c> ou de um banco, só esta classe muda — quem julga fala com a
/// interface de busca, não com a lista.
/// </summary>
public sealed class CatalogoDeDesafios
{
    private static readonly Desafio[] Desafios =
    [
        new(
            Id: "duas-somas",
            Titulo: "Duas somas",
            FormatoDaEntrada: "Linha 1: os números separados por espaço. Linha 2: o alvo.",
            FormatoDaSaida: "Os dois índices, em ordem crescente, separados por espaço.",
            Casos:
            [
                new("2 7 11 15\n9\n", "0 1\n"),
                new("3 2 4\n6\n", "1 2\n"),
                new("3 3\n6\n", "0 1\n"),
                new("-1 -2 -3 -4 -5\n-8\n", "2 4\n", Oculto: true),
                new("0 4 3 0\n0\n", "0 3\n", Oculto: true),
            ]),
        new(
            Id: "melhor-lucro",
            Titulo: "Melhor lucro",
            FormatoDaEntrada: "Linha 1: os preços por dia, separados por espaço.",
            FormatoDaSaida: "O maior lucro possível com uma compra e uma venda. 0 se não houver.",
            Casos:
            [
                new("7 1 5 3 6 4\n", "5\n"),
                new("7 6 4 3 1\n", "0\n"),
                new("1 2\n", "1\n"),
                new("2 4 1\n", "2\n", Oculto: true),
                new("3 3 3 3\n", "0\n", Oculto: true),
            ]),
        new(
            Id: "balanceado",
            Titulo: "Parênteses balanceados",
            FormatoDaEntrada: "Linha 1: a sequência de (), [] e {}.",
            FormatoDaSaida: "sim ou nao.",
            Casos:
            [
                new("()\n", "sim\n"),
                new("()[]{}\n", "sim\n"),
                new("(]\n", "nao\n"),
                new("([)]\n", "nao\n", Oculto: true),
                new("{[]}\n", "sim\n", Oculto: true),
            ]),
    ];

    public IReadOnlyList<Desafio> Todos => Desafios;

    /// <inheritdoc cref="CatalogoDeLinguagens.Buscar"/>
    public Desafio? Buscar(string? id) =>
        id is null ? null : Array.Find(Desafios, d => string.Equals(d.Id, id, StringComparison.Ordinal));
}
