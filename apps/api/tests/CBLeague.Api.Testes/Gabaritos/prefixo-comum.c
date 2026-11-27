#include <stdlib.h>
#include <string.h>

char* prefixoComum(char** palavras, int palavrasTamanho) {
    int tamanho = (int)strlen(palavras[0]);
    for (int i = 1; i < palavrasTamanho; i++) {
        int j = 0;
        while (j < tamanho && palavras[i][j] != '\0' && palavras[i][j] == palavras[0][j]) j++;
        tamanho = j;
    }
    char* resposta = malloc(tamanho + 1);
    memcpy(resposta, palavras[0], tamanho);
    resposta[tamanho] = '\0';
    return resposta;
}
