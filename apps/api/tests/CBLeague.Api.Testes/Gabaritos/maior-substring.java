import java.util.*;

class Solucao {
    public int maiorSubstring(String s) {
        Map<Character, Integer> ultimo = new HashMap<>();
        int inicio = 0, melhor = 0;
        for (int i = 0; i < s.length(); i++) {
            Integer antes = ultimo.get(s.charAt(i));
            if (antes != null && antes >= inicio) inicio = antes + 1;
            ultimo.put(s.charAt(i), i);
            melhor = Math.max(melhor, i - inicio + 1);
        }
        return melhor;
    }
}
