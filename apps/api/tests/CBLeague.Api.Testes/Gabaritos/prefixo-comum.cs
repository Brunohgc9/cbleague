public class Solucao
{
    public string prefixoComum(string[] palavras)
    {
        var prefixo = palavras[0];
        foreach (var palavra in palavras)
        {
            while (!palavra.StartsWith(prefixo, System.StringComparison.Ordinal)) prefixo = prefixo[..^1];
        }
        return prefixo;
    }
}
