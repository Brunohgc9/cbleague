static void afundar(int** grade, int linhas, int* colunas, int i, int j) {
    if (i < 0 || i >= linhas || j < 0 || j >= colunas[i] || grade[i][j] != 1) return;
    grade[i][j] = 0;
    afundar(grade, linhas, colunas, i + 1, j);
    afundar(grade, linhas, colunas, i - 1, j);
    afundar(grade, linhas, colunas, i, j + 1);
    afundar(grade, linhas, colunas, i, j - 1);
}

int numeroDeIlhas(int** grade, int gradeTamanho, int* gradeColunas) {
    int ilhas = 0;
    for (int i = 0; i < gradeTamanho; i++)
        for (int j = 0; j < gradeColunas[i]; j++)
            if (grade[i][j] == 1) { ilhas++; afundar(grade, gradeTamanho, gradeColunas, i, j); }
    return ilhas;
}
