using System;

public class Solucao
{
    public int distanciaDeEdicao(string palavra1, string palavra2)
    {
        int m = palavra1.Length, n = palavra2.Length;
        var anterior = new int[n + 1];
        var atual = new int[n + 1];
        for (var j = 0; j <= n; j++) anterior[j] = j;
        for (var i = 1; i <= m; i++)
        {
            atual[0] = i;
            for (var j = 1; j <= n; j++)
            {
                if (palavra1[i - 1] == palavra2[j - 1]) atual[j] = anterior[j - 1];
                else atual[j] = 1 + Math.Min(Math.Min(anterior[j], atual[j - 1]), anterior[j - 1]);
            }
            (anterior, atual) = (atual, anterior);
        }
        return anterior[n];
    }
}
