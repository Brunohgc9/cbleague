class Solucao {
    public int distanciaDeEdicao(String palavra1, String palavra2) {
        int m = palavra1.length(), n = palavra2.length();
        int[] anterior = new int[n + 1], atual = new int[n + 1];
        for (int j = 0; j <= n; j++) anterior[j] = j;
        for (int i = 1; i <= m; i++) {
            atual[0] = i;
            for (int j = 1; j <= n; j++) {
                if (palavra1.charAt(i - 1) == palavra2.charAt(j - 1)) atual[j] = anterior[j - 1];
                else atual[j] = 1 + Math.min(Math.min(anterior[j], atual[j - 1]), anterior[j - 1]);
            }
            int[] troca = anterior;
            anterior = atual;
            atual = troca;
        }
        return anterior[n];
    }
}
