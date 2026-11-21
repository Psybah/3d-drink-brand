"use client";

import type { FlavourId } from "@/lib/flavours";
import { FLAVOUR_BY_ID } from "@/lib/flavours";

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
