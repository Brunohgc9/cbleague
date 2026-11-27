def sequenciaConsecutiva(nums: list[int]) -> int:
    vistos = set(nums)
    melhor = 0
    for n in vistos:
        if n - 1 in vistos:
            continue
        tamanho = 1
        while n + tamanho in vistos:
            tamanho += 1
        melhor = max(melhor, tamanho)
    return melhor
