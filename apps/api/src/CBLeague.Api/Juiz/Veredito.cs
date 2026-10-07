namespace CBLeague.Api.Juiz;

/// <summary>
/// O que o juiz diz sobre um caso de teste.
///
/// Os nomes viram texto em kebab-case na serialização
/// (<c>RespostaErrada</c> → <c>resposta-errada</c>), então esta enumeração é o
/// contrato público da API, não um detalhe interno. Renomear um membro aqui
/// quebra o cliente — é de propósito: o compilador passa a ser quem cobra a
/// atualização dos dois lados.
/// </summary>
public enum Veredito
{
    Aceito,
    RespostaErrada,
    ErroDeExecucao,
    ErroDeCompilacao,
    TempoExcedido,
    MemoriaExcedida,
}
