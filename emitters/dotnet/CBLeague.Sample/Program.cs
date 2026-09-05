using System;
using System.Collections.Generic;
using System.IO;
using CBLeague.Tracing;

/// <summary>
/// Três algoritmos em C# puro, instrumentados, gerando traces que o player
/// React desenha sem saber que vieram do .NET.
///
/// Rode com: <c>dotnet run --project emitters/dotnet/CBLeague.Sample</c>
/// e arraste os .ndjson gerados para a demo.
/// </summary>
internal static class Program
{
    private static void Main()
    {
        var pasta = Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "traces");
        Directory.CreateDirectory(pasta);

        Subsets(Path.Combine(pasta, "csharp-subsets.ndjson"));
        BubbleSort(Path.Combine(pasta, "csharp-bubble-sort.ndjson"));
        InserirNaArvore(Path.Combine(pasta, "csharp-bst.ndjson"));

        Console.WriteLine("traces escritos em " + Path.GetFullPath(pasta));
    }

    // ── LeetCode 78. Subsets — recursão com backtracking ───────────────────

    private const string FonteSubsets = @"IList<IList<int>> Subsets(int[] nums) {
    var resultado = new List<IList<int>>();
    Backtrack(nums, 0, new List<int>(), resultado);
    return resultado;
}

void Backtrack(int[] nums, int inicio, List<int> atual, IList<IList<int>> saida) {
    saida.Add(new List<int>(atual));
    for (int i = inicio; i < nums.Length; i++) {
        atual.Add(nums[i]);              // escolhe
        Backtrack(nums, i + 1, atual, saida);  // explora
        atual.RemoveAt(atual.Count - 1); // desfaz
    }
}";

    private static void Subsets(string caminho)
    {
        int[] nums = { 1, 2, 3 };

        using var t = CBLeagueTrace.ToFile(caminho, "lc78-subsets-csharp", "78. Subsets (C#)", FonteSubsets);
        var a = t.Array("nums", nums, "nums");
        t.Group("atual", "stack", "atual (o caminho)");
        t.Group("saida", "array", "resultado");

        var caminhoAtual = new List<int>();
        var saida = new List<string>();

        t.Say("Cada chamada escolhe um número, desce, e depois desfaz a escolha.", 2);
        t.Say("Escolhe · explora · desfaz.", 1);
        t.Invariant("`atual` contém as escolhas do caminho até aqui");

        int Backtrack(int inicio, int profundidade)
        {
            using var frame = t.Call("Backtrack", inicio, "[" + string.Join(",", caminhoAtual) + "]");

            t.Line(8);
            var id = "saida/" + saida.Count;
            t.Node(id, "saida", saida.Count.ToString(), "[" + string.Join(",", caminhoAtual) + "]");
            t.Mark("sorted", id);
            saida.Add(id);
            t.Cost("subconjuntos");

            if (profundidade == 1 && inicio == 1)
            {
                t.Predict(
                    "esta chamada ainda vai gerar quantos subconjuntos abaixo dela?",
                    new[] { "1", "2", "4" },
                    1,
                    new[]
                    {
                        "ela já registrou o próprio caminho; ainda faltam os ramos que descem dela",
                        "",
                        "cada elemento restante dobra, mas só restam os elementos depois de `inicio`",
                    });
            }

            for (var i = inicio; i < a.Length; i++)
            {
                t.Line(9);
                a.Point("i", i);

                t.Line(10);
                var valor = a.Get(i);
                caminhoAtual.Add(valor);
                a.Mark("path", i);
                t.Node("atual/" + (caminhoAtual.Count - 1), "atual", (caminhoAtual.Count - 1).ToString(), valor);
                t.Say($"escolhe {valor}: o caminho vira [{string.Join(",", caminhoAtual)}]", 2);

                t.Line(11);
                Backtrack(i + 1, profundidade + 1);

                t.Line(12);
                t.Drop("atual/" + (caminhoAtual.Count - 1));
                caminhoAtual.RemoveAt(caminhoAtual.Count - 1);
                a.Unmark("path", i);
                t.Cost("desfazer");
                t.Say($"desfaz {valor}: volta para [{string.Join(",", caminhoAtual)}]", 2);
            }

            // O valor que sobe pela árvore é o que a pessoa precisa ver na volta.
            return frame.Returns(saida.Count);
        }

        Backtrack(0, 0);
        a.Point("i", null);
        t.Invariant($"{saida.Count} subconjuntos — 2^{nums.Length}");
    }

    // ── bubble sort, para comparar com a versão TypeScript ─────────────────

    private const string FonteBubble = @"void BubbleSort(int[] a) {
    for (int i = 0; i < a.Length - 1; i++) {
        bool trocou = false;
        for (int j = 0; j < a.Length - 1 - i; j++) {
            if (a[j] > a[j + 1]) {
                (a[j], a[j + 1]) = (a[j + 1], a[j]);
                trocou = true;
            }
        }
        if (!trocou) break;
    }
}";

    private static void BubbleSort(string caminho)
    {
        int[] valores = { 5, 2, 9, 1, 7, 3 };

        using var t = CBLeagueTrace.ToFile(caminho, "bubble-sort-csharp", "Bubble sort (C#)", FonteBubble);
        var a = t.Array("a", valores, "a");

        t.Say("Cada passada empurra o maior valor restante para o fim.", 2);
        t.Say("O maior sobe para o fim a cada passada.", 1);

        for (var i = 0; i < a.Length - 1; i++)
        {
            t.Line(2);
            t.Invariant(i == 0 ? "ainda não há nada garantido no fim" : $"os {i} maiores já estão no fim");
            var trocou = false;

            for (var j = 0; j < a.Length - 1 - i; j++)
            {
                t.Line(4);
                a.Point("j", j);
                var c = a.Compare(j, j + 1);
                t.Cost("comparações");

                if (i == 0 && j == 1)
                {
                    t.Predict(
                        $"{a.Peek(j)} e {a.Peek(j + 1)} vão trocar?",
                        new[] { "sim", "não" },
                        c > 0 ? 0 : 1,
                        c > 0
                            ? new[] { "", "o da esquerda é MAIOR, e bubble sempre troca quando isso acontece" }
                            : new[] { "bubble só troca quando o da esquerda é MAIOR que o da direita", "" });
                }

                t.Line(5);
                if (t.Branch("a[j] > a[j+1]", c > 0))
                {
                    t.Line(6);
                    a.Swap(j, j + 1);
                    t.Cost("trocas");
                    trocou = true;
                }
            }

            a.Mark("sorted", a.Length - 1 - i);
            if (!trocou)
            {
                t.Line(10);
                t.Say("Uma passada sem nenhuma troca: já está ordenado.", 2);
                break;
            }
        }

        t.Point("j", null);
        for (var i = 0; i < a.Length; i++) a.Mark("sorted", i);
        t.Invariant("o array inteiro está ordenado");
    }

    // ── árvore binária de busca ────────────────────────────────────────────

    private const string FonteBst = @"No Inserir(No? raiz, int valor) {
    if (raiz == null) return new No(valor);
    if (valor < raiz.Valor) raiz.Esq = Inserir(raiz.Esq, valor);
    else                    raiz.Dir = Inserir(raiz.Dir, valor);
    return raiz;
}";

    private sealed class No
    {
        public No(string id, int valor) { Id = id; Valor = valor; }
        public string Id { get; }
        public int Valor { get; }
        public No? Esq { get; set; }
        public No? Dir { get; set; }
    }

    private static void InserirNaArvore(string caminho)
    {
        int[] valores = { 50, 30, 70, 20, 40, 60, 80, 35 };

        using var t = CBLeagueTrace.ToFile(caminho, "bst-insert-csharp", "Inserção em BST (C#)", FonteBst);
        t.Group("arvore", "tree", "árvore");

        No? raiz = null;
        t.Say("Cada valor desce comparando: menor à esquerda, maior à direita.", 2);
        t.Say("menor à esquerda, maior à direita", 1);
        t.Invariant("todo nó à esquerda é menor que o pai; à direita, maior");

        for (var ordem = 0; ordem < valores.Length; ordem++)
        {
            var valor = valores[ordem];
            var id = "no" + ordem;
            t.Node(id, "arvore", value: valor);
            t.Mark("candidate", id);

            using (var frame = t.Call("Inserir", valor))
            {
                if (raiz == null)
                {
                    t.Line(2);
                    raiz = new No(id, valor);
                    frame.Returns(valor);
                }
                else
                {
                    var atual = raiz;
                    while (true)
                    {
                        t.Line(3);
                        t.Point("atual", atual.Id);
                        t.Mark("active", atual.Id);
                        t.Cost("comparações");
                        var menor = t.Branch($"{valor} < {atual.Valor}", valor < atual.Valor);
                        t.Unmark("active", atual.Id);

                        if (menor)
                        {
                            if (atual.Esq == null) { atual.Esq = new No(id, valor); t.Link(atual.Id, id, "left"); break; }
                            atual = atual.Esq;
                        }
                        else
                        {
                            t.Line(4);
                            if (atual.Dir == null) { atual.Dir = new No(id, valor); t.Link(atual.Id, id, "right"); break; }
                            atual = atual.Dir;
                        }
                    }
                    frame.Returns(valor);
                }
            }

            t.Unmark("candidate", id);
            t.Point("atual", null);
            t.Cost("inserções");
        }
    }
}
