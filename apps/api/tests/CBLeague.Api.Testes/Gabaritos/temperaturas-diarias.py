def temperaturasDiarias(temperaturas: list[int]) -> list[int]:
    resposta = [0] * len(temperaturas)
    pilha = []
    for i, t in enumerate(temperaturas):
        while pilha and temperaturas[pilha[-1]] < t:
            j = pilha.pop()
            resposta[j] = i - j
        pilha.append(i)
    return resposta
