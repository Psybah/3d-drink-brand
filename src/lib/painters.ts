/**
 * Procedural canvas painters for WebGL textures: bottle labels, kraft carton,
 * contact shadow and smoothie speckle.
 */
import type { Flavour } from "./flavours";

function mk(w: number, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

/** deterministic PRNG so textures are stable */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ label */

const LABEL_W = 640;
const LABEL_H = 1080;

function tint(img: CanvasImageSource, w: number, h: number, color: string) {
  const [c, ctx] = mk(w, h);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  return c;
}

/** relative luminance-ish test so band text stays readable */
function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

/**
 * Zayith-style label, printed straight onto the bottle (transparent background):
 * a tall vertical "yogurt" with "DRINK" beside it, the logo, a fruit photo, the
 * flavour in spaced capitals, brand claims and a coloured size band.
 */
export function paintLabel(
  f: Flavour,
  logo: HTMLImageElement | null,
  fonts: { display: string; sans: string },
  fruit: HTMLImageElement | null,
): HTMLCanvasElement {
  const W = LABEL_W;
  const H = LABEL_H;
  const [c, ctx] = mk(W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = f.ink;
  ctx.strokeStyle = f.ink;
  const right = 455; // centre of the right-hand column

  // vertical "yogurt", reading bottom → top, fitted to the label height
  ctx.save();
  ctx.translate(178, 470);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  let size = 190;
  ctx.font = `900 ${size}px ${fonts.display}`;
  while (ctx.measureText("yogurt").width > 760 && size > 100) {
    size -= 4;
    ctx.font = `900 ${size}px ${fonts.display}`;
  }
  ctx.fillText("yogurt", 0, 0);
  // "DRINK" set beside it
  ctx.font = `500 50px ${fonts.sans}`;
  ctx.letterSpacing = "14px";
  ctx.textAlign = "left";
  ctx.fillText("DRINK", -60, 62);
  ctx.letterSpacing = "0px";
  ctx.restore();

  // logo, top right
  if (logo) {
    const lw = 220;
    const lh = (logo.height / logo.width) * lw;
    ctx.drawImage(logo, right - lw / 2, 70, lw, lh);
  }

  // fruit photo
  if (fruit) {
    const box = 250;
    const k = Math.min(box / fruit.width, box / fruit.height);
    const fw = fruit.width * k;
    const fh = fruit.height * k;
    ctx.drawImage(fruit, right - fw / 2, 470 - fh / 2, fw, fh);
  }

  // flavour name in spaced capitals + coloured underline
  ctx.textAlign = "center";
  let nameSize = 36;
  ctx.letterSpacing = "4px";
  ctx.font = `700 ${nameSize}px ${fonts.sans}`;
  while (ctx.measureText(f.name.toUpperCase()).width > 280 && nameSize > 22) {
    nameSize -= 1;
    ctx.font = `700 ${nameSize}px ${fonts.sans}`;
  }
  ctx.fillText(f.name.toUpperCase(), right, 652);
  ctx.letterSpacing = "0px";
  ctx.fillStyle = f.band;
  ctx.fillRect(right - 120, 668, 240, 5);

  // brand claims (from zayithyogurt.com)
  ctx.fillStyle = f.ink;
  ctx.globalAlpha = 0.75;
  ctx.font = `600 15px ${fonts.sans}`;
  ctx.letterSpacing = "3px";
  ["REAL DAIRY", "NO ARTIFICIAL FLAVOURS", "MADE FRESH IN LAGOS"].forEach((t, i) =>
    ctx.fillText(t, right, 712 + i * 24),
  );
  ctx.letterSpacing = "0px";
  ctx.globalAlpha = 1;

  // coloured size band
  const bandY = H - 172;
  ctx.fillStyle = f.band;
  ctx.fillRect(40, bandY, W - 80, 92);
  ctx.fillStyle = isLight(f.band) ? f.ink : "#ffffff";
  ctx.textAlign = "left";
  ctx.font = `800 36px ${fonts.sans}`;
  ctx.letterSpacing = "6px";
  ctx.fillText(f.volume.toUpperCase(), 76, bandY + 60);
  ctx.letterSpacing = "0px";
  return c;
}

/* ------------------------------------------------------------- utilities */


export function paintShadow(S = 256): HTMLCanvasElement {
  const [c, ctx] = mk(S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(0,0,0,0.55)");
  g.addColorStop(0.45, "rgba(0,0,0,0.22)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

/** Fleck texture for drinks with seeds / vanilla bean. */
export function paintSpeckle(S = 256): HTMLCanvasElement {
  const [c, ctx] = mk(S);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);
  const r = rng(7);
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = r() > 0.5 ? "rgba(214,182,96,0.55)" : "rgba(160,130,80,0.35)";
    ctx.beginPath();
    ctx.arc(r() * S, r() * S, 0.6 + r() * 1.4, 0, TAU);
    ctx.fill();
  }
  return c;
}


export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

/* ---------------------------------------------------------------- carton */

/** Kraft cardboard: warm brown with fibre streaks and mottling. */
export function paintKraft(S = 512): HTMLCanvasElement {
  const [c, ctx] = mk(S);
  ctx.fillStyle = "#c99d6b";
  ctx.fillRect(0, 0, S, S);
  const r = rng(99);
  for (let i = 0; i < 40; i++) {
    const g = ctx.createRadialGradient(r() * S, r() * S, 0, r() * S, r() * S, 40 + r() * 90);
    g.addColorStop(0, r() > 0.5 ? "rgba(222,184,134,0.14)" : "rgba(150,108,66,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
  }
  for (let i = 0; i < 2600; i++) {
    const x = r() * S;
    const y = r() * S;
    const len = 2 + r() * 9;
    const a = (r() - 0.5) * 0.6;
    ctx.strokeStyle = r() > 0.5 ? "rgba(236,200,150,0.22)" : "rgba(110,74,40,0.2)";
    ctx.lineWidth = 0.6 + r() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  return c;
}

/** Kraft panel with the logo stamped in brand purple. */
export function paintCarton(
  kraft: HTMLCanvasElement,
  logo: HTMLImageElement | null,
  W: number,
  H: number,
  logoFrac = 0.5,
): HTMLCanvasElement {
  const [c, ctx] = mk(W, H);
  const pattern = ctx.createPattern(kraft, "repeat")!;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, W, H);
  if (logo) {
    const lh = H * logoFrac;
    const lw = Math.min((logo.width / logo.height) * lh, W * 0.7);
    const h2 = (logo.height / logo.width) * lw;
    ctx.globalAlpha = 0.88;
    ctx.drawImage(tint(logo, lw, h2, "#2f4a17"), (W - lw) / 2, (H - h2) / 2, lw, h2);
    ctx.globalAlpha = 1;
  }
  return c;
}
