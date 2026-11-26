class Solucao {
    public int[] moverZeros(int[] nums) {
        int escrita = 0;
        for (int n : nums) {
            if (n != 0) nums[escrita++] = n;
        }
        for (int i = escrita; i < nums.length; i++) nums[i] = 0;
        return nums;
    }
}
