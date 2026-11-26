public class Solucao
{
    public int numeroDeIlhas(int[][] grade)
    {
        var ilhas = 0;
        for (var i = 0; i < grade.Length; i++)
            for (var j = 0; j < grade[i].Length; j++)
                if (grade[i][j] == 1) { ilhas++; Afundar(grade, i, j); }
        return ilhas;
    }

    private static void Afundar(int[][] g, int i, int j)
    {
        if (i < 0 || i >= g.Length || j < 0 || j >= g[i].Length || g[i][j] != 1) return;
        g[i][j] = 0;
        Afundar(g, i + 1, j); Afundar(g, i - 1, j); Afundar(g, i, j + 1); Afundar(g, i, j - 1);
    }
}
