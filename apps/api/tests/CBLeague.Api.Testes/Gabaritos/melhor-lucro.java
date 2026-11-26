class Solucao {
    public int melhorLucro(int[] precos) {
        int menor = Integer.MAX_VALUE, lucro = 0;
        for (int p : precos) { menor = Math.min(menor, p); lucro = Math.max(lucro, p - menor); }
        return lucro;
    }
}
