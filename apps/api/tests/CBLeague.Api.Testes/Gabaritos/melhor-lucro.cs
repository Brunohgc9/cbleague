using System;

public class Solucao
{
    public int melhorLucro(int[] precos)
    {
        int menor = int.MaxValue, lucro = 0;
        foreach (var p in precos) { menor = Math.Min(menor, p); lucro = Math.Max(lucro, p - menor); }
        return lucro;
    }
}
