int maiorSoma(int* nums, int numsTamanho) {
    int atual = nums[0], melhor = nums[0];
    for (int i = 1; i < numsTamanho; i++) {
        atual = nums[i] > atual + nums[i] ? nums[i] : atual + nums[i];
        if (atual > melhor) melhor = atual;
    }
    return melhor;
}
