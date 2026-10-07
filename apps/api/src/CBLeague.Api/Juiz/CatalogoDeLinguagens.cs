using Microsoft.Extensions.Options;

namespace CBLeague.Api.Juiz;

/// <summary>
/// Uma linguagem que o juiz aceita.
/// </summary>
/// <param name="Id">O que o cliente manda. Estável, nosso, em minúsculas.</param>
/// <param name="Nome">O que a tela mostra.</param>
/// <param name="RuntimeNoPiston">
/// O nome que o motor conhece. É diferente do nosso de propósito: <c>cpp</c> no
/// nosso lado é <c>c++</c> no Piston, e <c>csharp</c> é <c>csharp.net</c>.
/// Se um dia trocarmos de motor, esta coluna é a única que muda.
/// </param>
/// <param name="Versao">Versão do pacote instalado no motor.</param>
/// <param name="Arquivo">
/// Nome do arquivo entregue ao motor. Não é cosmético: <c>javac</c> exige que a
/// classe pública se chame como o arquivo, e é por isso que Java tem
/// <c>Main.java</c> e o gabarito do desafio fala em <c>public class Main</c>.
/// </param>
/// <param name="Visualizavel">
/// Se o programa também roda no browser com trace passo a passo (ADR-003).
/// Só Python e JavaScript. A tela usa isto para decidir se oferece o botão de
/// visualizar ou só o de submeter — sem precisar saber a regra da ADR.
/// </param>
public sealed record Linguagem(
    string Id,
    string Nome,
    string RuntimeNoPiston,
    string Versao,
    string Arquivo,
    bool Visualizavel);

/// <summary>
/// As seis linguagens, e só elas.
///
/// A lista é código, não configuração, porque adicionar uma linguagem não é
/// mexer num número: é escolher nome de arquivo, decidir se ela é visualizável
/// e garantir que o pacote existe no motor. Isso passa por revisão. Só a
/// <em>versão</em> é configurável — ver <see cref="LimitesDoJuiz.Versoes"/>.
/// </summary>
public sealed class CatalogoDeLinguagens
{
    // As versões aqui são as dos pacotes que `infra/provisionar-piston.sh`
    // instala. Se o operador instalar outras, `Juiz:Versoes` corrige sem build.
    private static readonly Linguagem[] Padrao =
    [
        new("javascript", "JavaScript", "javascript", "18.15.0", "main.js", Visualizavel: true),
        new("python", "Python", "python", "3.10.0", "main.py", Visualizavel: true),
        new("c", "C", "c", "10.2.0", "main.c", Visualizavel: false),
        new("cpp", "C++", "c++", "10.2.0", "main.cpp", Visualizavel: false),
        new("csharp", "C#", "csharp.net", "5.0.201", "main.cs", Visualizavel: false),
        new("java", "Java", "java", "15.0.2", "Main.java", Visualizavel: false),
    ];

    private readonly Dictionary<string, Linguagem> _porId;

    public CatalogoDeLinguagens(IOptions<LimitesDoJuiz> limites)
    {
        var versoes = limites.Value.Versoes;

        _porId = Padrao.ToDictionary(
            linguagem => linguagem.Id,
            linguagem => versoes.TryGetValue(linguagem.Id, out var versao) && !string.IsNullOrWhiteSpace(versao)
                ? linguagem with { Versao = versao }
                : linguagem,
            StringComparer.Ordinal);
    }

    public IReadOnlyList<Linguagem> Todas => Padrao.Select(l => _porId[l.Id]).ToArray();

    /// <summary>
    /// Devolve <c>null</c> em vez de lançar, porque "linguagem que não existe" é
    /// entrada de usuário — a resposta certa é 400, não 500.
    /// </summary>
    public Linguagem? Buscar(string? id) =>
        id is not null && _porId.TryGetValue(id, out var linguagem) ? linguagem : null;
}
