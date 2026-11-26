def produtoExcetoSi(nums: list[int]) -> list[int]:
    resposta = [1] * len(nums)
    prefixo = 1
    for i in range(len(nums)):
        resposta[i] = prefixo
        prefixo *= nums[i]
    sufixo = 1
    for i in range(len(nums) - 1, -1, -1):
        resposta[i] *= sufixo
        sufixo *= nums[i]
    return resposta
