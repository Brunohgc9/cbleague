/**
 * O que dá errado em pixel art escrito à mão é sempre a mesma coisa: uma linha
 * com um caractere a mais, ou um caractere que não existe na paleta. Nenhum dos
 * dois aparece como erro — o desenho só fica torto, e ninguém desconfia da
 * linha 7. Então o atlas inteiro é varrido aqui.
 */
import { describe, expect, it } from 'vitest';

import {
  AMPULHETA,
  BLOCO_CAINDO,
  BLOCO_INTEIRO,
  BLOCO_RACHADO,
  BOT,
  CHAMA,
  CURSOR,
  ESPADAS,
  ESTRUTURAS,
  FAIXAS_COM_ESCUDO,
  LOGO,
  MEDALHAS,
  MOEDA,
  escrever,
  escudo,
  estrutura,
  medalha,
  comContorno,
  contornar,
  espelhar,
  faixas,
  largura,
  sobrepor,
} from '../src/index.js';
import type { Animado, Desenho, Grade, Paleta } from '../src/index.js';

const VAZIO = new Set(['.', ' ']);

/** Toda linha tem a mesma largura — senão o desenho está torto. */
function exigirRetangular(nome: string, grade: Grade): void {
  const larguras = new Set(grade.map((linha) => linha.length));
  expect(larguras, `${nome}: linhas de larguras diferentes ${[...larguras]}`).toHaveLength(1);
}

/** Todo caractere aceso tem cor. Sem isso, o pixel some em silêncio. */
function exigirPaletaCompleta(nome: string, grade: Grade, paleta: Paleta): void {
  const usados = new Set<string>();
  for (const linha of grade) {
    for (const ch of linha) if (!VAZIO.has(ch)) usados.add(ch);
  }
  for (const ch of usados) {
    expect(paleta[ch], `${nome}: caractere "${ch}" sem cor na paleta`).toBeDefined();
  }
}

/** Nenhuma cor é hex solto: tudo tem que vir de um token do tema. */
function exigirTokens(nome: string, paleta: Paleta): void {
  for (const [ch, valor] of Object.entries(paleta)) {
    expect(valor, `${nome}: "${ch}" não é token`).toMatch(/^var\(--sp-[a-z]+-[0-4]\)$/);
  }
}

const ESTATICOS: readonly (readonly [string, Desenho])[] = [
  ['LOGO', LOGO],
  ['BLOCO_INTEIRO', BLOCO_INTEIRO],
  ['BLOCO_RACHADO', BLOCO_RACHADO],
  ['BLOCO_CAINDO', BLOCO_CAINDO],
  ['ESPADAS', ESPADAS],
  ['AMPULHETA', AMPULHETA],
  ['BOT', BOT],
  ...FAIXAS_COM_ESCUDO.map((f) => [`escudo:${f}`, escudo(f)] as const),
  ...ESTRUTURAS.map((e) => [`estrutura:${e}`, estrutura(e)] as const),
  ...MEDALHAS.map((m) => [`medalha:${m}`, medalha(m, 'rara')] as const),
];

const ANIMADOS: readonly (readonly [string, Animado])[] = [
  ['MOEDA', MOEDA],
  ['CHAMA', CHAMA],
  ['CURSOR', CURSOR],
];

