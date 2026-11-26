using System.Text;

namespace CBLeague.Api.Juiz;

/// <summary>
/// C: a convenção de chamada que a tela gera no esqueleto, e que é a do
/// LeetCode porque é a que quem treina C já conhece.
///
/// <list type="bullet">
/// <item><c>string</c> → <c>char* s</c> (buffer próprio, pode ser alterado)</item>
/// <item><c>T[]</c> → <c>T* v, int vTamanho</c></item>
/// <item><c>T[][]</c> → <c>T** m, int mTamanho, int* mColunas</c></item>
/// <item>retorno <c>T[]</c> → mais <c>int* tamanhoDoRetorno</c> no fim</item>
/// <item>retorno <c>T[][]</c> → mais <c>int* tamanhoDoRetorno, int** colunasDoRetorno</c></item>
/// <item><c>bool</c> é o de <c>stdbool.h</c></item>
/// </list>
///
/// Os argumentos chegam pelo stdin (ver <see cref="HarnessEmLote"/>) e são lidos
/// com <c>scanf</c> para memória alocada. C não tem exceção: uma falha de
/// segmentação derruba o processo, e o caso em andamento é o primeiro sem linha
/// na saída — <see cref="JulgamentoEmLote"/> atribui a ele o veredito do
/// processo. O tempo é <c>clock()</c> (CPU), o único relógio do C padrão; o gcc
/// do motor compila em modo estrito e esconderia o <c>clock_gettime</c> do POSIX.
/// </summary>
public static class HarnessC
{
    private const string Cabecalho = """
        #include <stdbool.h>
        #include <stdio.h>
        #include <stdlib.h>
        #include <time.h>
        static int __cb_ri(void) { int v = 0; if (scanf("%d", &v) != 1) v = 0; return v; }
        static double __cb_rd(void) { double v = 0; if (scanf("%lf", &v) != 1) v = 0; return v; }
        static char* __cb_rs(void) {
          int n = __cb_ri();
          char* s = (char*)malloc((size_t)n + 1);
          for (int i = 0; i < n; i++) s[i] = (char)__cb_ri();
          s[n] = 0;
          return s;
        }
        static void* __cb_vetor(int n, size_t tamanho) { return malloc((size_t)(n > 0 ? n : 1) * tamanho); }
        static void __cb_texto(const char* s) {
          if (!s) { fputs("null", stdout); return; }
          putchar('"');
          for (const unsigned char* p = (const unsigned char*)s; *p; p++) {
            if (*p == '"' || *p == '\\') { putchar('\\'); putchar(*p); }
            else if (*p < 0x20) printf("\\u%04x", *p);
            else putchar(*p);
          }
          putchar('"');
        }
        static long long __cb_ms(clock_t t) { return (long long)((clock() - t) * 1000.0 / CLOCKS_PER_SEC); }

        """;

    public static string Rodape(Assinatura assinatura, int casos, string marcador)
    {
        var marca = HarnessEmLote.TextoC(marcador);
        var b = new StringBuilder(Cabecalho);
        b.AppendLine("int main(void) {");

        for (var i = 0; i < casos; i++)
        {
            var passados = new List<string>();
            b.AppendLine("  {");

            for (var p = 0; p < assinatura.Parametros.Count; p++)
            {
                Ler(b, $"a{p}", assinatura.Parametros[p].Tipo, passados);
            }

            var retorno = assinatura.Retorno;
            if (retorno.Listas >= 1)
            {
                b.AppendLine("    int __n = 0;");
                passados.Add("&__n");
            }

            if (retorno.Listas == 2)
            {
                b.AppendLine("    int* __c = 0;");
                passados.Add("&__c");
            }

            b.AppendLine("    clock_t __t = clock();");
            b.AppendLine($"    {Tipo(retorno)} __r = {assinatura.Funcao}({string.Join(", ", passados)});");
            b.AppendLine($"    printf(\"\\n%s{i}:%lld=\", {marca}, __cb_ms(__t));");
            Imprimir(b, retorno, "__r", "    ");
            b.AppendLine("    putchar('\\n');");
            b.AppendLine("    fflush(stdout);");
            b.AppendLine("  }");
        }

        b.AppendLine("  return 0;");
        b.AppendLine("}");
        return b.ToString();
    }

