using System;
using System.Collections.Generic;

public class Solucao
{
    public int sequenciaConsecutiva(int[] nums)
    {
        var vistos = new HashSet<long>();
        foreach (var n in nums) vistos.Add(n);
        var melhor = 0;
        foreach (var n in vistos)
        {
            if (vistos.Contains(n - 1)) continue;
            var tamanho = 1;
            while (vistos.Contains(n + tamanho)) tamanho++;
            melhor = Math.Max(melhor, tamanho);
        }
        return melhor;
    }
}
