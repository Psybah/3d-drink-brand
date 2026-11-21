"use client";

import { useSyncExternalStore } from "react";
import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import type { FlavourId } from "@/lib/flavours";
import { FLAVOUR_BY_ID } from "@/lib/flavours";
import { useCart } from "@/lib/store";
import { addFlavour } from "@/lib/cart-actions";

/** Hover label roll: clone slides up from below. */
export function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span>{children}</span>
      <span aria-hidden>{children}</span>
    </span>
  );
}

/** Tiny bottle silhouette filled with the flavour colour (cart thumbnails). */
export function BottleIcon({ id, size = 64 }: { id: FlavourId; size?: number }) {
  const f = FLAVOUR_BY_ID[id];
  return (
    <svg width={size * 0.42} height={size} viewBox="0 0 27 64" aria-hidden>
      <rect x="8.5" y="0" width="10" height="7" rx="2" fill="#1d1220" />
      <path
        d="M9.5 8h8v3c0 3 8.5 5 8.5 11v37a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V22c0-6 8.5-8 8.5-11z"
        fill={f.liquid}
        stroke="rgba(29,18,32,.25)"
      />
      <rect x="5" y="27" width="17" height="24" rx="2" fill="none" stroke={f.ink} strokeOpacity=".5" />
    </svg>
  );
}

/**
 * Add-to-cart that becomes the quantity control: once a flavour is in the cart the
 * pill splits into − / count / + bound directly to the cart line.
 */
export function AddToCart({ flavour }: { flavour: FlavourId }) {
  const f = FLAVOUR_BY_ID[flavour];
  const key = `single:${f.name}:${f.id}`;
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const qty = useCart((s) => s.items.find((i) => i.key === key)?.qty ?? 0);
  const setQty = useCart((s) => s.setQty);
  const n = mounted ? qty : 0;

  return (
    <div className={`atc ${n > 0 ? "is-active" : ""}`}>
      <button
        className="atc__minus"
        onClick={() => setQty(key, n - 1)}
        aria-label={`Remove one ${f.name}`}
        tabIndex={n > 0 ? 0 : -1}
      >
        <MinusIcon size={16} weight="bold" />
      </button>
      <button className="atc__main" onClick={() => addFlavour(f)} aria-label={n > 0 ? `Add another ${f.name}` : `Add ${f.name} to cart`}>
        <span className="atc__label">
          <span className="atc__add">
            <PlusIcon size={16} weight="bold" />
            Add to cart
          </span>
          <span className="atc__count">
            <b key={n}>{n}</b> in cart
          </span>
        </span>
      </button>
      <button className="atc__plus" onClick={() => addFlavour(f)} aria-label={`Add one ${f.name}`} tabIndex={n > 0 ? 0 : -1}>
        <PlusIcon size={16} weight="bold" />
      </button>
    </div>
  );
}

const noop = () => () => {};
