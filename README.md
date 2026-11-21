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

Display face is **Gooper** (commercial — Kyle Benson / Future Fonts): used automatically when
installed; to ship it, add the licensed `.woff2` to `public/fonts` and extend the `@font-face` at the
top of `src/app/globals.css`. Bundled fallback: **Cooper** (SIL OFL, `src/app/fonts/`) — Medium for
headings, Black for the hero and giant flavour words. Body: **Outfit**.

## Review photos

Stand-in photos in `public/reviews/` come from Wikimedia Commons and need visible attribution
(CC BY / CC BY-SA, cropped) — credits are listed in `PHOTO_CREDITS` in `src/lib/reviews.ts`.
Replace them with real customer photos (with consent) before launch.

## To finish before launch

- **Reviews** in `src/lib/reviews.ts` are placeholders — swap in real quotes (optional `photo` per card).
- **Fruit photo licences**: confirm you hold rights to the stock photos used for the cut-outs.
- **Combo prices** (Duo ₦4,800 / Trio ₦7,000 / Box ₦13,000) are placeholders.
- **Social handles + WhatsApp number** in `SOCIALS` are placeholders. Checkout sends the order to WhatsApp.
- Copy is placeholder brand voice — review it.
