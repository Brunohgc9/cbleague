class Solucao {
    public int roubar(int[] casas) {
        int sem = 0, com = 0;
        for (int valor : casas) {
            int melhor = Math.max(com, sem + valor);
            sem = com;
            com = melhor;
        }
        return com;
    }
}
