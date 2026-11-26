import java.util.*;

class Solucao {
    public int moedas(int[] moedas, int alvo) {
        int[] dp = new int[alvo + 1];
        Arrays.fill(dp, alvo + 1);
        dp[0] = 0;
        for (int v = 1; v <= alvo; v++)
            for (int m : moedas)
                if (m <= v) dp[v] = Math.min(dp[v], dp[v - m] + 1);
        return dp[alvo] > alvo ? -1 : dp[alvo];
    }
}
