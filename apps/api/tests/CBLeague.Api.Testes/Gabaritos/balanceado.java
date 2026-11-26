import java.util.*;

class Solucao {
    public boolean estaBalanceado(String s) {
        Deque<Character> pilha = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') { pilha.push(c); continue; }
            char abre = c == ')' ? '(' : c == ']' ? '[' : '{';
            if (pilha.isEmpty() || pilha.pop() != abre) return false;
        }
        return pilha.isEmpty();
    }
}
