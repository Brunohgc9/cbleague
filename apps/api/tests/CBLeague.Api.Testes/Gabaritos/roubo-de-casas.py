def roubar(casas: list[int]) -> int:
    sem, com = 0, 0
    for valor in casas:
        sem, com = com, max(com, sem + valor)
    return com
