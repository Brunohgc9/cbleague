#include <stdlib.h>

int* produtoExcetoSi(int* nums, int numsTamanho, int* tamanhoDoRetorno) {
    int* resposta = malloc(sizeof(int) * numsTamanho);
    int prefixo = 1;
    for (int i = 0; i < numsTamanho; i++) {
        resposta[i] = prefixo;
        prefixo *= nums[i];
    }
    int sufixo = 1;
    for (int i = numsTamanho - 1; i >= 0; i--) {
        resposta[i] *= sufixo;
        sufixo *= nums[i];
    }
    *tamanhoDoRetorno = numsTamanho;
    return resposta;
}
