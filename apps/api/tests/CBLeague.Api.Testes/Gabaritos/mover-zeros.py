def moverZeros(nums: list[int]) -> list[int]:
    escrita = 0
    for n in nums:
        if n != 0:
            nums[escrita] = n
            escrita += 1
    for i in range(escrita, len(nums)):
        nums[i] = 0
    return nums
