/** Shared notch geometry for the dock and the cards that wrap around it. */
export const NOTCH = { slant: 16, radius: 18, flare: 18 };

/** Dock outline: rounded top corners, sides slanting outwards, bottom flares. */
export function dockPath(w: number, h: number) {
  const { slant: s, radius: r, flare: f } = NOTCH;
  const xl = (y: number) => f + s * (1 - y / h);
  const xr = (y: number) => w - f - s * (1 - y / h);
  const H = h + 2; // overshoot the screen edge so no hairline shows
  return [
    `M0 ${H}`,
    `L0 ${h}`,
    `Q${f} ${h} ${xl(h - f)} ${h - f}`,
    `L${xl(r)} ${r}`,
    `Q${f + s} 0 ${f + s + r} 0`,
    `L${w - f - s - r} 0`,
    `Q${w - f - s} 0 ${xr(r)} ${r}`,
    `L${xr(h - f)} ${h - f}`,
    `Q${w - f} ${h} ${w} ${h}`,
    `L${w} ${H}`,
    "Z",
  ].join(" ");
}

/**
 * Rounded card inset by `g` on every side, with a dip around the (centred,
 * bottom-anchored) dock that keeps the same `g` gap from the dock outline.
 * `k` (0..1) scales the dip so it can melt flat once the card scrolls past the dock.
 */
export function cardPath(W: number, H: number, g: number, R: number, dw: number, dh: number, k = 1) {
  const B = H - g;
  const rect = [
    `M${g + R} ${g}`,
    `L${W - g - R} ${g}`,
    `Q${W - g} ${g} ${W - g} ${g + R}`,
    `L${W - g} ${B - R}`,
    `Q${W - g} ${B} ${W - g - R} ${B}`,
  ];
  const close = [`L${g + R} ${B}`, `Q${g} ${B} ${g} ${B - R}`, `L${g} ${g + R}`, `Q${g} ${g} ${g + R} ${g}`, "Z"];
  const hn = dh * k;
  if (dw <= 0 || hn < 1) return [...rect, ...close].join(" ");

  const s = NOTCH.slant * k;
  const r = NOTCH.radius * k;
  const f = NOTCH.flare * k;
  const gk = g * k;
  const off = gk * Math.hypot(1, s / hn); // horizontal shift that moves the slanted side out by gk
  const ox = (W - dw) / 2 - off + (s * gk) / hn;
  const wn = dw + 2 * (off - (s * gk) / hn);
  const top = B - hn;
  const rr = r + gk;
  const xl = (y: number) => ox + f + s * (1 - y / hn);
  const xr = (y: number) => ox + wn - f - s * (1 - y / hn);
  const Y = (y: number) => top + y;
  return [
    ...rect,
    `L${ox + wn} ${B}`,
    `Q${ox + wn - f} ${B} ${xr(hn - f)} ${Y(hn - f)}`,
    `L${xr(rr)} ${Y(rr)}`,
    `Q${ox + wn - f - s} ${Y(0)} ${ox + wn - f - s - rr} ${Y(0)}`,
    `L${ox + f + s + rr} ${Y(0)}`,
    `Q${ox + f + s} ${Y(0)} ${xl(rr)} ${Y(rr)}`,
    `L${xl(hn - f)} ${Y(hn - f)}`,
    `Q${ox + f} ${B} ${ox} ${B}`,
    ...close,
  ].join(" ");
}
