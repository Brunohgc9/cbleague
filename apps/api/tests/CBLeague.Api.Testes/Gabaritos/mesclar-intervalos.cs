using System;
using System.Collections.Generic;
using System.Linq;

public class Solucao
{
    public int[][] mesclarIntervalos(int[][] intervalos)
    {
        var resposta = new List<int[]>();
        foreach (var intervalo in intervalos.OrderBy(i => i[0]))
        {
            if (resposta.Count > 0 && intervalo[0] <= resposta[^1][1])
            {
                resposta[^1][1] = Math.Max(resposta[^1][1], intervalo[1]);
            }
            else
            {
                resposta.Add(new[] { intervalo[0], intervalo[1] });
            }
        }
        return resposta.ToArray();
    }
}
