import java.util.ArrayDeque;
import java.util.Deque;

class Solucao {
    public int[] temperaturasDiarias(int[] temperaturas) {
        int[] resposta = new int[temperaturas.length];
        Deque<Integer> pilha = new ArrayDeque<>();
        for (int i = 0; i < temperaturas.length; i++) {
            while (!pilha.isEmpty() && temperaturas[pilha.peek()] < temperaturas[i]) {
                int j = pilha.pop();
                resposta[j] = i - j;
            }
            pilha.push(i);
        }
        return resposta;
    }
}
