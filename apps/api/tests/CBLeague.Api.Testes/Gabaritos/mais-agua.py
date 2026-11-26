def maisAgua(alturas: list[int]) -> int:
    i, j, melhor = 0, len(alturas) - 1, 0
    while i < j:
        melhor = max(melhor, min(alturas[i], alturas[j]) * (j - i))
        if alturas[i] < alturas[j]:
            i += 1
        else:
            j -= 1
    return melhor
