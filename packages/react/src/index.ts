/**
 * @trilho/react — os bindings.
 *
 * Fino de propósito: monta, passa o trace, desmonta. Toda a lógica mora em
 * @trilho/core, que não sabe que React existe — é o que permite portar a
 * biblioteca para Vue, Svelte ou Blazor com um componente de 200 linhas.
 */
export { TrilhoPlayer } from './TrilhoPlayer.js';
export type { TrilhoPlayerProps } from './TrilhoPlayer.js';
export { Palco } from './Palco.js';
export {
  Anunciador,
  Contadores,
  Controles,
  Invariante,
  Narracao,
  PainelDeCodigo,
  Predicao,
  Travessia,
} from './paineis.js';
export { RendererSvg } from './renderer.js';
