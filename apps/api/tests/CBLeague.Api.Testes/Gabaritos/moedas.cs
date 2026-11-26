using System;

public class Solucao
{
    public int moedas(int[] moedas, int alvo)
    {
        var dp = new int[alvo + 1];
        for (var v = 1; v <= alvo; v++)
        {
            dp[v] = alvo + 1;
            foreach (var m in moedas)
                if (m <= v) dp[v] = Math.Min(dp[v], dp[v - m] + 1);
        }
        return dp[alvo] > alvo ? -1 : dp[alvo];
    }
}
