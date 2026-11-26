using System.Text;
using System.Text.RegularExpressions;

namespace CBLeague.Api.Juiz;

/// <summary>
/// Java: o aluno escreve <c>class Solucao</c> com o método; o harness é a
/// <c>public class Main</c> que o arquivo <c>Main.java</c> exige
/// (<see cref="Linguagem.Arquivo"/>).
///
/// Ao contrário das outras linguagens, o harness <strong>não</strong> vai no
/// fim. O Piston roda <c>java Main.java</c> (o launcher de arquivo único), e
/// esse launcher usa como principal a <em>primeira</em> classe do arquivo — que
/// seria a <c>Solucao</c>, sem <c>main</c>. A <c>Main</c> precisa vir antes, e
/// os <c>import</c> do aluno precisam vir antes de qualquer classe. Então ela
/// entra inteira numa linha só, colada depois do último <c>import</c>: o Java
/// não liga para quebras de linha, e o número de linha de cada erro de
/// compilação continua apontando para o código que a pessoa vê.
///
/// É também por isso que os argumentos <em>precisam</em> vir pelo stdin: o
/// <c>javac</c> cita a linha do erro inteira, e com os casos como literais um
/// erro de compilação na primeira linha mostraria as entradas ocultas na tela.
/// </summary>
public static partial class HarnessJava
{
    [GeneratedRegex(@"\bpublic(\s+(?:final\s+)?class\s+Solucao\b)")]
    private static partial Regex ClassePublica();

    [GeneratedRegex(@"^[ \t]*import[ \t]+(?:static[ \t]+)?[\w.]+(?:\.\*)?[ \t]*;", RegexOptions.Multiline)]
    private static partial Regex Importacao();

    private static readonly (BaseDoTipo Base, string Tipo, string Nome)[] Escalares =
    [
        (BaseDoTipo.Int, "int", "I"),
        (BaseDoTipo.Double, "double", "D"),
        (BaseDoTipo.Bool, "boolean", "B"),
        (BaseDoTipo.String, "String", "S"),
    ];

    /// <summary>
    /// Tira o <c>public</c> de <c>public class Solucao</c>: o <c>javac</c>
    /// recusa duas classes públicas num arquivo, e escrever <c>public</c> é o
    /// reflexo de quem vem do LeetCode. A troca é na mesma linha.
    /// </summary>
    public static string Preparar(string codigo) => ClassePublica().Replace(codigo, "$1");

    /// <summary>O código do aluno com a <c>Main</c> numa linha só, logo depois do último <c>import</c>.</summary>
    public static string Montar(string codigoDoAluno, string harness)
    {
        var codigo = Preparar(codigoDoAluno);
        var linhaUnica = string.Join(' ', harness.Split('\n').Select(l => l.Trim()).Where(l => l.Length > 0));
        var ultima = Importacao().Matches(codigo).LastOrDefault();

        return ultima is null
            ? linhaUnica + " " + codigo
            : codigo[..(ultima.Index + ultima.Length)] + " " + linhaUnica + codigo[(ultima.Index + ultima.Length)..];
    }

