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
| Floating fruit | `src/three/Fruits.tsx` |
| Labels, fruit slices, droplets (canvas-painted textures) | `src/lib/painters.ts` |
| Scroll → 3D bridge | `src/lib/scene.ts` (written by ScrollTriggers, read in `useFrame`) |
| Sections | `src/components/*` |
| Page background colour blending | `src/components/Experience.tsx` (driver) |

## Real fruit models (optional)

The floating slices are procedural by default. To use real models, download the GLB/glTF from Sketchfab
(free account needed), save them in `public/models/`, and list them in `public/models/manifest.json`:

```json
{ "watermelon": "watermelon.glb", "pineapple": "pineapple.glb", "tangerine": "tangerine.glb",
  "cucumber": "cucumber.glb", "banana": "banana.glb", "carrot": "carrot.glb", "beet": "beet.glb" }
```

Each model is auto-centred and scaled to match. Anything not listed falls back to the procedural slice.
CC-BY models need an attribution credit on the site.

## To finish before launch

- **Gooper font** is commercial and not bundled. Drop the licensed `.woff2` files in `public/fonts`
  and add them to the `@font-face` at the top of `src/app/globals.css`. Fraunces is the fallback.
- **Combo prices** (Duo ₦4,800 / Trio ₦7,000 / Box ₦13,000) are placeholders.
- **Social handles + WhatsApp number** in `SOCIALS` are placeholders. Checkout sends the order to WhatsApp.
- Copy is placeholder brand voice — review it.
- **Reviews** in `src/components/Testimonials.tsx` are placeholders — swap in real customer quotes.
