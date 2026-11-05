using System.Reflection;
using System.Text.Json;

namespace CBLeague.Api.Juiz;

/// <summary>
/// Um desafio de função: o aluno escreve <c>funcao(...)</c> em JavaScript e os
/// casos são listas de argumentos. É o formato de <c>packages/compete</c>,
/// agora com o lado secreto — casos ocultos e solução de referência — morando
/// só aqui.
/// </summary>
/// <param name="Julgavel">
/// O mesmo desafio no formato que o <see cref="ServicoDeJulgamento"/> entende:
/// <c>Entrada</c> é o JSON dos argumentos (vai para o stdin), <c>Esperado</c> é
/// o JSON do retorno.
/// </param>
/// <param name="Referencia">
/// A solução (desafio) ou o código correto (caça). Nunca entra na resposta de
/// uma submissão; só os endpoints de gabarito a devolvem.
/// </param>
public sealed record DesafioDeFuncao(
    string Id,
    string Funcao,
    Comparador Comparador,
    string Referencia,
    Desafio Julgavel);

/// <summary>
/// Os dois catálogos de função (desafios e caças), lidos de JSON embutido no
/// assembly.
///
/// JSON e não C# porque esse conteúdo é dado: o teste de consistência, a
/// revisão de conteúdo e qualquer script o leem sem compilar nada. Embutido e
/// não arquivo solto porque o contêiner de publicação não precisa montar volume
/// para o juiz funcionar.
///
/// Na caça todos os casos são públicos (a tela mostra o esperado de todos, é a
/// mecânica do jogo), então <c>oculto</c> é ignorado: o segredo da caça é o
/// código correto, não os casos.
/// </summary>
public sealed class CatalogoDeFuncoes
{
    private readonly Dictionary<string, DesafioDeFuncao> _desafios;
    private readonly Dictionary<string, DesafioDeFuncao> _cacas;

    public CatalogoDeFuncoes()
        : this(
            Ler("Dados.desafios-de-funcao.json", "solucao", respeitarOcultos: true),
            Ler("Dados.cacas.json", "correto", respeitarOcultos: false))
    {
    }

    // O construtor de listas é privado de propósito: público, o contêiner o
    // escolheria (tem mais parâmetros) e satisfaria `IEnumerable<T>` com uma lista
    // vazia — a API subia com os dois catálogos vazios e todo id dava 404.
    private CatalogoDeFuncoes(IEnumerable<DesafioDeFuncao> desafios, IEnumerable<DesafioDeFuncao> cacas)
    {
        _desafios = desafios.ToDictionary(d => d.Id, StringComparer.Ordinal);
        _cacas = cacas.ToDictionary(d => d.Id, StringComparer.Ordinal);
    }

    public IReadOnlyCollection<DesafioDeFuncao> Desafios => _desafios.Values;

    public IReadOnlyCollection<DesafioDeFuncao> Cacas => _cacas.Values;

    public DesafioDeFuncao? BuscarDesafio(string? id) =>
        id is not null && _desafios.TryGetValue(id, out var d) ? d : null;

    public DesafioDeFuncao? BuscarCaca(string? id) =>
        id is not null && _cacas.TryGetValue(id, out var d) ? d : null;

    private static List<DesafioDeFuncao> Ler(string recurso, string campoDaReferencia, bool respeitarOcultos)
    {
        using var fluxo = Assembly.GetExecutingAssembly().GetManifestResourceStream(recurso)
            ?? throw new InvalidOperationException($"recurso embutido ausente: {recurso}");
        using var documento = JsonDocument.Parse(fluxo);

        var lista = new List<DesafioDeFuncao>();

        foreach (var item in documento.RootElement.EnumerateArray())
        {
            var id = item.GetProperty("id").GetString()!;
            var casos = item.GetProperty("casos").EnumerateArray()
                .Select(c => new CasoDeTeste(
                    c.GetProperty("entrada").GetRawText(),
                    c.GetProperty("esperado").GetRawText(),
                    respeitarOcultos && c.GetProperty("oculto").GetBoolean()))
                .ToArray();

            lista.Add(new DesafioDeFuncao(
                id,
                item.GetProperty("funcao").GetString()!,
                item.GetProperty("comparador").GetString() == "conjunto" ? Comparador.Conjunto : Comparador.Exato,
                item.GetProperty(campoDaReferencia).GetString()!,
                new Desafio(id, id, FormatoDaEntrada: string.Empty, FormatoDaSaida: string.Empty, casos)));
        }

        return lista;
    }
}
