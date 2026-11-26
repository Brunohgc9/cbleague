def moedas(moedas: list[int], alvo: int) -> int:
    INF = alvo + 1
    dp = [0] + [INF] * alvo
    for v in range(1, alvo + 1):
        for m in moedas:
            if m <= v and dp[v - m] + 1 < dp[v]:
                dp[v] = dp[v - m] + 1
    return -1 if dp[alvo] == INF else dp[alvo]
