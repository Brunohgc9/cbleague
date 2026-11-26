def maiorSubstring(s: str) -> int:
    ultimo, inicio, melhor = {}, 0, 0
    for i, c in enumerate(s):
        if ultimo.get(c, -1) >= inicio:
            inicio = ultimo[c] + 1
        ultimo[c] = i
        melhor = max(melhor, i - inicio + 1)
    return melhor
