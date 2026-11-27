from collections import deque


def janelaMaxima(nums: list[int], k: int) -> list[int]:
    fila = deque()
    resposta = []
    for i, n in enumerate(nums):
        while fila and nums[fila[-1]] <= n:
            fila.pop()
        fila.append(i)
        if fila[0] <= i - k:
            fila.popleft()
        if i >= k - 1:
            resposta.append(nums[fila[0]])
    return resposta
