/**
 * Real fruit cut-outs (public/fruit/*.webp) composed per flavour:
 * two in full view low on either side of the bottle, two small ones close
 * together near the top. Positions are in viewport units; `flip` mirrors,
 * `rot` angles the slice.
 */
export interface FruitSprite {
  src: string;
  x: number; // vw (centre)
  y: number; // vh (centre)
  w: number; // vw
  rot: number;
  flip?: boolean;
  small?: boolean;
}

const BL = { x: 15, y: 57, w: 15 };
const BR = { x: 85, y: 55, w: 14 };
// top pair: one on each side of the bottle, close to it
const T1 = { x: 37, y: 17, w: 5.4, small: true };
const T2 = { x: 63, y: 21, w: 4.8, small: true };

const f = (name: string) => `/fruit/${name}.webp`;

/** index matches FLAVOURS order: red, tropical, tangy, bliss */
export const FRUIT_SETS: FruitSprite[][] = [
  // red — watermelon & beetroot (beetroot only until a clean watermelon photo arrives)
  [
    { src: f("beet-1"), ...BL, rot: -14 },
    { src: f("beet-1"), ...BR, rot: 22, flip: true },
    { src: f("beet-1"), ...T1, rot: 48 },
    { src: f("beet-1"), ...T2, rot: -30, flip: true },
  ],
  // tropical — carrot & pineapple
  [
    { src: f("carrot-1"), ...BL, rot: -10 },
    { src: f("pineapple-1"), ...BR, rot: 14, flip: true },
    { src: f("carrot-3"), ...T1, rot: 20, flip: true },
    { src: f("pineapple-2"), ...T2, rot: -24 },
  ],
  // tangy — cucumber & tangerine
  [
    { src: f("cucumber-1"), ...BL, rot: 8 },
    { src: f("orange-1"), ...BR, rot: -16, flip: true },
    { src: f("cucumber-2"), ...T1, w: 6, rot: -8 },
    { src: f("tangerine-2"), ...T2, w: 6, rot: 16, flip: true },
  ],
  // bliss — banana & pineapple
  [
    { src: f("banana-1"), ...BL, rot: 12 },
    { src: f("pineapple-3"), ...BR, rot: -8, flip: true },
    { src: f("banana-4"), ...T1, rot: -18, flip: true },
    { src: f("banana-2"), ...T2, rot: 30 },
  ],
];
