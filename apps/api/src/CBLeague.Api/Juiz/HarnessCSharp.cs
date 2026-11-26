using System.Text;

namespace CBLeague.Api.Juiz;

/// <summary>
/// C#: o aluno escreve <c>public class Solucao</c>; o rodapé é uma classe
/// estática com o <c>Main</c>, que lê os argumentos do stdin (ver
/// <see cref="HarnessEmLote"/>). O Piston compila com <c>dotnet new console</c>
/// (net5.0, sem <c>ImplicitUsings</c>), então todo nome do rodapé é totalmente
/// qualificado — não dá para contar com o <c>using</c> do aluno.
/// </summary>
public static class HarnessCSharp
{
    public static string Rodape(Assinatura assinatura, int casos, string marcador)
    {
        var b = new StringBuilder();
        b.AppendLine("public static class __CbPrograma");
        b.AppendLine("{");
        b.AppendLine("    static string[] __T = new string[0];");
        b.AppendLine("    static int __P;");
        b.AppendLine("    public static void Main()");
        b.AppendLine("    {");
        b.AppendLine("        __T = System.Console.In.ReadToEnd().Split((char[])null, System.StringSplitOptions.RemoveEmptyEntries);");
        for (var i = 0; i < casos; i++)
        {
            b.AppendLine($"        __Caso{i}();");
        }

        b.AppendLine("    }");

        var marca = HarnessEmLote.TextoJvmOuClr(marcador, java: false);
        var chamada = string.Join(", ", assinatura.Parametros.Select((_, p) => $"a{p}"));
        for (var i = 0; i < casos; i++)
        {
            b.AppendLine($"    static void __Caso{i}()");
            b.AppendLine("    {");
            for (var p = 0; p < assinatura.Parametros.Count; p++)
            {
                var tipo = assinatura.Parametros[p].Tipo;
                b.AppendLine($"        {Tipo(tipo)} a{p} = {Leitor(tipo)};");
            }

            b.AppendLine("        var __t = System.Diagnostics.Stopwatch.StartNew();");
            b.AppendLine("        string __s;");
            b.AppendLine("        try");
            b.AppendLine("        {");
            b.AppendLine($"            object __r = new Solucao().{assinatura.Funcao}({chamada});");
            b.AppendLine("            var __b = new System.Text.StringBuilder(\"=\");");
            b.AppendLine("            __Json(__b, __r);");
            b.AppendLine("            __s = __b.ToString();");
            b.AppendLine("        }");
            b.AppendLine("        catch (System.Exception __e)");
            b.AppendLine("        {");
            b.AppendLine("            __s = \"!\" + __e.GetType().Name + \": \" + __e.Message.Replace('\\n', ' ').Replace('\\r', ' ');");
            b.AppendLine("        }");
            b.AppendLine($"        System.Console.Out.Write(\"\\n\" + {marca} + \"{i}:\" + (long)__t.Elapsed.TotalMilliseconds + __s + \"\\n\");");
            b.AppendLine("        System.Console.Out.Flush();");
            b.AppendLine("    }");
        }

        b.Append("""
                static int __I() => int.Parse(__T[__P++], System.Globalization.CultureInfo.InvariantCulture);
                static double __D() => double.Parse(__T[__P++], System.Globalization.CultureInfo.InvariantCulture);
                static bool __B() => __I() != 0;
                static string __S()
                {
                    var n = __I();
                    var octetos = new byte[n];
                    for (var i = 0; i < n; i++) octetos[i] = (byte)__I();
                    return System.Text.Encoding.UTF8.GetString(octetos);
                }
                static T[] __A<T>(System.Func<T> ler)
                {
                    var n = __I();
                    var r = new T[n];
                    for (var i = 0; i < n; i++) r[i] = ler();
                    return r;
                }

                static void __Json(System.Text.StringBuilder b, object o)
                {
                    var cultura = System.Globalization.CultureInfo.InvariantCulture;
                    switch (o)
                    {
                        case null: b.Append("null"); return;
                        case string s: __Texto(b, s); return;
                        case char c: __Texto(b, c.ToString()); return;
                        case bool v: b.Append(v ? "true" : "false"); return;
                        case int or long or short or byte or uint or ulong or ushort or sbyte:
                            b.Append(System.Convert.ToString(o, cultura)); return;
                        case double d: b.Append(d.ToString("R", cultura)); return;
                        case float f: b.Append(f.ToString("R", cultura)); return;
                        case decimal m: b.Append(m.ToString(cultura)); return;
                        case System.Collections.IEnumerable lista:
                            b.Append('[');
                            var primeiro = true;
                            foreach (var item in lista)
                            {
                                if (!primeiro) b.Append(',');
                                primeiro = false;
                                __Json(b, item);
                            }
                            b.Append(']');
                            return;
                        default: __Texto(b, o.ToString() ?? ""); return;
                    }
                }

                static void __Texto(System.Text.StringBuilder b, string s)
                {
                    b.Append('"');
                    foreach (var c in s)
                    {
                        if (c == '"' || c == '\\') b.Append('\\').Append(c);
                        else if (c < ' ' || c > '~') b.Append("\\u").Append(((int)c).ToString("x4"));
                        else b.Append(c);
                    }
                    b.Append('"');
                }
            }

            """);

        return b.ToString();
    }

    private static string Tipo(TipoDeValor tipo)
    {
        var base_ = tipo.Base switch
        {
            BaseDoTipo.Int => "int",
            BaseDoTipo.Double => "double",
            BaseDoTipo.Bool => "bool",
            _ => "string",
        };
        return base_ + string.Concat(Enumerable.Repeat("[]", tipo.Listas));
    }

    /// <summary><c>int[][]</c> → <c>__A(() =&gt; __A(() =&gt; __I()))</c>.</summary>
    private static string Leitor(TipoDeValor tipo)
    {
        var leitor = tipo.Base switch
        {
            BaseDoTipo.Int => "__I()",
            BaseDoTipo.Double => "__D()",
            BaseDoTipo.Bool => "__B()",
            _ => "__S()",
        };

        for (var i = 0; i < tipo.Listas; i++)
        {
            leitor = $"__A(() => {leitor})";
        }

        return leitor;
    }
}
