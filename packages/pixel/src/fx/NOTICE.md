# Avisos — código vendorizado do pixelfx

Esta pasta contém uma cópia parcial de https://github.com/patch-gg/pixelfx (v0.3.1),
licença MIT, Copyright (c) 2026 Patch e (c) 2026 Hugo Duprez. O texto está em `LICENSE`.
Decisão: `docs/adr/ADR-019-estetica-pixel-art-detalhada-e-pixelfx.md`.

**Copiado:** `core/{math,color,particles,shapes,sim,painter,font,fx}.js` e
`impacts/{_lib,hit-spark,crit-hit,blunt-hit,parry,ricochet}.js`.

**Alterações:** `core/index.js` reescrito sem ator/rig/cena; `core/fx.js` sem a
dependência de `actor.js`; caminhos de importação dos efeitos ajustados para `../core`.

**Créditos herdados do original:** `sim.js` e os efeitos que citam no topo do arquivo
adaptam o VFX de código aberto do Sprite Fusion (https://www.spritefusion.com/pixel-art-vfx),
MIT, Copyright (c) 2026 Hugo Duprez.

**Não copiado, de propósito:** `act.js` (adaptado do Hollow Crown, rehan-remade, MIT),
`rig/actor/poses/scene` e a fonte **Patch Pixel** (`gallery/fonts`), que NÃO é MIT.
