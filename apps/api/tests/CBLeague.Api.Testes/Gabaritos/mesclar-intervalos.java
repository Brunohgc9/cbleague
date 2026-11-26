import java.util.*;

class Solucao {
    public int[][] mesclarIntervalos(int[][] intervalos) {
        Arrays.sort(intervalos, (a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> resposta = new ArrayList<>();
        for (int[] intervalo : intervalos) {
            if (!resposta.isEmpty() && intervalo[0] <= resposta.get(resposta.size() - 1)[1]) {
                int[] ultimo = resposta.get(resposta.size() - 1);
                ultimo[1] = Math.max(ultimo[1], intervalo[1]);
            } else {
                resposta.add(new int[] { intervalo[0], intervalo[1] });
            }
        }
        return resposta.toArray(new int[0][]);
    }
}
