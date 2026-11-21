/**
 * Procedural canvas painters — bottle labels, fruit slice faces, condensation
 * normal maps. Used both as WebGL textures and as DOM images (blurred edge fruit).
 * All fruit faces are drawn in a [-1, 1] shape space so the same outline is
 * shared with the extruded 3D geometry.
 */
import type { Flavour, FruitKind } from "./flavours";

export interface PathAPI {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  bezierCurveTo(a: number, b: number, c: number, d: number, x: number, y: number): void;
  absarc(x: number, y: number, r: number, a0: number, a1: number, cw: boolean): void;
}

export type ShapeKind = "coin" | "ring" | "wedge" | "leaf";

export const SHAPE_OF: Record<FruitKind, ShapeKind> = {
  watermelon: "wedge",
  beet: "coin",
  carrot: "coin",
  pineapple: "ring",
  tangerine: "coin",
  cucumber: "coin",
  banana: "coin",
  leaf: "leaf",
};

export const WEDGE = { cx: 0, cy: -1, r: 1.9, half: Math.PI / 6 };

/** Outer outline of a shape in [-1,1] space. */
export function traceOutline(kind: ShapeKind, p: PathAPI) {
  switch (kind) {
    case "coin":
    case "ring":
      p.moveTo(1, 0);
      p.absarc(0, 0, 1, 0, Math.PI * 2, false);
      break;
    case "wedge": {
      const a0 = Math.PI / 2 - WEDGE.half;
      const a1 = Math.PI / 2 + WEDGE.half;
      p.moveTo(WEDGE.cx, WEDGE.cy);
      p.lineTo(WEDGE.cx + Math.cos(a0) * WEDGE.r, WEDGE.cy + Math.sin(a0) * WEDGE.r);
      p.absarc(WEDGE.cx, WEDGE.cy, WEDGE.r, a0, a1, false);
      p.lineTo(WEDGE.cx, WEDGE.cy);
      break;
    }
    case "leaf":
      p.moveTo(0, -1);
      p.bezierCurveTo(0.62, -0.55, 0.62, 0.45, 0, 1);
      p.bezierCurveTo(-0.62, 0.45, -0.62, -0.55, 0, -1);
      break;
  }
}

export const RING_HOLE = 0.3;

function canvasPath(ctx: CanvasRenderingContext2D, S: number): PathAPI {
  const X = (x: number) => ((x + 1) / 2) * S;
  const Y = (y: number) => ((1 - y) / 2) * S;
  return {
    moveTo: (x, y) => ctx.moveTo(X(x), Y(y)),
    lineTo: (x, y) => ctx.lineTo(X(x), Y(y)),
    bezierCurveTo: (a, b, c, d, x, y) => ctx.bezierCurveTo(X(a), Y(b), X(c), Y(d), X(x), Y(y)),
    absarc: (x, y, r, a0, a1, cw) => ctx.arc(X(x), Y(y), (r * S) / 2, -a0, -a1, !cw),
  };
}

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

/* ------------------------------------------------------------------ fruit */

export const FRUIT_SIDE: Record<FruitKind, string> = {
  watermelon: "#2f6b2b",
  beet: "#4a0b22",
  carrot: "#e66d14",
  pineapple: "#f1bf32",
  tangerine: "#f08519",
  cucumber: "#2d5a1c",
  banana: "#efe0a8",
  leaf: "#3d8a36",
};

