import java.util.HashSet;
import java.util.Set;

class Solucao {
    public int sequenciaConsecutiva(int[] nums) {
        Set<Long> vistos = new HashSet<>();
        for (int n : nums) vistos.add((long) n);
        int melhor = 0;
        for (long n : vistos) {
            if (vistos.contains(n - 1)) continue;
            int tamanho = 1;
            while (vistos.contains(n + tamanho)) tamanho++;
            melhor = Math.max(melhor, tamanho);
        }
        return melhor;
    }
}
