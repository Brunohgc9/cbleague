int* moverZeros(int* nums, int numsTamanho, int* tamanhoDoRetorno) {
    int escrita = 0;
    for (int i = 0; i < numsTamanho; i++) {
        if (nums[i] != 0) nums[escrita++] = nums[i];
    }
    for (int i = escrita; i < numsTamanho; i++) nums[i] = 0;
    *tamanhoDoRetorno = numsTamanho;
    return nums;
}
