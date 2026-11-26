class Solucao {
    public int maisAgua(int[] alturas) {
        int i = 0, j = alturas.length - 1, melhor = 0;
        while (i < j) {
            melhor = Math.max(melhor, Math.min(alturas[i], alturas[j]) * (j - i));
            if (alturas[i] < alturas[j]) i++;
            else j--;
        }
        return melhor;
    }
}
