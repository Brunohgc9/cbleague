/**
 * O enunciado no formato do LeetCode: texto, exemplos explicados, restrições.
 */
import { describe, expect, it } from 'vitest';

import { DESAFIOS } from '../src/desafios.js';

describe('enunciados', () => {
  it.each(DESAFIOS.map((d) => [d.id, d] as const))('%s: uma explicação por exemplo visível, na mesma ordem', (_id, d) => {
    expect(d.explicacoes).toHaveLength(d.casos.filter((c) => c.oculto !== true).length);
  });

  it.each(DESAFIOS.map((d) => [d.id, d] as const))('%s: tem restrições', (_id, d) => {
    expect(d.restricoes.length).toBeGreaterThan(0);
  });

  it.each(DESAFIOS.map((d) => [d.id, d] as const))('%s: a marcação fecha — crase e negrito em pares', (_id, d) => {
    const textos = [d.enunciado, ...d.restricoes, ...d.explicacoes.filter((x): x is string => x !== null), d.acompanhamento ?? ''];
    for (const t of textos) {
      expect((t.match(/`/g) ?? []).length % 2, t).toBe(0);
      expect((t.match(/\*\*/g) ?? []).length % 2, t).toBe(0);
    }
  });

  it.each(DESAFIOS.map((d) => [d.id, d] as const))('%s: os nomes em `crase` no enunciado são os parâmetros da função', (_id, d) => {
    // O enunciado fala dos parâmetros pelo nome; um nome que não existe na
    // assinatura é a pessoa procurando uma variável que o esqueleto não tem.
    // `true`, `false` e `resposta` (o nome da saída, como o "answer" do LeetCode) não são parâmetros.
    const nomes = new Set([...d.parametros.map((p) => p.nome), 'true', 'false', 'null', 'resposta']);
    const citados = [...d.enunciado.matchAll(/`([a-zA-Z_]\w*)`/g)].map((m) => m[1]!);
    for (const citado of citados.filter((c) => /^[a-z]/.test(c) && c.length > 1)) {
      expect(nomes.has(citado), `${citado} não é parâmetro de ${d.funcao}`).toBe(true);
    }
  });
});
