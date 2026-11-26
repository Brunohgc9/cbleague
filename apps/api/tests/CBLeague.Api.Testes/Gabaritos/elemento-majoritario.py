def elementoMajoritario(nums: list[int]) -> int:
    candidato, votos = nums[0], 0
    for n in nums:
        if votos == 0:
            candidato = n
        votos += 1 if n == candidato else -1
    return candidato
