public class Solucao
{
    public int busca(int[] nums, int alvo)
    {
        int inicio = 0, fim = nums.Length - 1;
        while (inicio <= fim)
        {
            var meio = inicio + (fim - inicio) / 2;
            if (nums[meio] == alvo) return meio;
            if (nums[meio] < alvo) inicio = meio + 1;
            else fim = meio - 1;
        }
        return -1;
    }
}
