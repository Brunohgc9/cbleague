def melhorLucro(precos: list[int]) -> int:
    menor, lucro = float('inf'), 0
    for p in precos:
        menor = min(menor, p)
        lucro = max(lucro, p - menor)
    return lucro
