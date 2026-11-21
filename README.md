# Pomona — 3D juice site

Next.js 16 · React Three Fiber · GSAP ScrollTrigger · Lenis · Zustand

```bash
npm run dev     # http://localhost:3000
npm run build
```

## Where things live

| Area | File |
| --- | --- |
| Flavours, combos, prices, social links | `src/lib/flavours.ts` |
| Bottle model (procedural PET bottle) | `src/three/bottleGeometry.ts` |
| 3D choreography (hero fan → showcase → shop ring → combos/box) | `src/three/Bottles.tsx` |
| Floating fruit (photo cut-outs) | `src/components/FruitLayer.tsx`, `src/lib/fruit.ts` |
| Labels, carton, shadows (canvas-painted textures) | `src/lib/painters.ts` |
| Scroll → 3D bridge | `src/lib/scene.ts` (written by ScrollTriggers, read in `useFrame`) |
| Sections | `src/components/*` |
| Page background colour blending | `src/components/Experience.tsx` (driver) |

## Fruit photos

Floating slices are real photo cut-outs in `public/fruit/*.webp`, composed per flavour in
`src/lib/fruit.ts` (position, size, rotation, flip). To add a fruit: drop a transparent
`.webp` in `public/fruit/` and reference it there.

## Fonts

Display: **Chewy** (Google Fonts, via `next/font`). The hero headline and the giant flavour words
get an extra stroke (`.display--heavy`) for a heavier weight. Body: **Outfit**.

## To finish before launch

- **Watermelon photo**: the red flavour currently uses beetroot only — add a clean (unwatermarked,
  licensed) watermelon cut-out to `public/fruit/` and reference it in `src/lib/fruit.ts`.
- **Fruit photo licences**: confirm you hold rights to the stock photos used for the cut-outs.
- **Combo prices** (Duo ₦4,800 / Trio ₦7,000 / Box ₦13,000) are placeholders.
- **Social handles + WhatsApp number** in `SOCIALS` are placeholders. Checkout sends the order to WhatsApp.
- Copy is placeholder brand voice — review it.
