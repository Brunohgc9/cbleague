import java.util.*;

class Solucao {
    public boolean ehAnagrama(String s, String t) {
        if (s.length() != t.length()) return false;
        Map<Character, Integer> contagem = new HashMap<>();
        for (char c : s.toCharArray()) contagem.merge(c, 1, Integer::sum);
        for (char c : t.toCharArray()) {
            int resta = contagem.getOrDefault(c, 0) - 1;
            if (resta < 0) return false;
            contagem.put(c, resta);
        }
        return true;
    }
}
