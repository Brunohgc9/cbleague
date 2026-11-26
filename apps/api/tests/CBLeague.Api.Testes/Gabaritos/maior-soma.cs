using System;

public class Solucao
{
    public int maiorSoma(int[] nums)
    {
        int atual = nums[0], melhor = nums[0];
        for (var i = 1; i < nums.Length; i++)
        {
            atual = Math.Max(nums[i], atual + nums[i]);
            melhor = Math.Max(melhor, atual);
        }
        return melhor;
    }
}
