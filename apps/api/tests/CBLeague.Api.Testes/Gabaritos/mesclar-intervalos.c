#include <stdlib.h>

static int porInicio(const void* a, const void* b) {
    const int* x = *(int* const*)a;
    const int* y = *(int* const*)b;
    return (x[0] > y[0]) - (x[0] < y[0]);
}

int** mesclarIntervalos(int** intervalos, int intervalosTamanho, int* intervalosColunas,
                        int* tamanhoDoRetorno, int** colunasDoRetorno) {
    (void)intervalosColunas;
    qsort(intervalos, intervalosTamanho, sizeof(int*), porInicio);
    int** resposta = malloc(sizeof(int*) * intervalosTamanho);
    int* colunas = malloc(sizeof(int) * intervalosTamanho);
    int n = 0;
    for (int i = 0; i < intervalosTamanho; i++) {
        int inicio = intervalos[i][0], fim = intervalos[i][1];
        if (n > 0 && inicio <= resposta[n - 1][1]) {
            if (fim > resposta[n - 1][1]) resposta[n - 1][1] = fim;
        } else {
            resposta[n] = malloc(sizeof(int) * 2);
            resposta[n][0] = inicio;
            resposta[n][1] = fim;
            colunas[n] = 2;
            n++;
        }
    }
    *tamanhoDoRetorno = n;
    *colunasDoRetorno = colunas;
    return resposta;
}
