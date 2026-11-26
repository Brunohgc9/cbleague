def numeroDeIlhas(grade: list[list[int]]) -> int:
    linhas, colunas = len(grade), len(grade[0]) if grade else 0
    visto = [[False] * colunas for _ in range(linhas)]
    ilhas = 0
    for i in range(linhas):
        for j in range(colunas):
            if grade[i][j] == 1 and not visto[i][j]:
                ilhas += 1
                pilha = [(i, j)]
                visto[i][j] = True
                while pilha:
                    a, b = pilha.pop()
                    for x, y in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                        if 0 <= x < linhas and 0 <= y < colunas and grade[x][y] == 1 and not visto[x][y]:
                            visto[x][y] = True
                            pilha.append((x, y))
    return ilhas
