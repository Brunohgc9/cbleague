namespace CBLeague.Api.Juiz;

/// <summary>
/// Quem pode pedir uma solução de referência ou o código correto de uma caça.
///
/// A regra definitiva é de partida (PR04, ADR-015): o gabarito só sai depois do
/// fim, para quem jogou. Ela precisa de uma sessão de partida no servidor, e essa
/// sessão ainda não existe. Até lá a única regra que não mente é a mais
/// simples: <b>fechado por padrão</b>, aberto só onde a configuração diz.
///
/// O piloto automático da demonstração digita a solução de referência, então o
/// desenvolvimento local abre a porta (<c>appsettings.Development.json</c>). Em
/// qualquer outro ambiente, esquecer a chave significa gabarito fechado — o erro
/// que sobra é a demonstração sem piloto, não um gabarito público.
/// </summary>
public sealed class PoliticaDeGabaritos(bool aberto)
{
    public const string Chave = "GabaritosAbertos";

    public bool Aberto { get; } = aberto;

    public static PoliticaDeGabaritos DaConfiguracao(IConfiguration configuracao) =>
        // `TryParse` e não `GetValue<bool>`: um valor torto na chave não pode
        // derrubar a subida da API, e também não pode abrir o gabarito.
        new(bool.TryParse(configuracao[Chave], out var aberto) && aberto);
}
