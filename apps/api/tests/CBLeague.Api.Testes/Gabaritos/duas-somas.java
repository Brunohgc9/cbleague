import java.util.*;

public class Solucao {
    public int[] duasSomas(int[] nums, int alvo) {
        Map<Integer, Integer> visto = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            Integer j = visto.get(alvo - nums[i]);
            if (j != null) return new int[] { j, i };
            visto.put(nums[i], i);
        }
        return new int[0];
    }
}
