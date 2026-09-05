/**
 * Folha de contato dos sprites.
 *
 * Renderiza o atlas inteiro num HTML estático, fora do app. Existe porque
 * pixel art não se revisa lendo código: uma linha com um pixel a mais só
 * aparece quando você olha. Rode e abra o arquivo:
 *
 *     npm run build --workspace @cbleague/pixel
 *     node scripts/folha.mjs apps/demo/public/folha.html
 */
import { readFileSync, writeFileSync } from 'node:fs';

const R = new URL('../packages/pixel/dist/', import.meta.url);
const atlas = await import(new URL('atlas.js', R).href);

const VAZIO = new Set(['.', ' ']);
function svg(grade, paleta, escala) {
  const w = grade.reduce((m, l) => Math.max(m, l.length), 0);
  const h = grade.length;
  let r = '';
  for (let y = 0; y < h; y++) {
    const linha = grade[y] ?? '';
    let x = 0;
    while (x < linha.length) {
      const ch = linha[x];
      if (VAZIO.has(ch) || paleta[ch] === undefined) { x++; continue; }
      let fim = x + 1;
      while (fim < linha.length && linha[fim] === ch) fim++;
      r += `<rect x="${x}" y="${y}" width="${fim - x}" height="1" fill="${paleta[ch]}"/>`;
      x = fim;
    }
  }
  return `<svg width="${w * escala}" height="${h * escala}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${r}</svg>`;
}

const tokens = readFileSync(new URL('../packages/tokens/cbleague.css', import.meta.url), 'utf8');

const escudos = atlas.FAIXAS_COM_ESCUDO.map(
  (f) => `<figure>${svg(atlas.escudo(f).grade, atlas.escudo(f).paleta, 5)}<figcaption>${f}</figcaption></figure>`,
).join('');

const icones = [
  ['bloco inteiro', atlas.BLOCO_INTEIRO, 5],
  ['bloco rachado', atlas.BLOCO_RACHADO, 5],
  ['bloco caindo', atlas.BLOCO_CAINDO, 5],
  ['espadas', atlas.ESPADAS, 5],
  ['ampulheta', atlas.AMPULHETA, 5],
  ['bot', atlas.BOT, 5],
  ['heroi', atlas.HEROI, 5],
  ['tufo', atlas.TUFO, 5],
  ['tabua', atlas.TABUA, 5],
]
  .map(([n, d, e]) => `<figure>${svg(d.grade, d.paleta, e)}<figcaption>${n}</figcaption></figure>`)
  .join('');

const animados = [
  ['moeda', atlas.MOEDA],
  ['chama', atlas.CHAMA],
  ['cursor', atlas.CURSOR],
  ['agua', atlas.AGUA],
]
  .map(
    ([n, a]) =>
      `<figure><div class="fila">${a.quadros.map((q) => svg(q, a.paleta, 5)).join('')}</div><figcaption>${n} — ${a.quadros.length} quadros</figcaption></figure>`,
  )
  .join('');

const html = `<!doctype html><meta charset="utf-8"><title>folha de contato</title>
<style>
${tokens}
body { margin:0; background: var(--tn-bg-dark1); color: var(--tn-fg);
       font: 13px/1.4 'JetBrains Mono', ui-monospace, monospace; padding: 24px; }
h2 { font-size: 11px; letter-spacing:.14em; text-transform:uppercase;
     color: var(--tn-comment); font-style: italic; font-weight:400;
     border-bottom:1px solid var(--tn-fg-gutter); padding-bottom:6px; margin:32px 0 16px; }
.grade { display:flex; flex-wrap:wrap; gap:20px; align-items:flex-end; }
figure { margin:0; display:flex; flex-direction:column; gap:8px; align-items:center; }
figcaption { font-size:11px; color: var(--tn-comment); font-style:italic; }
.fila { display:flex; gap:6px; align-items:flex-end; }
.logo { padding:24px; background: var(--tn-bg); border:1px solid var(--tn-fg-gutter); display:inline-block; }
.float { padding:16px 20px; background: var(--tn-bg-dark); border:1px solid var(--tn-fg-gutter);
         border-radius:4px; display:inline-block; margin-top:16px; }
</style>
<div class="cbleague">
  <h2>logo</h2>
  <div class="logo">${svg(atlas.LOGO.grade, atlas.LOGO.paleta, 4)}</div>
  <div class="float">flutuante: mais <b>escuro</b> que o fundo, fio de 1px</div>
  <h2>escudos de rank — nove formas, nove matizes</h2>
  <div class="grade">${escudos}</div>
  <h2>peças e ícones</h2>
  <div class="grade">${icones}</div>
  <h2>animados (quadros lado a lado)</h2>
  <div class="grade">${animados}</div>
</div>`;

writeFileSync(process.argv[2], html, 'utf8');
console.log('escrito:', process.argv[2]);
