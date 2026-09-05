using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;

namespace CBLeague.Tracing
{
    /// <summary>
    /// Emissor de trace do CBLeague para .NET.
    /// </summary>
    /// <remarks>
    /// <para>
    /// Escreve NDJSON — uma linha por evento — que o player React desenha sem
    /// saber nem se importar que veio de C#. Não há runtime, não há WebAssembly,
    /// não há servidor no meio: o programa roda onde já roda (console, teste,
    /// pipeline de CI, container do juiz) e deixa um arquivo.
    /// </para>
    /// <para>
    /// Alvo <c>netstandard2.0</c> e <b>zero dependências</b> de propósito: entra
    /// em projeto .NET Framework antigo, em .NET 10, em Unity e em Xamarin sem
    /// arrastar árvore de pacote atrás.
    /// </para>
    /// <para>
    /// O emissor <b>deriva</b> o que dá para derivar. Quem chama diz "compare
    /// estas duas posições"; quem lê os valores, calcula o resultado e aplica a
    /// troca é ele. Assim o desenho nunca contradiz o estado do programa.
    /// </para>
    /// </remarks>
    public sealed class CBLeagueTrace : IDisposable
    {
        private readonly TextWriter _saida;
        private readonly bool _fecharSaida;
        private readonly Stack<string> _pilha = new Stack<string>();
        private int _proximoFrame;
        private int _eventos;
        private bool _estourou;

        /// <summary>Teto de eventos. Estourou, entra um <c>fault</c> e a gravação para.</summary>
        public int MaxEventos { get; set; } = 200_000;

        private CBLeagueTrace(TextWriter saida, bool fecharSaida, string algo, string? title, string? lang, string? source)
        {
            _saida = saida;
            _fecharSaida = fecharSaida;

            var json = new StringBuilder();
            json.Append("{\"v\":1,\"algo\":").Append(Texto(algo));
            if (title != null) json.Append(",\"title\":").Append(Texto(title));
            json.Append(",\"lang\":").Append(Texto(lang ?? "csharp"));
            if (source != null) json.Append(",\"source\":").Append(Texto(source));
            json.Append('}');
            _saida.WriteLine(json.ToString());
        }

        /// <summary>Grava num arquivo <c>.ndjson</c>.</summary>
        public static CBLeagueTrace ToFile(string caminho, string algo, string? title = null, string? source = null, string lang = "csharp")
        {
            var writer = new StreamWriter(caminho, false, new UTF8Encoding(false));
            return new CBLeagueTrace(writer, true, algo, title, lang, source);
        }

        /// <summary>Grava na saída padrão — o caminho para juiz online e container.</summary>
        public static CBLeagueTrace ToConsole(string algo, string? title = null, string? source = null, string lang = "csharp")
            => new CBLeagueTrace(Console.Out, false, algo, title, lang, source);

        /// <summary>Grava em memória, para teste.</summary>
        public static CBLeagueTrace ToWriter(TextWriter writer, string algo, string? title = null, string? source = null, string lang = "csharp")
            => new CBLeagueTrace(writer, false, algo, title, lang, source);

        // ── escrita crua ───────────────────────────────────────────────────

        private void Emitir(string corpo)
        {
            if (_estourou) return;

            if (_eventos >= MaxEventos)
            {
                _estourou = true;
                _saida.WriteLine("{\"e\":\"fault\",\"kind\":\"step-budget\",\"msg\":" +
                    Texto($"a execução passou de {MaxEventos} eventos — laço infinito provável") + "}");
                throw new CBLeagueBudgetException(MaxEventos);
            }

            _eventos++;
            _saida.WriteLine(corpo);
        }

        // ── estrutura ──────────────────────────────────────────────────────

        public void Group(string id, string kind, string? label = null, int? rows = null, int? cols = null)
        {
            var json = new StringBuilder("{\"e\":\"group\",\"id\":").Append(Texto(id))
                .Append(",\"kind\":").Append(Texto(kind));
            if (label != null) json.Append(",\"label\":").Append(Texto(label));
            if (rows.HasValue) json.Append(",\"rows\":").Append(Numero(rows.Value));
            if (cols.HasValue) json.Append(",\"cols\":").Append(Numero(cols.Value));
            Emitir(json.Append('}').ToString());
        }

