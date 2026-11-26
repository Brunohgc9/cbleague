def aguaDaChuva(alturas: list[int]) -> int:
    i, j = 0, len(alturas) - 1
    max_esquerda = max_direita = total = 0
    while i < j:
        if alturas[i] < alturas[j]:
            max_esquerda = max(max_esquerda, alturas[i])
            total += max_esquerda - alturas[i]
            i += 1
        else:
            max_direita = max(max_direita, alturas[j])
            total += max_direita - alturas[j]
            j -= 1
    return total
