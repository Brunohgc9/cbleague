namespace CBLeague.Api.Juiz;

/// <summary>
/// Os limites de uma submissão. Todos configuráveis pela seção <c>Juiz</c>.
///
/// Os padrões não são chutes redondos — cada um tem uma razão escrita ao lado,
/// porque limite de juiz é a coisa que mais gera "meu código funciona na minha
/// máquina" e a discussão só termina quando o número tem justificativa.
/// </summary>
public sealed class LimitesDoJuiz
{
    public const string Secao = "Juiz";

    /// <summary>Onde o Piston atende. Rede interna do compose, sem rota para fora.</summary>
    public string UrlDoPiston { get; set; } = "http://piston:2000";

    /// <summary>
    /// Tempo de parede por caso de teste.
    ///
    /// 3 s porque as duas linguagens mais lentas para começar a existir — Java e
    /// C# — gastam algo entre 300 e 600 ms só para subir a máquina virtual antes
    /// da primeira linha do aluno rodar. Com 1 s, um `for` correto em Java
    /// reprovaria por tempo enquanto o mesmo `for` em C passaria: o juiz estaria
    /// medindo a JVM, não o algoritmo. 3 s deixa ~2,5 s de trabalho real, e
    /// nenhum caso do catálogo passa de 100 ms na solução esperada.
    /// </summary>
    public int TempoDeParedeMs { get; set; } = 3_000;

    /// <summary>
    /// Tempo de compilação, cobrado uma vez por caso pelo motor.
    ///
    /// 10 s porque compilar é caro e não é culpa do aluno: `g++` com
    /// `&lt;bits/stdc++.h&gt;` passa de 2 s sozinho, e `javac` frio é pior.
    /// Estourar isto é sinal de código patológico, não de algoritmo lento.
    /// </summary>
    public int TempoDeCompilacaoMs { get; set; } = 10_000;

    /// <summary>
    /// Teto de memória do processo, em KiB.
    ///
    /// 256 MiB. Abaixo disso a JVM e o CLR reclamam antes de rodar qualquer
    /// coisa do aluno — de novo, o juiz mediria a plataforma. Acima disso, um
    /// `while (true) lista.add(...)` demora demais para morrer e prende a fila.
    /// </summary>
    public long MemoriaMaximaKb { get; set; } = 262_144;

    /// <summary>
    /// Teto de saída por caso, em bytes.
    ///
    /// 64 KiB. Nenhuma resposta esperada do catálogo passa de alguns kilobytes;
    /// o que passa disso é `print` dentro de laço — depuração esquecida. Truncar
    /// e comparar daria "resposta-errada", que manda o aluno procurar bug de
    /// algoritmo onde o problema é um `print`. Por isso vira erro de execução
    /// com a causa escrita.
    /// </summary>
    public int SaidaMaximaBytes { get; set; } = 65_536;

    /// <summary>
    /// Teto do código-fonte enviado, em bytes. 64 KiB.
    ///
    /// Existe para o motor não receber um megabyte de lixo: a rejeição sai da
    /// API, antes de qualquer contêiner ser acordado.
    /// </summary>
    public int CodigoMaximoBytes { get; set; } = 65_536;

    /// <summary>
    /// Orçamento de tempo de parede da submissão inteira.
    ///
    /// 30 s. Sem isto, um desafio de 10 casos com laço infinito custaria
    /// 10 × 3 s + 10 compilações — quase um minuto de fila travada por uma
    /// submissão que já se sabia perdida no primeiro caso.
    /// </summary>
    public int OrcamentoDaSubmissaoMs { get; set; } = 30_000;

    /// <summary>
    /// Versões dos pacotes instalados no Piston, por id de linguagem.
    ///
    /// É a única parte do catálogo que vive em configuração, porque é a única
    /// que muda sem o código mudar: o operador instala outro pacote no motor e
    /// o <c>GET /linguagens</c> precisa contar a verdade nova.
    /// </summary>
    public Dictionary<string, string> Versoes { get; set; } = new();
}
