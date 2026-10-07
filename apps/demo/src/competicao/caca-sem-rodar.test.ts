/**
 * A regra que define o modo: **não há botão de rodar enquanto se procura**.
 *
 * A SPEC-002 pede um teste de componente para isto. Não existe infraestrutura
 * de teste de componente neste repositório — `@testing-library/react` e um DOM
 * falso são dependências, e o `CLAUDE.md` exige ADR para cada uma. Então este
 * teste lê o **código-fonte** da tela.
 *
 * É mais fraco do que montar o componente: ele não prova o que aparece, prova
 * o que foi escrito. Mas pega a regressão que importa — alguém adicionar um
 * botão de rodar no painel de busca por conveniência — e custa zero dependência.
 * Quando houver ADR para teste de componente, este arquivo é o primeiro a ser
 * substituído.
 *
 * Por que a regra é o modo, e não um detalhe de tela: Lopez et al. (2008)
 * mediram que rastrear e explicar respondem por 46% da variância na capacidade
 * de escrever código, e os dois só são exercitados quando a pessoa **não pode**
 * perguntar ao computador. Um botão de rodar aqui converte a caça de volta em
 * tentativa e erro — que é o que o resto do produto já faz.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

const aqui = dirname(fileURLToPath(import.meta.url));
const ler = (arquivo: string): string => readFileSync(join(aqui, arquivo), 'utf8');

/** As telas em que a pessoa está **procurando** o defeito. */
const DE_BUSCA = ['PainelDeCaca.tsx', 'CodigoCacado.tsx', 'CasosDaCaca.tsx', 'pecasDaCaca.tsx'];

describe('a caça não deixa rodar enquanto se procura', () => {
  it.each(DE_BUSCA)('%s não chama o executor', (arquivo) => {
    const fonte = ler(arquivo);

    expect(fonte).not.toContain('executor.js');
    expect(fonte).not.toMatch(/\bexecutar\s*\(/);
  });

  it.each(DE_BUSCA)('%s não tem botão de rodar', (arquivo) => {
    expect(ler(arquivo).toLowerCase()).not.toContain('rodar testes');
  });

  it('o único lugar que executa é a etapa de correção', () => {
    // E lá a execução é uma submissão, não uma consulta: acontece uma vez, com
    // a pessoa já comprometida com um diagnóstico, e custa espera se falhar.
    const correcao = ler('CorrecaoDaCaca.tsx');

    expect(correcao).toContain('executar(');
    expect(correcao).toContain('submeter correção');
    expect(correcao.toLowerCase()).not.toContain('rodar testes');
  });

  it('a etapa de correção só é montada quando as outras três fecharam', () => {
    // Sem esta guarda, o editor apareceria desde o começo e a pessoa poderia
    // submeter variações até acertar — o botão de rodar de volta, disfarçado.
    expect(ler('PainelDeCaca.tsx')).toContain("aberta === 'correcao' && (");
  });
});
