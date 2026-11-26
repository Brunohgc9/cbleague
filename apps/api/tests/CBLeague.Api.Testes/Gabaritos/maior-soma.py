def maiorSoma(nums: list[int]) -> int:
    atual = melhor = nums[0]
    for n in nums[1:]:
        atual = max(n, atual + n)
        melhor = max(melhor, atual)
    return melhor
