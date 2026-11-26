class Solucao {
    public int subirEscada(int n) {
        int anterior = 1, atual = 1;
        for (int i = 2; i <= n; i++) {
            int proximo = anterior + atual;
            anterior = atual;
            atual = proximo;
        }
        return atual;
    }
}
