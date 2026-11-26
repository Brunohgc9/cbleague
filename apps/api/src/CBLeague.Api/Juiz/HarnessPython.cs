using System.Text.Json;

namespace CBLeague.Api.Juiz;

/// <summary>
/// Python: o único do lote que lê JSON sozinho, então o stdin é o próprio JSON
/// dos casos (ver <see cref="HarnessEmLote.Montar"/>). Tudo dentro de uma
/// função, com prefixo <c>__cb_</c>: nada do harness vira global que o código
/// do aluno enxergue ou sobrescreva.
/// </summary>
public static class HarnessPython
{
    public static string Rodape(Assinatura assinatura, string marcador)
    {
        var marca = JsonSerializer.Serialize(marcador);

        return $$"""
            def __cb_main():
                import json, sys, time
                casos = json.loads(sys.stdin.read())
                for i, args in enumerate(casos):
                    t = time.perf_counter()
                    try:
                        r = {{assinatura.Funcao}}(*args)
                        ms = int((time.perf_counter() - t) * 1000)
                        s = "=" + json.dumps(r, separators=(",", ":"))
                    except Exception as e:
                        ms = int((time.perf_counter() - t) * 1000)
                        s = "!" + (type(e).__name__ + ": " + str(e)).replace("\n", " ")
                    print("\n" + {{marca}} + str(i) + ":" + str(ms) + s, flush=True)
            __cb_main()

            """;
    }
}
