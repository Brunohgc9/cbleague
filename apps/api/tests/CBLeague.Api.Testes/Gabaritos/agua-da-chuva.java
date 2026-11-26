class Solucao {
    public int aguaDaChuva(int[] alturas) {
        int i = 0, j = alturas.length - 1, maxEsquerda = 0, maxDireita = 0, total = 0;
        while (i < j) {
            if (alturas[i] < alturas[j]) {
                maxEsquerda = Math.max(maxEsquerda, alturas[i]);
                total += maxEsquerda - alturas[i++];
            } else {
                maxDireita = Math.max(maxDireita, alturas[j]);
                total += maxDireita - alturas[j--];
            }
        }
        return total;
    }
}
