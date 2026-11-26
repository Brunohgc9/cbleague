def duasSomas(nums: list[int], alvo: int) -> list[int]:
    visto = {}
    for i, n in enumerate(nums):
        if alvo - n in visto:
            return [visto[alvo - n], i]
        visto[n] = i
    return []
