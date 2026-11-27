def subarraysComSoma(nums: list[int], k: int) -> int:
    vezes = {0: 1}
    soma = 0
    total = 0
    for n in nums:
        soma += n
        total += vezes.get(soma - k, 0)
        vezes[soma] = vezes.get(soma, 0) + 1
    return total
