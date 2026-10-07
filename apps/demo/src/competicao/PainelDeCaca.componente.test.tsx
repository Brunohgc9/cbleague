/**
 * @vitest-environment happy-dom
 */
/**
 * A tela da caça ao bug, montada de verdade.
 *
 * Substitui o teste que lia o código-fonte. Ele provava o que foi **escrito**;
 * este prova o que **aparece** — e a diferença importa justamente na regra que
 * define o modo: um componente pode importar o executor e nunca renderizar o
 * botão, ou renderizá-lo por um caminho que nenhum `grep` vê.
 *
 * ── Por que tudo é consultado por papel e rótulo ───────────────────────────
 *
 * Nunca por classe CSS. Um teste que procura `.caca-texto-botao` quebra quando
 * alguém renomeia a classe, e **continua passando** quando o botão perde o
 * rótulo acessível — o contrário do que se quer. Procurar
 * `getByRole('button', { name: /linha 3/ })` prova a mesma coisa que um leitor
 * de tela enxerga, e assim o teste de comportamento é também o teste de
 * acessibilidade. (ADR-013)
 */
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { CACAS, PENALIDADES, criarCaca, type DesafioDeCaca } from '@cbleague/compete';
import { JOGADORES, VOCE, type PerfilDeJogador } from '@cbleague/compete';

import { PainelDeCaca } from './PainelDeCaca.js';

afterEach(cleanup);

// Dois códigos, e não um: uma escada de um só dá 4 degraus, abaixo do mínimo
// de 6 que o motor exige — a mesma régua que tirou o duelo do tudo-ou-nada.
const alvo = CACAS[0] as DesafioDeCaca;
const segundo = CACAS[1] as DesafioDeCaca;

const montar = (): ReturnType<typeof criarCaca> => {
  const jogo = criarCaca({
    semente: 7,
    voce: VOCE,
    oponentes: [{ ...(JOGADORES[0] as PerfilDeJogador), id: 'bot1', ehBot: true }],
    escada: [alvo, segundo],
    duracaoMaxima: 600,
    cronogramas: [[]],
  });

  render(<PainelDeCaca jogo={jogo} onMudou={() => {}} />);
  return jogo;
};

describe('a regra que define o modo', () => {
  it('não existe botão de rodar enquanto se procura', () => {
    // É o critério de aceitação da SPEC-002, e é o modo inteiro: rastrear só é
    // exercitado quando a pessoa **não pode** perguntar ao computador.
    montar();

    for (const botao of screen.getAllByRole('button')) {
      expect(botao.textContent?.toLowerCase() ?? '').not.toMatch(/rodar|executar/);
    }
  });

  it('o editor de correção não está na tela antes do diagnóstico', () => {
    montar();

    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('button', { name: /submeter/i })).toBeNull();
  });

  it('o resultado esperado de cada caso aparece — é o que substitui rodar', () => {
    montar();
    const lista = screen.getByRole('list', { name: /casos de teste/i });

    // Sem o esperado visível, "qual caso quebra" seria adivinhação: a pessoa
    // precisa dele para simular o código na cabeça.
    expect(within(lista).getAllByRole('listitem')).toHaveLength(alvo.casos.length);
    expect(lista.textContent).toContain(JSON.stringify(alvo.casos[0]?.esperado));
  });

  it('o resultado que o código quebrado devolve NÃO aparece', () => {
    // Mostrar isso seria rodar com passos extras.
    montar();

    expect(screen.getByRole('list', { name: /casos de teste/i }).textContent).not.toContain(
      'obtido',
    );
  });
});

