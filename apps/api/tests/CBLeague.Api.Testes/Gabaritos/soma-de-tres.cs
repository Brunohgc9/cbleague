using System;
using System.Collections.Generic;

public class Solucao
{
    public int[][] somaDeTres(int[] nums)
    {
        var v = (int[])nums.Clone();
        Array.Sort(v);
        var resposta = new List<int[]>();
        for (var i = 0; i + 2 < v.Length; i++)
        {
            if (i > 0 && v[i] == v[i - 1]) continue;
            int j = i + 1, k = v.Length - 1;
            while (j < k)
            {
                var soma = v[i] + v[j] + v[k];
                if (soma < 0) j++;
                else if (soma > 0) k--;
                else
                {
                    resposta.Add(new[] { v[i], v[j], v[k] });
                    j++;
                    while (j < k && v[j] == v[j - 1]) j++;
                    k--;
                }
            }
        }
        return resposta.ToArray();
    }
}
