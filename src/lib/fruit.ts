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

/** index matches FLAVOURS order: vanilla, strawberry, coconut, mango, mixed berry */
export const FRUIT_SETS: FruitSprite[][] = [
  // vanilla — one photo, varied by angle and mirroring
  [
    { src: f("vanilla-1"), ...BL, w: 18, rot: -10 },
    { src: f("vanilla-1"), ...BR, w: 16, rot: 14, flip: true },
    { src: f("vanilla-1"), ...T1, w: 7, rot: 32 },
    { src: f("vanilla-1"), ...T2, w: 6.5, rot: -28, flip: true },
  ],
  // strawberry
  [
    { src: f("strawberry-1"), ...BL, rot: -14 },
    { src: f("strawberry-1"), ...BR, rot: 18, flip: true },
    { src: f("strawberry-1"), ...T1, rot: 40 },
    { src: f("strawberry-1"), ...T2, rot: -30, flip: true },
  ],
  // coconut
  [
    { src: f("coconut-3"), ...BL, rot: -8 },
    { src: f("coconut-9"), ...BR, rot: 10, flip: true },
    { src: f("coconut-2"), ...T1, w: 6.4, rot: 18 },
    { src: f("coconut-10"), ...T2, w: 6, rot: -16, flip: true },
  ],
  // mango
  [
    { src: f("mango-8"), ...BL, w: 16, rot: -6 },
    { src: f("mango-1"), ...BR, w: 11, rot: 14 },
    { src: f("mango-4"), ...T1, rot: 22 },
    { src: f("mango-7"), ...T2, w: 6, rot: -20, flip: true },
  ],
  // mixed berry
  [
    { src: f("blackberry-1"), ...BL, w: 16, rot: -6 },
    { src: f("raspberry-2"), ...BR, w: 11, rot: 10 },
    { src: f("blueberry-2"), ...T1, w: 6.4, rot: 12 },
    { src: f("raspberry-1"), ...T2, w: 6.2, rot: -18, flip: true },
  ],
];
