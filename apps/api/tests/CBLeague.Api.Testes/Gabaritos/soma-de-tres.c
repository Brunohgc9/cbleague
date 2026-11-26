#include <stdlib.h>
#include <string.h>

static int comparar(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}

int** somaDeTres(int* nums, int numsTamanho, int* tamanhoDoRetorno, int** colunasDoRetorno) {
    int* v = malloc(sizeof(int) * (numsTamanho > 0 ? numsTamanho : 1));
    memcpy(v, nums, sizeof(int) * numsTamanho);
    qsort(v, numsTamanho, sizeof(int), comparar);
    int capacidade = 16, n = 0;
    int** resposta = malloc(sizeof(int*) * capacidade);
    for (int i = 0; i + 2 < numsTamanho; i++) {
        if (i > 0 && v[i] == v[i - 1]) continue;
        int j = i + 1, k = numsTamanho - 1;
        while (j < k) {
            int soma = v[i] + v[j] + v[k];
            if (soma < 0) j++;
            else if (soma > 0) k--;
            else {
                if (n == capacidade) {
                    capacidade *= 2;
                    resposta = realloc(resposta, sizeof(int*) * capacidade);
                }
                resposta[n] = malloc(sizeof(int) * 3);
                resposta[n][0] = v[i];
                resposta[n][1] = v[j];
                resposta[n][2] = v[k];
                n++;
                j++;
                while (j < k && v[j] == v[j - 1]) j++;
                k--;
            }
        }
    }
    int* colunas = malloc(sizeof(int) * (n > 0 ? n : 1));
    for (int i = 0; i < n; i++) colunas[i] = 3;
    free(v);
    *tamanhoDoRetorno = n;
    *colunasDoRetorno = colunas;
    return resposta;
}
