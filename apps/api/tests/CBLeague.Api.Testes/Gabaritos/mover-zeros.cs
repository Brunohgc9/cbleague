public class Solucao
{
    public int[] moverZeros(int[] nums)
    {
        var escrita = 0;
        foreach (var n in nums)
        {
            if (n != 0) nums[escrita++] = n;
        }
        for (var i = escrita; i < nums.Length; i++) nums[i] = 0;
        return nums;
    }
}
