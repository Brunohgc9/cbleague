#include <stdlib.h>

static int comparar(const void* a, const void* b) {
    int x = *(const int*)a, y = *(const int*)b;
    return (x > y) - (x < y);
}

int sequenciaConsecutiva(int* nums, int numsTamanho) {
    if (numsTamanho == 0) return 0;
    qsort(nums, numsTamanho, sizeof(int), comparar);
    int melhor = 1, atual = 1;
    for (int i = 1; i < numsTamanho; i++) {
        if (nums[i] == nums[i - 1]) continue;
        if ((long long)nums[i] == (long long)nums[i - 1] + 1) atual++;
        else atual = 1;
        if (atual > melhor) melhor = atual;
    }
    return melhor;
}
