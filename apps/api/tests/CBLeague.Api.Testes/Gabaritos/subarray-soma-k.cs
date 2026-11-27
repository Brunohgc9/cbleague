using System.Collections.Generic;

public class Solucao
{
    public int subarraysComSoma(int[] nums, int k)
    {
        var vezes = new Dictionary<long, int> { [0] = 1 };
        long soma = 0;
        var total = 0;
        foreach (var n in nums)
        {
            soma += n;
            if (vezes.TryGetValue(soma - k, out var v)) total += v;
            vezes[soma] = vezes.GetValueOrDefault(soma) + 1;
        }
        return total;
    }
}
