/**
 * Mutable scene state — written by GSAP/ScrollTrigger in the DOM layer,
 * read every frame by the R3F layer. Never triggers React renders.
 */
export const scene = {
  /** 0 → 1 intro reveal after the loader */
  intro: 0,
  /** 0 → 1 as the hero scrolls away */
  hero: 0,
  /** 0 → 3 pinned flavour showcase (eased, with dwell on each flavour) */
  flav: 0,
  /** 0 → 1 shop section entering the viewport */
  shopIn: 0,
  /** 0 → 1 shop section leaving / combos entering */
  shopOut: 0,
  /** 0 → 1 pinned combos progress */
  combo: 0,
  /** 0 → 1 carton closes and leaves (end of the bundles pin) */
  outro: 0,
  /** how far (in viewport heights) the bundles card has scrolled up past its pin */
  comboLift: 0,
  /** shop selection (integer target, animated in 3D) */
  shopIndex: 0,
  /** pointer in -1..1 */
  pointer: { x: 0, y: 0 },
};

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
/** Dwell easing: holds near integers, moves quickly between them. */
export const dwell = (f: number, hold = 0.22) => {
  const i = Math.floor(f);
  const fr = f - i;
  const t = clamp01((fr - hold * 0.5) / (1 - hold));
  return i + easeInOutCubic(t);
};
