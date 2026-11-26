def contemDuplicado(nums: list[int]) -> bool:
    vistos = set()
    for n in nums:
        if n in vistos:
            return True
        vistos.add(n)
    return False
