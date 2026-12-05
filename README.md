# Zayith — 3D yogurt-drink site

Next.js 16 · React Three Fiber · GSAP ScrollTrigger · Lenis · Zustand

```bash
npm run dev     # http://localhost:3000
npm run build
```

## Where things live

| Area | File |
| --- | --- |
| Flavours, combos, prices, socials, contact details | `src/lib/flavours.ts` |
| Bottle model (procedural round PET bottle, 500ml + 250ml) | `src/three/bottleGeometry.ts` |
| 3D choreography (hero fan → showcase → shop ring → combos/box) | `src/three/Bottles.tsx` |
| Floating fruit (photo cut-outs) | `src/components/FruitLayer.tsx`, `src/lib/fruit.ts` |
| Bottle labels, carton, shadows (canvas-painted textures) | `src/lib/painters.ts` |
| Scroll → 3D bridge | `src/lib/scene.ts` (written by ScrollTriggers, read in `useFrame`) |
| Sections | `src/components/*` |
| Page background colour blending | `src/components/Experience.tsx` (driver) |

## Fruit photos

Floating fruit are photo cut-outs in `public/fruit/*.webp`, composed per flavour in `src/lib/fruit.ts`
(position, size, rotation, flip). Each flavour's label photo is `labelFruit` in `src/lib/flavours.ts`.

## Fonts

Display: **Gooper** when installed, otherwise bundled **Cooper** (SIL OFL, `src/app/fonts/`) — Medium for
headings, Black for the hero, the giant flavour words and the "yogurt" on the labels. Body: **Outfit**.

## Review photos

Stand-in photos in `public/reviews/` come from Wikimedia Commons and need visible attribution
(CC BY / CC BY-SA, cropped) — credits are listed in `PHOTO_CREDITS` in `src/lib/reviews.ts`.
Replace them with real customer photos (with consent) before launch.

## To finish before launch

- **Reviews** in `src/lib/reviews.ts` are placeholders — swap in real quotes (optional `photo` per card).
- **Fruit photo licences**: confirm you hold rights to the stock photos used for the cut-outs.
- **Combo prices** (Duo ₦6,200 / Trio ₦9,000 / Box ₦15,000) are placeholders; Zayith sells packs of 6 / 15 / 25.
- **WhatsApp checkout** goes to `CONTACT.orderWhatsApp` (+234 905 863 0862, from their contact page) —
  confirm it's a WhatsApp line. The dock/menu WhatsApp icon goes to the site builder's enquiry link.
- **Opening hours**: their site lists two versions (contact page: Mon–Sat 8–6, Sun 8–4; footer:
  Mon–Sat 7–7, Sun 9–4). The menu uses the contact-page hours — confirm.
- **Logo**: built from a small PNG; an SVG would be sharper.
- Copy is placeholder brand voice — review it.
