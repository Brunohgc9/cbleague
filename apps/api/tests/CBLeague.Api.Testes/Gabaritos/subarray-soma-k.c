int subarraysComSoma(int* nums, int numsTamanho, int k) {
    int total = 0;
    for (int i = 0; i < numsTamanho; i++) {
        long long soma = 0;
        for (int j = i; j < numsTamanho; j++) {
            soma += nums[j];
            if (soma == k) total++;
        }
    }
    return total;
}
