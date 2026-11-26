#include <algorithm>
#include <vector>
using namespace std;

int moedas(vector<int> moedas, int alvo) {
    vector<int> dp(alvo + 1, alvo + 1);
    dp[0] = 0;
    for (int v = 1; v <= alvo; v++)
        for (int m : moedas)
            if (m <= v) dp[v] = min(dp[v], dp[v - m] + 1);
    return dp[alvo] > alvo ? -1 : dp[alvo];
}
