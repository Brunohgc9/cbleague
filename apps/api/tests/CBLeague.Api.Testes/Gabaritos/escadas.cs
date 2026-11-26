public class Solucao
{
    public int subirEscada(int n)
    {
        int anterior = 1, atual = 1;
        for (var i = 2; i <= n; i++)
        {
            var proximo = anterior + atual;
            anterior = atual;
            atual = proximo;
        }
        return atual;
    }
}
