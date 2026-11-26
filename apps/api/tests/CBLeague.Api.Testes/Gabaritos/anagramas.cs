using System;
using System.Collections.Generic;
using System.Linq;

public class Solucao
{
    public string[][] agruparAnagramas(string[] palavras)
    {
        return palavras
            .GroupBy(p => new string(p.OrderBy(c => c).ToArray()))
            .Select(g => g.ToArray())
            .ToArray();
    }
}
