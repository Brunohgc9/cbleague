def distanciaDeEdicao(palavra1: str, palavra2: str) -> int:
    anterior = list(range(len(palavra2) + 1))
    for i in range(1, len(palavra1) + 1):
        atual = [i]
        for j in range(1, len(palavra2) + 1):
            if palavra1[i - 1] == palavra2[j - 1]:
                atual.append(anterior[j - 1])
            else:
                atual.append(1 + min(anterior[j], atual[j - 1], anterior[j - 1]))
        anterior = atual
    return anterior[-1]
