public class Solucao
{
    public int buscaRotacionada(int[] nums, int alvo)
    {
        int inicio = 0, fim = nums.Length - 1;
        while (inicio <= fim)
        {
            var meio = inicio + (fim - inicio) / 2;
            if (nums[meio] == alvo) return meio;
            if (nums[inicio] <= nums[meio])
            {
                if (nums[inicio] <= alvo && alvo < nums[meio]) fim = meio - 1;
                else inicio = meio + 1;
            }
            else
            {
                if (nums[meio] < alvo && alvo <= nums[fim]) inicio = meio + 1;
                else fim = meio - 1;
            }
        }
        return -1;
    }
}