    public static string Rodape(Assinatura assinatura, int casos, string marcador)
    {
        var b = new StringBuilder();
        b.AppendLine("public class Main {");
        b.AppendLine("static String[] __cbT; static int __cbP;");
        b.AppendLine("public static void main(String[] __cbArgs) throws Exception {");
        b.AppendLine("String __todo = new String(System.in.readAllBytes(), java.nio.charset.StandardCharsets.US_ASCII).trim();");
        b.AppendLine("__cbT = __todo.isEmpty() ? new String[0] : __todo.split(\"\\\\s+\"); __cbP = 0;");
        for (var i = 0; i < casos; i++)
        {
            b.AppendLine($"__cbCaso{i}();");
        }

        b.AppendLine("}");

        var marca = HarnessEmLote.TextoJvmOuClr(marcador, java: true);
        var chamada = string.Join(", ", assinatura.Parametros.Select((_, p) => $"a{p}"));
        for (var i = 0; i < casos; i++)
        {
            b.AppendLine($"static void __cbCaso{i}() {{");
            for (var p = 0; p < assinatura.Parametros.Count; p++)
            {
                var tipo = assinatura.Parametros[p].Tipo;
                b.AppendLine($"{Tipo(tipo)} a{p} = {Leitor(tipo)}();");
            }

            b.AppendLine("long __t = System.nanoTime(); String __s;");
            b.AppendLine("try {");
            b.AppendLine($"Object __r = new Solucao().{assinatura.Funcao}({chamada});");
            b.AppendLine("StringBuilder __b = new StringBuilder(\"=\"); __cbJson(__b, __r); __s = __b.toString();");
            b.AppendLine("} catch (Throwable __e) { __s = \"!\" + String.valueOf(__e).replace('\\n', ' ').replace('\\r', ' '); }");
            b.AppendLine("long __ms = (System.nanoTime() - __t) / 1000000L;");
            b.AppendLine($"System.out.print(\"\\n\" + {marca} + \"{i}:\" + __ms + __s + \"\\n\"); System.out.flush();");
            b.AppendLine("}");
        }

        foreach (var (_, tipo, nome) in Escalares)
        {
            var leitura = nome switch
            {
                "I" => "return Integer.parseInt(__cbT[__cbP++]);",
                "D" => "return Double.parseDouble(__cbT[__cbP++]);",
                "B" => "return rI() != 0;",
                _ => "int n = rI(); byte[] b = new byte[n]; for (int i = 0; i < n; i++) b[i] = (byte) rI(); return new String(b, java.nio.charset.StandardCharsets.UTF_8);",
            };
            b.AppendLine($"static {tipo} r{nome}() {{ {leitura} }}");
            b.AppendLine($"static {tipo}[] r{nome}A() {{ int n = rI(); {tipo}[] r = new {tipo}[n]; for (int i = 0; i < n; i++) r[i] = r{nome}(); return r; }}");
            b.AppendLine($"static {tipo}[][] r{nome}AA() {{ int n = rI(); {tipo}[][] r = new {tipo}[n][]; for (int i = 0; i < n; i++) r[i] = r{nome}A(); return r; }}");
        }

        b.Append("""
            static void __cbJson(StringBuilder b, Object o) {
            if (o == null) { b.append("null"); return; }
            if (o instanceof String || o instanceof Character) { __cbTexto(b, o.toString()); return; }
            if (o instanceof Boolean || o instanceof Integer || o instanceof Long || o instanceof Short || o instanceof Byte) { b.append(o); return; }
            if (o instanceof Number) { b.append(Double.toString(((Number) o).doubleValue())); return; }
            if (o.getClass().isArray()) { int n = java.lang.reflect.Array.getLength(o); b.append('['); for (int i = 0; i < n; i++) { if (i > 0) b.append(','); __cbJson(b, java.lang.reflect.Array.get(o, i)); } b.append(']'); return; }
            if (o instanceof Iterable) { b.append('['); boolean primeiro = true; for (Object x : (Iterable<?>) o) { if (!primeiro) b.append(','); primeiro = false; __cbJson(b, x); } b.append(']'); return; }
            __cbTexto(b, o.toString());
            }
            static void __cbTexto(StringBuilder b, String s) {
            b.append('"');
            for (int i = 0; i < s.length(); i++) { char c = s.charAt(i); if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < 0x20 || c > 0x7e) b.append(String.format("\\u%04x", (int) c)); else b.append(c); }
            b.append('"');
            }
            }

            """);

        return b.ToString();
    }

    private static string Tipo(TipoDeValor tipo) =>
        Escalares.Single(e => e.Base == tipo.Base).Tipo + string.Concat(Enumerable.Repeat("[]", tipo.Listas));

    private static string Leitor(TipoDeValor tipo) =>
        "r" + Escalares.Single(e => e.Base == tipo.Base).Nome + new string('A', tipo.Listas);
}
