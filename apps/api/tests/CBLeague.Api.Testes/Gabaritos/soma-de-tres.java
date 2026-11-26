import java.util.*;

class Solucao {
    public int[][] somaDeTres(int[] nums) {
        int[] v = nums.clone();
        Arrays.sort(v);
        List<int[]> resposta = new ArrayList<>();
        for (int i = 0; i + 2 < v.length; i++) {
            if (i > 0 && v[i] == v[i - 1]) continue;
            int j = i + 1, k = v.length - 1;
            while (j < k) {
                int soma = v[i] + v[j] + v[k];
                if (soma < 0) j++;
                else if (soma > 0) k--;
                else {
                    resposta.add(new int[] { v[i], v[j], v[k] });
                    j++;
                    while (j < k && v[j] == v[j - 1]) j++;
                    k--;
                }
            }
        }
        return resposta.toArray(new int[0][]);
    }
}
