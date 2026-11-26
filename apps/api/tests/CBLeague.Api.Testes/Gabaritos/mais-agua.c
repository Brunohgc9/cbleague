int maisAgua(int* alturas, int alturasTamanho) {
    int i = 0, j = alturasTamanho - 1, melhor = 0;
    while (i < j) {
        int altura = alturas[i] < alturas[j] ? alturas[i] : alturas[j];
        int area = altura * (j - i);
        if (area > melhor) melhor = area;
        if (alturas[i] < alturas[j]) i++;
        else j--;
    }
    return melhor;
}
