#include <stdbool.h>
#include <stdlib.h>
#include <string.h>

static int comparar(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}

bool contemDuplicado(int* nums, int numsTamanho) {
    int* copia = malloc(sizeof(int) * (numsTamanho > 0 ? numsTamanho : 1));
    memcpy(copia, nums, sizeof(int) * numsTamanho);
    qsort(copia, numsTamanho, sizeof(int), comparar);
    bool repetido = false;
    for (int i = 1; i < numsTamanho && !repetido; i++) repetido = copia[i] == copia[i - 1];
    free(copia);
    return repetido;
}
