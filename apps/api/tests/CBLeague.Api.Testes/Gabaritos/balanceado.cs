using System.Collections.Generic;

public class Solucao
{
    public bool estaBalanceado(string s)
    {
        var pilha = new Stack<char>();
        foreach (var c in s)
        {
            if (c == '(' || c == '[' || c == '{') { pilha.Push(c); continue; }
            var abre = c == ')' ? '(' : c == ']' ? '[' : '{';
            if (pilha.Count == 0 || pilha.Pop() != abre) return false;
        }
        return pilha.Count == 0;
    }
}
