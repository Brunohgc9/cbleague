/**
 * O aviso que acompanha toda resposta de IA na tela: foi gerado por IA, pode
 * estar errado, e quem decide é gente. Fica colado no resultado — não num
 * rodapé que ninguém lê — e diz qual modelo respondeu.
 */
import type { JSX } from 'react';

export interface AvisoDeIaProps {
  /** Quem respondeu, ex.: "claude-opus-5-5" ou "gpt-4o-transcribe + claude-opus-5-5". */
  readonly origem?: string;
}

export function AvisoDeIa({ origem }: AvisoDeIaProps): JSX.Element {
  return (
    <p className="aviso-de-ia" role="note">
      <strong>gerado por IA</strong>
      {origem !== undefined && <> · {origem}</>} — pode conter erros e imprecisões. Confira antes de confiar; em dúvida,
      leve ao professor ou ao monitor. Quem aprova ou reprova o código é o juiz, não a IA.
    </p>
  );
}
