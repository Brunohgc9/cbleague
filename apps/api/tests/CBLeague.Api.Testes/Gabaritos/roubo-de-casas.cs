using System;

public class Solucao
{
    public int roubar(int[] casas)
    {
        int sem = 0, com = 0;
        foreach (var valor in casas)
        {
            var melhor = Math.Max(com, sem + valor);
            sem = com;
            com = melhor;
        }
        return com;
    }
}
