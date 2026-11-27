using System.Collections.Generic;

public class Solucao
{
    public int[] temperaturasDiarias(int[] temperaturas)
    {
        var resposta = new int[temperaturas.Length];
        var pilha = new Stack<int>();
        for (var i = 0; i < temperaturas.Length; i++)
        {
            while (pilha.Count > 0 && temperaturas[pilha.Peek()] < temperaturas[i])
            {
                var j = pilha.Pop();
                resposta[j] = i - j;
            }
            pilha.Push(i);
        }
        return resposta;
    }
}