        public void Node(string id, string? group = null, string? slot = null, object? value = null, string? label = null)
        {
            var json = new StringBuilder("{\"e\":\"node\",\"id\":").Append(Texto(id));
            if (group != null) json.Append(",\"group\":").Append(Texto(group));
            if (slot != null) json.Append(",\"slot\":").Append(Texto(slot));
            if (value != null) json.Append(",\"value\":").Append(Valor(value));
            if (label != null) json.Append(",\"label\":").Append(Texto(label));
            Emitir(json.Append('}').ToString());
        }

        public void Drop(string id) => Emitir("{\"e\":\"drop\",\"id\":" + Texto(id) + "}");

        public void Set(string id, object value)
            => Emitir("{\"e\":\"set\",\"id\":" + Texto(id) + ",\"value\":" + Valor(value) + "}");

        public void Link(string from, string to, string? slot = null)
        {
            var json = new StringBuilder("{\"e\":\"link\",\"from\":").Append(Texto(from))
                .Append(",\"to\":").Append(Texto(to));
            if (slot != null) json.Append(",\"slot\":").Append(Texto(slot));
            Emitir(json.Append('}').ToString());
        }

        public void Unlink(string from, string? slot = null)
        {
            var json = new StringBuilder("{\"e\":\"unlink\",\"from\":").Append(Texto(from));
            if (slot != null) json.Append(",\"slot\":").Append(Texto(slot));
            Emitir(json.Append('}').ToString());
        }

        // ── leitura, decisão, movimento ────────────────────────────────────

        public void Read(string id) => Emitir("{\"e\":\"read\",\"id\":" + Texto(id) + "}");

        public int Compare(string a, string b, int resultado)
        {
            var sinal = Math.Sign(resultado);
            Emitir("{\"e\":\"cmp\",\"a\":" + Texto(a) + ",\"b\":" + Texto(b) + ",\"r\":" + sinal.ToString(CultureInfo.InvariantCulture) + "}");
            return sinal;
        }

        public void Swap(string a, string b)
            => Emitir("{\"e\":\"swap\",\"a\":" + Texto(a) + ",\"b\":" + Texto(b) + "}");

        public void Point(string name, string? to)
            => Emitir("{\"e\":\"point\",\"name\":" + Texto(name) + ",\"to\":" + (to == null ? "null" : Texto(to)) + "}");

        public void Mark(string role, params string[] ids)
            => Emitir("{\"e\":\"mark\",\"ids\":" + Lista(ids) + ",\"role\":" + Texto(role) + "}");

        public void Unmark(string? role, params string[] ids)
        {
            var json = new StringBuilder("{\"e\":\"unmark\",\"ids\":").Append(Lista(ids));
            if (role != null) json.Append(",\"role\":").Append(Texto(role));
            Emitir(json.Append('}').ToString());
        }

        public bool Branch(string label, bool taken)
        {
            Emitir("{\"e\":\"branch\",\"label\":" + Texto(label) + ",\"taken\":" + (taken ? "true" : "false") + "}");
            return taken;
        }

        // ── recursão ───────────────────────────────────────────────────────

        /// <summary>
        /// Abre um frame de chamada. O pai é o topo da pilha, então recursão
        /// comum não declara nada — a árvore e o retorno aparecem de graça.
        /// </summary>
        /// <example>
        /// <code>
        /// using (var f = t.Call("backtrack", start, path))
        /// {
        ///     // ...
        ///     f.Returns(resultado);
        /// }
        /// </code>
        /// </example>
        public CBLeagueFrame Call(string fn, params object[] args)
        {
            var id = "f" + _proximoFrame++.ToString(CultureInfo.InvariantCulture);
            var json = new StringBuilder("{\"e\":\"push\",\"frame\":").Append(Texto(id))
                .Append(",\"fn\":").Append(Texto(fn))
                .Append(",\"args\":").Append(Valor(args));
            if (_pilha.Count > 0) json.Append(",\"parent\":").Append(Texto(_pilha.Peek()));
            Emitir(json.Append('}').ToString());

            _pilha.Push(id);
            return new CBLeagueFrame(this, id);
        }

