/**
 * Detector de dados sensíveis — o controle prático de uso ético das IAs.
 *
 * Antes de mandar código ou áudio a um serviço de IA de fora, a tela procura
 * aqui o que não deveria sair do computador da pessoa: e-mail, CPF, telefone,
 * cartão e chave de API. Achou, a tela **pergunta** antes de enviar. O
 * servidor roda o mesmo detector na transcrição do áudio, que a tela não tem
 * como ler antes.
 *
 * É um aviso, não uma barreira: os padrões são heurísticos e o código de
 * exercício às vezes tem números parecidos com um telefone. Por isso os
 * padrões pedem a pontuação típica de cada dado — `[123, 456]` num array não
 * dispara nada, `123.456.789-09` dispara.
 */

export type TipoDeDadoSensivel = 'e-mail' | 'CPF' | 'telefone' | 'cartão' | 'chave de API';

export interface DadoSensivel {
  readonly tipo: TipoDeDadoSensivel;
  /** O trecho achado, mascarado: a tela mostra **o que** achou sem repetir o dado inteiro. */
  readonly trecho: string;
}

const PADROES: readonly { readonly tipo: TipoDeDadoSensivel; readonly padrao: RegExp }[] = [
  { tipo: 'chave de API', padrao: /\b(?:sk-(?:ant-|proj-)?[A-Za-z0-9_-]{16,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|AIza[0-9A-Za-z_-]{35})/g },
  { tipo: 'e-mail', padrao: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { tipo: 'CPF', padrao: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g },
  { tipo: 'cartão', padrao: /\b(?:\d{4}[ -]){3}\d{4}\b/g },
  { tipo: 'telefone', padrao: /(?:\(\d{2}\)\s?|\b\d{2}\s)9?\d{4}-\d{4}\b/g },
];

/** Deixa as duas primeiras e as duas últimas letras, o resto vira •. */
function mascarar(texto: string): string {
  if (texto.length <= 4) return '•'.repeat(texto.length);
  return `${texto.slice(0, 2)}${'•'.repeat(Math.min(texto.length - 4, 12))}${texto.slice(-2)}`;
}

/** Tudo o que parece dado sensível no texto, sem repetir o mesmo trecho. */
export function acharDadosSensiveis(texto: string): readonly DadoSensivel[] {
  const achados: DadoSensivel[] = [];
  const vistos = new Set<string>();
  for (const { tipo, padrao } of PADROES) {
    for (const casou of texto.matchAll(padrao)) {
      const trecho = casou[0];
      if (vistos.has(trecho)) continue;
      vistos.add(trecho);
      achados.push({ tipo, trecho: mascarar(trecho) });
    }
  }
  return achados;
}
