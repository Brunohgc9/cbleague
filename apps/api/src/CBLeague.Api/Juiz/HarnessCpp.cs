using System.Text;

namespace CBLeague.Api.Juiz;

/// <summary>
/// C++: função livre, como no esqueleto da tela. Os argumentos são lidos do
/// stdin (ver <see cref="HarnessEmLote"/>) para variáveis nomeadas, e não
/// temporários, para a chamada aceitar qualquer forma de parâmetro que o aluno
/// escolha — por valor, <c>const&amp;</c> ou <c>&amp;</c>. O retorno vai para
/// <c>auto</c>: quem devolve <c>long long</c> no lugar de <c>int</c> não é
/// reprovado por isso, e as sobrecargas de <c>__cb::j</c> imprimem qualquer um.
/// </summary>
public static class HarnessCpp
{
    // As sobrecargas escalares de `j` vêm antes do template de propósito:
    // dentro do template, `j(o, v[i])` com `int` não tem busca por argumento
    // (ADL), então só enxerga o que já estava declarado no ponto da definição.
    private const string Cabecalho = """
        #include <chrono>
        #include <cstdio>
        #include <exception>
        #include <iomanip>
        #include <iostream>
        #include <sstream>
        #include <string>
        #include <vector>
        namespace __cb {
        template <class T> struct L;
        template <> struct L<int> { static int ler() { long long v = 0; std::cin >> v; return static_cast<int>(v); } };
        template <> struct L<double> { static double ler() { double v = 0; std::cin >> v; return v; } };
        template <> struct L<bool> { static bool ler() { int v = 0; std::cin >> v; return v != 0; } };
        template <> struct L<std::string> {
          static std::string ler() {
            int n = 0; std::cin >> n;
            std::string s(static_cast<std::size_t>(n), '\0');
            for (int i = 0; i < n; i++) { int c = 0; std::cin >> c; s[static_cast<std::size_t>(i)] = static_cast<char>(c); }
            return s;
          }
        };
        template <class T> struct L<std::vector<T>> {
          static std::vector<T> ler() {
            int n = 0; std::cin >> n;
            std::vector<T> v;
            for (int i = 0; i < n; i++) v.push_back(L<T>::ler());
            return v;
          }
        };
        inline void j(std::ostream& o, int v) { o << v; }
        inline void j(std::ostream& o, long v) { o << v; }
        inline void j(std::ostream& o, long long v) { o << v; }
        inline void j(std::ostream& o, unsigned v) { o << v; }
        inline void j(std::ostream& o, unsigned long v) { o << v; }
        inline void j(std::ostream& o, unsigned long long v) { o << v; }
        inline void j(std::ostream& o, bool v) { o << (v ? "true" : "false"); }
        inline void j(std::ostream& o, double v) { o << std::setprecision(17) << v; }
        inline void j(std::ostream& o, float v) { j(o, static_cast<double>(v)); }
        inline void j(std::ostream& o, const std::string& v) {
          o << '"';
          for (unsigned char c : v) {
            if (c == '"' || c == '\\') o << '\\' << c;
            else if (c < 0x20) { char h[8]; std::snprintf(h, sizeof h, "\\u%04x", c); o << h; }
            else o << c;
          }
          o << '"';
        }
        inline void j(std::ostream& o, const char* v) { if (v) j(o, std::string(v)); else o << "null"; }
        inline void j(std::ostream& o, char v) { j(o, std::string(1, v)); }
        template <class T> void j(std::ostream& o, const std::vector<T>& v) {
          o << '[';
          for (std::size_t i = 0; i < v.size(); i++) { if (i) o << ','; j(o, static_cast<T>(v[i])); }
          o << ']';
        }
        inline long long ms(std::chrono::steady_clock::time_point t) {
          return std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - t).count();
        }
        }

        """;

    public static string Rodape(Assinatura assinatura, int casos, string marcador)
    {
        var marca = HarnessEmLote.TextoC(marcador);
        var chamada = string.Join(", ", assinatura.Parametros.Select((_, p) => $"a{p}"));
        var b = new StringBuilder(Cabecalho);
        b.AppendLine("int main() {");

        for (var i = 0; i < casos; i++)
        {
            b.AppendLine("  {");
            for (var p = 0; p < assinatura.Parametros.Count; p++)
            {
                var tipo = Tipo(assinatura.Parametros[p].Tipo);
                b.AppendLine($"    {tipo} a{p} = __cb::L<{tipo}>::ler();");
            }

            b.AppendLine("    auto __t = std::chrono::steady_clock::now();");
            b.AppendLine("    std::ostringstream __b;");
            b.AppendLine("    try {");
            b.AppendLine($"      auto __r = {assinatura.Funcao}({chamada});");
            b.AppendLine("      __b << '='; __cb::j(__b, __r);");
            b.AppendLine("    } catch (const std::exception& __e) {");
            b.AppendLine("      __b.str(\"\"); __b << '!' << __e.what();");
            b.AppendLine("    } catch (...) {");
            b.AppendLine("      __b.str(\"\"); __b << \"!a chamada lançou algo que não é std::exception\";");
            b.AppendLine("    }");
            b.AppendLine($"    std::cout << '\\n' << {marca} << {i} << ':' << __cb::ms(__t) << __b.str() << std::endl;");
            b.AppendLine("  }");
        }

        b.AppendLine("  return 0;");
        b.AppendLine("}");
        return b.ToString();
    }

    private static string Tipo(TipoDeValor tipo)
    {
        var tipoCpp = tipo.Base switch
        {
            BaseDoTipo.Int => "int",
            BaseDoTipo.Double => "double",
            BaseDoTipo.Bool => "bool",
            _ => "std::string",
        };

        for (var i = 0; i < tipo.Listas; i++)
        {
            tipoCpp = $"std::vector<{tipoCpp}>";
        }

        return tipoCpp;
    }
}