        internal void Pop(string frame, object? valor)
        {
            var json = new StringBuilder("{\"e\":\"pop\",\"frame\":").Append(Texto(frame));
            if (valor != null) json.Append(",\"value\":").Append(Valor(valor));
            Emitir(json.Append('}').ToString());

            if (_pilha.Count > 0 && _pilha.Peek() == frame) _pilha.Pop();
        }

        // ── pedagogia ──────────────────────────────────────────────────────

        /// <summary>Linha ativa do código exibido. É o que liga o texto ao desenho.</summary>
        public void Line(int n) => Emitir("{\"e\":\"line\",\"n\":" + Numero(n) + "}");

        /// <summary>Narração. 2 = iniciante, 1 = curta, 0 = nenhuma.</summary>
        public void Say(string text, int level = 1)
            => Emitir("{\"e\":\"say\",\"text\":" + Texto(text) + ",\"level\":" + Numero(level) + "}");

        /// <summary>
        /// Parada obrigatória: a pessoa aposta antes de ver o que acontece.
        /// Errar não pune — errar abre a explicação de <paramref name="whyWrong"/>.
        /// </summary>
        public void Predict(string q, string[] options, int answer, string[]? whyWrong = null)
        {
            var json = new StringBuilder("{\"e\":\"predict\",\"q\":").Append(Texto(q))
                .Append(",\"options\":").Append(Lista(options))
                .Append(",\"answer\":").Append(Numero(answer));
            if (whyWrong != null) json.Append(",\"whyWrong\":").Append(Lista(whyWrong));
            Emitir(json.Append('}').ToString());
        }

        /// <summary>A propriedade que se mantém verdadeira. Em português, não em notação.</summary>
        public void Invariant(string text, bool holds = true)
            => Emitir("{\"e\":\"inv\",\"text\":" + Texto(text) + ",\"holds\":" + (holds ? "true" : "false") + "}");

        /// <summary>Contador da operação característica do algoritmo.</summary>
        public void Cost(string label, int n = 1)
            => Emitir("{\"e\":\"cost\",\"label\":" + Texto(label) + ",\"n\":" + Numero(n) + "}");

        public void Fault(string kind, string msg, int? line = null)
        {
            var json = new StringBuilder("{\"e\":\"fault\",\"kind\":").Append(Texto(kind))
                .Append(",\"msg\":").Append(Texto(msg));
            if (line.HasValue) json.Append(",\"line\":").Append(Numero(line.Value));
            _saida.WriteLine(json.Append('}').ToString());
        }

        // ── açúcar ─────────────────────────────────────────────────────────

        /// <summary>Cria um array observável: ler, escrever, comparar e trocar já emitem.</summary>
        public CBLeagueArray Array(string id, int[] valores, string? label = null)
        {
            Group(id, "array", label ?? id);
            for (var i = 0; i < valores.Length; i++)
            {
                Node(id + "/" + i.ToString(CultureInfo.InvariantCulture), id, i.ToString(CultureInfo.InvariantCulture), valores[i]);
            }
            return new CBLeagueArray(this, id, valores);
        }

        public void Dispose()
        {
            _saida.Flush();
            if (_fecharSaida) _saida.Dispose();
        }

        // ── JSON mínimo, sem dependência ───────────────────────────────────

        private static string Numero(int n) => n.ToString(CultureInfo.InvariantCulture);

        private static string Texto(string s)
        {
            var sb = new StringBuilder("\"", s.Length + 8);
            foreach (var c in s)
            {
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (c < ' ') sb.Append("\\u").Append(((int)c).ToString("x4", CultureInfo.InvariantCulture));
                        else sb.Append(c);
                        break;
                }
            }
            return sb.Append('"').ToString();
        }

        private static string Lista(IEnumerable<string> itens)
        {
            var sb = new StringBuilder("[");
            var primeiro = true;
            foreach (var item in itens)
            {
                if (!primeiro) sb.Append(',');
                sb.Append(Texto(item));
                primeiro = false;
            }
            return sb.Append(']').ToString();
        }

