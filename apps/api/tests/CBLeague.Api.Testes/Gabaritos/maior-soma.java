class Solucao {
    public int maiorSoma(int[] nums) {
        int atual = nums[0], melhor = nums[0];
        for (int i = 1; i < nums.length; i++) {
            atual = Math.max(nums[i], atual + nums[i]);
            melhor = Math.max(melhor, atual);
        }
        return melhor;
    }
}
