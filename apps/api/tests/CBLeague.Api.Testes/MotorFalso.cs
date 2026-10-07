using CBLeague.Api.Juiz;

namespace CBLeague.Api.Testes;

/// <summary>
/// O duplo do motor.
///
/// Existe porque o Piston de verdade precisa de contêiner privilegiado,
/// <c>isolate</c> e gigabytes de pacotes: um teste que dependesse dele não
/// rodaria no CI e, por não rodar, não protegeria nada. Este duplo grava o que
/// recebeu — é assim que os testes provam que os limites saíram daqui de dentro
/// e chegaram ao pedido.
/// </summary>
internal sealed class MotorFalso(Func<int, string, ExecucaoMedida> responder) : IClienteDePiston
{
    private int _chamadas;

    /// <summary>Um por caso julgado, na ordem.</summary>
    public List<(Linguagem Linguagem, string Codigo, string Entrada)> Pedidos { get; } = [];

    public Task<ExecucaoMedida> ExecutarAsync(
        Linguagem linguagem,
        string codigo,
        string entrada,
        CancellationToken ct)
    {
        Pedidos.Add((linguagem, codigo, entrada));
        return Task.FromResult(responder(_chamadas++, entrada));
    }

    /// <summary>Responde a mesma coisa sempre. O caso mais comum.</summary>
    public static MotorFalso Sempre(RespostaDoPiston resposta, int tempoMs = 20) =>
        new((_, _) => new ExecucaoMedida(resposta, tempoMs));

    public static RespostaDoPiston Saida(string stdout) =>
        new() { Run = new EstagioDoPiston { Stdout = stdout, Stderr = "", Code = 0 } };
}
