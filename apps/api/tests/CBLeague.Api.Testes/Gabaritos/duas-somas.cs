using System.Collections.Generic;

public class Solucao
{
    public int[] duasSomas(int[] nums, int alvo)
    {
        var visto = new Dictionary<int, int>();
        for (var i = 0; i < nums.Length; i++)
        {
            if (visto.TryGetValue(alvo - nums[i], out var j)) return new[] { j, i };
            visto[nums[i]] = i;
        }
        return new int[0];
    }
}
