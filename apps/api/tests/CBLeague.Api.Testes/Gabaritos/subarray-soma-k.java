import java.util.HashMap;
import java.util.Map;

class Solucao {
    public int subarraysComSoma(int[] nums, int k) {
        Map<Long, Integer> vezes = new HashMap<>();
        vezes.put(0L, 1);
        long soma = 0;
        int total = 0;
        for (int n : nums) {
            soma += n;
            total += vezes.getOrDefault(soma - k, 0);
            vezes.merge(soma, 1, Integer::sum);
        }
        return total;
    }
}