export function paintFruit(kind: FruitKind, S = 512): HTMLCanvasElement {
  const [c, ctx] = mk(S);
  const P = canvasPath(ctx, S);
  const shape = SHAPE_OF[kind];
  const R = S / 2;
  const cx = S / 2;
  const cy = S / 2;
  const r = rng(kind.length * 977 + 13);

  ctx.save();
  ctx.beginPath();
  traceOutline(shape, P);
  if (shape === "ring") {
    ctx.moveTo(cx + RING_HOLE * R, cy);
    ctx.arc(cx, cy, RING_HOLE * R, 0, TAU, true);
  }
  ctx.clip("evenodd");

  const radial = (stops: [number, string][], r0 = 0, r1 = R) => {
    const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  };
  const disc = (rad: number, fill: string | CanvasGradient) => {
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  switch (kind) {
    case "tangerine": {
      disc(R, "#e9760f");
      disc(R * 0.95, "#f7a23a");
      disc(R * 0.9, "#fff1d6");
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU + 0.035;
        const a1 = ((i + 1) / n) * TAU - 0.035;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos((a0 + a1) / 2) * R * 0.12, cy + Math.sin((a0 + a1) / 2) * R * 0.12);
        ctx.arc(cx, cy, R * 0.85, a0, a1);
        ctx.closePath();
        ctx.fillStyle = radial([
          [0, "#ffc15a"],
          [0.6, "#ff9a1f"],
          [1, "#f47f0c"],
        ]);
        ctx.fill();
        // juice vesicles
        for (let k = 0; k < 26; k++) {
          const a = a0 + (a1 - a0) * (0.15 + r() * 0.7);
          const d = R * (0.2 + r() * 0.6);
          ctx.save();
          ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.ellipse(0, 0, R * 0.06, R * 0.012, 0, 0, TAU);
          ctx.fillStyle = `rgba(255,${220 + r() * 30},${150 + r() * 60},${0.35 + r() * 0.3})`;
          ctx.fill();
          ctx.restore();
        }
      }
      disc(R * 0.1, "#fff3dd");
      break;
    }
    case "cucumber": {
      disc(R, "#24481a");
      disc(R * 0.93, "#8fbb52");
      disc(R * 0.88, radial([
        [0, "#eef6cf"],
        [0.7, "#d7eaa3"],
        [1, "#c3dc84"],
      ]));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU - Math.PI / 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * R * 0.3, cy + Math.sin(a) * R * 0.3);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, R * 0.3, R * 0.2, 0, 0, TAU);
        ctx.fillStyle = "rgba(244,250,222,0.9)";
        ctx.fill();
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          ctx.ellipse(-R * 0.18 + k * R * 0.09, (k % 2 ? 1 : -1) * R * 0.06, R * 0.04, R * 0.022, 0.3, 0, TAU);
          ctx.fillStyle = "rgba(255,255,240,0.95)";
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }
    case "beet": {
      disc(R, "#3d0719");
      const rings = 8;
      for (let i = rings; i > 0; i--) {
        const rr = (R * 0.95 * i) / rings;
        disc(rr, i % 2 ? "#9c0f45" : "#c4306f");
      }
      // soften
      ctx.globalAlpha = 0.25;
      disc(R * 0.96, radial([
        [0, "#ff7fb0"],
        [1, "#5a0a26"],
      ]));
      ctx.globalAlpha = 1;
      break;
    }
    case "carrot": {
      disc(R, "#d9600c");
      disc(R * 0.94, radial([
        [0, "#ffb24d"],
        [0.5, "#f8902a"],
        [1, "#f07a17"],
      ]));
      disc(R * 0.46, "#f39a3a");
      disc(R * 0.42, radial([
        [0, "#ffd08a"],
        [1, "#f8a248"],
      ]));
      ctx.strokeStyle = "rgba(255,226,170,0.55)";
      ctx.lineWidth = S * 0.006;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU + r() * 0.1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * R * 0.05, cy + Math.sin(a) * R * 0.05);
        ctx.lineTo(cx + Math.cos(a) * R * (0.36 + r() * 0.08), cy + Math.sin(a) * R * (0.36 + r() * 0.08));
        ctx.stroke();
      }
      break;
    }
    case "banana": {
      disc(R, "#e8d898");
      disc(R * 0.94, radial([
        [0, "#fbf6e2"],
        [0.8, "#f6edc8"],
        [1, "#efe1ad"],
      ]));
      ctx.fillStyle = "rgba(196,170,110,0.55)";
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU - Math.PI / 2;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * R * 0.1, cy + Math.sin(a) * R * 0.1);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, R * 0.14, R * 0.05, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "rgba(90,70,40,0.6)";
      for (let i = 0; i < 9; i++) {
        const a = r() * TAU;
        const d = R * (0.05 + r() * 0.18);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * 0.016, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case "pineapple": {
      disc(R, "#e3a51f");
      disc(R * 0.95, radial([
        [0.3, "#fff0a6"],
        [0.7, "#ffd94d"],
        [1, "#f6c02a"],
      ]));
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * TAU + r() * 0.04;
        ctx.strokeStyle = r() > 0.5 ? "rgba(255,248,190,0.5)" : "rgba(222,160,20,0.35)";
        ctx.lineWidth = S * (0.003 + r() * 0.004);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * R * 0.33, cy + Math.sin(a) * R * 0.33);
        ctx.lineTo(cx + Math.cos(a) * R * 0.93, cy + Math.sin(a) * R * 0.93);
        ctx.stroke();
      }
      disc(R * 0.38, "#f2c44a");
      break;
    }
    case "watermelon": {
      const tipX = cx;
      const tipY = ((1 - WEDGE.cy) / 2) * S;
      const Rr = (WEDGE.r * S) / 2;
      const g = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, Rr);
      g.addColorStop(0, "#ff5a6a");
      g.addColorStop(0.8, "#ef2f4a");
      g.addColorStop(0.86, "#ff8f8f");
      g.addColorStop(0.88, "#f7e2c9");
      g.addColorStop(0.93, "#a6d46c");
      g.addColorStop(0.955, "#3d8a2f");
      g.addColorStop(1, "#1f4f1c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
      // seeds
      for (let i = 0; i < 11; i++) {
        const t = (i / 10) * 2 - 1;
        const a = -Math.PI / 2 + t * WEDGE.half * 0.8;
        const d = Rr * (0.5 + (i % 2) * 0.16 + r() * 0.06);
        ctx.save();
        ctx.translate(tipX + Math.cos(a) * d, tipY + Math.sin(a) * d);
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, S * 0.012, S * 0.024, 0, 0, TAU);
        ctx.fillStyle = "#1a0f0c";
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case "leaf": {
      const g = ctx.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, "#7ccc55");
      g.addColorStop(1, "#2f7f31");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = "rgba(220,255,190,0.6)";
      ctx.lineWidth = S * 0.012;
      ctx.beginPath();
      ctx.moveTo(cx, S);
      ctx.lineTo(cx, 0);
      ctx.stroke();
      ctx.lineWidth = S * 0.006;
      for (let i = 1; i < 7; i++) {
        const y = S * (0.88 - i * 0.12);
        ctx.beginPath();
        ctx.moveTo(cx, y);
        ctx.quadraticCurveTo(cx + S * 0.12, y - S * 0.02, cx + S * 0.24, y - S * 0.1);
        ctx.moveTo(cx, y);
        ctx.quadraticCurveTo(cx - S * 0.12, y - S * 0.02, cx - S * 0.24, y - S * 0.1);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
  return c;
}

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

  ctx.font = `500 68px ${fonts.display}`;
  ctx.fillText(f.ingredients[0], W / 2, 430);
  ctx.font = `italic 400 62px ${fonts.display}`;
  ctx.fillText(`& ${f.ingredients[1].toLowerCase()}`, W / 2, 506);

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
