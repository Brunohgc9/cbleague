#include <stdlib.h>

int moedas(int* moedas, int moedasTamanho, int alvo) {
    int* dp = malloc((alvo + 1) * sizeof(int));
    dp[0] = 0;
    for (int v = 1; v <= alvo; v++) {
        dp[v] = alvo + 1;
        for (int k = 0; k < moedasTamanho; k++)
            if (moedas[k] <= v && dp[v - moedas[k]] + 1 < dp[v]) dp[v] = dp[v - moedas[k]] + 1;
    }
    int r = dp[alvo] > alvo ? -1 : dp[alvo];
    free(dp);
    return r;
}
