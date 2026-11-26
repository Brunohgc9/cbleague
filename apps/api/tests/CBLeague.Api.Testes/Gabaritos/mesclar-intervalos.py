def mesclarIntervalos(intervalos: list[list[int]]) -> list[list[int]]:
    resposta = []
    for inicio, fim in sorted(intervalos):
        if resposta and inicio <= resposta[-1][1]:
            resposta[-1][1] = max(resposta[-1][1], fim)
        else:
            resposta.append([inicio, fim])
    return resposta
