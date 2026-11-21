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

export const LABEL_W = 640;
export const LABEL_H = 1008;

function tint(img: CanvasImageSource, w: number, h: number, color: string) {
  const [c, ctx] = mk(w, h);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  return c;
}

function illustration(ctx: CanvasRenderingContext2D, f: Flavour, x: number, y: number, R: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = f.ink;
  ctx.fillStyle = f.ink;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  const circle = (cx: number, cy: number, r: number, fill = false) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    if (fill) ctx.fill();
    else ctx.stroke();
  };
  switch (f.id) {
    case "tangy": {
      circle(0, 0, R);
      circle(0, 0, R * 0.86);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.12);
        ctx.lineTo(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86);
        ctx.stroke();
      }
      // cucumber slices
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        circle(R * 0.95 + i * R * 0.32, R * 0.7 - i * R * 0.08, R * 0.22);
        circle(R * 0.95 + i * R * 0.32, R * 0.7 - i * R * 0.08, R * 0.08);
      }
      break;
    }
    case "tropical": {
      circle(0, 0, R);
      circle(0, 0, R * 0.32);
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.42, Math.sin(a) * R * 0.42);
        ctx.lineTo(Math.cos(a) * R * (i % 2 ? 0.7 : 0.86), Math.sin(a) * R * (i % 2 ? 0.7 : 0.86));
        ctx.stroke();
      }
      // carrot
      ctx.save();
      ctx.translate(R * 1.05, R * 0.45);
      ctx.rotate(-0.6);
      ctx.beginPath();
      ctx.moveTo(-R * 0.16, -R * 0.5);
      ctx.quadraticCurveTo(0, R * 0.6, R * 0.02, R * 0.62);
      ctx.quadraticCurveTo(R * 0.06, R * 0.4, R * 0.16, -R * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }
    case "red": {
      // watermelon wedge
      ctx.beginPath();
      ctx.moveTo(0, R * 0.9);
      ctx.arc(0, R * 0.9, R * 1.6, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, R * 0.9, R * 1.42, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
      ctx.stroke();
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 - 0.36 + (i / 6) * 0.72;
        ctx.save();
        ctx.translate(Math.cos(a) * R * (1.0 + (i % 2) * 0.2), R * 0.9 + Math.sin(a) * R * (1.0 + (i % 2) * 0.2));
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 11, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      // beet
      circle(R * 1.0, R * 0.55, R * 0.42, true);
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      circle(R * 1.0, R * 0.55, R * 0.3);
      circle(R * 1.0, R * 0.55, R * 0.16);
      ctx.restore();
      break;
    }
    case "bliss": {
      for (let i = 0; i < 3; i++) {
        const bx = -R * 0.55 + i * R * 0.6;
        const by = (i % 2 ? -1 : 1) * R * 0.15;
        circle(bx, by, R * 0.4);
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * TAU - Math.PI / 2;
          ctx.beginPath();
          ctx.ellipse(bx + Math.cos(a) * 8, by + Math.sin(a) * 8, 12, 4, a, 0, TAU);
          ctx.fill();
        }
      }
      // pineapple
      ctx.save();
      ctx.translate(R * 1.2, -R * 0.1);
      ctx.beginPath();
      ctx.ellipse(0, R * 0.25, R * 0.28, R * 0.42, 0, 0, TAU);
      ctx.stroke();
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(-R * 0.26, R * 0.25 + k * R * 0.15 - R * 0.1);
        ctx.lineTo(R * 0.26, R * 0.25 + k * R * 0.15 + R * 0.1);
        ctx.moveTo(R * 0.26, R * 0.25 + k * R * 0.15 - R * 0.1);
        ctx.lineTo(-R * 0.26, R * 0.25 + k * R * 0.15 + R * 0.1);
        ctx.stroke();
      }
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.ellipse(k * R * 0.12, -R * 0.3, R * 0.06, R * 0.24, k * 0.4, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      break;
    }
  }
  ctx.restore();
}

export function paintLabel(
  f: Flavour,
  logo: HTMLImageElement | null,
  fonts: { display: string; sans: string },
): HTMLCanvasElement {
  const W = LABEL_W;
  const H = LABEL_H;
  const [c, ctx] = mk(W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = f.ink;
  ctx.fillStyle = f.ink;

  // panel outline
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.roundRect(46, 36, W - 92, H - 72, 30);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // logo
  if (logo) {
    const lw = 330;
    const lh = (logo.height / logo.width) * lw;
    ctx.drawImage(tint(logo, lw, lh, f.ink), (W - lw) / 2, 92, lw, lh);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  ctx.font = `600 22px ${fonts.sans}`;
  ctx.letterSpacing = "6px";
  ctx.fillText(`${f.kind.toUpperCase()} · ${f.volume.toUpperCase()}`, W / 2, 300);
  ctx.letterSpacing = "0px";

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 60, 336);
  ctx.lineTo(W / 2 + 60, 336);
  ctx.stroke();

  ctx.font = `900 62px ${fonts.display}`;
  ctx.fillText(f.ingredients[0], W / 2, 430);
  ctx.font = `italic 900 54px ${fonts.display}`;
  ctx.fillText(`& ${f.ingredients[1].toLowerCase()}`, W / 2, 500);

  illustration(ctx, f, W / 2 - 50, 740, 120);

  ctx.font = `600 18px ${fonts.sans}`;
  ctx.letterSpacing = "5px";
  ctx.fillText(f.name.toUpperCase(), W / 2, H - 82);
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

/** Fleck texture for the smoothie (pineapple bits). */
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
    ctx.drawImage(tint(logo, lw, h2, "#3e1550"), (W - lw) / 2, (H - h2) / 2, lw, h2);
    ctx.globalAlpha = 1;
  }
  return c;
}
