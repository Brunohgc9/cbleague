const BG = [0x24, 0x28, 0x3b];
const FG = [0xc0, 0xca, 0xf5];
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const par = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) =>
  a.map((v, i) => 255 * Math.pow((1 - t) * Math.pow(v / 255, 2.2) + t * Math.pow(b[i] / 255, 2.2), 1 / 2.2));

function paraHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = (mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6;
  return [h, s, l];
}
function paraRgb([h, s, l]) {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => {
    t = (t + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
// Clarear preservando o matiz: sobe a luminancia e afrouxa a saturacao de leve,
// como tinta recebendo luz. Misturar direto com o `fg` lavanda mataria o verde.
const clarear = (c, k) => {
  const [h, s, l] = paraHsl(c);
  return paraRgb([h, s * (1 - k * 0.30), Math.min(0.94, l + (1 - l) * k)]);
};

// Cinco degraus. Sombra puxa para o fundo do tema; luz clareia e so entao
// recebe um veu do texto — e o veu que da unidade atmosferica a cena.
const rampa = (base) => {
  const c = par(base);
  return [
    mix(c, BG, 0.80), mix(c, BG, 0.46), c,
    mix(clarear(c, 0.34), FG, 0.10), mix(clarear(c, 0.66), FG, 0.20),
  ].map(hex);
};

const MATERIAIS = {
  folha: '#9ece6a', agua: '#73daca', ceu: '#7aa2f7', pedra: '#414868',
  madeira: '#ff9e64', fogo: '#e0af68', sangue: '#f7768e', joia: '#bb9af7',
  gelo: '#7dcfff', musgo: '#41a6b5', ouro: '#ffc777', roxo: '#9d7cd8',
};
for (const [nome, base] of Object.entries(MATERIAIS)) {
  console.log(`  /* ${nome.padEnd(7)} */ ` + rampa(base).map((c, i) => `--sp-${nome}-${i}: ${c};`).join(' '));
}
