#include <stdlib.h>
#include <string.h>

static int compararLetras(const void* a, const void* b) { return *(const char*)a - *(const char*)b; }

char*** agruparAnagramas(char** palavras, int palavrasTamanho, int* tamanhoDoRetorno, int** colunasDoRetorno) {
    char** chaves = malloc((palavrasTamanho + 1) * sizeof(char*));
    char*** grupos = malloc((palavrasTamanho + 1) * sizeof(char**));
    int* tamanhos = calloc(palavrasTamanho + 1, sizeof(int));
    int n = 0;
    for (int i = 0; i < palavrasTamanho; i++) {
        char* chave = malloc(strlen(palavras[i]) + 1);
        strcpy(chave, palavras[i]);
        qsort(chave, strlen(chave), 1, compararLetras);
        int g = 0;
        while (g < n && strcmp(chaves[g], chave) != 0) g++;
        if (g == n) { chaves[n] = chave; grupos[n] = malloc(palavrasTamanho * sizeof(char*)); n++; }
        grupos[g][tamanhos[g]++] = palavras[i];
    }
    *tamanhoDoRetorno = n;
    *colunasDoRetorno = tamanhos;
    return grupos;
}
