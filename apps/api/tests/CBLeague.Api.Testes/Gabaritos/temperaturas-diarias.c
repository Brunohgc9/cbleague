#include <stdlib.h>

int* temperaturasDiarias(int* temperaturas, int temperaturasTamanho, int* tamanhoDoRetorno) {
    int* resposta = calloc(temperaturasTamanho > 0 ? temperaturasTamanho : 1, sizeof(int));
    int* pilha = malloc(sizeof(int) * (temperaturasTamanho > 0 ? temperaturasTamanho : 1));
    int topo = 0;
    for (int i = 0; i < temperaturasTamanho; i++) {
        while (topo > 0 && temperaturas[pilha[topo - 1]] < temperaturas[i]) {
            int j = pilha[--topo];
            resposta[j] = i - j;
        }
        pilha[topo++] = i;
    }
    free(pilha);
    *tamanhoDoRetorno = temperaturasTamanho;
    return resposta;
}
