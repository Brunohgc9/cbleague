int aguaDaChuva(int* alturas, int alturasTamanho) {
    int i = 0, j = alturasTamanho - 1, maxEsquerda = 0, maxDireita = 0, total = 0;
    while (i < j) {
        if (alturas[i] < alturas[j]) {
            if (alturas[i] > maxEsquerda) maxEsquerda = alturas[i];
            total += maxEsquerda - alturas[i];
            i++;
        } else {
            if (alturas[j] > maxDireita) maxDireita = alturas[j];
            total += maxDireita - alturas[j];
            j--;
        }
    }
    return total;
}
