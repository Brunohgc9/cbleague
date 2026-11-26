import java.util.*;

class Solucao {
    public boolean contemDuplicado(int[] nums) {
        Set<Integer> vistos = new HashSet<>();
        for (int n : nums) {
            if (!vistos.add(n)) return true;
        }
        return false;
    }
}
