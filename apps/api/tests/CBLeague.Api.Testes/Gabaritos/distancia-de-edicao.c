#include <stdlib.h>
#include <string.h>

int distanciaDeEdicao(char* palavra1, char* palavra2) {
    int m = (int)strlen(palavra1), n = (int)strlen(palavra2);
    int* anterior = malloc(sizeof(int) * (n + 1));
    int* atual = malloc(sizeof(int) * (n + 1));
    for (int j = 0; j <= n; j++) anterior[j] = j;
    for (int i = 1; i <= m; i++) {
        atual[0] = i;
        for (int j = 1; j <= n; j++) {
            if (palavra1[i - 1] == palavra2[j - 1]) {
                atual[j] = anterior[j - 1];
            } else {
                int menor = anterior[j] < atual[j - 1] ? anterior[j] : atual[j - 1];
                if (anterior[j - 1] < menor) menor = anterior[j - 1];
                atual[j] = 1 + menor;
            }
        }
        int* troca = anterior;
        anterior = atual;
        atual = troca;
    }
    int resposta = anterior[n];
    free(anterior);
    free(atual);
    return resposta;
}
