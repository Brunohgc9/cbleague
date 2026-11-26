import java.util.*;

class Solucao {
    public String[][] agruparAnagramas(String[] palavras) {
        Map<String, List<String>> grupos = new LinkedHashMap<>();
        for (String p : palavras) {
            char[] letras = p.toCharArray();
            Arrays.sort(letras);
            grupos.computeIfAbsent(new String(letras), k -> new ArrayList<>()).add(p);
        }
        String[][] r = new String[grupos.size()][];
        int i = 0;
        for (List<String> g : grupos.values()) r[i++] = g.toArray(new String[0]);
        return r;
    }
}
