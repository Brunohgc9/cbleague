class Solucao {
    public int elementoMajoritario(int[] nums) {
        int candidato = nums[0], votos = 0;
        for (int n : nums) {
            if (votos == 0) candidato = n;
            votos += n == candidato ? 1 : -1;
        }
        return candidato;
    }
}