describe('atlas', () => {
  it.each(ESTATICOS)('%s é retangular, com paleta completa e só tokens', (nome, d) => {
    exigirRetangular(nome, d.grade);
    exigirPaletaCompleta(nome, d.grade, d.paleta);
    exigirTokens(nome, d.paleta);
    expect(d.grade.length).toBeGreaterThan(0);
  });

  it.each(ANIMADOS)('%s tem quadros do mesmo tamanho', (nome, a) => {
    exigirTokens(nome, a.paleta);
    const medidas = new Set(a.quadros.map((q) => `${largura(q)}x${q.length}`));
    expect(medidas, `${nome}: quadros de tamanhos diferentes`).toHaveLength(1);
    a.quadros.forEach((q, i) => {
      exigirRetangular(`${nome}[${i}]`, q);
      exigirPaletaCompleta(`${nome}[${i}]`, q, a.paleta);
    });
    expect(a.ritmo).toBeGreaterThan(0);
  });

  it('dá escudo de Ferro para faixa desconhecida em vez de estourar', () => {
    // Um id de rank vindo do servidor não pode derrubar a tela de perfil.
    expect(() => escudo('faixa-que-nao-existe')).not.toThrow();
    expect(escudo('faixa-que-nao-existe').grade).toEqual(escudo('ferro').grade);
  });

  it('dá um icone diferente para cada estrutura', () => {
    // Oito pastas no catalogo, oito desenhos. Duas estruturas com o mesmo
    // icone fariam a arvore mentir sobre o material.
    const desenhos = ESTRUTURAS.map((e) => estrutura(e).grade.join('\n'));
    expect(new Set(desenhos).size).toBe(ESTRUTURAS.length);
  });

  it('dá o icone de array para estrutura desconhecida em vez de estourar', () => {
    // O catalogo cresce; uma etiqueta nova nao pode derrubar a arvore.
    expect(() => estrutura('estrutura-que-nao-existe')).not.toThrow();
    expect(estrutura('estrutura-que-nao-existe').grade).toEqual(estrutura('array').grade);
  });

  it('dá uma medalha diferente para cada conquista', () => {
    // Um jogador com três douradas precisa distinguir as três, e "é a dourada"
    // não responde. A forma é que carrega a identidade; o material só gradua.
    const desenhos = MEDALHAS.map((m) => medalha(m, 'rara').grade.join('|'));
    expect(new Set(desenhos).size).toBe(MEDALHAS.length);
  });

  it('dá nove escudos visualmente distintos', () => {
    const desenhos = FAIXAS_COM_ESCUDO.map((f) => escudo(f).grade.join('\n'));
    expect(new Set(desenhos).size).toBe(9);
  });

  it('distingue faixas pela forma, não só pela cor', () => {
    // A prova de que um jogador daltônico consegue ler o rank: apagando a cor,
    // os nove emblemas continuam diferentes entre si.
    const silhuetas = FAIXAS_COM_ESCUDO.map((f) =>
      escudo(f)
        .grade.join('\n')
        .replace(/[0-4]/g, '#'),
    );
    expect(new Set(silhuetas).size).toBe(9);
  });
});

describe('faixas', () => {
  it('junta corrida horizontal da mesma cor num retângulo só', () => {
    const r = faixas(['2222'], { '2': 'var(--sp-ceu-2)' });
    expect(r).toEqual([{ x: 0, y: 0, largura: 4, cor: 'var(--sp-ceu-2)' }]);
  });

  it('quebra a corrida quando a cor muda', () => {
    const r = faixas(['2233'], { '2': 'a', '3': 'b' });
    expect(r.map((f) => [f.x, f.largura])).toEqual([
      [0, 2],
      [2, 2],
    ]);
  });

  it('trata "." e espaço como transparente', () => {
    expect(faixas(['. 2'], { '2': 'a' })).toEqual([{ x: 2, y: 0, largura: 1, cor: 'a' }]);
  });

  it('ignora caractere sem cor em vez de quebrar o sprite inteiro', () => {
    // Erro de desenho apaga um pixel; não apaga a tela.
    expect(faixas(['2x2'], { '2': 'a' })).toHaveLength(2);
  });

  it('economiza nós de verdade', () => {
    const cheio = Array.from({ length: 32 }, () => '2'.repeat(32));
    expect(faixas(cheio, { '2': 'a' })).toHaveLength(32); // não 1024
  });
});

describe('grade', () => {
  it('comContorno põe a sombra atrás, sem tocar na silhueta', () => {
    const r = comContorno(['##'], '0', 1, 1);
    expect(r).toEqual(['##.', '.00']);
  });

  it('contornar cerca a silhueta nos oito vizinhos', () => {
    expect(contornar(['#'], '0')).toEqual(['000', '0#0', '000']);
  });

  it('sobrepor não deixa o vazio do topo apagar o fundo', () => {
    expect(sobrepor(['222', '222'], ['.e'], 1, 0)).toEqual(['22e', '222']);
  });

  it('espelhar inverte', () => {
    expect(espelhar(['ab.'])).toEqual(['.ba']);
  });

  it('escrever compõe palavra na fonte de bitmap', () => {
    const cb = escrever('CB');
    expect(cb).toHaveLength(7);
    expect(largura(cb)).toBe(13); // 6 + vão + 6
  });

  it('escrever aceita caractere sem desenho sem estourar', () => {
    expect(() => escrever('C@B')).not.toThrow();
  });
});
