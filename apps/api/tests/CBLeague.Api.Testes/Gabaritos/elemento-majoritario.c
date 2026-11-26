int elementoMajoritario(int* nums, int numsTamanho) {
    int candidato = nums[0], votos = 0;
    for (int i = 0; i < numsTamanho; i++) {
        if (votos == 0) candidato = nums[i];
        votos += nums[i] == candidato ? 1 : -1;
    }
    return candidato;
}
