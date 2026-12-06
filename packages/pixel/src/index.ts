/**
 * `@cbleague/pixel` — os sprites do produto.
 *
 * A moldura do CBLeague é o LazyVim: calada, monocromática, sem sombra. Este
 * pacote é a outra metade — o conteúdo, onde mora a cor. Ver
 * `docs/interno/estetica-lazyvim.md`.
 */
export { Sprite, SpriteAnimado, faixas, largura } from './Sprite.js';
export type { Animado, Desenho, Grade, Paleta, SpriteProps, SpriteAnimadoProps } from './Sprite.js';

export {
  comContorno,
  contornar,
  iluminar,
  pontilhar,
  recortar,
  sobrepor,
  espelhar,
  lado,
  retangular,
  escrever,
  FONTE,
} from './grade.js';

export {
  LOGO,
  titulo,
  escudo,
  FAIXAS_COM_ESCUDO,
  BLOCO_INTEIRO,
  BLOCO_RACHADO,
  BLOCO_CAINDO,
  ESPADAS,
  AMPULHETA,
  BOT,
  MOEDA,
  CHAMA,
  CURSOR,
  ESTRUTURAS,
  estrutura,
  MEDALHAS,
  medalha,
  HEROI,
  TUFO,
  TABUA,
  AGUA,
} from './atlas.js';

export { criarGolpe, GOLPES } from './golpe.js';
export type { Golpe, NomeDoGolpe, OpcoesDoGolpe } from './golpe.js';
