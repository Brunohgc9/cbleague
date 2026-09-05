/**
 * Converte o CSS herdado para tokens.
 *
 * Um passe mecânico, escrito uma vez e jogado fora depois: troca os hexes que a
 * primeira versão do produto espalhou, apaga as sombras de offset e afina as
 * bordas de 2px. Não tenta ser esperto — o que ele não resolve fica para a mão,
 * e o `grep` de hex no fim diz exatamente o que sobrou.
 *
 *     node scripts/destokenizar.mjs apps/demo/src/competicao/*.css
 */
import { readFileSync, writeFileSync } from 'node:fs';

// Cada hex herdado tem um papel; a tradução é para o papel, não para uma cor
// parecida. É por isso que #6b6b7b vira `--tr-fio` e não "um cinza".
const CORES = {
  '#16161d': 'var(--tr-ink)',
  '#1c1a2b': 'var(--tr-ink)',
  '#1c1c26': 'var(--tr-ink)',
  '#0f0f14': 'var(--tr-ink)',
  '#1f1f2a': 'var(--tr-panel)',
  '#262633': 'var(--tr-panel-2)',
  '#4a4a5c': 'var(--tr-idle)',
  '#6b6b7b': 'var(--tr-fio)',
  '#7a7a88': 'var(--tr-graphite)',
  '#9a9aab': 'var(--tr-graphite-light)',
  '#b9c2cc': 'var(--tr-graphite-light)',
  '#f4f1ea': 'var(--tr-chalk)',
  '#4cc9f0': 'var(--tr-read)',
  '#06d6a0': 'var(--tr-sorted)',
  '#7b6cf6': 'var(--tr-visited)',
  '#ff4d6d': 'var(--tr-swap)',
  '#ff8c42': 'var(--tr-write)',
  '#c07a3e': 'var(--tr-write)',
  '#ffd60a': 'var(--tr-compare)',
};

let total = { cores: 0, sombras: 0, bordas: 0, raios: 0, transformes: 0 };

for (const caminho of process.argv.slice(2)) {
  let css = readFileSync(caminho, 'utf8');

  for (const [hex, token] of Object.entries(CORES)) {
    const re = new RegExp(hex, 'gi');
    total.cores += (css.match(re) ?? []).length;
    css = css.replace(re, token);
  }

  // Sombra de offset sólido: o gesto de "fliperama" da primeira versão. No
  // terminal não existe sombra — profundidade é fundo mais escuro.
  css = css
    .split('\n')
    .filter((linha) => {
      const fora = /box-shadow:\s*(?!inset)[^;]*;/.test(linha) && !/inset/.test(linha);
      if (fora) total.sombras += 1;
      return !fora;
    })
    // O deslocamento no hover existia só para a sombra reagir. Sem sombra, some.
    .filter((linha) => {
      const fora = /^\s*transform:\s*translate\(/.test(linha);
      if (fora) total.transformes += 1;
      return !fora;
    })
    .join('\n');

  total.bordas += (css.match(/2px solid/g) ?? []).length;
  css = css.replace(/2px solid/g, 'var(--tr-border) solid');

  total.raios += (css.match(/border-radius:\s*4px/g) ?? []).length;
  css = css.replace(/border-radius:\s*4px/g, 'border-radius: var(--tr-radius)');

  // Transição que só existia para a sombra vira transição de fundo.
  css = css.replace(
    /transition:\s*transform\s+120ms\s+linear,\s*box-shadow\s+120ms\s+linear;/g,
    'transition: background var(--tr-quick) linear, color var(--tr-quick) linear;',
  );

  writeFileSync(caminho, css, 'utf8');
}

console.log(total);
