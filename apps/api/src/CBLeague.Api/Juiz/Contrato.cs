namespace CBLeague.Api.Juiz;

/// <summary>O corpo de <c>POST /submissoes</c>.</summary>
public sealed record PedidoDeSubmissao(string? DesafioId, string? Linguagem, string? Codigo);

/// <summary>O corpo de <c>POST /desafios/{id}/submissoes</c> e de <c>POST /cacas/{id}/correcoes</c>.</summary>
/// <param name="Linguagem">Ausente é JavaScript: é o que o cliente mandava antes de haver escolha.</param>
public sealed record PedidoDeFuncao(string? Codigo, string? Linguagem = null);

/// <summary>A solução de referência de um desafio, ou o código correto de uma caça.</summary>
public sealed record Gabarito(string Id, string Codigo);

/// <summary>Um caso julgado, como o cliente o vê.</summary>
/// <param name="Entrada">
/// <c>null</c> em caso oculto. Isto e os dois campos abaixo são a razão de o DTO
/// existir separado de <see cref="CasoDeTeste"/>: o modelo interno tem sempre a
/// entrada, o DTO só a tem quando é permitido mostrá-la.
/// </param>
/// <param name="TempoMs">
/// Tempo de parede medido pela API, não tempo de CPU. Ver
/// <see cref="ExecucaoMedida.TempoDeParedeMs"/>.
/// </param>
/// <param name="MemoriaKb">
/// Sempre <c>null</c> hoje, e o campo existe assim mesmo.
///
/// O Piston não mede consumo de memória — ele só impõe o teto. Um campo ausente
/// diria ao cliente "esqueci"; um campo nulo diz "não foi medido", que é a
/// verdade, e o dia em que o motor passar a medir nada muda no contrato.
/// </param>
public sealed record CasoJulgado(
    int Indice,
    bool Oculto,
    Veredito Veredito,
    int TempoMs,
    long? MemoriaKb,
    string? Entrada,
    string? Esperado,
    string? Obtido,
    string? Detalhe);

/// <summary>A resposta de <c>POST /submissoes</c>.</summary>
/// <param name="Veredito">
/// O do primeiro caso que não passou, ou <c>aceito</c>. É o veredito que a tela
/// mostra grande; o detalhe por caso está em <paramref name="Casos"/>.
/// </param>
public sealed record ResultadoDaSubmissao(
    string DesafioId,
    string Linguagem,
    string Versao,
    Veredito Veredito,
    int Aprovados,
    int Total,
    int TempoMsTotal,
    IReadOnlyList<CasoJulgado> Casos);

/// <summary>Uma linguagem, como o cliente a vê.</summary>
public sealed record LinguagemPublica(string Id, string Nome, string Versao, bool Visualizavel);

/// <summary>
/// Entrada que não dá para julgar: linguagem que não existe, desafio que não
/// existe, código vazio ou grande demais.
///
/// Separada de qualquer outra falha porque só ela vira 400. Tudo mais é 500 ou
/// 502, e misturar as duas coisas é como se perde a diferença entre "você
/// mandou errado" e "nós quebramos".
/// </summary>
public sealed class PedidoInvalidoException(string campo, string mensagem) : Exception(mensagem)
{
    public string Campo { get; } = campo;
}
