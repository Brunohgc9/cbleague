def somaDeTres(nums: list[int]) -> list[list[int]]:
    nums = sorted(nums)
    resposta = []
    for i in range(len(nums) - 2):
        if i > 0 and nums[i] == nums[i - 1]:
            continue
        j, k = i + 1, len(nums) - 1
        while j < k:
            soma = nums[i] + nums[j] + nums[k]
            if soma < 0:
                j += 1
            elif soma > 0:
                k -= 1
            else:
                resposta.append([nums[i], nums[j], nums[k]])
                j += 1
                while j < k and nums[j] == nums[j - 1]:
                    j += 1
                k -= 1
    return resposta
