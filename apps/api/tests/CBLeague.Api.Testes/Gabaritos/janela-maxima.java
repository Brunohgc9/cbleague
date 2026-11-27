import java.util.ArrayDeque;
import java.util.Deque;

class Solucao {
    public int[] janelaMaxima(int[] nums, int k) {
        Deque<Integer> fila = new ArrayDeque<>();
        int[] resposta = new int[nums.length - k + 1];
        for (int i = 0; i < nums.length; i++) {
            while (!fila.isEmpty() && nums[fila.peekLast()] <= nums[i]) fila.pollLast();
            fila.offerLast(i);
            if (fila.peekFirst() <= i - k) fila.pollFirst();
            if (i >= k - 1) resposta[i - k + 1] = nums[fila.peekFirst()];
        }
        return resposta;
    }
}
