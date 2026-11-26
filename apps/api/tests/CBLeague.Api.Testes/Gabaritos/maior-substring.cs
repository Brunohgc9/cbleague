using System;
using System.Collections.Generic;

public class Solucao
{
    public int maiorSubstring(string s)
    {
        var ultimo = new Dictionary<char, int>();
        int inicio = 0, melhor = 0;
        for (var i = 0; i < s.Length; i++)
        {
            if (ultimo.TryGetValue(s[i], out var antes) && antes >= inicio) inicio = antes + 1;
            ultimo[s[i]] = i;
            melhor = Math.Max(melhor, i - inicio + 1);
        }
        return melhor;
    }
}
