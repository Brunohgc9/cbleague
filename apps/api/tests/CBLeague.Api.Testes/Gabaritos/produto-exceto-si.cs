public class Solucao
{
    public int[] produtoExcetoSi(int[] nums)
    {
        var n = nums.Length;
        var resposta = new int[n];
        var prefixo = 1;
        for (var i = 0; i < n; i++) { resposta[i] = prefixo; prefixo *= nums[i]; }
        var sufixo = 1;
        for (var i = n - 1; i >= 0; i--) { resposta[i] *= sufixo; sufixo *= nums[i]; }
        return resposta;
    }
}
