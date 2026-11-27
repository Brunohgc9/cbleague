using System.Collections.Generic;

public class Solucao
{
    public int[] janelaMaxima(int[] nums, int k)
    {
        var fila = new LinkedList<int>();
        var resposta = new int[nums.Length - k + 1];
        for (var i = 0; i < nums.Length; i++)
        {
            while (fila.Count > 0 && nums[fila.Last!.Value] <= nums[i]) fila.RemoveLast();
            fila.AddLast(i);
            if (fila.First!.Value <= i - k) fila.RemoveFirst();
            if (i >= k - 1) resposta[i - k + 1] = nums[fila.First.Value];
        }
        return resposta;
    }
}
