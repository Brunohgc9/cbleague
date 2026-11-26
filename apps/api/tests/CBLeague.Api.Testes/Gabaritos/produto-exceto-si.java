class Solucao {
    public int[] produtoExcetoSi(int[] nums) {
        int n = nums.length;
        int[] resposta = new int[n];
        int prefixo = 1;
        for (int i = 0; i < n; i++) { resposta[i] = prefixo; prefixo *= nums[i]; }
        int sufixo = 1;
        for (int i = n - 1; i >= 0; i--) { resposta[i] *= sufixo; sufixo *= nums[i]; }
        return resposta;
    }
}
