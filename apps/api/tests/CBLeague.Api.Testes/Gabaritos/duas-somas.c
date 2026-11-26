#include <stdlib.h>

int* duasSomas(int* nums, int numsTamanho, int alvo, int* tamanhoDoRetorno) {
    int* r = malloc(2 * sizeof(int));
    *tamanhoDoRetorno = 2;
    for (int i = 0; i < numsTamanho; i++)
        for (int j = i + 1; j < numsTamanho; j++)
            if (nums[i] + nums[j] == alvo) { r[0] = i; r[1] = j; return r; }
    *tamanhoDoRetorno = 0;
    return r;
}