        private static string Valor(object? valor)
        {
            switch (valor)
            {
                case null: return "null";
                case string s: return Texto(s);
                case bool b: return b ? "true" : "false";
                case int i: return i.ToString(CultureInfo.InvariantCulture);
                case long l: return l.ToString(CultureInfo.InvariantCulture);
                case double d: return d.ToString("R", CultureInfo.InvariantCulture);
                case float f: return f.ToString("R", CultureInfo.InvariantCulture);
                case decimal m: return m.ToString(CultureInfo.InvariantCulture);
                case System.Collections.IEnumerable lista:
                    {
                        var sb = new StringBuilder("[");
                        var primeiro = true;
                        foreach (var item in lista)
                        {
                            if (!primeiro) sb.Append(',');
                            sb.Append(Valor(item));
                            primeiro = false;
                        }
                        return sb.Append(']').ToString();
                    }
                default: return Texto(valor.ToString() ?? "");
            }
        }
    }

    /// <summary>
    /// Um frame de chamada. Fechar o <c>using</c> emite o <c>pop</c> — inclusive
    /// quando o método sai por exceção, o que mantém a árvore de recursão
    /// coerente mesmo num programa que quebrou no meio.
    /// </summary>
    public sealed class CBLeagueFrame : IDisposable
    {
        private readonly CBLeagueTrace _trace;
        private readonly string _id;
        private object? _valor;
        private bool _fechado;

        internal CBLeagueFrame(CBLeagueTrace trace, string id)
        {
            _trace = trace;
            _id = id;
        }

        public string Id => _id;

        /// <summary>Declara o valor que esta chamada devolve — a volta da recursão.</summary>
        public T Returns<T>(T valor)
        {
            _valor = valor;
            return valor;
        }

        public void Dispose()
        {
            if (_fechado) return;
            _fechado = true;
            _trace.Pop(_id, _valor);
        }
    }

    /// <summary>
    /// Array que se conta. A intenção é que o código instrumentado continue
    /// parecido com o código do livro: <c>a[i]</c> vira <c>a.Get(i)</c>,
    /// <c>a[i] &gt; a[j]</c> vira <c>a.Compare(i, j) &gt; 0</c>.
    /// </summary>
    public sealed class CBLeagueArray
    {
        private readonly CBLeagueTrace _trace;
        private readonly string _id;
        private readonly int[] _valores;

        internal CBLeagueArray(CBLeagueTrace trace, string id, int[] valores)
        {
            _trace = trace;
            _id = id;
            _valores = valores;
        }

        public int Length => _valores.Length;

        public string Cell(int i) => _id + "/" + i.ToString(CultureInfo.InvariantCulture);

        /// <summary>Lê emitindo <c>read</c>: a leitura pisca na tela.</summary>
        public int Get(int i)
        {
            _trace.Read(Cell(i));
            return _valores[i];
        }

        /// <summary>Lê sem emitir nada — para contas internas do algoritmo.</summary>
        public int Peek(int i) => _valores[i];

        public void Set(int i, int valor)
        {
            _valores[i] = valor;
            _trace.Set(Cell(i), valor);
        }

        public int Compare(int i, int j) => _trace.Compare(Cell(i), Cell(j), _valores[i].CompareTo(_valores[j]));

        public int CompareTo(int i, int valor)
        {
            _trace.Read(Cell(i));
            return Math.Sign(_valores[i].CompareTo(valor));
        }

        public void Swap(int i, int j)
        {
            var temp = _valores[i];
            _valores[i] = _valores[j];
            _valores[j] = temp;
            _trace.Swap(Cell(i), Cell(j));
        }

        public void Mark(string role, params int[] indices)
        {
            var ids = new string[indices.Length];
            for (var k = 0; k < indices.Length; k++) ids[k] = Cell(indices[k]);
            _trace.Mark(role, ids);
        }

        public void Unmark(string? role, params int[] indices)
        {
            var ids = new string[indices.Length];
            for (var k = 0; k < indices.Length; k++) ids[k] = Cell(indices[k]);
            _trace.Unmark(role, ids);
        }

        public void Point(string nome, int? indice) => _trace.Point(nome, indice.HasValue ? Cell(indice.Value) : null);
    }

    public sealed class CBLeagueBudgetException : Exception
    {
        public CBLeagueBudgetException(int maxEventos)
            : base($"orçamento de {maxEventos} eventos estourado") { }
    }
}
