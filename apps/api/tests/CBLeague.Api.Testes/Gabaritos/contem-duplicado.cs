using System.Collections.Generic;

public class Solucao
{
    public bool contemDuplicado(int[] nums)
    {
        var vistos = new HashSet<int>();
        foreach (var n in nums)
        {
            if (!vistos.Add(n)) return true;
        }
        return false;
    }
}
