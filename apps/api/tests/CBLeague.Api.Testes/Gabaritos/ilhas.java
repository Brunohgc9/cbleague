class Solucao {
    public int numeroDeIlhas(int[][] grade) {
        int ilhas = 0;
        for (int i = 0; i < grade.length; i++)
            for (int j = 0; j < grade[i].length; j++)
                if (grade[i][j] == 1) { ilhas++; afundar(grade, i, j); }
        return ilhas;
    }

    private void afundar(int[][] g, int i, int j) {
        if (i < 0 || i >= g.length || j < 0 || j >= g[i].length || g[i][j] != 1) return;
        g[i][j] = 0;
        afundar(g, i + 1, j); afundar(g, i - 1, j); afundar(g, i, j + 1); afundar(g, i, j - 1);
    }
}
