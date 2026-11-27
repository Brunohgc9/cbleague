#include <stdlib.h>

int* janelaMaxima(int* nums, int numsTamanho, int k, int* tamanhoDoRetorno) {
    int* fila = malloc(sizeof(int) * numsTamanho);
    int* resposta = malloc(sizeof(int) * numsTamanho);
    int inicio = 0, fim = 0, quantos = 0;
    for (int i = 0; i < numsTamanho; i++) {
        while (fim > inicio && nums[fila[fim - 1]] <= nums[i]) fim--;
        fila[fim++] = i;
        if (fila[inicio] <= i - k) inicio++;
        if (i >= k - 1) resposta[quantos++] = nums[fila[inicio]];
    }
    free(fila);
    *tamanhoDoRetorno = quantos;
    return resposta;
}
