def subirEscada(n: int) -> int:
    anterior, atual = 1, 1
    for _ in range(2, n + 1):
        anterior, atual = atual, anterior + atual
    return atual