    private static string Escalar(BaseDoTipo base_) => base_ switch
    {
        BaseDoTipo.Int => "int",
        BaseDoTipo.Double => "double",
        BaseDoTipo.Bool => "bool",
        _ => "char*",
    };

    private static string Tipo(TipoDeValor tipo) => Escalar(tipo.Base) + new string('*', tipo.Listas);

    private static string LerEscalar(BaseDoTipo base_) => base_ switch
    {
        BaseDoTipo.Int => "__cb_ri()",
        BaseDoTipo.Double => "__cb_rd()",
        BaseDoTipo.Bool => "(__cb_ri() != 0)",
        _ => "__cb_rs()",
    };

    /// <summary>Lê o argumento do stdin e anota o que passar na chamada.</summary>
    private static void Ler(StringBuilder b, string nome, TipoDeValor tipo, List<string> passados)
    {
        var escalar = Escalar(tipo.Base);
        var elemento = LerEscalar(tipo.Base);

        if (tipo.Listas == 0)
        {
            b.AppendLine($"    {escalar} {nome} = {elemento};");
            passados.Add(nome);
            return;
        }

        b.AppendLine($"    int {nome}Tamanho = __cb_ri();");

        if (tipo.Listas == 1)
        {
            b.AppendLine($"    {escalar}* {nome} = ({escalar}*)__cb_vetor({nome}Tamanho, sizeof({escalar}));");
            b.AppendLine($"    for (int __k = 0; __k < {nome}Tamanho; __k++) {nome}[__k] = {elemento};");
            passados.AddRange([nome, $"{nome}Tamanho"]);
            return;
        }

        b.AppendLine($"    {escalar}** {nome} = ({escalar}**)__cb_vetor({nome}Tamanho, sizeof({escalar}*));");
        b.AppendLine($"    int* {nome}Colunas = (int*)__cb_vetor({nome}Tamanho, sizeof(int));");
        b.AppendLine($"    for (int __l = 0; __l < {nome}Tamanho; __l++) {{");
        b.AppendLine($"      {nome}Colunas[__l] = __cb_ri();");
        b.AppendLine($"      {nome}[__l] = ({escalar}*)__cb_vetor({nome}Colunas[__l], sizeof({escalar}));");
        b.AppendLine($"      for (int __k = 0; __k < {nome}Colunas[__l]; __k++) {nome}[__l][__k] = {elemento};");
        b.AppendLine("    }");
        passados.AddRange([nome, $"{nome}Tamanho", $"{nome}Colunas"]);
    }

    private static void Imprimir(StringBuilder b, TipoDeValor tipo, string expr, string recuo)
    {
        if (tipo.Listas == 0)
        {
            b.AppendLine(recuo + (tipo.Base switch
            {
                BaseDoTipo.Int => $"printf(\"%d\", {expr});",
                BaseDoTipo.Double => $"printf(\"%.17g\", {expr});",
                BaseDoTipo.Bool => $"fputs({expr} ? \"true\" : \"false\", stdout);",
                _ => $"__cb_texto({expr});",
            }));
            return;
        }

        if (tipo.Listas == 1)
        {
            b.AppendLine(recuo + "putchar('[');");
            b.AppendLine(recuo + "for (int __i = 0; __r && __i < __n; __i++) {");
            b.AppendLine(recuo + "  if (__i) putchar(',');");
            Imprimir(b, tipo.Elemento, $"{expr}[__i]", recuo + "  ");
            b.AppendLine(recuo + "}");
            b.AppendLine(recuo + "putchar(']');");
            return;
        }

        b.AppendLine(recuo + "putchar('[');");
        b.AppendLine(recuo + "for (int __i = 0; __r && __i < __n; __i++) {");
        b.AppendLine(recuo + "  if (__i) putchar(',');");
        b.AppendLine(recuo + "  putchar('[');");
        b.AppendLine(recuo + "  for (int __k = 0; __c && __k < __c[__i]; __k++) {");
        b.AppendLine(recuo + "    if (__k) putchar(',');");
        Imprimir(b, tipo.Elemento.Elemento, $"{expr}[__i][__k]", recuo + "    ");
        b.AppendLine(recuo + "  }");
        b.AppendLine(recuo + "  putchar(']');");
        b.AppendLine(recuo + "}");
        b.AppendLine(recuo + "putchar(']');");
    }
}
