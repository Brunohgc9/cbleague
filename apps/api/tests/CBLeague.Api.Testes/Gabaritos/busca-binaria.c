int busca(int* nums, int numsTamanho, int alvo) {
    int inicio = 0, fim = numsTamanho - 1;
    while (inicio <= fim) {
        int meio = inicio + (fim - inicio) / 2;
        if (nums[meio] == alvo) return meio;
        if (nums[meio] < alvo) inicio = meio + 1;
        else fim = meio - 1;
    }
    return -1;
}
