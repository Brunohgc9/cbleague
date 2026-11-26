using System.Collections.Generic;

public class Solucao
{
    public bool ehAnagrama(string s, string t)
    {
        if (s.Length != t.Length) return false;
        var contagem = new Dictionary<char, int>();
        foreach (var c in s) contagem[c] = contagem.GetValueOrDefault(c) + 1;
        foreach (var c in t)
        {
            var resta = contagem.GetValueOrDefault(c) - 1;
            if (resta < 0) return false;
            contagem[c] = resta;
        }
        return true;
    }
}
