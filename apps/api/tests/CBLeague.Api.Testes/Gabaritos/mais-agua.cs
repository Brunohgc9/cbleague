using System;

public class Solucao
{
    public int maisAgua(int[] alturas)
    {
        int i = 0, j = alturas.Length - 1, melhor = 0;
        while (i < j)
        {
            melhor = Math.Max(melhor, Math.Min(alturas[i], alturas[j]) * (j - i));
            if (alturas[i] < alturas[j]) i++;
            else j--;
        }
        return melhor;
    }
}