describe('as perguntas abrem em ordem', () => {
  it('começa pela linha, e as linhas são botões com rótulo legível', () => {
    montar();

    expect(screen.getByText(/qual linha tem o defeito/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: new RegExp(`linha ${alvo.linhaDoDefeito}`) })).toBeTruthy();
  });

  it('os casos só viram botão depois de a linha ser achada', async () => {
    const usuario = userEvent.setup();
    montar();

    expect(screen.queryByRole('button', { name: /^caso 1/ })).toBeNull();

    await usuario.click(screen.getByRole('button', { name: new RegExp(`linha ${alvo.linhaDoDefeito}`) }));

    expect(screen.getByRole('button', { name: /^caso 1/ })).toBeTruthy();
  });

  it('as causas só aparecem depois do caso', async () => {
    const usuario = userEvent.setup();
    montar();

    expect(screen.queryByRole('list', { name: /por que o código quebra/i })).toBeNull();

    await usuario.click(screen.getByRole('button', { name: new RegExp(`linha ${alvo.linhaDoDefeito}`) }));
    await usuario.click(screen.getByRole('button', { name: new RegExp(`^caso ${(alvo.casosQuebrados[0] as number) + 1}`) }));

    expect(screen.getByRole('list', { name: /por que o código quebra/i })).toBeTruthy();
  });

  it('a correção só aparece depois da causa — e aí sim há um botão que executa', async () => {
    const usuario = userEvent.setup();
    montar();

    await usuario.click(screen.getByRole('button', { name: new RegExp(`linha ${alvo.linhaDoDefeito}`) }));
    await usuario.click(screen.getByRole('button', { name: new RegExp(`^caso ${(alvo.casosQuebrados[0] as number) + 1}`) }));
    await usuario.click(screen.getByRole('button', { name: new RegExp(alvo.causas[alvo.causaCerta]?.slice(0, 30) ?? '') }));

    // Uma submissão, depois do diagnóstico. Não é uma consulta.
    expect(screen.getByRole('button', { name: /submeter correção/i })).toBeTruthy();
    expect(screen.getByRole('textbox')).toBeTruthy();
  });
});

describe('o erro custa tempo, e não ponto', () => {
  it('a linha errada é desabilitada e a espera aparece escrita', async () => {
    const usuario = userEvent.setup();
    const errada = alvo.linhaDoDefeito === 1 ? 2 : 1;
    const jogo = montar();

    await usuario.click(screen.getByRole('button', { name: new RegExp(`linha ${errada}:`) }));

    expect(jogo.partida.voce.casosPassados).toBe(0);
    expect(screen.getByText(new RegExp(`espera ${PENALIDADES[0]}s`))).toBeTruthy();
    expect(screen.getByRole('button', { name: new RegExp(`linha ${errada}:`) })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('o retorno do erro não repreende', async () => {
    // O P1 diz que errar abre a explicação, não que pune. O texto é o que a
    // pessoa está lendo no momento em que erra.
    const usuario = userEvent.setup();
    const errada = alvo.linhaDoDefeito === 1 ? 2 : 1;
    montar();

    await usuario.click(screen.getByRole('button', { name: new RegExp(`linha ${errada}:`) }));

    const aviso = screen.getByRole('status');
    expect(aviso.textContent).toContain('o placar não cai');
    expect(aviso.textContent?.toLowerCase()).not.toMatch(/errou|falhou|perdeu/);
  });

  it('acertar move o placar na hora, sem espera', async () => {
    const usuario = userEvent.setup();
    const jogo = montar();

    await usuario.click(screen.getByRole('button', { name: new RegExp(`linha ${alvo.linhaDoDefeito}`) }));

    expect(jogo.partida.voce.casosPassados).toBe(1);
    expect(jogo.espera).toBe(0);
  });
});

describe('a trilha mostra onde a pessoa está', () => {
  it('as quatro etapas aparecem, e marcam conforme fecham', async () => {
    const usuario = userEvent.setup();
    montar();

    const trilha = screen.getByRole('list', { name: /o que já foi encontrado/i });
    expect(within(trilha).getAllByRole('listitem')).toHaveLength(4);

    await usuario.click(screen.getByRole('button', { name: new RegExp(`linha ${alvo.linhaDoDefeito}`) }));

    const itens = within(trilha).getAllByRole('listitem');
    expect(itens[0]?.getAttribute('data-feito')).toBe('sim');
    expect(itens[1]?.getAttribute('data-feito')).toBe('nao');
  });
});

describe('o estado de escada vazia', () => {
  it('depois do último código, a tela diz o que aconteceu em vez de ficar em branco', async () => {
    const usuario = userEvent.setup();
    montar();

    await usuario.click(screen.getByRole('button', { name: /pular este código/i }));
    await usuario.click(screen.getByRole('button', { name: /pular este código/i }));

    expect(screen.getByText(/a escada acabou/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /pular este código/i })).toBeNull();
  });
});
